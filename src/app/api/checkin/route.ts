import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// Scan once to check in, scan again to check out (check-out completes the shift and counts the hours).
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  const studentId = session?.user?.studentProfileId;
  if (!studentId) return NextResponse.json({ error: "Sign in as a student to check in." }, { status: 401 });
  const { shiftId } = await req.json().catch(() => ({}));
  if (!shiftId) return NextResponse.json({ error: "Missing shift" }, { status: 400 });

  const a = await prisma.shiftAssignment.findFirst({
    where: { shiftId, studentId, status: { in: ["ASSIGNED", "CONFIRMED", "CHECKED_IN"] } },
    include: { shift: { include: { opportunity: { select: { title: true } } } } },
  });
  if (!a) return NextResponse.json({ error: "You are not signed up for this shift." }, { status: 404 });

  const next = a.status === "CHECKED_IN" ? "COMPLETED" : "CHECKED_IN";
  await prisma.shiftAssignment.update({ where: { id: a.id }, data: { status: next } });
  return NextResponse.json({ state: next, title: a.shift.opportunity.title, shift: a.shift.title });
}
