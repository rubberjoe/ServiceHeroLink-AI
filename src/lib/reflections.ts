import { z } from "zod/v4";
import { aiEnabled, askAI, DATA_RULE, quoteIsInText, redactForAI, untrusted } from "@/lib/ai";
import { CAREER_SKILLS, SKILL_BLURBS, isCareerSkill, type CareerSkill } from "@/lib/skills";
import { clauses, startsWord } from "@/lib/negation";

/**
 * Evidence-based skill analysis of student reflections.
 *
 * A student writes a few sentences after volunteering. The AI says which career skills the
 * student's own words show, copies the exact words as evidence, explains why, and rates its
 * confidence. It also points out skills the student showed but may have overlooked (again only
 * with an exact quote). Our code then:
 *   - keeps only quotes that really appear in what the student wrote (hallucination guard)
 *   - adjusts the confidence with fixed, explainable rules (confidenceWhy)
 *   - never calls a skill "verified": a reflection is self-reported. When the reflection is
 *     tied to a shift the organization marked completed, the *experience* is confirmed by the
 *     organization, but the skill is still the student's own account.
 * Students can accept or reject every item (their correction is stored and respected).
 */

export type Evidence = {
  skill: CareerSkill;
  quote: string;
  /** 0-1, after our adjustments. */
  confidence: number;
  /** Why the quote shows the skill (AI-written, or the keyword rule). */
  explanation: string;
  /** How the confidence was set, step by step. */
  confidenceWhy: string;
  /** "stated": the student describes doing it; "overlooked": shown but not named by the student. */
  kind: "stated" | "overlooked";
  by: "ai" | "keywords";
  /** The student's own correction. */
  status: "suggested" | "accepted" | "rejected";
};

/** Reads stored evidence, filling in fields that older reflections don't have. */
export function parseEvidence(raw: string | null | undefined): Evidence[] {
  try {
    const v = JSON.parse(raw || "[]");
    if (!Array.isArray(v)) return [];
    return v
      .filter((e) => isCareerSkill(e?.skill) && typeof e?.quote === "string")
      .map((e) => ({
        skill: e.skill,
        quote: e.quote,
        confidence: typeof e.confidence === "number" ? e.confidence : 0.6,
        explanation: typeof e.explanation === "string" ? e.explanation : "",
        confidenceWhy: typeof e.confidenceWhy === "string" ? e.confidenceWhy : "Saved before confidence scores were added.",
        kind: e.kind === "overlooked" ? "overlooked" : "stated",
        by: e.by === "keywords" ? "keywords" : "ai",
        status: e.status === "accepted" || e.status === "rejected" ? e.status : "suggested",
      }));
  } catch {
    return [];
  }
}

/** Evidence that counts toward a student's portfolio (everything they haven't rejected). */
export const countsAsEvidence = (e: Evidence) => e.status !== "rejected";

const Item = z.object({
  skill: z.enum(CAREER_SKILLS),
  quote: z.string().describe("The student's own words that show the skill, copied exactly, character for character"),
  explanation: z.string().describe("One sentence: what in the quote shows this skill"),
  confidence: z.number().min(0).max(1).describe("How clearly the quote shows the skill: 0.9+ clear and specific, 0.6 likely, below 0.5 weak"),
});
export const EvidenceSchema = z.object({
  stated: z.array(Item).describe("Skills the student describes using"),
  overlooked: z.array(Item).describe("Skills the student's words show but they didn't name or seem to notice. Only with an exact quote; often empty"),
});

export const REFLECTION_SYSTEM =
  "A high-school student wrote a short reflection after volunteering. Find which career-readiness skills their own words show. " +
  "Only count things they say they did, not things they hope to do or that others did. For each skill, copy the exact words from the " +
  "reflection that show it, explain in one sentence why, and rate your confidence. Then list skills they showed but may have overlooked, " +
  "again only with exact words from the reflection. Never invent experiences or quotes. Use only these skills:\n" +
  CAREER_SKILLS.map((s) => `- ${s}: ${SKILL_BLURBS[s]}`).join("\n") +
  "\nPersonal details were removed for privacy; ignore placeholders like [phone]. " +
  DATA_RULE;

/**
 * The fixed confidence rules, applied on top of the AI's own rating so scores are explainable:
 *   - very short quotes (under 4 words) are weaker evidence: −0.15
 *   - the keyword rules independently find the same skill in the quote: +0.1
 *   - "overlooked" skills are an interpretation, so they're capped at 0.75
 */
