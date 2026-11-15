import { NextRequest, NextResponse } from "next/server";
import { requireSession, requireAdmin, writeAuditLog, sanitizeText } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { isDemoEmail } from "@/lib/demo";

const reportSchema = z.object({
  type: z.enum([
    "FAKE_ORG",
    "MISLEADING",
    "INAPPROPRIATE",
    "SPAM",
    "INCORRECT",
    "SUSPICIOUS",
    "OTHER",
  ]),
  description: z.string().min(10).max(2000),
  organizationId: z.string().optional(),
  opportunityId: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const auth = await requireSession();
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  if (isDemoEmail(auth.user.email)) {
    return NextResponse.json({ error: "Reports are turned off for demo accounts." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const data = reportSchema.parse(body);

    if (!data.organizationId && !data.opportunityId) {
      return NextResponse.json(
        { error: "Must report an organization or opportunity" },
        { status: 400 }
      );
    }

    const report = await prisma.report.create({
      data: {
        reporterId: auth.user.id,
        type: data.type,
        description: sanitizeText(data.description, 2000),
        organizationId: data.organizationId || null,
        opportunityId: data.opportunityId || null,
        status: "OPEN",
      },
    });

    await writeAuditLog({
      actorId: auth.user.id,
      action: "REPORT_SUBMITTED",
      targetType: data.organizationId ? "ORGANIZATION" : "OPPORTUNITY",
      targetId: data.organizationId || data.opportunityId,
      metadata: { type: data.type },
    });

    return NextResponse.json({ id: report.id, status: report.status });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: e.errors[0].message }, { status: 400 });
    }
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const auth = await requireAdmin();
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const page = Math.max(1, parseInt(searchParams.get("page") || "1"));

  const where: Record<string, unknown> = {};
  if (status) where.status = status;

  const [items, total] = await Promise.all([
    prisma.report.findMany({
      where,
      include: {
        reporter: { select: { name: true, email: true } },
        organization: { select: { id: true, name: true, slug: true } },
        opportunity: { select: { id: true, title: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * 20,
      take: 20,
    }),
    prisma.report.count({ where }),
  ]);

  return NextResponse.json({ items, total, page });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdmin();
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { reportId, status, resolution } = await req.json();
  if (!reportId || !status) {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 });
  }

  const valid = ["OPEN", "UNDER_REVIEW", "RESOLVED", "DISMISSED"];
  if (!valid.includes(status)) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  const report = await prisma.report.update({
    where: { id: reportId },
    data: {
      status,
      resolution: resolution ? sanitizeText(resolution, 1000) : undefined,
      assignedTo: auth.user.id,
    },
  });

  await writeAuditLog({
    actorId: auth.user.id,
    action: "REPORT_UPDATED",
    targetType: "REPORT",
    targetId: reportId,
    metadata: { status, resolution },
  });

  return NextResponse.json(report);
}
