import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { requireOrgPermission, sanitizeText } from "@/lib/permissions";
import { aiEnabled, allowAiCall } from "@/lib/ai";
import { draftThanks, templateNote } from "@/lib/thanks-ai";

// Drafts a personal thank-you note for each picked volunteer. Nothing is sent here: the
// organization reviews and edits the drafts, then sends them with POST /api/org/thanks.
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const userId = session?.user?.id;
  const orgId = session?.user?.organizationId;
  if (!userId || !orgId || (await requireOrgPermission(userId, orgId, "EDITOR")).error) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const b = await req.json().catch(() => ({}));
  const ids: string[] = Array.isArray(b.assignmentIds) ? b.assignmentIds.filter((x: unknown) => typeof x === "string").slice(0, 30) : [];
  const note = sanitizeText(b.note, 300) || "";
  if (!ids.length) return NextResponse.json({ error: "Pick at least one volunteer." }, { status: 400 });

  const rows = await prisma.shiftAssignment.findMany({
    where: { id: { in: ids }, status: "COMPLETED", thankYou: null, shift: { opportunity: { organizationId: orgId } } },
    select: { id: true, role: { select: { name: true } }, shift: { select: { title: true, date: true, opportunity: { select: { title: true } } } } },
  });
  const sources = rows.map((r) => ({
    id: r.id,
    shift: r.shift.title,
    opportunity: r.shift.opportunity.title,
    role: r.role?.name ?? null,
    date: r.shift.date.toISOString().slice(0, 10),
  }));

  if (aiEnabled() && !allowAiCall(`thanks:${orgId}`, 6, 60)) {
    return NextResponse.json({ drafts: sources.map((s, i) => ({ id: s.id, message: templateNote(s, i), source: "template" })), source: "template", limited: true });
  }
  return NextResponse.json(await draftThanks(sources, note));
}
