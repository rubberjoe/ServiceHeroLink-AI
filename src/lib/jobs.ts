import { prisma } from "@/lib/prisma";
import { notify, notifyStudent } from "@/lib/notify";
import { calculateMatch } from "@/lib/matching";
import { formatShiftDate, formatTimeRange, shiftInstant } from "@/lib/shifts";
import { hasOverlap } from "@/lib/waitlist";

const HOUR = 3600000;
const URGENT_WINDOW = 48 * HOUR;
const URGENT_MIN_MATCH = 60;
const URGENT_MAX_PER_SHIFT = 25;

/** Shift reminders 24 hours and 2 hours before the start. Each is sent once per assignment. */
export async function sendReminders(now = new Date()) {
  const soon = await prisma.shiftAssignment.findMany({
    where: {
      status: { in: ["ASSIGNED", "CONFIRMED"] },
      OR: [{ remindedDayAt: null }, { remindedHourAt: null }],
      shift: { status: "OPEN", date: { gte: new Date(now.getTime() - 2 * 86400000), lte: new Date(now.getTime() + 2 * 86400000) } },
    },
    include: { role: true, shift: { include: { opportunity: { select: { title: true, address: true, city: true } } } } },
  });
  let sent = 0;
  for (const a of soon) {
    const left = shiftInstant(a.shift.date, a.shift.startTime).getTime() - now.getTime();
    if (left <= 0) continue;
    const where = [a.shift.opportunity.address, a.shift.opportunity.city].filter(Boolean).join(", ");
    const when = `${formatShiftDate(a.shift.date)}, ${formatTimeRange(a.shift.startTime, a.shift.endTime)}`;
    if (left <= 2 * HOUR && !a.remindedHourAt) {
      await notifyStudent(a.studentId, {
        title: `Starting soon: ${a.shift.opportunity.title}`,
        body: `${a.role.name} · ${formatTimeRange(a.shift.startTime, a.shift.endTime)}${where ? ` · ${where}` : ""}. Scan the check-in code when you arrive.`,
        link: "/service/shifts",
      });
      // Skip the day-before reminder too if we're already inside 2 hours
      await prisma.shiftAssignment.update({ where: { id: a.id }, data: { remindedHourAt: now, remindedDayAt: a.remindedDayAt ?? now } });
      sent++;
    } else if (left <= 24 * HOUR && left > 2 * HOUR && !a.remindedDayAt) {
      await notifyStudent(a.studentId, {
        title: `Tomorrow-ish: ${a.shift.opportunity.title}`,
        body: `${a.role.name} · ${when}${a.status === "ASSIGNED" ? ". Tap to confirm you're coming." : "."}`,
        link: "/service/shifts",
      });
      await prisma.shiftAssignment.update({ where: { id: a.id }, data: { remindedDayAt: now } });
      sent++;
    }
  }
  return sent;
}

/** Shifts starting within 48 hours that still have empty spots. */
export async function urgentShifts(now = new Date(), opportunityStatus = "OPEN") {
  const shifts = await prisma.shift.findMany({
    where: { status: "OPEN", date: { gte: new Date(now.getTime() - 86400000), lte: new Date(now.getTime() + 3 * 86400000) }, opportunity: { status: opportunityStatus } },
    include: {
      roles: true,
      assignments: { where: { status: { in: ["ASSIGNED", "CONFIRMED", "CHECKED_IN", "COMPLETED"] } }, select: { roleId: true, studentId: true } },
      opportunity: { include: { organization: { select: { name: true } }, categories: { include: { category: true } }, requiredSkills: { include: { skill: true } } } },
    },
  });
  return shifts
    .map((s) => {
      const startsAt = shiftInstant(s.date, s.startTime);
      const roleSpots = s.roles.reduce((n, r) => n + Math.max(0, r.capacity - s.assignments.filter((a) => a.roleId === r.id).length), 0);
      const spotsLeft = Math.min(roleSpots, s.capacity == null ? Infinity : Math.max(0, s.capacity - s.assignments.length));
      return { ...s, startsAt, spotsLeft };
    })
    .filter((s) => s.spotsLeft > 0 && s.startsAt.getTime() > now.getTime() && s.startsAt.getTime() - now.getTime() <= URGENT_WINDOW)
    .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
}

/** One "help needed now" alert per short-staffed shift, to good matches who opted in. */
export async function sendUrgentAlerts(now = new Date()) {
  const shifts = (await urgentShifts(now)).filter((s) => !s.urgentAlertAt);
  if (!shifts.length) return 0;
  const students = await prisma.studentProfile.findMany({ where: { urgentAlerts: true, user: { status: "ACTIVE" } } });
  let sent = 0;
  for (const s of shifts) {
    const taken = new Set(s.assignments.map((a) => a.studentId));
    const picks = students
      .filter((p) => !taken.has(p.id))
      .filter((p) => p.age == null || ((s.opportunity.minAge == null || p.age >= s.opportunity.minAge) && (s.opportunity.maxAge == null || p.age <= s.opportunity.maxAge)))
      .map((p) => ({ p, score: calculateMatch(p, s.opportunity).score }))
      .filter((x) => x.score >= URGENT_MIN_MATCH)
      .sort((a, b) => b.score - a.score);
    let n = 0;
    for (const { p } of picks) {
      if (n >= URGENT_MAX_PER_SHIFT) break;
      if (await hasOverlap(p.id, s)) continue;
      await notify(p.userId, {
        title: `Help needed: ${s.opportunity.title}`,
        body: `${s.opportunity.organization.name} needs ${s.spotsLeft} more ${s.spotsLeft === 1 ? "person" : "people"} · ${formatShiftDate(s.date)}, ${formatTimeRange(s.startTime, s.endTime)}`,
        link: "/discover#help-now",
      });
      n++;
    }
    await prisma.shift.update({ where: { id: s.id }, data: { urgentAlertAt: now } });
    sent += n;
  }
  return sent;
}
