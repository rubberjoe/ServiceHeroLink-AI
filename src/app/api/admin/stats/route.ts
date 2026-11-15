import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const auth = await requireAdmin();
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const [
    totalUsers,
    students,
    orgUsers,
    verifiedOrgs,
    pendingOrgs,
    rejectedOrgs,
    suspendedOrgs,
    activeOpps,
    draftOpps,
    openReports,
    recentUsers,
    pendingVerifications,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { role: "STUDENT" } }),
    prisma.user.count({ where: { role: "ORGANIZATION" } }),
    prisma.organization.count({ where: { verificationStatus: "VERIFIED" } }),
    prisma.organization.count({ where: { verificationStatus: "PENDING" } }),
    prisma.organization.count({ where: { verificationStatus: "REJECTED" } }),
    prisma.organization.count({ where: { verificationStatus: "SUSPENDED" } }),
    prisma.volunteerOpportunity.count({ where: { status: "OPEN" } }),
    prisma.volunteerOpportunity.count({ where: { status: "DRAFT" } }),
    prisma.report.count({ where: { status: { in: ["OPEN", "UNDER_REVIEW"] } } }),
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
      select: { id: true, name: true, email: true, role: true, createdAt: true },
    }),
    prisma.organizationVerification.findMany({
      where: { status: "PENDING" },
      orderBy: { submittedAt: "asc" },
      take: 10,
      include: {
        organization: {
          select: { id: true, name: true, slug: true, city: true },
        },
      },
    }),
  ]);

  return NextResponse.json({
    totalUsers,
    students,
    orgUsers,
    verifiedOrgs,
    pendingOrgs,
    rejectedOrgs,
    suspendedOrgs,
    activeOpps,
    draftOpps,
    openReports,
    recentUsers,
    pendingVerifications,
  });
}
