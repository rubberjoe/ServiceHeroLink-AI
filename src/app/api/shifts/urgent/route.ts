import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { calculateMatch } from "@/lib/matching";
import { urgentShifts } from "@/lib/jobs";
import { DEMO_STATUS, isDemoEmail } from "@/lib/demo";

export const dynamic = "force-dynamic";

// "Help needed now": shifts in the next 48 hours with empty spots, best matches first.
export async function GET() {
  const session = await getServerSession(authOptions);
  const studentId = session?.user?.studentProfileId;
  const profile = studentId ? await prisma.studentProfile.findUnique({ where: { id: studentId } }) : null;
  const accepted = studentId
    ? new Set((await prisma.application.findMany({ where: { studentId, status: { in: ["ACCEPTED", "COMPLETED"] } }, select: { opportunityId: true } })).map((a) => a.opportunityId))
    : new Set<string>();
  const applied = studentId
    ? new Set((await prisma.application.findMany({ where: { studentId }, select: { opportunityId: true } })).map((a) => a.opportunityId))
    : new Set<string>();

  // Demo accounts see the demo sandbox's shifts instead of real ones
  const items = (await urgentShifts(new Date(), isDemoEmail(session?.user?.email) ? DEMO_STATUS : "OPEN"))
    .filter((s) => !studentId || !s.assignments.some((a) => a.studentId === studentId))
    .filter((s) => !profile?.age || ((s.opportunity.minAge == null || profile.age >= s.opportunity.minAge) && (s.opportunity.maxAge == null || profile.age <= s.opportunity.maxAge)))
    .map((s) => ({
      shiftId: s.id,
      title: s.title,
      date: s.date,
      startTime: s.startTime,
      endTime: s.endTime,
      startsAt: s.startsAt,
      spotsLeft: s.spotsLeft,
      openRoles: s.roles.filter((r) => r.capacity > s.assignments.filter((a) => a.roleId === r.id).length).map((r) => ({ id: r.id, name: r.name })),
      opportunity: { id: s.opportunity.id, title: s.opportunity.title, organization: s.opportunity.organization.name, city: s.opportunity.city },
      matchScore: profile ? calculateMatch(profile, s.opportunity).score : null,
      canTake: accepted.has(s.opportunity.id),
      applied: applied.has(s.opportunity.id),
    }))
    .sort((a, b) => (b.matchScore ?? 0) - (a.matchScore ?? 0))
    .slice(0, 6);
  return NextResponse.json({ items });
}
