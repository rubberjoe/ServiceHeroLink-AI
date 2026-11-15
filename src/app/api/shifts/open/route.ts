import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { shiftInstant } from "@/lib/shifts";
import { assign, hasOverlap, openSpots, promoteFromWaitlist } from "@/lib/waitlist";

const ACTIVE = ["ASSIGNED", "CONFIRMED", "CHECKED_IN", "COMPLETED"];

async function me() {
  const session = await getServerSession(authOptions);
  return session?.user?.studentProfileId ?? null;
}

/**
 * Upcoming shifts for opportunities where the student has been accepted.
 * Accepted volunteers can take an open spot themselves, or join the waitlist when a role is full.
 */
export async function GET() {
  const studentId = await me();
  if (!studentId) return NextResponse.json({ error: "Students only" }, { status: 401 });
  const apps = await prisma.application.findMany({ where: { studentId, status: { in: ["ACCEPTED", "COMPLETED"] } }, select: { opportunityId: true } });
  if (!apps.length) return NextResponse.json({ items: [] });

  const shifts = await prisma.shift.findMany({
    where: { status: "OPEN", opportunityId: { in: apps.map((a) => a.opportunityId) }, date: { gte: new Date(Date.now() - 86400000), lte: new Date(Date.now() + 45 * 86400000) } },
    include: {
      opportunity: { select: { id: true, title: true, organization: { select: { name: true } } } },
      roles: { include: { assignments: { where: { status: { in: ACTIVE } }, select: { studentId: true } }, waitlist: { select: { studentId: true }, orderBy: { createdAt: "asc" } } } },
    },
    orderBy: [{ date: "asc" }, { startTime: "asc" }],
  });
  const now = Date.now();
  const items = shifts
    .filter((s) => shiftInstant(s.date, s.startTime).getTime() > now)
    .filter((s) => !s.roles.some((r) => r.assignments.some((a) => a.studentId === studentId))) // already on it
    .map((s) => {
      const taken = s.roles.reduce((n, r) => n + r.assignments.length, 0);
      const shiftLeft = s.capacity == null ? Infinity : s.capacity - taken;
      return {
        id: s.id,
        title: s.title,
        date: s.date,
        startTime: s.startTime,
        endTime: s.endTime,
        opportunity: s.opportunity,
        roles: s.roles.map((r) => {
          const pos = r.waitlist.findIndex((w) => w.studentId === studentId);
          return { id: r.id, name: r.name, spotsLeft: Math.max(0, Math.min(r.capacity - r.assignments.length, shiftLeft)), waitlistPosition: pos >= 0 ? pos + 1 : null, waitlistLength: r.waitlist.length };
        }),
      };
    });
  return NextResponse.json({ items });
}

// { shiftId, roleId, action: "take" | "waitlist" | "leave" }
export async function POST(req: NextRequest) {
  const studentId = await me();
  if (!studentId) return NextResponse.json({ error: "Students only" }, { status: 401 });
  const { shiftId, roleId, action } = await req.json().catch(() => ({}));
  if (typeof shiftId !== "string" || typeof roleId !== "string") return NextResponse.json({ error: "Missing shift" }, { status: 400 });

  const shift = await prisma.shift.findUnique({ where: { id: shiftId }, include: { roles: { select: { id: true } } } });
  if (!shift || shift.status !== "OPEN" || !shift.roles.some((r) => r.id === roleId)) return NextResponse.json({ error: "Shift not found" }, { status: 404 });

  if (action === "leave") {
    await prisma.shiftWaitlist.deleteMany({ where: { shiftId, roleId, studentId } });
    return NextResponse.json({ ok: true });
  }

  const accepted = await prisma.application.findFirst({ where: { studentId, opportunityId: shift.opportunityId, status: { in: ["ACCEPTED", "COMPLETED"] } } });
  if (!accepted) return NextResponse.json({ error: "Apply to this opportunity first. Once the organization accepts you, you can pick shifts." }, { status: 403 });
  if (shiftInstant(shift.date, shift.startTime).getTime() <= Date.now()) return NextResponse.json({ error: "This shift has already started." }, { status: 400 });
  if (await hasOverlap(studentId, shift)) return NextResponse.json({ error: "You already have a shift at that time." }, { status: 409 });

  if (action === "take") {
    if ((await openSpots(shiftId, roleId)) <= 0) return NextResponse.json({ error: "That spot was just taken. Join the waitlist instead?", full: true }, { status: 409 });
    await assign(shiftId, roleId, studentId);
    await prisma.shiftWaitlist.deleteMany({ where: { shiftId, studentId } });
    return NextResponse.json({ ok: true, state: "ASSIGNED" });
  }
  if (action === "waitlist") {
    await prisma.shiftWaitlist.upsert({ where: { shiftId_roleId_studentId: { shiftId, roleId, studentId } }, update: {}, create: { shiftId, roleId, studentId } });
    // In case a spot opened in the meantime
    const promoted = await promoteFromWaitlist(shiftId, roleId);
    return NextResponse.json({ ok: true, state: promoted.includes(studentId) ? "ASSIGNED" : "WAITLISTED" });
  }
  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