export function adjustConfidence(ai: number, quote: string, skill: CareerSkill, kind: "stated" | "overlooked") {
  let c = Math.max(0, Math.min(1, ai));
  const steps = [`AI rated it ${c.toFixed(2)}`];
  if (quote.trim().split(/\s+/).length < 4) {
    c -= 0.15;
    steps.push("short quote −0.15");
  }
  if (keywordSkillsIn(quote).includes(skill)) {
    c += 0.1;
    steps.push("keyword rules agree +0.10");
  }
  if (kind === "overlooked" && c > 0.75) {
    c = 0.75;
    steps.push("overlooked skills capped at 0.75");
  }
  c = Math.round(Math.max(0.05, Math.min(1, c)) * 100) / 100;
  return { confidence: c, why: `${steps.join(", ")} = ${c.toFixed(2)}` };
}

/** Keeps only skills on the list whose quote is really in the text; one item per skill (best confidence). */
export function validateEvidence(raw: { stated?: z.infer<typeof Item>[]; overlooked?: z.infer<typeof Item>[] } | { skill: string; quote: string }[], text: string): Evidence[] {
  const items: (z.infer<typeof Item> & { kind: "stated" | "overlooked" })[] = Array.isArray(raw)
    ? raw.map((e) => ({ skill: e.skill as CareerSkill, quote: e.quote, explanation: "", confidence: 0.7, kind: "stated" as const }))
    : [...(raw.stated ?? []).map((e) => ({ ...e, kind: "stated" as const })), ...(raw.overlooked ?? []).map((e) => ({ ...e, kind: "overlooked" as const }))];
  const out = new Map<CareerSkill, Evidence>();
  for (const e of items) {
    if (!isCareerSkill(e.skill)) continue;
    if (!quoteIsInText(e.quote, text)) continue; // the quote must really be in what they wrote
    const { confidence, why } = adjustConfidence(e.confidence, e.quote, e.skill, e.kind);
    const ev: Evidence = { skill: e.skill, quote: e.quote.trim(), confidence, explanation: e.explanation.trim().slice(0, 300), confidenceWhy: why, kind: e.kind, by: "ai", status: "suggested" };
    const prev = out.get(e.skill);
    // A skill the student states beats the same skill as "overlooked"
    if (!prev || (prev.kind === "overlooked" && ev.kind === "stated") || (prev.kind === ev.kind && ev.confidence > prev.confidence)) out.set(e.skill, ev);
  }
  return Array.from(out.values());
}

export async function extractEvidence(text: string): Promise<{ evidence: Evidence[]; source: "ai" | "keywords" }> {
  if (aiEnabled()) {
    try {
      // The quote check runs against the same redacted text the model saw
      const safe = redactForAI(text);
      const out = await askAI(EvidenceSchema, REFLECTION_SYSTEM, untrusted("reflection", safe), { maxTokens: 2500, feature: "reflection-skills" });
      return { evidence: validateEvidence(out, safe), source: "ai" };
    } catch (err) {
      console.error("AI reflection evidence failed, using keyword rules:", err);
    }
  }
  return { evidence: keywordEvidence(text), source: "keywords" };
}

// ─── Reflection coach ───────────────────────────────────────────────────────

const Coach = z.object({
  questions: z.array(z.string()).describe("2-3 short follow-up questions that help the student remember specifics they left out"),
  tips: z.array(z.string()).describe("1-2 tips on making the reflection more specific, phrased as advice, never as new sentences about what they did"),
});
export type CoachAdvice = z.infer<typeof Coach> & { source: "ai" | "rules" };

/**
 * Helps a student write a stronger reflection by asking questions, never by writing it for
 * them: the coach can't put words in their mouth or invent things they did.
 */
