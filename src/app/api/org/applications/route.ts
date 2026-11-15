import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  const organizationId = session?.user?.organizationId;
  if (!organizationId) return NextResponse.json({ error: "Organizations only" }, { status: 401 });
  const rows = await prisma.application.findMany({
    where: { status: "SUBMITTED", opportunity: { organizationId } },
    include: { opportunity: { select: { title: true } }, student: { select: { age: true, user: { select: { name: true } } } } },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  return NextResponse.json({
    items: rows.map((a) => ({ id: a.id, name: a.student.user.name, age: a.student.age, opportunity: a.opportunity.title, matchScore: a.matchScore })),
  });
}
