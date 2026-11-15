import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || !session.user.organizationId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const items = await prisma.volunteerOpportunity.findMany({
    where: { organizationId: session.user.organizationId },
    select: { id: true, title: true, status: true },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ items });
}
