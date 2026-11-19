import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { aiEnabled } from "@/lib/ai";
import { balance, loadVerifiedHours, roundHours, skillHoursFrom } from "@/lib/growth";
import { countsAsEvidence, parseEvidence } from "@/lib/reflections";
import { loadStudentContext } from "@/lib/recommend";
import { skillPortfolio } from "@/lib/next-step";
import { GOAL_HOURS, cleanGoalSkills, type CareerSkill } from "@/lib/skills";

// Everything the Skill Growth page shows: goal skills, verified skill hours, balance,
// reflections with their evidence, and which opportunities a reflection can be about.
export async function GET() {
  const session = await getServerSession(authOptions);
  const studentId = session?.user?.studentProfileId;
  if (!studentId) return NextResponse.json({ error: "Students only" }, { status: 401 });

  const [profile, entries, reflections, applications] = await Promise.all([
    prisma.studentProfile.findUnique({ where: { id: studentId }, select: { goalSkills: true, careerGoal: true } }),
    loadVerifiedHours(studentId),
    prisma.reflection.findMany({
      where: { studentId },
      orderBy: { createdAt: "desc" },
      include: { opportunity: { select: { title: true } } },
      take: 50,
    }),
    prisma.application.findMany({ where: { studentId }, select: { opportunity: { select: { id: true, title: true } } } }),
  ]);

  let goalSkills: CareerSkill[] = [];
  try {
    goalSkills = cleanGoalSkills(JSON.parse(profile?.goalSkills || "[]"));
  } catch {}
  const skillHours = skillHoursFrom(entries);
  // Skills the student rejected don't count
  const evidence = reflections.flatMap((r) => parseEvidence(r.evidence)).filter(countsAsEvidence);
  const ctx = await loadStudentContext(studentId);
  const portfolio = ctx ? await skillPortfolio(ctx) : [];
  // Which reflections are about experience an organization confirmed (completed shift or verified hours)
  const confirmed = new Set([
    ...entries.map((e) => e.opportunityId),
  ]);

  // Opportunities a reflection can be about: ones with verified hours first, then ones applied to
  const practiced = new Map<string, string>();
  for (const e of entries) practiced.set(e.opportunityId, e.title);
  for (const a of applications) if (!practiced.has(a.opportunity.id)) practiced.set(a.opportunity.id, a.opportunity.title);

  return NextResponse.json({
    aiEnabled: aiEnabled(),
    goalSkills,
    careerGoal: profile?.careerGoal ?? "",
    skillHours: roundHours(skillHours),
    totalHours: Math.round(entries.reduce((n, e) => n + e.hours, 0) * 10) / 10,
    balance: balance(skillHours),
    goals: goalSkills.map((s) => ({
      skill: s,
      hours: Math.round((skillHours[s] ?? 0) * 10) / 10,
      reached: (skillHours[s] ?? 0) >= GOAL_HOURS,
      evidence: evidence.filter((e) => e.skill === s).length,
    })),
    reflections: reflections.map((r) => ({
      id: r.id,
      text: r.text,
      opportunity: r.opportunity?.title ?? null,
      evidence: parseEvidence(r.evidence),
      source: r.source,
      experienceConfirmed: !!r.opportunityId && confirmed.has(r.opportunityId),
      createdAt: r.createdAt,
    })),
    practiced: Array.from(practiced, ([id, title]) => ({ id, title })),
    portfolio,
  });
}
