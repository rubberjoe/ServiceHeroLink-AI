import type { StudentProfile } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { calculateMatch } from "@/lib/matching";
import { applyAvoid, parseStoredRules, type AvoidRules } from "@/lib/avoid";
import { makeSemanticScaler } from "@/lib/embeddings";
import { finalScore, getRankWeights, growthScore, loadVerifiedHours, skillHoursFrom, type RankWeights, type SkillHours } from "@/lib/growth";
import { cleanGoalSkills, parseSkillTags, type CareerSkill } from "@/lib/skills";
import { tasteFor, type Taste } from "@/lib/taste";

/**
 * The one place a listing gets scored for a student:
 *   1. hard filters (avoid rules) — a listing the student wants to avoid never shows up
 *   2. fit (the original 6-factor match, now with meaning similarity and skill tags)
 *   3. growth (how much it builds the student's goal skills, less for skills they have lots of)
 *   4. final = fit weight × fit + growth weight × growth
 */

export type StudentContext = {
  profile: StudentProfile;
  goalSkills: CareerSkill[];
  skillHours: SkillHours;
  avoid: AvoidRules;
  weights: RankWeights;
  /** Listing embedding → 0-1 meaning similarity for this student, or null without embeddings. */
  semantic: ((listingEmbedding: number[]) => number | null) | null;
  /** Their profile vector after learning from what they applied to, saved, completed or skipped. */
  taste: Taste;
};

/** What every scoring query must include from the database. */
export const SCORING_INCLUDE = {
  organization: true,
  categories: { include: { category: true } },
  requiredSkills: { include: { skill: true } },
} as const;

type ScorableListing = Parameters<typeof calculateMatch>[1] & {
  skillTags?: string | null;
  embedding?: number[];
  setting?: string | null;
};

export type Scored = {
  score: number;
  fit: number;
  growth: number;
  reasons: string[];
  breakdown: { label: string; earned: number; weight: number }[];
  hiddenBecause: string | null;
  /** The listing's age limits leave this student out (a hard rule, like avoid). */
  outsideAge: boolean;
  /** Meaning similarity (0-1) used to break ties between equal scores, or null. */
  semantic: number | null;
};

export function isOutsideAge(age: number | null | undefined, l: { minAge?: number | null; maxAge?: number | null }): boolean {
  if (age == null) return false;
  return (l.minAge != null && age < l.minAge) || (l.maxAge != null && age > l.maxAge);
}

export async function loadStudentContext(profileOrId: StudentProfile | string): Promise<StudentContext | null> {
  const profile =
    typeof profileOrId === "string" ? await prisma.studentProfile.findUnique({ where: { id: profileOrId } }) : profileOrId;
  if (!profile) return null;
  const [entries, weights, vectors, taste] = await Promise.all([
    loadVerifiedHours(profile.id),
    getRankWeights(),
    // Only needed to scale meaning similarity for this student
    prisma.volunteerOpportunity.findMany({ where: { status: "OPEN" }, select: { embedding: true } }),
    tasteFor(profile),
  ]);
  let goals: CareerSkill[] = [];
  try {
    goals = cleanGoalSkills(JSON.parse(profile.goalSkills || "[]"));
  } catch {}
  return {
    profile,
    goalSkills: goals,
    skillHours: skillHoursFrom(entries),
    avoid: parseStoredRules(profile.avoidRules),
    weights,
    // Meaning similarity uses their taste, which learns from what they do on the site
    semantic: taste.vector ? makeSemanticScaler(taste.vector, vectors.map((v) => v.embedding)) : null,
    taste,
  };
}

const fmtH = (h: number) => `${Math.round(h * 10) / 10} hour${Math.round(h * 10) === 10 ? "" : "s"}`;

export function scoreListing(ctx: StudentContext, listing: ScorableListing): Scored {
  const tags = parseSkillTags(listing.skillTags);
  const semantic = ctx.semantic && listing.embedding?.length ? ctx.semantic(listing.embedding) : null;
  const match = calculateMatch(ctx.profile, listing, { semantic, listingCareerSkills: tags });
  const growth = growthScore(tags, ctx.goalSkills, ctx.skillHours);
  // No goal skills yet: growth would only reward listings for having skill tags at all, so the
  // score is fit alone until they pick goals (unknown is neutral)
  const score = ctx.goalSkills.length ? finalScore(match.score, growth, ctx.weights) : match.score;

  // Lead with the growth reason when the listing builds a goal skill
  const goalTags = tags.filter((t) => ctx.goalSkills.includes(t.skill)).sort((a, b) => b.level - a.level);
  const growthReasons = goalTags.slice(0, 1).map((t) => `Builds ${t.skill}, one of your goal skills (${fmtH(ctx.skillHours[t.skill] ?? 0)} so far)`);
  const reasons = [...growthReasons, ...match.reasons.filter((r) => r !== "General match based on your profile")];
  if (!reasons.length) reasons.push(tags.length ? `Builds ${tags.map((t) => t.skill).slice(0, 2).join(" & ")}` : "General match based on your profile");

  return {
    score,
    fit: match.score,
    growth,
    reasons: reasons.slice(0, 5),
    breakdown: [...(match.breakdown ?? []), { label: "Growth", earned: growth, weight: 100 }],
    hiddenBecause: applyAvoid(ctx.avoid, listing),
    outsideAge: isOutsideAge(ctx.profile.age, listing),
    semantic,
  };
}

/** Scores every listing, drops the ones the avoid rules or age limits rule out, best first. */
export function rankListings<T extends ScorableListing>(ctx: StudentContext, listings: T[]): (T & { scored: Scored })[] {
  return listings
    .map((l) => ({ ...l, scored: scoreListing(ctx, l) }))
    .filter((l) => !l.scored.hiddenBecause && !l.scored.outsideAge)
    // Equal scores: the one closer in meaning to the student goes first
    .sort((a, b) => b.scored.score - a.scored.score || (b.scored.semantic ?? 0) - (a.scored.semantic ?? 0));
}
