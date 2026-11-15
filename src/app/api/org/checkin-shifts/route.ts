import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  const organizationId = session?.user?.organizationId;
  if (!organizationId) return NextResponse.json({ error: "Organizations only" }, { status: 401 });
  const since = new Date(Date.now() - 2 * 86400000);
  const shifts = await prisma.shift.findMany({
    where: { date: { gte: since }, status: "OPEN", opportunity: { organizationId } },
    include: { opportunity: { select: { title: true } } },
    orderBy: { date: "asc" },
    take: 30,
  });
  return NextResponse.json({
    shifts: shifts.map((s) => ({ id: s.id, title: s.title, opportunity: s.opportunity.title, date: s.date, startTime: s.startTime, endTime: s.endTime })),
  });
}
