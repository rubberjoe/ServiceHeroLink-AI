import { prisma } from "@/lib/prisma";
import { shiftHours } from "@/lib/shifts";

/**
 * One place that turns a student's completed shifts into stats: totals, weekly streaks,
 * yearly recaps and skill/cause badges. Only shifts an organization marked COMPLETED count.
 */
export type DoneShift = {
  id: string;
  date: Date;
  hours: number;
  shift: string;
  opportunityId: string;
  opportunity: string;
  orgId: string;
  organization: string;
  skills: string[];
  causes: string[];
};

export async function completedShifts(studentId: string, f: { from?: Date; to?: Date } = {}): Promise<DoneShift[]> {
  const rows = await prisma.shiftAssignment.findMany({
    where: {
      studentId,
      status: "COMPLETED",
      ...(f.from || f.to ? { shift: { date: { ...(f.from ? { gte: f.from } : {}), ...(f.to ? { lte: f.to } : {}) } } } : {}),
    },
    include: {
      shift: {
        include: {
          opportunity: {
            include: {
              organization: { select: { id: true, name: true } },
              requiredSkills: { include: { skill: { select: { name: true } } } },
              categories: { include: { category: { select: { name: true } } } },
            },
          },
        },
      },
    },
  });
  return rows
    .map((r) => {
      const o = r.shift.opportunity;
      return {
        id: r.id,
        date: r.shift.date,
        hours: shiftHours(r.shift.startTime, r.shift.endTime),
        shift: r.shift.title,
        opportunityId: o.id,
        opportunity: o.title,
        orgId: o.organization.id,
        organization: o.organization.name,
        skills: o.requiredSkills.map((s) => s.skill.name),
        causes: o.categories.map((c) => c.category.name),
      };
    })
    .sort((a, b) => b.date.getTime() - a.date.getTime());
}

export const round2 = (n: number) => Math.round(n * 100) / 100;
export const sumHours = (rows: { hours: number }[]) => round2(rows.reduce((n, r) => n + r.hours, 0));

const WEEK = 7 * 86400000;
// Weeks start on Monday: epoch day 0 was a Thursday, so shift by 3 days before dividing.
const weekOf = (d: Date) => Math.floor((d.getTime() + 3 * 86400000) / WEEK);

/**
 * Consecutive weeks with at least one completed shift.
 * The current streak stays alive through this week, so missing a week only breaks it once the week is over.
 */
export function weekStreak(dates: Date[], now = new Date()) {
  const weeks = new Set(dates.map(weekOf));
  const thisWeek = weekOf(now);
  let current = 0;
  for (let w = weeks.has(thisWeek) ? thisWeek : thisWeek - 1; weeks.has(w); w--) current++;
  let longest = 0;
  for (const w of Array.from(weeks)) {
    if (weeks.has(w - 1)) continue; // only count from the start of each run
    let n = 0;
    while (weeks.has(w + n)) n++;
    longest = Math.max(longest, n);
  }
  return { current, longest, activeThisWeek: weeks.has(thisWeek) };
}

export const BADGE_TIERS = [
  { min: 25, name: "Gold", emoji: "🥇" },
  { min: 10, name: "Silver", emoji: "🥈" },
  { min: 3, name: "Bronze", emoji: "🥉" },
];

export type SkillBadge = { name: string; kind: "skill" | "cause"; hours: number; shifts: number; tier: (typeof BADGE_TIERS)[number] | null; next: number | null };

/** Hours per skill used and per cause served. A badge unlocks at 3 verified hours. */
export function skillBadges(rows: DoneShift[]): SkillBadge[] {
  const map = new Map<string, { name: string; kind: "skill" | "cause"; hours: number; shifts: number }>();
  for (const r of rows) {
    for (const [kind, names] of [["skill", r.skills], ["cause", r.causes]] as const) {
      for (const name of names) {
        const k = `${kind}:${name}`;
        const cur = map.get(k) ?? { name, kind, hours: 0, shifts: 0 };
        cur.hours = round2(cur.hours + r.hours);
        cur.shifts++;
        map.set(k, cur);
      }
    }
  }
  return Array.from(map.values())
    .map((b) => ({
      ...b,
      tier: BADGE_TIERS.find((t) => b.hours >= t.min) ?? null,
      next: [...BADGE_TIERS].reverse().find((t) => b.hours < t.min)?.min ?? null,
    }))
    .sort((a, b) => b.hours - a.hours);
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function top<T extends string>(rows: DoneShift[], key: (r: DoneShift) => T[]) {
  const m = new Map<T, number>();
  for (const r of rows) for (const k of key(r)) m.set(k, (m.get(k) ?? 0) + r.hours);
  const best = Array.from(m.entries()).sort((a, b) => b[1] - a[1])[0];
  return best ? { name: best[0], hours: round2(best[1]) } : null;
}

/** A ?year= value, clamped to 2020..this year (default: this year). */
export function recapYear(raw: string | null) {
  const now = new Date().getFullYear();
  const y = Number(raw);
  return Number.isInteger(y) && y >= 2020 && y <= now ? y : now;
}

/** "Your year in service" numbers for one calendar year. */
export async function yearRecap(studentId: string, year: number) {
  const rows = await completedShifts(studentId, {
    from: new Date(Date.UTC(year, 0, 1)),
    to: new Date(Date.UTC(year, 11, 31, 23, 59, 59, 999)),
  });
  const byMonth = Array.from({ length: 12 }, (_, m) => sumHours(rows.filter((r) => r.date.getUTCMonth() === m)));
  const busiest = byMonth.some((h) => h > 0) ? byMonth.indexOf(Math.max(...byMonth)) : -1;
  return {
    year,
    hours: sumHours(rows),
    shifts: rows.length,
    organizations: new Set(rows.map((r) => r.orgId)).size,
    topCause: top(rows, (r) => r.causes),
    topOrg: top(rows, (r) => [r.organization]),
    topSkill: top(rows, (r) => r.skills),
    longestStreak: weekStreak(rows.map((r) => r.date)).longest,
    busiestMonth: busiest >= 0 ? MONTHS[busiest] : null,
    byMonth,
    badges: skillBadges(rows).filter((b) => b.tier).slice(0, 6),
  };
}
