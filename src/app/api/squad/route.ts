import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getAppUrl } from "@/lib/app-url";
import { parseSquadCode, squadCode } from "@/lib/squad";
import { squadMatches } from "@/lib/squad-match";

const MAX_FRIENDS = 5;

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

  const matches = await squadMatches(members, memberList);

  return NextResponse.json({ me, members: memberList, invalid, matches });
}
