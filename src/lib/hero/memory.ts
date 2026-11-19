import { prisma } from "@/lib/prisma";
import { redactForAI } from "@/lib/ai";

/**
 * ServiceHero AI memory, under the student's control.
 *
 * - Off until the student turns it on. When off, nothing is saved and nothing is read.
 * - Only short preferences the student stated about volunteering ("prefers weekends",
 *   "wants to work with animals"). The AI proposes them; this code filters them.
 * - Contact details are redacted, and anything that looks sensitive is dropped.
 * - The student can see every item, delete one, or clear all. Turning memory off clears it.
 */

export const MAX_MEMORIES = 20;
const MAX_LEN = 140;

// Topics we never keep, even if the student says them
const SENSITIVE = /\b(password|ssn|social security|address|phone|email|instagram|snapchat|tiktok|discord|last name|diagnos|medication|therapy|depress|anxiety|suicid|self[- ]harm|abuse|pregnan|religio|immigra|sexual|gay|lesbian|trans(gender)?|bisexual)\b/i;

/** Cleans one proposed memory, or returns null if it shouldn't be kept. */
export function cleanMemory(raw: string): string | null {
  const t = redactForAI(String(raw ?? ""))
    .replace(/https?:\/\/\S+/gi, "")
    .replace(/[<>]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_LEN);
  if (t.length < 6) return null;
  if (SENSITIVE.test(t) || /\[(email|phone|address|zip)\]/.test(t)) return null;
  return t;
}

export async function memoryState(studentId: string) {
  const [p, items] = await Promise.all([
    prisma.studentProfile.findUnique({ where: { id: studentId }, select: { aiMemoryOn: true } }),
    prisma.agentMemory.findMany({ where: { studentId }, orderBy: { createdAt: "desc" }, select: { id: true, fact: true, createdAt: true } }),
  ]);
  return { on: !!p?.aiMemoryOn, items };
}

/** The facts to give the agent, or [] when memory is off. */
export async function memoriesForAgent(studentId: string): Promise<string[]> {
  const s = await memoryState(studentId);
  return s.on ? s.items.map((i) => i.fact) : [];
}

/** Saves the agent's proposals (only when memory is on). Returns what was actually saved. */
export async function remember(studentId: string, proposed: string[]): Promise<string[]> {
  if (!proposed.length) return [];
  const s = await memoryState(studentId);
  if (!s.on) return [];
  const have = new Set(s.items.map((i) => i.fact.toLowerCase()));
  const fresh: string[] = [];
  for (const p of proposed.slice(0, 3)) {
    const c = cleanMemory(p);
    if (c && !have.has(c.toLowerCase())) {
      have.add(c.toLowerCase());
      fresh.push(c);
    }
  }
  if (!fresh.length) return [];
  await prisma.agentMemory.createMany({ data: fresh.map((fact) => ({ studentId, fact })) });
  // Keep only the newest MAX_MEMORIES
  const extra = await prisma.agentMemory.findMany({ where: { studentId }, orderBy: { createdAt: "desc" }, skip: MAX_MEMORIES, select: { id: true } });
  if (extra.length) await prisma.agentMemory.deleteMany({ where: { id: { in: extra.map((e) => e.id) } } });
  return fresh;
}

export async function setMemoryOn(studentId: string, on: boolean) {
  await prisma.studentProfile.update({ where: { id: studentId }, data: { aiMemoryOn: on } });
  if (!on) await prisma.agentMemory.deleteMany({ where: { studentId } });
}

export async function forget(studentId: string, id: string | "all") {
  await prisma.agentMemory.deleteMany({ where: id === "all" ? { studentId } : { studentId, id } });
}
