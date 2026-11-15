import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { requireOrgPermission } from "@/lib/permissions";
import { timeToMinutes } from "@/lib/shifts";

async function getShiftWithOrg(id: string) {
  return prisma.shift.findUnique({
    where: { id },
    include: {
      opportunity: { select: { id: true, organizationId: true, title: true } },
      roles: true,
    },
  });
}

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const shift = await prisma.shift.findUnique({
    where: { id: params.id },
    include: {
      opportunity: {
        select: {
          id: true,
          title: true,
          organizationId: true,
          organization: { select: { id: true, name: true, slug: true } },
        },
      },
      roles: {
        include: {
          assignments: {
            where: { status: { not: "CANCELLED" } },
            include: {
              student: {
                select: {
                  id: true,
                  user: { select: { name: true, email: true } },
                },
              },
            },
          },
        },
      },
    },
  });
  if (!shift) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const perm = await requireOrgPermission(
    session.user.id,
    shift.opportunity.organizationId,
    "VIEWER"
  );
  const isAssigned =
    session.user.studentProfileId &&
    shift.roles.some((r) =>
      r.assignments.some((a) => a.studentId === session.user.studentProfileId)
    );
  if (perm.error && !isAssigned && session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return NextResponse.json(shift);
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const existing = await getShiftWithOrg(params.id);
  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const perm = await requireOrgPermission(
    session.user.id,
    existing.opportunity.organizationId,
    "EDITOR"
  );
  if (perm.error) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const data: Record<string, unknown> = {};
  if (body.title != null) data.title = String(body.title).trim();
  if (body.date != null) data.date = new Date(body.date);
  if (body.startTime != null) data.startTime = String(body.startTime);
  if (body.endTime != null) data.endTime = String(body.endTime);
  if (body.description !== undefined) data.description = body.description;
  if (body.capacity !== undefined) {
    data.capacity = body.capacity == null ? null : parseInt(body.capacity, 10);
  }
  if (body.status && ["OPEN", "CANCELLED", "COMPLETED"].includes(body.status)) {
    data.status = body.status;
  }
  if (data.startTime && data.endTime) {
    if (
      timeToMinutes(String(data.endTime)) <=
      timeToMinutes(String(data.startTime))
    ) {
      return NextResponse.json(
        { error: "End time must be after start time" },
        { status: 400 }
      );
    }
  }

  const updated = await prisma.shift.update({
    where: { id: params.id },
    data,
    include: { roles: true },
  });
  return NextResponse.json(updated);
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const existing = await getShiftWithOrg(params.id);
  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const perm = await requireOrgPermission(
    session.user.id,
    existing.opportunity.organizationId,
    "EDITOR"
  );
  if (perm.error) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  // Soft-cancel to preserve history
  const updated = await prisma.shift.update({
    where: { id: params.id },
    data: { status: "CANCELLED" },
  });
  await prisma.shiftAssignment.updateMany({
    where: { shiftId: params.id, status: { not: "CANCELLED" } },
    data: { status: "CANCELLED" },
  });
  return NextResponse.json(updated);
}
