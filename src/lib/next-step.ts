import { prisma } from "@/lib/prisma";
import { loadStudentContext, rankListings, SCORING_INCLUDE, type StudentContext } from "@/lib/recommend";
import { notEndedWhere } from "@/lib/listing-dates";
import { parseEvidence, countsAsEvidence } from "@/lib/reflections";
import { CAREER_SKILLS, GOAL_HOURS, parseSkillTags, type CareerSkill } from "@/lib/skills";
import { stripDemoMarker } from "@/lib/utils";
import { DEMO_STATUS } from "@/lib/demo-shared";

/**
 * The student's skill portfolio and their logical next experience.
 *
 * Portfolio, per skill: verified hours (from shifts organizations confirmed) and reflection
 * evidence the student hasn't rejected, split into "experience confirmed by an organization"
 * and "self-reported". Nothing here calls a skill verified: hours are verified, skills are
 * the student's own account.
 *
 * Next step: the open, eligible listing the student hasn't applied to that best builds the
 * goal skill with the least evidence so far (or their top match if they have no goals).
 */

export type SkillRow = {
  skill: CareerSkill;
  verifiedHours: number;
  evidence: number;
  confirmedExperience: number; // evidence from reflections on shifts the organization confirmed
  selfReported: number;
  latestQuote: string | null;
  goal: boolean;
  limited: boolean; // little evidence either way
};

export type NextStep = {
  id: string;
  title: string;
  organization: string;
  score: number;
  skill: CareerSkill | null;
  why: string;
};

/** Listing ids where this student's experience was confirmed by the organization. */
async function confirmedListings(studentId: string): Promise<Set<string>> {
  const [shifts, hours] = await Promise.all([
    prisma.shiftAssignment.findMany({ where: { studentId, status: "COMPLETED" }, select: { shift: { select: { opportunityId: true } } } }),
    prisma.volunteerHour.findMany({ where: { studentId, verified: true }, select: { opportunityId: true } }),
  ]);
  return new Set([...shifts.map((s) => s.shift.opportunityId), ...hours.map((h) => h.opportunityId)]);
}

export async function skillPortfolio(ctx: StudentContext): Promise<SkillRow[]> {
  const [reflections, confirmed] = await Promise.all([
    prisma.reflection.findMany({ where: { studentId: ctx.profile.id }, orderBy: { createdAt: "desc" }, select: { evidence: true, opportunityId: true } }),
    confirmedListings(ctx.profile.id),
  ]);
  return CAREER_SKILLS.map((skill) => {
    let evidence = 0;
    let conf = 0;
    let latestQuote: string | null = null;
    for (const r of reflections) {
      for (const e of parseEvidence(r.evidence).filter(countsAsEvidence)) {
        if (e.skill !== skill) continue;
        evidence++;
        if (r.opportunityId && confirmed.has(r.opportunityId)) conf++;
        latestQuote ??= e.quote;
      }
    }
    const hours = Math.round((ctx.skillHours[skill] ?? 0) * 10) / 10;
    return {
      skill,
      verifiedHours: hours,
      evidence,
      confirmedExperience: conf,
      selfReported: evidence - conf,
      latestQuote,
      goal: ctx.goalSkills.includes(skill),
      limited: evidence < 2 && hours < GOAL_HOURS / 2,
    };
  });
}

export async function nextStep(studentId: string, demo = false, ctxIn?: StudentContext | null): Promise<NextStep | null> {
  const ctx = ctxIn ?? (await loadStudentContext(studentId));
  if (!ctx) return null;
  const [rows, applied, portfolio] = await Promise.all([
    prisma.volunteerOpportunity.findMany({ where: { status: { in: demo ? ["OPEN", DEMO_STATUS] : ["OPEN"] }, AND: [notEndedWhere()] }, include: SCORING_INCLUDE }),
    prisma.application.findMany({ where: { studentId }, select: { opportunityId: true } }),
    skillPortfolio(ctx),
  ]);
  const done = new Set(applied.map((a) => a.opportunityId));
  const ranked = rankListings(ctx, rows).filter((l) => !done.has(l.id) && l.spotsAvailable > l.spotsFilled);
  if (!ranked.length) return null;
  // The goal skill with the least evidence + hours so far
  const goals = portfolio.filter((p) => p.goal).sort((a, b) => a.evidence + a.verifiedHours / 2 - (b.evidence + b.verifiedHours / 2));
  for (const g of goals) {
    const pick = ranked.find((l) => parseSkillTags(l.skillTags).some((t) => t.skill === g.skill));
    if (pick) {
      return {
        id: pick.id,
        title: stripDemoMarker(pick.title) ?? pick.title,
        organization: pick.organization.name,
        score: pick.scored.score,
        skill: g.skill,
        why: `Builds ${g.skill}, your goal skill with the least evidence so far (${g.evidence} reflection ${g.evidence === 1 ? "quote" : "quotes"}, ${g.verifiedHours} verified hours).`,
      };
    }
  }
  const top = ranked[0];
  return { id: top.id, title: stripDemoMarker(top.title) ?? top.title, organization: top.organization.name, score: top.scored.score, skill: null, why: "Your best match right now." };
}

/** True when this reflection's experience was confirmed by an organization (completed shift or verified hours). */
export async function experienceConfirmed(studentId: string, opportunityId: string | null) {
  if (!opportunityId) return false;
  return (await confirmedListings(studentId)).has(opportunityId);
}
