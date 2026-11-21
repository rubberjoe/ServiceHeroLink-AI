import { z } from "zod/v4";
import { aiEnabled, askAIWithMeta, DATA_RULE, unsupportedNumbers, untrusted } from "@/lib/ai";

/**
 * "Your year in service", written by AI from numbers our code computed (yearRecap) plus the
 * skills the student showed in their reflections. The AI only words it: every number in the
 * summary must be one of the computed figures, or the template version is used instead.
 */

export type YearFacts = {
  year: number;
  hours: number;
  shifts: number;
  organizations: number;
  topCause: { name: string; hours: number } | null;
  topOrg: { name: string; hours: number } | null;
  topSkill: { name: string; hours: number } | null;
  longestStreak: number;
  busiestMonth: string | null;
  reflectionSkills: string[];
};

const Schema = z.object({
  summary: z.string().describe("2-3 sentences to the student (\"you\"), under 70 words, using only the facts given"),
  nextStep: z.string().describe("One sentence suggesting a skill or cause to grow next year, based on the facts"),
});

export function factNumbers(f: YearFacts): number[] {
  return [f.year, f.hours, f.shifts, f.organizations, f.longestStreak, f.topCause?.hours ?? 0, f.topOrg?.hours ?? 0, f.topSkill?.hours ?? 0];
}

export function templateSummary(f: YearFacts): { summary: string; nextStep: string } {
  const parts = [`In ${f.year} you gave ${f.hours} verified hours over ${f.shifts} shift${f.shifts === 1 ? "" : "s"} with ${f.organizations} organization${f.organizations === 1 ? "" : "s"}.`];
  if (f.topCause) parts.push(`Most of your time went to ${f.topCause.name}.`);
  if (f.topSkill) parts.push(`The skill you built most was ${f.topSkill.name}.`);
  const next = f.reflectionSkills.find((s) => s !== f.topSkill?.name);
  return {
    summary: parts.join(" "),
    nextStep: next ? `Next year, look for listings that build ${next}, which you've already started showing in your reflections.` : "Next year, try a cause you haven't served yet to round out your experience.",
  };
}

/** The checks an AI summary must pass. Exported for tests. */
export function summaryIsGrounded(text: string, f: YearFacts): boolean {
  return text.trim().length >= 20 && text.length <= 600 && unsupportedNumbers(text, factNumbers(f)).length === 0 && !/https?:\/\//.test(text);
}

export async function summarizeYear(f: YearFacts): Promise<{ summary: string; nextStep: string; source: "ai" | "template" }> {
  if (f.hours <= 0 || !aiEnabled()) return { ...templateSummary(f), source: "template" };
  try {
    const { data } = await askAIWithMeta(
      Schema,
      "You write a short, encouraging year-in-review for a teen volunteer. Use only the facts given: never invent " +
        "numbers, organizations, tasks or results. Plain, warm, not flowery. " +
        DATA_RULE,
      untrusted("year facts", JSON.stringify(f)),
      { feature: "year-summary", maxTokens: 800, cacheMs: 6 * 3600_000 }
    );
    if (summaryIsGrounded(data.summary, f) && summaryIsGrounded(data.nextStep, f)) {
      return { summary: data.summary.trim(), nextStep: data.nextStep.trim(), source: "ai" };
    }
  } catch (err) {
    console.error("AI year summary failed, using template:", err);
  }
  return { ...templateSummary(f), source: "template" };
}
