import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, writeAuditLog, sanitizeText } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin();
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const q = searchParams.get("q") || "";
  const page = Math.max(1, parseInt(searchParams.get("page") || "1"));
  const take = 20;

  const where: Record<string, unknown> = {};
  if (status) where.verificationStatus = status;
  if (q) {
    where.OR = [
      { name: { contains: q } },
      { city: { contains: q } },
      { email: { contains: q } },
    ];
  }

  const [items, total] = await Promise.all([
    prisma.organization.findMany({
      where,
      include: {
        _count: { select: { opportunities: true, members: true } },
        user: { select: { email: true, name: true } },
        verifications: { orderBy: { createdAt: "desc" }, take: 1 },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * take,
      take,
    }),
    prisma.organization.count({ where }),
  ]);

  return NextResponse.json({
    items,
    total,
    page,
    pages: Math.ceil(total / take),
  });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdmin();
  if (auth.error || !auth.user) {
    return NextResponse.json(
      { error: auth.error || "Forbidden" },
      { status: auth.status || 403 }
    );
  }

  const body = await req.json();
  const { organizationId, action, reason, notes } = body;

  if (!organizationId || !action) {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 });
  }

  // Never trust client role — only admin session can do this
  const org = await prisma.organization.findUnique({
    where: { id: organizationId },
  });
  if (!org) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const validActions = ["APPROVE", "REJECT", "SUSPEND", "RESTORE", "REQUEST_INFO"];
  if (!validActions.includes(action)) {
    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  }

  if ((action === "REJECT" || action === "SUSPEND") && !reason) {
    return NextResponse.json({ error: "Reason required" }, { status: 400 });
  }

  let newStatus = org.verificationStatus;
  if (action === "APPROVE") newStatus = "VERIFIED";
  if (action === "REJECT") newStatus = "REJECTED";
  if (action === "SUSPEND") newStatus = "SUSPENDED";
  if (action === "RESTORE") newStatus = "PENDING";
  if (action === "REQUEST_INFO") newStatus = "PENDING";

  await prisma.organization.update({
    where: { id: organizationId },
    data: { verificationStatus: newStatus },
  });

  await prisma.organizationVerification.create({
    data: {
      organizationId,
      status: newStatus,
      rejectionReason: reason ? sanitizeText(reason, 1000) : null,
      verificationNotes: notes ? sanitizeText(notes, 2000) : null,
      reviewedBy: auth.user.id,
      reviewedAt: new Date(),
    },
  });

  await writeAuditLog({
    actorId: auth.user.id,
    action: `ORG_${action}`,
    targetType: "ORGANIZATION",
    targetId: organizationId,
    metadata: {
      reason,
      previousStatus: org.verificationStatus,
      newStatus,
    },
  });

  try {
    await prisma.adminNotification.create({
      data: {
        userId: org.userId,
        title: `Organization ${action.toLowerCase().replace("_", " ")}`,
        body: reason || `Your organization status is now ${newStatus}`,
        link: "/org-dashboard",
      },
    });
  } catch {
    /* non-fatal */
  }

  return NextResponse.json({ ok: true, verificationStatus: newStatus });
}
