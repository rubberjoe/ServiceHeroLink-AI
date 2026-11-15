import { z } from "zod/v4";
import { aiEnabled, askClaude, redactForAI } from "@/lib/ai";
import { CAREER_SKILLS, isCareerSkill, type CareerSkill } from "@/lib/skills";
import type { Evidence } from "@/lib/reflections";

/**
 * Add-on C: résumé bullets from verified hours. Drafts for the student to edit, never an
 * essay written for them. Every bullet must come from real logged hours and the student's
 * own words:
 *   - the bullet must point at a listing the student has verified hours for
 *   - the hours in "(Skill, N verified hours)" are added by our code, not the AI
 *   - any number in the bullet text must appear in the student's own reflections
 */

export type ResumeSource = {
  opportunityId: string;
  title: string;
  organization: string;
  hours: number;
  skills: CareerSkill[];
  reflections: { text: string; evidence: Evidence[] }[];
};

export type Bullet = { text: string; skill: CareerSkill; opportunityId: string };

const BulletSchema = z.object({
  bullets: z.array(
    z.object({
      action: z.string().describe("The bullet text, starting with a strong past-tense verb. Do not mention hours. Only use numbers the student wrote."),
      skill: z.enum(CAREER_SKILLS),
      opportunityId: z.string().describe("Id of the listing this bullet is about, copied exactly"),
    })
  ),
});

const fmtH = (h: number) => `${Math.round(h * 10) / 10} verified hour${Math.round(h * 10) === 10 ? "" : "s"}`;

/** Our code writes the ending, so the hours are always the real ones. */
function finish(action: string, skill: CareerSkill, src: ResumeSource): string {
  const a = action.trim().replace(/[.;\s]+$/, "");
  return `${a} (${skill}, ${fmtH(src.hours)})`;
}

/** Numbers in a bullet must come from the student's own words for that listing. */
export function numbersAreTheStudents(action: string, src: ResumeSource): boolean {
  const own = src.reflections.map((r) => r.text.toLowerCase()).join(" ");
  const nums = action.match(/\d+(\.\d+)?/g) ?? [];
  // Whole numbers only, so a "1" in the bullet isn't excused by a "10" in the reflection
  return nums.every((n) => new RegExp(`(^|[^\\d.])${n.replace(".", "\\.")}($|[^\\d])`).test(own));
}

export async function draftBullets(sources: ResumeSource[]): Promise<{ bullets: Bullet[]; source: "ai" | "rules" }> {
  const usable = sources.filter((s) => s.hours > 0);
  if (!usable.length) return { bullets: [], source: "rules" };

  if (aiEnabled()) {
    try {
      const facts = usable
        .map(
          (s) =>
            `[${s.opportunityId}] ${s.title} at ${s.organization}. Skills it builds: ${s.skills.join(", ") || "not tagged"}.` +
            (s.reflections.length ? `\n  The student wrote: ${s.reflections.map((r) => `"${redactForAI(r.text)}"`).join(" ")}` : "")
        )
        .join("\n");
      const out = await askClaude(
        BulletSchema,
        "Draft 3 to 5 résumé or college-application bullet points for a high-school volunteer. Use only the facts given: " +
          "the listings they have verified hours at and what they wrote themselves. Never invent tasks, numbers, or results. " +
          "Keep each bullet under 20 words, in the student's plain voice, not flowery.",
        facts,
        { maxTokens: 2000 }
      );
      const byId = new Map(usable.map((s) => [s.opportunityId, s]));
      const bullets = out.bullets
        .filter((b) => byId.has(b.opportunityId) && isCareerSkill(b.skill))
        .filter((b) => numbersAreTheStudents(b.action, byId.get(b.opportunityId)!))
        .slice(0, 5)
        .map((b) => ({ text: finish(b.action, b.skill, byId.get(b.opportunityId)!), skill: b.skill, opportunityId: b.opportunityId }));
      if (bullets.length) return { bullets, source: "ai" };
    } catch (err) {
      console.error("AI résumé bullets failed, using templates:", err);
    }
  }
  return { bullets: templateBullets(usable), source: "rules" };
}

/** No-key version: one bullet per listing, from the student's own evidence quote when there is one. */
export function templateBullets(sources: ResumeSource[]): Bullet[] {
  return [...sources]
    .sort((a, b) => b.hours - a.hours)
    .slice(0, 5)
    .map((s) => {
      const ev = s.reflections.flatMap((r) => r.evidence)[0];
      const skill = ev?.skill ?? s.skills[0] ?? "Professionalism";
      const action = ev
        ? `Volunteered as ${s.title} at ${s.organization}: "${ev.quote.replace(/[.\s]+$/, "")}"`
        : `Volunteered as ${s.title} at ${s.organization}`;
      return { text: finish(action, skill, s), skill, opportunityId: s.opportunityId };
    });
}
