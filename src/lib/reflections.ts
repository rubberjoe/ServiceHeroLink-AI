import { z } from "zod/v4";
import { aiEnabled, askClaude, quoteIsInText, redactForAI } from "@/lib/ai";
import { CAREER_SKILLS, SKILL_BLURBS, isCareerSkill, type CareerSkill } from "@/lib/skills";
import { clauses, startsWord } from "@/lib/negation";

/**
 * Feature 5: reflections that become skill evidence.
 * A student writes a few sentences after a shift. The AI picks out which career skills they
 * actually used and quotes the sentence that proves it. Our code keeps only quotes that
 * really appear in what the student wrote (same guard as the listing tagger), so
 * "12 hours at the food pantry" becomes "practiced Leadership: 'I showed two new volunteers
 * how to sort cans.'"
 */

export type Evidence = { skill: CareerSkill; quote: string };

export function parseEvidence(raw: string | null | undefined): Evidence[] {
  try {
    const v = JSON.parse(raw || "[]");
    return Array.isArray(v) ? v.filter((e) => isCareerSkill(e?.skill) && typeof e?.quote === "string") : [];
  } catch {
    return [];
  }
}

const EvidenceSchema = z.object({
  evidence: z.array(
    z.object({
      skill: z.enum(CAREER_SKILLS),
      quote: z.string().describe("The student's own sentence (or part of it) that shows the skill, copied exactly"),
    })
  ),
});

export const REFLECTION_SYSTEM =
  "A high-school student wrote a short reflection after volunteering. Find which career-readiness skills they actually used. " +
  "Only count things they say they did, not things they hope to do. For each skill, copy the exact words from the reflection that prove it. " +
  "Use only these skills:\n" +
  CAREER_SKILLS.map((s) => `- ${s}: ${SKILL_BLURBS[s]}`).join("\n") +
  "\nPersonal details were removed for privacy; ignore placeholders like [phone].";

/** Keeps only skills on the list whose quote is really in the text; one quote per skill. */
export function validateEvidence(raw: { skill: string; quote: string }[], text: string): Evidence[] {
  const out = new Map<CareerSkill, Evidence>();
  for (const e of raw) {
    if (!isCareerSkill(e.skill) || out.has(e.skill)) continue;
    if (!quoteIsInText(e.quote, text)) continue;
    out.set(e.skill, { skill: e.skill, quote: e.quote.trim() });
  }
  return Array.from(out.values());
}

export async function extractEvidence(text: string): Promise<{ evidence: Evidence[]; source: "ai" | "keywords" }> {
  if (aiEnabled()) {
    try {
      // The quote check runs against the same redacted text the model saw
      const safe = redactForAI(text);
      const out = await askClaude(EvidenceSchema, REFLECTION_SYSTEM, safe, { maxTokens: 2000 });
      return { evidence: validateEvidence(out.evidence, safe), source: "ai" };
    } catch (err) {
      console.error("AI reflection evidence failed, using keyword rules:", err);
    }
  }
  return { evidence: keywordEvidence(text), source: "keywords" };
}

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

/**
 * Finds the first sentence that shows each skill. A keyword in a clause that says it did NOT
 * happen ("I didn't talk to anyone", "nobody showed me what to do") doesn't count.
 */
export function keywordEvidence(text: string): Evidence[] {
  const sentences = text.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
  const out: Evidence[] = [];
  for (const skill of CAREER_SKILLS) {
    const hit = sentences.find((s) =>
      clauses(s).some((c) => c.polarity !== "neg" && DID_WORDS[skill].some((w) => startsWord(c.text, w)))
    );
    if (hit) out.push({ skill, quote: hit });
  }
  return out;
}
