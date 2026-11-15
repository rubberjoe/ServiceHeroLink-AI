import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { loadStudentContext, scoreListing, type StudentContext } from "@/lib/recommend";
import { getAppUrl } from "@/lib/app-url";
import { parseSquadCode, squadCode } from "@/lib/squad";
import { notEndedWhere } from "@/lib/listing-dates";

const MAX_FRIENDS = 5;
const days = (v: string | null) => {
  try { const a = JSON.parse(v || "[]"); return Array.isArray(a) ? (a as string[]).map((d) => d.toLowerCase()) : []; } catch { return []; }
};
const cap = (d: string) => d.charAt(0).toUpperCase() + d.slice(1);

// GET /api/squad?codes=a,b  →  opportunities that work for me and every friend in the list.
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const meId = session?.user?.studentProfileId;
  if (!meId) return NextResponse.json({ error: "Students only" }, { status: 401 });

  const raw = (req.nextUrl.searchParams.get("codes") || "").split(",").filter(Boolean).slice(0, MAX_FRIENDS);
  const invalid: string[] = [];
  const friendIds: string[] = [];
  for (const c of raw) {
    const id = parseSquadCode(c);
    if (!id) invalid.push(c);
    else if (id !== meId && !friendIds.includes(id)) friendIds.push(id);
  }

  const profiles = await prisma.studentProfile.findMany({
    where: { id: { in: [meId, ...friendIds] } },
    include: { user: { select: { name: true, status: true } } },
  });
  // Me first, then friends in the order they were added. Only first names are shared.
  const members = [meId, ...friendIds]
    .map((id) => profiles.find((p) => p.id === id))
    .filter((p): p is (typeof profiles)[number] => !!p && p.user.status === "ACTIVE");

  const me = { code: squadCode(meId), link: `${getAppUrl()}/squad?join=${squadCode(meId)}` };
  const memberList = members.map((m) => ({ id: m.id, firstName: m.user.name.split(" ")[0], isMe: m.id === meId }));
  if (members.length < 2) return NextResponse.json({ me, members: memberList, invalid, matches: [] });

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const ctxs = (await Promise.all(members.map((m) => loadStudentContext(m)))).filter((c): c is StudentContext => !!c);
  const opps = await prisma.volunteerOpportunity.findMany({
    where: { status: "OPEN", AND: [notEndedWhere()] },
    include: {
      organization: { select: { name: true } },
      categories: { include: { category: true } },
      requiredSkills: { include: { skill: true } },
    },
  });

  const matches = opps
    .filter((o) => {
      const end = o.endDate || o.startDate;
      return !end || new Date(end) >= today;
    })
    .filter((o) => o.spotsAvailable - o.spotsFilled >= members.length) // room for the whole squad
    .filter((o) => members.every((m) => m.age == null || ((o.minAge == null || m.age >= o.minAge) && (o.maxAge == null || m.age <= o.maxAge))))
    .map((o) => ({ o, scored: ctxs.map((c) => scoreListing(c, o)) }))
    // Anything one member asked to avoid is off the table for the whole squad
    .filter(({ scored }) => scored.every((s) => !s.hiddenBecause && !s.outsideAge))
    .map(({ o, scored }) => {
      const scores = scored.map((s) => s.score);
      const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
      // Weight the least-happy member heavily so one person isn't dragged along
      const groupScore = Math.round(0.6 * avg + 0.4 * Math.min(...scores));
      const oppDays = days(o.daysOfWeek);
      const sharedDays = oppDays.filter((d) => members.every((m) => { const md = days(m.availableDays); return md.length === 0 || md.includes(d); }));
      return {
        id: o.id,
        title: o.title,
        organization: o.organization.name,
        city: o.city,
        isRemote: o.isRemote,
        spotsLeft: o.spotsAvailable - o.spotsFilled,
        groupScore,
        sharedDays: sharedDays.map(cap),
        scores: memberList.map((m, i) => ({ firstName: m.firstName, isMe: m.isMe, score: scores[i] })),
      };
    })
    .sort((a, b) => b.groupScore - a.groupScore || b.sharedDays.length - a.sharedDays.length)
    .slice(0, 12);

  return NextResponse.json({ me, members: memberList, invalid, matches });
}
