import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { requireOrgPermission, sanitizeText } from "@/lib/permissions";
import { notifyStudent } from "@/lib/notify";

async function orgFor(userId: string | undefined, orgId: string | undefined) {
  if (!userId || !orgId) return null;
  const perm = await requireOrgPermission(userId, orgId, "EDITOR");
  return perm.error ? null : orgId;
}

// Completed shifts from the last 60 days, and whether each volunteer has been thanked.
export async function GET() {
  const session = await getServerSession(authOptions);
  const orgId = await orgFor(session?.user?.id, session?.user?.organizationId);
  if (!orgId) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const rows = await prisma.shiftAssignment.findMany({
    where: { status: "COMPLETED", shift: { date: { gte: new Date(Date.now() - 60 * 86400000) }, opportunity: { organizationId: orgId } } },
    include: {
      student: { select: { user: { select: { name: true } } } },
      shift: { select: { title: true, date: true, opportunity: { select: { title: true } } } },
      thankYou: { select: { message: true, createdAt: true } },
      rating: { select: { positive: true } },
    },
    orderBy: { shift: { date: "desc" } },
  });
  return NextResponse.json({
    items: rows.map((r) => ({
      id: r.id,
      volunteer: r.student.user.name,
      shift: r.shift.title,
      opportunity: r.shift.opportunity.title,
      date: r.shift.date,
      thanked: r.thankYou,
      rating: r.rating ? (r.rating.positive ? "up" : "down") : null,
    })),
  });
}

// Send a thank-you to one or more completed assignments: { assignmentIds: string[], message }.
// {first} in the message becomes each volunteer's first name.
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const orgId = await orgFor(session?.user?.id, session?.user?.organizationId);
  if (!orgId) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const b = await req.json().catch(() => ({}));
  // Either one message for everyone ({ assignmentIds, message }) or one reviewed note per
  // volunteer ({ notes: [{ assignmentId, message }] }, from the AI drafts after editing).
  const perPerson = new Map<string, string>();
  if (Array.isArray(b.notes)) {
    for (const n of b.notes.slice(0, 200)) {
      const text = typeof n?.assignmentId === "string" ? sanitizeText(n.message, 500) : "";
      if (text) perPerson.set(n.assignmentId, text);
    }
  }
  const ids: string[] = perPerson.size
    ? Array.from(perPerson.keys())
    : Array.isArray(b.assignmentIds) ? b.assignmentIds.filter((x: unknown) => typeof x === "string").slice(0, 200) : [];
  const message = sanitizeText(b.message, 500);
  if (!ids.length || (!message && !perPerson.size)) return NextResponse.json({ error: "Pick volunteers and write a message." }, { status: 400 });

  const rows = await prisma.shiftAssignment.findMany({
    where: { id: { in: ids }, status: "COMPLETED", thankYou: null, shift: { opportunity: { organizationId: orgId } } },
    include: { student: { select: { user: { select: { name: true } } } } },
  });
  const org = await prisma.organization.findUnique({ where: { id: orgId }, select: { name: true } });
  for (const r of rows) {
    const text = (perPerson.get(r.id) ?? message).replace(/\{first\}/g, r.student.user.name.split(" ")[0]);
    await prisma.thankYouNote.create({ data: { assignmentId: r.id, studentId: r.studentId, organizationId: orgId, message: text } });
    await notifyStudent(r.studentId, { title: `💌 A thank-you from ${org?.name ?? "your organization"}`, body: text, link: "/service" }).catch(() => {});
  }
  return NextResponse.json({ sent: rows.length });
}
