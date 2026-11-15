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
  const role = searchParams.get("role") || "";
  const status = searchParams.get("status") || "";
  const page = Math.max(1, parseInt(searchParams.get("page") || "1"));
  const take = 25;

  const where: Record<string, unknown> = {};
  if (role) where.role = role;
  if (status) where.status = status;
  if (q) {
    where.OR = [
      { email: { contains: q } },
      { name: { contains: q } },
    ];
  }

  const [items, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        status: true,
        createdAt: true,
        organization: { select: { id: true, name: true, slug: true } },
        studentProfile: { select: { id: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * take,
      take,
    }),
    prisma.user.count({ where }),
  ]);

  return NextResponse.json({ items, total, page, pages: Math.ceil(total / take) });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdmin();
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status || 403 });
  }

  const body = await req.json();
  const { userId, status, role } = body;
  if (!userId) {
    return NextResponse.json({ error: "userId required" }, { status: 400 });
  }

  // Prevent demoting/locking yourself out of admin carelessly via role strip
  if (userId === auth.user.id && role && role !== "ADMIN") {
    return NextResponse.json(
      { error: "Cannot remove your own admin role" },
      { status: 400 }
    );
  }

  const data: Record<string, string> = {};
  if (status && ["ACTIVE", "SUSPENDED", "DEACTIVATED"].includes(status)) {
    data.status = status;
  }
  // Only allow ADMIN role assignment from existing admin; never from client free-text
  if (role && ["STUDENT", "ORGANIZATION", "ADMIN"].includes(role)) {
    data.role = role;
  }
  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "No valid updates" }, { status: 400 });
  }

  const user = await prisma.user.update({
    where: { id: userId },
    data,
    select: { id: true, email: true, role: true, status: true },
  });

  await writeAuditLog({
    actorId: auth.user.id,
    action: "USER_UPDATED",
    targetType: "USER",
    targetId: userId,
    metadata: data,
  });

  return NextResponse.json(user);
}
