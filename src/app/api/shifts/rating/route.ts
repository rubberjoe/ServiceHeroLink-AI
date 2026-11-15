import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { RATING_TAGS } from "@/lib/ratings";

// A student rates one of their completed shifts: { assignmentId, positive, tags: string[] }. Re-rating replaces it.
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const studentId = session?.user?.studentProfileId;
  if (!studentId) return NextResponse.json({ error: "Students only" }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  if (typeof b.assignmentId !== "string" || typeof b.positive !== "boolean") return NextResponse.json({ error: "Missing fields" }, { status: 400 });

  const a = await prisma.shiftAssignment.findFirst({
    where: { id: b.assignmentId, studentId, status: "COMPLETED" },
    include: { shift: { select: { opportunity: { select: { organizationId: true } } } } },
  });
  if (!a) return NextResponse.json({ error: "You can rate a shift after it's completed." }, { status: 404 });

  const tags = JSON.stringify((Array.isArray(b.tags) ? b.tags : []).filter((t: unknown) => typeof t === "string" && RATING_TAGS[t]).slice(0, 6));
  const rating = await prisma.shiftRating.upsert({
    where: { assignmentId: a.id },
    update: { positive: b.positive, tags },
    create: { assignmentId: a.id, studentId, organizationId: a.shift.opportunity.organizationId, positive: b.positive, tags },
  });
  return NextResponse.json(rating);
}
