import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { cleanPlanInput } from "@/lib/personal-plans";

export const dynamic = "force-dynamic";

// The student's own plans (opportunities they found themselves). Private to that student.
export async function GET() {
  const session = await getServerSession(authOptions);
  const studentId = session?.user?.studentProfileId;
  if (!studentId) return NextResponse.json({ error: "Students only" }, { status: 401 });
  const items = await prisma.personalPlan.findMany({
    where: { studentId },
    orderBy: [{ date: { sort: "asc", nulls: "last" } }, { createdAt: "desc" }],
  });
  return NextResponse.json({ items });
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  const studentId = session?.user?.studentProfileId;
  if (!studentId) return NextResponse.json({ error: "Students only" }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const cleaned = cleanPlanInput(b);
  if ("error" in cleaned) return NextResponse.json(cleaned, { status: 400 });
  // A few dozen is plenty; stops a runaway script from filling the table
  if ((await prisma.personalPlan.count({ where: { studentId } })) >= 200) {
    return NextResponse.json({ error: "You have a lot of saved plans. Delete some old ones first." }, { status: 400 });
  }
  const { categories: _ignored, ...data } = cleaned.plan;
  const plan = await prisma.personalPlan.create({
    data: { ...data, studentId, source: b.source === "flyer" ? "flyer" : "manual" },
  });
  return NextResponse.json(plan, { status: 201 });
}
