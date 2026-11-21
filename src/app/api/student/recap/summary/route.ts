import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recapYear, yearRecap } from "@/lib/impact";
import { aiEnabled, allowAiCall } from "@/lib/ai";
import { parseEvidence, countsAsEvidence } from "@/lib/reflections";
import { summarizeYear, templateSummary, type YearFacts } from "@/lib/year-summary";

// AI-written "year in service" for the signed-in student, from numbers our code computed.
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const studentId = session?.user?.studentProfileId;
  if (!studentId) return NextResponse.json({ error: "Students only" }, { status: 401 });
  const year = recapYear(req.nextUrl.searchParams.get("year"));

  const [recap, reflections] = await Promise.all([
    yearRecap(studentId, year),
    prisma.reflection.findMany({
      where: { studentId, createdAt: { gte: new Date(Date.UTC(year, 0, 1)), lt: new Date(Date.UTC(year + 1, 0, 1)) } },
      select: { evidence: true },
    }),
  ]);
  const facts: YearFacts = {
    year,
    hours: recap.hours,
    shifts: recap.shifts,
    organizations: recap.organizations,
    topCause: recap.topCause,
    topOrg: recap.topOrg,
    topSkill: recap.topSkill,
    longestStreak: recap.longestStreak,
    busiestMonth: recap.busiestMonth,
    reflectionSkills: Array.from(new Set(reflections.flatMap((r) => parseEvidence(r.evidence).filter(countsAsEvidence).map((e) => e.skill)))).slice(0, 6),
  };
  if (aiEnabled() && !allowAiCall(`year:${studentId}`, 4, 30)) {
    return NextResponse.json({ ...templateSummary(facts), source: "template", limited: true });
  }
  return NextResponse.json(await summarizeYear(facts));
}
