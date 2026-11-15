import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// "Not for me" on Discover: hidden on every device, and it nudges ranking away from that cause.
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const studentId = session?.user?.studentProfileId;
  if (!studentId) return NextResponse.json({ error: "Students only" }, { status: 401 });
  const { opportunityId } = await req.json().catch(() => ({}));
  if (typeof opportunityId !== "string") return NextResponse.json({ error: "Missing opportunity" }, { status: 400 });
  const exists = await prisma.volunteerOpportunity.findUnique({ where: { id: opportunityId }, select: { id: true } });
  if (!exists) return NextResponse.json({ error: "Not found" }, { status: 404 });
  await prisma.opportunitySkip.upsert({
    where: { studentId_opportunityId: { studentId, opportunityId } },
    update: {},
    create: { studentId, opportunityId },
  });
  return NextResponse.json({ ok: true });
}

// Start over: show everything skipped again.
export async function DELETE() {
  const session = await getServerSession(authOptions);
  const studentId = session?.user?.studentProfileId;
  if (!studentId) return NextResponse.json({ error: "Students only" }, { status: 401 });
  const { count } = await prisma.opportunitySkip.deleteMany({ where: { studentId } });
  return NextResponse.json({ cleared: count });
}
