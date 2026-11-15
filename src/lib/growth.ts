import { prisma } from "@/lib/prisma";
import { CAREER_SKILLS, parseSkillTags, type CareerSkill, type SkillTag } from "@/lib/skills";

/**
 * Feature 2: the growth formula and the skill balance score. Pure functions, so they are
 * easy to explain, test (scripts/simulate-growth.ts) and reuse.
 */

export type SkillHours = Partial<Record<CareerSkill, number>>;

export { GOAL_HOURS } from "@/lib/skills";

/** How much does this student still need skill s? Shrinks as hours pile up (the balanced diet). */
export function need(s: CareerSkill, goalSkills: CareerSkill[], skillHours: SkillHours): number {
  const hrs = skillHours[s] ?? 0;
  const base = goalSkills.includes(s) ? 1.0 : 0.3;
  return base / (1 + hrs / 5);
}

/** 0-100: how much does this listing grow this student? */
export function growthScore(tags: SkillTag[], goalSkills: CareerSkill[], skillHours: SkillHours): number {
  const total = tags.reduce((t, s) => t + s.level, 0);
  if (total === 0) return 0;
  const g = tags.reduce((t, s) => t + s.level * need(s.skill, goalSkills, skillHours), 0);
  return Math.round((100 * g) / total);
}

/** Final score after hard filters (age, avoid): a weighted mix of fit and growth. */
export function finalScore(fit: number, growth: number, w: RankWeights): number {
  return Math.round(w.fit * fit + w.growth * growth);
}

/**
 * Skill balance (0-100): how evenly hours spread across the 8 skills. Normalized Shannon
 * entropy, the same math ecologists use to measure variety.
 */
export function balance(hours: SkillHours): number {
  const vals = Object.values(hours).filter((h): h is number => !!h && h > 0);
  const total = vals.reduce((a, b) => a + b, 0);
  if (total === 0) return 0;
  const H = -vals.reduce((t, h) => t + (h / total) * Math.log(h / total), 0);
  return Math.round((100 * H) / Math.log(CAREER_SKILLS.length));
}

/**
 * Splits one shift's hours across the skills the listing builds, by level.
 * A 3-hour shift tagged Communication 2 and Teamwork 1 gives 2 h and 1 h.
 */
export function splitHours(hours: number, tags: SkillTag[], into: SkillHours = {}): SkillHours {
  const total = tags.reduce((t, s) => t + s.level, 0);
  if (!total || hours <= 0) return into;
  for (const s of tags) into[s.skill] = (into[s.skill] ?? 0) + (hours * s.level) / total;
  return into;
}

export const roundHours = (h: SkillHours): SkillHours =>
  Object.fromEntries(Object.entries(h).map(([k, v]) => [k, Math.round((v ?? 0) * 10) / 10]));

// ─── Ranking weights ────────────────────────────────────────────────────────

export type RankWeights = { fit: number; growth: number; learned?: boolean; trainedOn?: number; at?: string };
export const DEFAULT_WEIGHTS: RankWeights = { fit: 0.6, growth: 0.4 };

let cached: { w: RankWeights; until: number } | null = null;

/** 0.6 / 0.4 unless scripts/learn-weights.ts has saved weights learned from real applications. */
export async function getRankWeights(): Promise<RankWeights> {
  if (cached && cached.until > Date.now()) return cached.w;
  let w = DEFAULT_WEIGHTS;
  try {
    const row = await prisma.appSetting.findUnique({ where: { key: "rankWeights" } });
    if (row) {
      const v = JSON.parse(row.value);
      if (typeof v.fit === "number" && typeof v.growth === "number" && Math.abs(v.fit + v.growth - 1) < 0.01) w = v;
    }
  } catch {}
  cached = { w, until: Date.now() + 5 * 60_000 };
  return w;
}

export function clearWeightCache() {
  cached = null;
}

// ─── A student's verified hours ─────────────────────────────────────────────

export type HourEntry = { opportunityId: string; title: string; organization: string; hours: number; date: Date; tags: SkillTag[] };

function hoursBetween(start: string, end: string) {
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  const mins = eh * 60 + em - (sh * 60 + sm);
  return mins > 0 ? mins / 60 : 0;
}

/** Hours an organization confirmed: completed shifts plus hours logged when completing an application. */
export async function loadVerifiedHours(studentId: string): Promise<HourEntry[]> {
  const oppSelect = { id: true, title: true, skillTags: true, organization: { select: { name: true } } } as const;
  const [shifts, logged] = await Promise.all([
    prisma.shiftAssignment.findMany({
      where: { studentId, status: "COMPLETED" },
      select: { shift: { select: { date: true, startTime: true, endTime: true, opportunity: { select: oppSelect } } } },
    }),
    prisma.volunteerHour.findMany({
      where: { studentId, verified: true },
      select: { hours: true, date: true, opportunity: { select: oppSelect } },
    }),
  ]);
  return [
    ...shifts.map((a) => ({
      opportunityId: a.shift.opportunity.id,
      title: a.shift.opportunity.title,
      organization: a.shift.opportunity.organization.name,
      hours: hoursBetween(a.shift.startTime, a.shift.endTime),
      date: a.shift.date,
      tags: parseSkillTags(a.shift.opportunity.skillTags),
    })),
    ...logged.map((h) => ({
      opportunityId: h.opportunity.id,
      title: h.opportunity.title,
      organization: h.opportunity.organization.name,
      hours: h.hours,
      date: h.date,
      tags: parseSkillTags(h.opportunity.skillTags),
    })),
  ].filter((e) => e.hours > 0);
}

export function skillHoursFrom(entries: HourEntry[]): SkillHours {
  const out: SkillHours = {};
  for (const e of entries) splitHours(e.hours, e.tags, out);
  return out;
}
