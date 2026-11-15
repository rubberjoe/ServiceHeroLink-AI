import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { requireOrgPermission } from "@/lib/permissions";
import { timeToMinutes } from "@/lib/shifts";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const {
    opportunityId,
    title,
    date,
    startTime,
    endTime,
    description,
    capacity,
    roles,
  } = body;

  if (!opportunityId || !title || !date || !startTime || !endTime) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }
  if (timeToMinutes(endTime) <= timeToMinutes(startTime)) {
    return NextResponse.json(
      { error: "End time must be after start time" },
      { status: 400 }
    );
  }

  const opp = await prisma.volunteerOpportunity.findUnique({
    where: { id: opportunityId },
    select: { id: true, organizationId: true },
  });
  if (!opp) {
    return NextResponse.json({ error: "Opportunity not found" }, { status: 404 });
  }

  const perm = await requireOrgPermission(
    session.user.id,
    opp.organizationId,
    "EDITOR"
  );
  if (perm.error) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const roleList = Array.isArray(roles) ? roles : [];
  for (const r of roleList) {
    if (!r.name || !r.capacity || r.capacity < 1) {
      return NextResponse.json(
        { error: "Each role needs a name and capacity ≥ 1" },
        { status: 400 }
      );
    }
  }

  const shift = await prisma.shift.create({
    data: {
      opportunityId,
      title: String(title).trim(),
      date: new Date(date),
      startTime: String(startTime),
      endTime: String(endTime),
      description: description ? String(description) : null,
      capacity: capacity != null ? parseInt(capacity, 10) : null,
      status: "OPEN",
      roles: {
        create: roleList.map(
          (r: { name: string; description?: string; capacity: number }) => ({
            name: String(r.name).trim(),
            description: r.description ? String(r.description) : null,
            capacity: Math.max(1, parseInt(String(r.capacity), 10) || 1),
          })
        ),
      },
    },
    include: {
      roles: true,
      opportunity: { select: { id: true, title: true } },
    },
  });

  return NextResponse.json(shift, { status: 201 });
}

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const opportunityId = searchParams.get("opportunityId");
  if (!opportunityId) {
    return NextResponse.json({ error: "opportunityId required" }, { status: 400 });
  }

  const opp = await prisma.volunteerOpportunity.findUnique({
    where: { id: opportunityId },
    select: { organizationId: true },
  });
  if (!opp) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const perm = await requireOrgPermission(
    session.user.id,
    opp.organizationId,
    "VIEWER"
  );
  if (perm.error && session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const shifts = await prisma.shift.findMany({
    where: { opportunityId, status: { not: "CANCELLED" } },
    include: {
      roles: {
        include: {
          assignments: {
            where: { status: { not: "CANCELLED" } },
            include: {
              student: {
                select: {
                  id: true,
                  user: { select: { id: true, name: true, email: true } },
                },
              },
            },
          },
        },
      },
      assignments: {
        where: { status: { not: "CANCELLED" } },
      },
    },
    orderBy: [{ date: "asc" }, { startTime: "asc" }],
  });

  return NextResponse.json({ items: shifts });
}
