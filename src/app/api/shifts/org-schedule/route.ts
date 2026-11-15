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

  const { searchParams } = new URL(req.url);
  const organizationId =
    searchParams.get("organizationId") || session.user.organizationId;
  if (!organizationId) {
    return NextResponse.json({ error: "organizationId required" }, { status: 400 });
  }

  const perm = await requireOrgPermission(session.user.id, organizationId, "VIEWER");
  if (perm.error && session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const opportunityId = searchParams.get("opportunityId") || undefined;
  const status = searchParams.get("status") || undefined;

  const shifts = await prisma.shift.findMany({
    where: {
      opportunity: { organizationId },
      ...(opportunityId ? { opportunityId } : {}),
      ...(status ? { status } : { status: { not: "CANCELLED" } }),
    },
    include: {
      opportunity: { select: { id: true, title: true } },
      roles: {
        include: {
          waitlist: {
            orderBy: { createdAt: "asc" },
            include: { student: { select: { id: true, user: { select: { name: true } } } } },
          },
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
    orderBy: [{ date: "asc" }, { startTime: "asc" }],
  });

  return NextResponse.json({ items: shifts });
}
