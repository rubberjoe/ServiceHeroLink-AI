import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { shiftHours } from "@/lib/shifts";
import { round2 } from "@/lib/impact";
import { DEMO_DOMAIN, isDemoEmail } from "@/lib/demo";

export const dynamic = "force-dynamic";

// "Wheaton North HS" and "wheaton north hs " are the same school
const schoolKey = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const shortName = (name: string) => {
  const [first, ...rest] = name.trim().split(/\s+/);
  const last = rest.pop();
  return last ? `${first} ${last[0].toUpperCase()}.` : first;
};

function range(period: string) {
  const now = new Date();
  const y = now.getUTCFullYear();
  if (period === "year") return { from: new Date(Date.UTC(now.getUTCMonth() >= 7 ? y : y - 1, 7, 1)), label: "this school year" };
  if (period === "all") return { from: null, label: "all time" };
  return { from: new Date(Date.UTC(y, now.getUTCMonth(), 1)), label: now.toLocaleDateString("en-US", { month: "long", timeZone: "UTC" }) };
}

// Schools ranked by verified hours from students who opted in. ?period=month|year|all
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const period = req.nextUrl.searchParams.get("period") || "month";
  const { from, label } = range(period);

  const rows = await prisma.shiftAssignment.findMany({
    where: {
      status: "COMPLETED",
      // The demo sandbox only appears on its own demo account's board
      student: { leaderboardOptIn: true, school: { not: null }, user: { status: "ACTIVE", ...(isDemoEmail(session?.user?.email) ? {} : { email: { not: { endsWith: `@${DEMO_DOMAIN}` } } }) } },
      ...(from ? { shift: { date: { gte: from } } } : {}),
    },
    select: { studentId: true, shift: { select: { startTime: true, endTime: true } }, student: { select: { school: true, user: { select: { name: true } } } } },
  });

  const schools = new Map<string, { name: string; hours: number; students: Map<string, { name: string; hours: number }> }>();
  for (const r of rows) {
    const school = r.student.school!.trim();
    const key = schoolKey(school);
    if (!key) continue;
    const s = schools.get(key) ?? { name: school, hours: 0, students: new Map() };
    const h = shiftHours(r.shift.startTime, r.shift.endTime);
    s.hours += h;
    const st = s.students.get(r.studentId) ?? { name: shortName(r.student.user.name), hours: 0 };
    st.hours += h;
    s.students.set(r.studentId, st);
    schools.set(key, s);
  }

  // Where the viewer stands, if they're a student
  let mine: { school: string | null; optedIn: boolean } | null = null;
  if (session?.user?.studentProfileId) {
    const me = await prisma.studentProfile.findUnique({ where: { id: session.user.studentProfileId }, select: { school: true, leaderboardOptIn: true } });
    mine = { school: me?.school ?? null, optedIn: !!me?.leaderboardOptIn };
  }
  const myKey = mine?.school ? schoolKey(mine.school) : null;

  const ranked = Array.from(schools.entries())
    .map(([key, s]) => ({
      key,
      name: s.name,
      hours: round2(s.hours),
      volunteers: s.students.size,
      isMine: key === myKey,
      top: Array.from(s.students.values()).map((x) => ({ ...x, hours: round2(x.hours) })).sort((a, b) => b.hours - a.hours).slice(0, 5),
    }))
    .sort((a, b) => b.hours - a.hours)
    .slice(0, 25);

  return NextResponse.json({ period, label, schools: ranked, mine });
}
