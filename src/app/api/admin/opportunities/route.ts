import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, writeAuditLog, sanitizeText } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin();
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") || "";
  const status = searchParams.get("status") || "";
  const page = Math.max(1, parseInt(searchParams.get("page") || "1"));
  const take = 25;

  const where: Record<string, unknown> = {};
  if (status) where.status = status;
  if (q) {
    where.OR = [
      { title: { contains: q } },
      { city: { contains: q } },
    ];
  }

  const [items, total] = await Promise.all([
    prisma.volunteerOpportunity.findMany({
      where,
      include: {
        organization: {
          select: { id: true, name: true, slug: true, verificationStatus: true },
        },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * take,
      take,
    }),
    prisma.volunteerOpportunity.count({ where }),
  ]);

  return NextResponse.json({ items, total, page, pages: Math.ceil(total / take) });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdmin();
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status || 403 });
  }

  const { opportunityId, status } = await req.json();
  if (!opportunityId || !status) {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 });
  }
  const allowed = ["OPEN", "CLOSED", "DRAFT", "ARCHIVED", "REMOVED", "PENDING_REVIEW"];
  if (!allowed.includes(status)) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  const opp = await prisma.volunteerOpportunity.update({
    where: { id: opportunityId },
    data: { status },
  });

  await writeAuditLog({
    actorId: auth.user.id,
    action: "OPPORTUNITY_STATUS",
    targetType: "OPPORTUNITY",
    targetId: opportunityId,
    metadata: { status },
  });

  return NextResponse.json({ id: opp.id, status: opp.status });
}
