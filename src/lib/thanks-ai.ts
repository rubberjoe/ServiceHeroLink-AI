import { z } from "zod/v4";
import { aiEnabled, askAIWithMeta, DATA_RULE, redactForAI, unsupportedNumbers, untrusted } from "@/lib/ai";

/**
 * AI thank-you notes: a short personal note for each volunteer after a completed shift.
 * Rules our code enforces:
 *   - names never reach the AI: it writes "{first}" and our code puts the first name in
 *   - every note must use "{first}", stay short, and contain no links or contact details
 *   - any number in a note must come from the organization's own words or the shift details
 *   - the organization reads and can edit every note before anything is sent
 */

export type ThanksSource = { id: string; shift: string; opportunity: string; role: string | null; date: string };
export type ThanksDraft = { id: string; message: string; source: "ai" | "template" };

const Schema = z.object({
  notes: z.array(
    z.object({
      id: z.string().describe("The volunteer's id, copied exactly"),
      message: z.string().describe('The note, 1-3 sentences, under 60 words. Write {first} where the first name goes.'),
    })
  ),
});

const TEMPLATES = [
  "Thank you, {first}! Your help with {what} made a real difference. We'd love to see you again soon.",
  "{first}, we couldn't have done {what} without you. Thanks for giving your time to our community!",
  "Thanks for jumping right in at {what}, {first}. You were a big help to our team.",
];

export function templateNote(src: ThanksSource, i = 0): string {
  const what = src.role ? `${src.shift} as ${src.role}` : src.shift;
  return TEMPLATES[i % TEMPLATES.length].replace("{what}", what);
}

/** Returns the note if it passes every check, otherwise null (the caller uses a template). */
export function checkNote(message: string, src: ThanksSource, orgNote: string): string | null {
  const m = message.trim().replace(/\s+/g, " ");
  if (m.length < 20 || m.length > 400) return null;
  if (!m.includes("{first}")) return null;
  if (/https?:\/\/|www\.|@|\{(?!first\})/i.test(m)) return null;
  const facts = [orgNote, src.shift, src.opportunity, src.role ?? ""].join(" ").match(/\d+(?:\.\d+)?/g) ?? [];
  if (unsupportedNumbers(m, facts).length) return null;
  return m;
}

const SYSTEM =
  "You write short, warm thank-you notes from a nonprofit to a teen volunteer after a shift. " +
  "Write one note per volunteer, 1-3 sentences, under 60 words, in a friendly plain voice. " +
  "Write {first} where the volunteer's first name goes (you are never told names). " +
  "Mention what they did using only the shift, role and the organization's note. Never invent tasks, results or numbers, " +
  "and don't add links or contact details. Vary the wording between volunteers. " +
  DATA_RULE;

export async function draftThanks(sources: ThanksSource[], orgNote: string): Promise<{ drafts: ThanksDraft[]; source: "ai" | "template" }> {
  const note = redactForAI(orgNote).slice(0, 300);
  const fallback = (s: ThanksSource, i: number): ThanksDraft => ({ id: s.id, message: templateNote(s, i), source: "template" });
  if (!sources.length) return { drafts: [], source: "template" };
  if (!aiEnabled()) return { drafts: sources.map(fallback), source: "template" };

  try {
    const facts = sources.map((s) => `[${s.id}] shift "${s.shift}" for "${s.opportunity}"${s.role ? `, role "${s.role}"` : ""}, on ${s.date}`).join("\n");
    const { data } = await askAIWithMeta(
      Schema,
      SYSTEM,
      `Volunteers to thank:\n${untrusted("shifts", facts)}\n\nWhat the organization says happened (may be empty):\n${untrusted("organization note", note || "(none)")}`,
      { feature: "thank-you-notes", maxTokens: 1500 }
    );
    const byId = new Map(data.notes.map((n) => [n.id, n.message]));
    const drafts = sources.map((s, i) => {
      const ok = checkNote(byId.get(s.id) ?? "", s, note);
      return ok ? { id: s.id, message: ok, source: "ai" as const } : fallback(s, i);
    });
    return { drafts, source: drafts.some((d) => d.source === "ai") ? "ai" : "template" };
  } catch (err) {
    console.error("AI thank-you notes failed, using templates:", err);
    return { drafts: sources.map(fallback), source: "template" };
  }
}
