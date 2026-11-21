import { prisma } from "@/lib/prisma";
import { notifyStudent } from "@/lib/notify";
import { formatShiftDate, formatTimeRange, sameCalendarDay, timesOverlap } from "@/lib/shifts";

const ACTIVE = ["ASSIGNED", "CONFIRMED", "CHECKED_IN", "COMPLETED"];

/** Does this student already have an active shift that overlaps this one? */
export async function hasOverlap(studentId: string, shift: { id: string; date: Date; startTime: string; endTime: string }) {
  const other = await prisma.shiftAssignment.findMany({
    where: { studentId, status: { in: ["ASSIGNED", "CONFIRMED", "CHECKED_IN"] }, shiftId: { not: shift.id }, shift: { status: { not: "CANCELLED" } } },
    include: { shift: true },
  });
  return other.some((a) => sameCalendarDay(a.shift.date, shift.date) && timesOverlap(a.shift.startTime, a.shift.endTime, shift.startTime, shift.endTime));
}

/** Room left on a role (and on the shift, when it has an overall cap). */
export async function openSpots(shiftId: string, roleId: string) {
  const shift = await prisma.shift.findUnique({
    where: { id: shiftId },
    include: { roles: true, assignments: { where: { status: { in: ACTIVE } } } },
  });
  const role = shift?.roles.find((r) => r.id === roleId);
  if (!shift || !role || shift.status !== "OPEN") return 0;
  const roleLeft = role.capacity - shift.assignments.filter((a) => a.roleId === roleId).length;
  const shiftLeft = shift.capacity == null ? Infinity : shift.capacity - shift.assignments.length;
  return Math.max(0, Math.min(roleLeft, shiftLeft));
}

/** Put a student on a role: reuses a cancelled row if there is one (the unique key allows only one). */
export async function assign(shiftId: string, roleId: string, studentId: string) {
  return prisma.shiftAssignment.upsert({
    where: { shiftId_roleId_studentId: { shiftId, roleId, studentId } },
    update: { status: "ASSIGNED", notes: null, remindedDayAt: null, remindedHourAt: null },
    create: { shiftId, roleId, studentId, status: "ASSIGNED" },
  });
}

/**
 * Fill any open spots on a role from its waitlist, first come first served.
 * Called whenever someone on the role cancels. People who now have a clashing shift are skipped and removed.
 */
export async function promoteFromWaitlist(shiftId: string, roleId: string) {
  const shift = await prisma.shift.findUnique({ where: { id: shiftId }, include: { opportunity: { select: { title: true } } } });
  if (!shift || shift.status !== "OPEN") return [];
  const promoted: string[] = [];
  while ((await openSpots(shiftId, roleId)) > 0) {
    const next = await prisma.shiftWaitlist.findFirst({ where: { shiftId, roleId }, orderBy: { createdAt: "asc" } });
    if (!next) break;
    await prisma.shiftWaitlist.delete({ where: { id: next.id } });
    if (await hasOverlap(next.studentId, shift)) continue;
    await assign(shiftId, roleId, next.studentId);
    promoted.push(next.studentId);
    await notifyStudent(next.studentId, {
      title: "You're off the waitlist! 🎉",
      body: `A spot opened on ${shift.opportunity.title} (${shift.title}), ${formatShiftDate(shift.date)}, ${formatTimeRange(shift.startTime, shift.endTime)}.`,
      link: "/service/shifts",
    }).catch(() => {});
  }
  return promoted;
}