export async function coachReflection(text: string): Promise<CoachAdvice> {
  if (aiEnabled() && text.trim().length >= 15) {
    try {
      const out = await askAI(
        Coach,
        "You coach high-school students to write specific, honest reflections about volunteering. Ask about what they actually did, " +
          "who they helped, a problem they handled, and what they learned. Never write sentences for them or suggest experiences they " +
          "didn't mention. Keep each question under 20 words. " +
          DATA_RULE,
        untrusted("reflection draft", redactForAI(text)),
        { maxTokens: 800, feature: "reflection-coach" }
      );
      return { questions: out.questions.slice(0, 3), tips: out.tips.slice(0, 2), source: "ai" };
    } catch (err) {
      console.error("AI reflection coach failed, using rules:", err);
    }
  }
  // Rules: ask about what's missing
  const t = text.toLowerCase();
  const questions: string[] = [];
  if (!/\b(i|we)\s+\w+ed\b/.test(t)) questions.push("What is one thing you did with your own hands or words?");
  if (!/\b(problem|hard|tricky|challenge|figured|fixed)\b/.test(t)) questions.push("Was anything hard or unexpected? How did you handle it?");
  if (!/\b(learn|realiz|next time|surpris)\w*/.test(t)) questions.push("What did you learn, or what would you do differently next time?");
  if (!/\b(people|kids|families|seniors|volunteers|visitors|they)\b/.test(t)) questions.push("Who did you help or work with?");
  return { questions: questions.slice(0, 3), tips: text.trim().split(/\s+/).length < 30 ? ["Add one specific moment: what happened, what you did, and how it turned out."] : [], source: "rules" };
}

// ─── Keyword fallback (no AI) ───────────────────────────────────────────────

// First-person things students write after a shift, for the no-key fallback.
// Each matches at the start of a word ("app" doesn't fire on "happy"); words may use regex.
const DID_WORDS: Record<CareerSkill, string[]> = {
  Leadership: ["showed (?:them|him|her|the|new|a|two|three|some|other)", "taught", "trained", "led\\b", "in charge", "took charge", "took the lead", "organized", "coached", "mentored", "guided", "demonstrated", "delegat", "assigned", "set an example", "role model"],
  Communication: ["talked", "explained", "asked", "listened", "greeted", "answered", "told", "spoke", "conversations?\\b", "chatted", "presented", "described", "introduced myself", "called", "made small talk", "spoke up"],
  Teamwork: ["together", "team", "helped (?:the|other|another|my|a)", "with the other", "with other volunteers", "partner", "worked with", "our group", "split up", "divided", "cooperat", "collaborat", "pitched in", "each other"],
  "Critical thinking": ["figured out", "problem", "solved", "decided", "realized", "came up with", "found a (?:way|better way|solution)", "fixed", "adjusted", "had to think", "planned", "a better way"],
  Professionalism: ["on time", "early\\b", "responsib", "reliable", "showed up", "stayed late", "followed (?:the )?(?:rules|instructions|directions)", "trusted me", "kept track", "stayed focused", "dressed", "finished (?:my|the|every)"],
  Technology: ["computer", "spreadsheet", "apps?\\b", "website", "tablet", "ipad", "laptop", "online", "database", "scanner", "scanned", "printer", "google", "excel", "typed", "data entry", "camera", "photos"],
  "Equity & inclusion": ["different backgrounds", "different cultures", "spanish", "translat", "wheelchair", "disab", "respect", "included", "everyone felt", "made sure everyone", "language", "low-income", "homeless", "refugee", "immigrant"],
  "Career & self-development": ["learned", "i want to", "i realized i", "career", "future", "grew", "goal", "more confident", "got better at", "improved", "might want to be", "want to become", "interested in becoming"],
};

/** Skills whose keywords appear in a piece of text (in a clause that isn't negated). */
export function keywordSkillsIn(text: string): CareerSkill[] {
  return CAREER_SKILLS.filter((skill) => clauses(text).some((c) => c.polarity !== "neg" && DID_WORDS[skill].some((w) => startsWord(c.text, w))));
}

/**
 * Finds the first sentence that shows each skill. A keyword in a clause that says it did NOT
 * happen ("I didn't talk to anyone", "nobody showed me what to do") doesn't count.
 */
export function keywordEvidence(text: string): Evidence[] {
  const sentences = text.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
  const out: Evidence[] = [];
  for (const skill of CAREER_SKILLS) {
    const hit = sentences.find((s) => keywordSkillsIn(s).includes(skill));
    if (hit) {
      out.push({
        skill,
        quote: hit,
        confidence: 0.5,
        explanation: `This sentence uses words that usually describe ${skill.toLowerCase()}.`,
        confidenceWhy: "Keyword rules (the AI was off): a fixed 0.50",
        kind: "stated",
        by: "keywords",
        status: "suggested",
      });
    }
  }
  return out;
}
