import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// Create the same shift every week (1–26 weeks), each with a default "Volunteer" role.
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  const organizationId = session?.user?.organizationId;
  if (!organizationId) return NextResponse.json({ error: "Organizations only" }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const weeks = Math.min(26, Math.max(1, Number(b.weeks) || 1));
  const capacity = Math.min(200, Math.max(1, Number(b.capacity) || 5));
  const time = /^\d{2}:\d{2}$/;
  if (!b.opportunityId || !b.title || !b.startDate || !time.test(b.startTime) || !time.test(b.endTime) || b.endTime <= b.startTime) {
    return NextResponse.json({ error: "Fill in every field (end time must be after start time)." }, { status: 400 });
  }
  const opp = await prisma.volunteerOpportunity.findFirst({ where: { id: b.opportunityId, organizationId }, select: { id: true } });
  if (!opp) return NextResponse.json({ error: "Opportunity not found" }, { status: 404 });

  for (let i = 0; i < weeks; i++) {
    const date = new Date(`${b.startDate}T12:00:00`);
    date.setDate(date.getDate() + 7 * i);
    await prisma.shift.create({
      data: {
        opportunityId: opp.id, title: String(b.title).slice(0, 120), date, startTime: b.startTime, endTime: b.endTime, capacity,
        roles: { create: [{ name: "Volunteer", capacity }] },
      },
    });
  }
  return NextResponse.json({ ok: true, created: weeks });
}
