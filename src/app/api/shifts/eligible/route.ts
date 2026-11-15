import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { requireOrgPermission } from "@/lib/permissions";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const opportunityId = new URL(req.url).searchParams.get("opportunityId");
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
  if (perm.error) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const apps = await prisma.application.findMany({
    where: {
      opportunityId,
      status: { in: ["ACCEPTED", "COMPLETED"] },
    },
    include: {
      student: {
        select: {
          id: true,
          user: { select: { name: true, email: true } },
        },
      },
    },
  });

  return NextResponse.json({
    items: apps.map((a) => ({
      studentId: a.student.id,
      name: a.student.user.name,
      email: a.student.user.email,
      applicationStatus: a.status,
    })),
  });
}
