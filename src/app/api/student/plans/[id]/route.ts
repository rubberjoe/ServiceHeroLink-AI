import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function ownPlan(id: string) {
  const session = await getServerSession(authOptions);
  const studentId = session?.user?.studentProfileId;
  if (!studentId) return { error: NextResponse.json({ error: "Students only" }, { status: 401 }) };
  const plan = await prisma.personalPlan.findFirst({ where: { id, studentId } });
  if (!plan) return { error: NextResponse.json({ error: "Not found" }, { status: 404 }) };
  return { plan };
}

// Mark a plan done (with the hours the student says they did), cancelled, or planned again.
export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const r = await ownPlan(params.id);
  if (r.error) return r.error;
  const b = await req.json().catch(() => ({}));
  if (!["PLANNED", "DONE", "CANCELLED"].includes(b.status)) return NextResponse.json({ error: "Unknown status" }, { status: 400 });
  let hours: number | null = null;
  if (b.status === "DONE" && b.hours != null && b.hours !== "") {
    hours = Number(b.hours);
    if (!Number.isFinite(hours) || hours <= 0 || hours > 24) return NextResponse.json({ error: "Hours should be between 0 and 24." }, { status: 400 });
    hours = Math.round(hours * 4) / 4;
  }
  const plan = await prisma.personalPlan.update({ where: { id: r.plan.id }, data: { status: b.status, hours } });
  return NextResponse.json(plan);
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const r = await ownPlan(params.id);
  if (r.error) return r.error;
  await prisma.personalPlan.delete({ where: { id: r.plan.id } });
  return NextResponse.json({ ok: true });
}
