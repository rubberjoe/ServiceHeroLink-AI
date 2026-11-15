import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || !session.user.studentProfileId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const items = await prisma.shiftAssignment.findMany({
    where: {
      studentId: session.user.studentProfileId,
      status: { not: "CANCELLED" },
    },
    include: {
      role: true,
      rating: { select: { positive: true, tags: true } },
      thankYou: { select: { message: true, createdAt: true } },
      shift: {
        include: {
          opportunity: {
            select: {
              id: true,
              title: true,
              organization: {
                select: { id: true, name: true, slug: true },
              },
            },
          },
        },
      },
    },
    orderBy: { shift: { date: "asc" } },
  });

  return NextResponse.json({ items });
}
