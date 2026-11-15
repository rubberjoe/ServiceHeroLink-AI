import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function hoursBetween(start: string, end: string) {
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  const mins = eh * 60 + em - (sh * 60 + sm);
  return mins > 0 ? mins / 60 : 0;
}
const round = (n: number) => Math.round(n * 100) / 100;

// Impact numbers for the signed-in organization (completed shifts only).
export async function GET() {
  const session = await getServerSession(authOptions);
  const organizationId = session?.user?.organizationId;
  if (!organizationId) return NextResponse.json({ error: "Organizations only" }, { status: 401 });

  const [org, completed, applications, accepted] = await Promise.all([
    prisma.organization.findUnique({ where: { id: organizationId }, select: { name: true } }),
    prisma.shiftAssignment.findMany({
      where: { status: "COMPLETED", shift: { opportunity: { organizationId } } },
      include: { shift: { include: { opportunity: { select: { id: true, title: true } } } } },
    }),
    prisma.application.count({ where: { opportunity: { organizationId } } }),
    prisma.application.count({ where: { opportunity: { organizationId }, status: "ACCEPTED" } }),
  ]);

  const byOpp = new Map<string, { title: string; hours: number; shifts: number; students: Set<string> }>();
  const students = new Set<string>();
  let totalHours = 0;
  for (const a of completed) {
    const h = hoursBetween(a.shift.startTime, a.shift.endTime);
    totalHours += h;
    students.add(a.studentId);
    const o = a.shift.opportunity;
    const row = byOpp.get(o.id) || { title: o.title, hours: 0, shifts: 0, students: new Set<string>() };
    row.hours += h; row.shifts++; row.students.add(a.studentId);
    byOpp.set(o.id, row);
  }

  return NextResponse.json({
    organization: org?.name ?? "Your organization",
    totalHours: round(totalHours),
    volunteers: students.size,
    shiftsCompleted: completed.length,
    applications,
    accepted,
    opportunities: Array.from(byOpp.values())
      .map((r) => ({ title: r.title, hours: round(r.hours), shifts: r.shifts, volunteers: r.students.size }))
      .sort((a, b) => b.hours - a.hours),
  });
}
