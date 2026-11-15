import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { shiftHours } from "@/lib/shifts";
import { completedShifts, skillBadges, weekStreak } from "@/lib/impact";
import { balance, roundHours, splitHours, type SkillHours } from "@/lib/growth";
import { cleanGoalSkills, parseSkillTags } from "@/lib/skills";

const WEEK = 7 * 86400000;

// Verified hours for the signed-in student (completed shifts + hours an organization logged),
// with totals, streak, goal pace, badges, and the skill balance across the 8 career skills.
export async function GET() {
  const session = await getServerSession(authOptions);
  const studentId = session?.user?.studentProfileId;
  if (!studentId) {
    return NextResponse.json({ error: "Students only" }, { status: 401 });
  }

  const oppInclude = { organization: { select: { name: true } } } as const;
  const [rows, logged, profile, done, notes, ownPlans] = await Promise.all([
    prisma.shiftAssignment.findMany({
      where: { studentId, status: "COMPLETED" },
      include: { shift: { include: { opportunity: { include: oppInclude } } } },
    }),
    prisma.volunteerHour.findMany({ where: { studentId, verified: true }, include: { opportunity: { include: oppInclude } } }),
    prisma.studentProfile.findUnique({ where: { id: studentId }, select: { goalSkills: true, hourGoal: true, hourGoalLabel: true, hourGoalDue: true, recordToken: true } }),
    completedShifts(studentId),
    prisma.thankYouNote.findMany({ where: { studentId }, include: { organization: { select: { name: true } } }, orderBy: { createdAt: "desc" }, take: 20 }),
    // The student's own plans (flyers they found): shown separately, never counted as verified
    prisma.personalPlan.aggregate({ where: { studentId, status: "DONE" }, _sum: { hours: true } }),
  ]);

  const items = [
    ...rows.map((r) => ({
      id: r.id,
      date: r.shift.date,
      organization: r.shift.opportunity.organization.name,
      opportunity: r.shift.opportunity.title,
      shift: r.shift.title,
      hours: shiftHours(r.shift.startTime, r.shift.endTime),
      tags: parseSkillTags(r.shift.opportunity.skillTags),
    })),
    ...logged.map((h) => ({
      id: h.id,
      date: h.date,
      organization: h.opportunity.organization.name,
      opportunity: h.opportunity.title,
      shift: "Hours logged by the organization",
      hours: Math.round(h.hours * 100) / 100,
      tags: parseSkillTags(h.opportunity.skillTags),
    })),
  ]
    .filter((i) => i.hours > 0)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const totalHours = Math.round(items.reduce((n, i) => n + i.hours, 0) * 100) / 100;
  const orgCount = new Set(items.map((i) => i.organization)).size;
  const streak = weekStreak(items.map((i) => new Date(i.date)));
  const badges = [
    { name: "First Shift", earned: items.length >= 1 },
    { name: "2 Hours", earned: totalHours >= 2 },
    { name: "5 Hours", earned: totalHours >= 5 },
    { name: "10 Hours", earned: totalHours >= 10 },
    { name: "20 Hours", earned: totalHours >= 20 },
    { name: "50 Hours", earned: totalHours >= 50 },
    { name: "3 Organizations", earned: orgCount >= 3 },
    { name: "3-Week Streak", earned: streak.longest >= 3 },
  ];

  // Each entry's hours are split across the skills its listing builds, by level
  const skillHours: SkillHours = {};
  for (const i of items) splitHours(i.hours, i.tags, skillHours);
  let goalSkills: string[] = [];
  try {
    goalSkills = cleanGoalSkills(JSON.parse(profile?.goalSkills || "[]"));
  } catch {}

  // Pace from the last 8 weeks, used to project when the goal will be reached
  const recent = items.filter((i) => Date.now() - new Date(i.date).getTime() <= 8 * WEEK).reduce((s, i) => s + i.hours, 0);
  const perWeek = Math.round((recent / 8) * 10) / 10;

  return NextResponse.json({
    items: items.map(({ tags, ...i }) => ({ ...i, skills: tags.map((t) => t.skill) })),
    totalHours,
    ownPlanHours: Math.round((ownPlans._sum.hours ?? 0) * 100) / 100,
    badges,
    streakWeeks: streak.current,
    longestStreak: streak.longest,
    activeThisWeek: streak.activeThisWeek,
    perWeek,
    goal: profile?.hourGoal ? { hours: profile.hourGoal, label: profile.hourGoalLabel, due: profile.hourGoalDue?.toISOString().slice(0, 10) ?? null } : null,
    skillBadges: skillBadges(done),
    thankYous: notes.map((t) => ({ id: t.id, organization: t.organization.name, message: t.message, createdAt: t.createdAt })),
    hasRecordLink: !!profile?.recordToken,
    skillHours: roundHours(skillHours),
    balance: balance(skillHours),
    goalSkills,
  });
}

// Save the student's hour goal: { hours, label, due: "YYYY-MM-DD" | null }. hours = null clears it.
export async function PUT(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const studentId = session?.user?.studentProfileId;
  if (!studentId) return NextResponse.json({ error: "Students only" }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const hours = b.hours == null ? null : Number(b.hours);
  if (hours != null && (!Number.isFinite(hours) || hours < 1 || hours > 5000)) {
    return NextResponse.json({ error: "Pick a goal between 1 and 5000 hours." }, { status: 400 });
  }
  const due = typeof b.due === "string" && /^\d{4}-\d{2}-\d{2}$/.test(b.due) ? new Date(`${b.due}T12:00:00Z`) : null;
  const label = typeof b.label === "string" ? b.label.trim().slice(0, 60) || null : null;
  await prisma.studentProfile.update({
    where: { id: studentId },
    data: { hourGoal: hours, hourGoalLabel: hours == null ? null : label, hourGoalDue: hours == null ? null : due },
  });
  return NextResponse.json({ ok: true });
}
