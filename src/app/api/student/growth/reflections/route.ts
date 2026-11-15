import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { extractEvidence } from "@/lib/reflections";

async function studentId() {
  const session = await getServerSession(authOptions);
  return session?.user?.studentProfileId ?? null;
}

// Save a reflection and turn it into skill evidence (feature 5).
export async function POST(req: Request) {
  const id = await studentId();
  if (!id) return NextResponse.json({ error: "Students only" }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const text = typeof b.text === "string" ? b.text.trim().slice(0, 1500) : "";
  if (text.length < 15) return NextResponse.json({ error: "Write at least a sentence or two about what you did." }, { status: 400 });

  // A reflection can only be linked to a listing the student applied to or has hours at
  let opportunityId: string | null = null;
  if (typeof b.opportunityId === "string" && b.opportunityId) {
    const [app, hours, shift] = await Promise.all([
      prisma.application.findFirst({ where: { studentId: id, opportunityId: b.opportunityId }, select: { id: true } }),
      prisma.volunteerHour.findFirst({ where: { studentId: id, opportunityId: b.opportunityId }, select: { id: true } }),
      prisma.shiftAssignment.findFirst({ where: { studentId: id, shift: { opportunityId: b.opportunityId } }, select: { id: true } }),
    ]);
    if (app || hours || shift) opportunityId = b.opportunityId;
  }

  const { evidence, source } = await extractEvidence(text);
  const r = await prisma.reflection.create({
    data: { studentId: id, opportunityId, text, evidence: JSON.stringify(evidence), source },
  });
  return NextResponse.json({ id: r.id, evidence, source });
}

export async function DELETE(req: Request) {
  const id = await studentId();
  if (!id) return NextResponse.json({ error: "Students only" }, { status: 401 });
  const reflectionId = new URL(req.url).searchParams.get("id") ?? "";
  const { count } = await prisma.reflection.deleteMany({ where: { id: reflectionId, studentId: id } });
  return count ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Not found" }, { status: 404 });
}
