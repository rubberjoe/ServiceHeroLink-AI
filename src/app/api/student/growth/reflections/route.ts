import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { extractEvidence, parseEvidence } from "@/lib/reflections";
import { experienceConfirmed, nextStep } from "@/lib/next-step";
import { allowAiCall } from "@/lib/ai";
import { isDemoEmail } from "@/lib/demo-shared";

async function student() {
  const session = await getServerSession(authOptions);
  const id = session?.user?.studentProfileId ?? null;
  return { id, demo: isDemoEmail(session?.user?.email) };
}

// Save a reflection and turn it into skill evidence, then suggest a next experience.
export async function POST(req: Request) {
  const { id, demo } = await student();
  if (!id) return NextResponse.json({ error: "Students only" }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const text = typeof b.text === "string" ? b.text.trim().slice(0, 1500) : "";
  if (text.length < 15) return NextResponse.json({ error: "Write at least a sentence or two about what you did." }, { status: 400 });
  if (!allowAiCall(`reflect:${id}`, 6, 60)) return NextResponse.json({ error: "That's a lot of reflections at once. Try again in a minute." }, { status: 429 });

  // A reflection can only be linked to a listing the student applied to or has hours at
  let opportunityId: string | null = null;
  if (typeof b.opportunityId === "string" && b.opportunityId) {
    const [app, hours, shift] = await Promise.all([
      prisma.application.findFirst({ where: { studentId: id, opportunityId: b.opportunityId }, select: { id: true } }),
      prisma.volunteerHour.findFirst({ where: { studentId: id, opportunityId: b.opportunityId }, select: { id: true } }),
      prisma.shiftAssignment.findFirst({ where: { studentId: id, shift: { opportunityId: b.opportunityId } }, select: { id: true } }),
    ]);
    if (app || hours || shift) opportunityId = b.opportunityId;
  }

  const { evidence, source } = await extractEvidence(text);
  const r = await prisma.reflection.create({
    data: { studentId: id, opportunityId, text, evidence: JSON.stringify(evidence), source },
  });
  const [confirmed, next] = await Promise.all([experienceConfirmed(id, opportunityId), nextStep(id, demo).catch(() => null)]);
  return NextResponse.json({ id: r.id, evidence, source, experienceConfirmed: confirmed, nextStep: next });
}

// The student's correction: { id, index, status: "accepted" | "rejected" | "suggested" }.
export async function PATCH(req: Request) {
  const { id } = await student();
  if (!id) return NextResponse.json({ error: "Students only" }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  if (typeof b.id !== "string" || !Number.isInteger(b.index) || !["accepted", "rejected", "suggested"].includes(b.status)) {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 });
  }
  const r = await prisma.reflection.findFirst({ where: { id: b.id, studentId: id } });
  if (!r) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const ev = parseEvidence(r.evidence);
  if (b.index < 0 || b.index >= ev.length) return NextResponse.json({ error: "Not found" }, { status: 404 });
  ev[b.index] = { ...ev[b.index], status: b.status };
  await prisma.reflection.update({ where: { id: r.id }, data: { evidence: JSON.stringify(ev) } });
  return NextResponse.json({ evidence: ev });
}

export async function DELETE(req: Request) {
  const { id } = await student();
  if (!id) return NextResponse.json({ error: "Students only" }, { status: 401 });
  const reflectionId = new URL(req.url).searchParams.get("id") ?? "";
  const { count } = await prisma.reflection.deleteMany({ where: { id: reflectionId, studentId: id } });
  return count ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Not found" }, { status: 404 });
}
