import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// The bell: latest notifications for the signed-in user.
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ items: [], unread: 0 });
  const [items, unread] = await Promise.all([
    prisma.adminNotification.findMany({ where: { userId: session.user.id }, orderBy: { createdAt: "desc" }, take: 20 }),
    prisma.adminNotification.count({ where: { userId: session.user.id, read: false } }),
  ]);
  return NextResponse.json({ items, unread });
}

// Mark everything read (or one notification with { id }).
export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await req.json().catch(() => ({}));
  await prisma.adminNotification.updateMany({ where: { userId: session.user.id, read: false, ...(id ? { id } : {}) }, data: { read: true } });
  return NextResponse.json({ ok: true });
}
