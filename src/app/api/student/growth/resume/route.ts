import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { loadVerifiedHours } from "@/lib/growth";
import { parseEvidence } from "@/lib/reflections";
import { draftBullets, type ResumeSource } from "@/lib/resume";

// Résumé bullet drafts (add-on C), built only from verified hours and the student's own reflections.
export async function POST() {
  const session = await getServerSession(authOptions);
  const studentId = session?.user?.studentProfileId;
  if (!studentId) return NextResponse.json({ error: "Students only" }, { status: 401 });

  const [entries, reflections] = await Promise.all([
    loadVerifiedHours(studentId),
    prisma.reflection.findMany({ where: { studentId }, select: { opportunityId: true, text: true, evidence: true } }),
  ]);
  const byOpp = new Map<string, ResumeSource>();
  for (const e of entries) {
    const s = byOpp.get(e.opportunityId) ?? {
      opportunityId: e.opportunityId,
      title: e.title,
      organization: e.organization,
      hours: 0,
      skills: e.tags.map((t) => t.skill),
      reflections: [],
    };
    s.hours += e.hours;
    byOpp.set(e.opportunityId, s);
  }
  for (const r of reflections) {
    const s = r.opportunityId ? byOpp.get(r.opportunityId) : undefined;
    if (s) s.reflections.push({ text: r.text, evidence: parseEvidence(r.evidence) });
  }
  if (!byOpp.size) return NextResponse.json({ bullets: [], source: "rules", empty: true });
  return NextResponse.json(await draftBullets(Array.from(byOpp.values())));
}
