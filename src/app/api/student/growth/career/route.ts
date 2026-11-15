import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { loadStudentContext } from "@/lib/recommend";
import { planCareer } from "@/lib/career";

// Career path planner (feature 6): goal → 3 skills → real listings → checked 3-step plan.
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  const studentId = session?.user?.studentProfileId;
  if (!studentId) return NextResponse.json({ error: "Students only" }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const goal = typeof b.goal === "string" ? b.goal.trim().slice(0, 200) : "";
  if (goal.length < 3) return NextResponse.json({ error: "Tell us a career you're curious about." }, { status: 400 });

  const ctx = await loadStudentContext(studentId);
  if (!ctx) return NextResponse.json({ error: "Profile not found" }, { status: 404 });
  const plan = await planCareer(goal, ctx);
  await prisma.studentProfile.update({ where: { id: studentId }, data: { careerGoal: goal } });
  return NextResponse.json(plan);
}
