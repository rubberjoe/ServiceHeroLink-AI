import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recapYear, yearRecap } from "@/lib/impact";

// "Your year in service" numbers for the signed-in student.
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const studentId = session?.user?.studentProfileId;
  if (!studentId) return NextResponse.json({ error: "Students only" }, { status: 401 });
  const year = recapYear(req.nextUrl.searchParams.get("year"));
  const [recap, me] = await Promise.all([
    yearRecap(studentId, year),
    prisma.studentProfile.findUnique({ where: { id: studentId }, select: { user: { select: { name: true } } } }),
  ]);
  return NextResponse.json({ ...recap, firstName: me?.user.name.split(" ")[0] ?? "" });
}
