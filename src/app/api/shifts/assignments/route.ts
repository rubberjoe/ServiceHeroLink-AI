import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { requireOrgPermission } from "@/lib/permissions";
import { sameCalendarDay, timesOverlap } from "@/lib/shifts";
import { promoteFromWaitlist } from "@/lib/waitlist";

const ACTIVE = ["ASSIGNED", "CONFIRMED", "COMPLETED"];

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { shiftId, roleId, studentId, waitlist } = await req.json();
  if (!shiftId || !roleId || !studentId) {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 });
  }

  const shift = await prisma.shift.findUnique({
    where: { id: shiftId },
    include: {
      opportunity: { select: { id: true, organizationId: true } },
      roles: true,
      assignments: { where: { status: { in: ACTIVE } } },
    },
  });
  if (!shift || shift.status === "CANCELLED") {
    return NextResponse.json({ error: "Shift not found" }, { status: 404 });
  }

  const perm = await requireOrgPermission(
    session.user.id,
    shift.opportunity.organizationId,
    "EDITOR"
  );
  if (perm.error) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const role = shift.roles.find((r) => r.id === roleId);
  if (!role) {
    return NextResponse.json({ error: "Role not found on this shift" }, { status: 400 });
  }

  // Eligible: ACCEPTED application to this opportunity
  const app = await prisma.application.findFirst({
    where: {
      studentId,
      opportunityId: shift.opportunity.id,
      status: { in: ["ACCEPTED", "COMPLETED"] },
    },
  });
  if (!app) {
    return NextResponse.json(
      {
        error:
          "Volunteer must have an accepted application for this opportunity before assignment",
      },
      { status: 400 }
    );
  }

  // Role capacity
  const roleCount = shift.assignments.filter(
    (a) => a.roleId === roleId && a.status !== "CANCELLED"
  ).length;
  const shiftFull = shift.capacity != null && shift.assignments.filter((a) => a.status !== "CANCELLED").length >= shift.capacity;
  if (roleCount >= role.capacity || shiftFull) {
    // Full: put them in line instead. They're promoted automatically when someone cancels.
    if (waitlist) {
      const entry = await prisma.shiftWaitlist.upsert({
        where: { shiftId_roleId_studentId: { shiftId, roleId, studentId } },
        update: {},
        create: { shiftId, roleId, studentId },
      });
      return NextResponse.json({ waitlisted: true, entry }, { status: 201 });
    }
    return NextResponse.json(
      {
        error: shiftFull ? `Shift is full (${shift.capacity}/${shift.capacity})` : `Role is full (${role.capacity}/${role.capacity})`,
        full: true,
      },
      { status: 400 }
    );
  }

  // Conflict: overlapping active assignment same day
  const other = await prisma.shiftAssignment.findMany({
    where: {
      studentId,
      status: { in: ["ASSIGNED", "CONFIRMED"] },
      shift: { status: { not: "CANCELLED" } },
    },
    include: { shift: true },
  });
  for (const a of other) {
    if (
      sameCalendarDay(a.shift.date, shift.date) &&
      timesOverlap(a.shift.startTime, a.shift.endTime, shift.startTime, shift.endTime)
    ) {
      return NextResponse.json(
        {
          error:
            "This volunteer is already assigned to an overlapping shift.",
        },
        { status: 409 }
      );
    }
  }

  // Existing cancelled → reactivate; unique constraint otherwise
  const existing = await prisma.shiftAssignment.findUnique({
    where: {
      shiftId_roleId_studentId: { shiftId, roleId, studentId },
    },
  });
  if (existing && existing.status !== "CANCELLED") {
    return NextResponse.json(
      { error: "Volunteer is already assigned to this role" },
      { status: 400 }
    );
  }

  const assignment = existing
    ? await prisma.shiftAssignment.update({
        where: { id: existing.id },
        data: { status: "ASSIGNED", notes: null },
        include: {
          student: {
            select: { id: true, user: { select: { name: true, email: true } } },
          },
          role: true,
          shift: true,
        },
      })
    : await prisma.shiftAssignment.create({
        data: { shiftId, roleId, studentId, status: "ASSIGNED" },
        include: {
          student: {
            select: { id: true, user: { select: { name: true, email: true } } },
          },
          role: true,
          shift: true,
        },
      });

  return NextResponse.json(assignment, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { assignmentId, status, roleId, shiftId } = await req.json();
  if (!assignmentId) {
    return NextResponse.json({ error: "assignmentId required" }, { status: 400 });
  }

  const assignment = await prisma.shiftAssignment.findUnique({
    where: { id: assignmentId },
    include: {
      shift: {
        include: {
          opportunity: { select: { organizationId: true, id: true } },
          roles: true,
          assignments: { where: { status: { in: ACTIVE } } },
        },
      },
    },
  });
  if (!assignment) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const isVolunteer =
    session.user.studentProfileId === assignment.studentId;
  const perm = await requireOrgPermission(
    session.user.id,
    assignment.shift.opportunity.organizationId,
    "EDITOR"
  );

  // Volunteer may only confirm or cancel own assignment
  if (isVolunteer && perm.error) {
    if (status && ["CONFIRMED", "CANCELLED"].includes(status)) {
      const updated = await prisma.shiftAssignment.update({
        where: { id: assignmentId },
        data: { status },
      });
      if (status === "CANCELLED") await promoteFromWaitlist(assignment.shiftId, assignment.roleId);
      return NextResponse.json(updated);
    }
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (perm.error) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const data: Record<string, unknown> = {};
  if (status && ["ASSIGNED", "CONFIRMED", "COMPLETED", "CANCELLED"].includes(status)) {
    data.status = status;
  }

  // Reassign role (optional)
  if (roleId && roleId !== assignment.roleId) {
    const role = assignment.shift.roles.find((r) => r.id === roleId);
    if (!role) {
      return NextResponse.json({ error: "Invalid role" }, { status: 400 });
    }
    const count = assignment.shift.assignments.filter(
      (a) => a.roleId === roleId && a.id !== assignmentId
    ).length;
    if (count >= role.capacity) {
      return NextResponse.json({ error: "Target role is full" }, { status: 400 });
    }
    data.roleId = roleId;
  }

  if (shiftId && shiftId !== assignment.shiftId) {
    return NextResponse.json(
      { error: "Move to another shift by cancelling and re-assigning" },
      { status: 400 }
    );
  }

  const updated = await prisma.shiftAssignment.update({
    where: { id: assignmentId },
    data,
    include: {
      student: {
        select: { id: true, user: { select: { name: true, email: true } } },
      },
      role: true,
    },
  });
  // A cancellation or a role change frees a spot on the old role
  if (data.status === "CANCELLED" || data.roleId) await promoteFromWaitlist(assignment.shiftId, assignment.roleId);
  return NextResponse.json(updated);
}

export async function DELETE(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const assignmentId = searchParams.get("id");
  if (!assignmentId) {
    return NextResponse.json({ error: "id required" }, { status: 400 });
  }

  const assignment = await prisma.shiftAssignment.findUnique({
    where: { id: assignmentId },
    include: {
      shift: {
        include: { opportunity: { select: { organizationId: true } } },
      },
    },
  });
  if (!assignment) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const isVolunteer =
    session.user.studentProfileId === assignment.studentId;
  const perm = await requireOrgPermission(
    session.user.id,
    assignment.shift.opportunity.organizationId,
    "EDITOR"
  );
  if (perm.error && !isVolunteer) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const updated = await prisma.shiftAssignment.update({
    where: { id: assignmentId },
    data: { status: "CANCELLED" },
  });
  await promoteFromWaitlist(assignment.shiftId, assignment.roleId);
  return NextResponse.json(updated);
}
