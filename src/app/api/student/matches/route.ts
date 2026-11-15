import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { studentMatches } from "@/lib/match-service";
import { isDemoEmail } from "@/lib/demo-shared";

export const dynamic = "force-dynamic";

// The signed-in student's matches, each with its score parts, eligibility and skills.
export async function GET() {
  const session = await getServerSession(authOptions);
  const studentId = session?.user?.studentProfileId;
  if (!studentId) return NextResponse.json({ error: "Students only" }, { status: 401 });
  const res = await studentMatches(studentId, { demo: isDemoEmail(session.user.email) });
  if (!res) return NextResponse.json({ error: "Profile not found" }, { status: 404 });
  return NextResponse.json(res);
}
