import { z } from "zod/v4";
import { prisma } from "@/lib/prisma";
import { aiEnabled, askAIWithMeta, DATA_RULE, unsupportedNumbers, untrusted } from "@/lib/ai";
import { CAUSES, canonicalCause } from "@/lib/causes";
import { shiftHours } from "@/lib/shifts";
import { notEndedWhere } from "@/lib/listing-dates";
import { DEMO_DOMAIN, DEMO_STATUS } from "@/lib/demo-shared";

/**
 * Impact intelligence: what volunteering on ServiceHeroLink adds up to, for one organization
 * or the whole platform. Every number is counted by our code from database records and
 * labeled by how sure we are:
 *   verified   - hours from shifts an organization marked completed, or hours it logged
 *   self-reported - hours students logged for their own plans (not checked by anyone)
 *   estimate   - anything modeled rather than counted (none of the headline numbers)
 * The AI only writes the summary in words, and the summary can't contain a number our code
 * didn't compute (unsupportedNumbers). Patterns are described as patterns, never as causes.
 * Demo-sandbox data is left out.
 */

const K_MIN = 5; // never show a count of students below this for a place (privacy)

export type ImpactFacts = {
  scope: "platform" | "organization";
  name: string;
  verifiedHours: number;
  verifiedVolunteers: number;
  completedShifts: number;
  selfReportedHours: number;
  organizationsActive: number;
  openOpportunities: number;
  applications: number;
  acceptedOrCompleted: number;
  completionRatePct: number | null;
  monthly: { month: string; hours: number; volunteers: number; applications: number }[];
  causes: { cause: string; verifiedHours: number; applications: number; openListings: number; interestedStudents: number; gap: "more interest than listings" | "more listings than interest" | "balanced" | "no data" }[];
  places: { city: string; openListings: number; students: string }[];
};

function monthsBack(n: number) {
  const now = new Date();
  return Array.from({ length: n }, (_, i) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (n - 1) + i, 1)).toISOString().slice(0, 7));
}
const list = (raw: string | null): string[] => {
  try {
    const v = JSON.parse(raw || "[]");
    return Array.isArray(v) ? v.map(String) : [];
  } catch {
    return [];
  }
};
const r1 = (n: number) => Math.round(n * 10) / 10;

export async function impactFacts(organizationId?: string): Promise<ImpactFacts> {
  const realOpp = { status: { not: DEMO_STATUS }, ...(organizationId ? { organizationId } : {}) };
  const realStudent = { user: { NOT: { email: { endsWith: `@${DEMO_DOMAIN}` } } } };
  const since = new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth() - 11, 1));
  const [done, logged, plans, apps, open, students, org] = await Promise.all([
    prisma.shiftAssignment.findMany({
      where: { status: "COMPLETED", student: realStudent, shift: { opportunity: realOpp } },
      select: { studentId: true, shift: { select: { date: true, startTime: true, endTime: true, opportunity: { select: { organizationId: true, categories: { select: { category: { select: { name: true } } } } } } } } },
    }),
    prisma.volunteerHour.findMany({
      where: { verified: true, student: realStudent, opportunity: realOpp },
      select: { studentId: true, hours: true, date: true, opportunity: { select: { organizationId: true, categories: { select: { category: { select: { name: true } } } } } } },
    }),
    organizationId ? Promise.resolve([]) : prisma.personalPlan.findMany({ where: { status: "DONE", hours: { not: null }, student: realStudent }, select: { hours: true } }),
    prisma.application.findMany({
      where: { student: realStudent, opportunity: realOpp },
      select: { status: true, createdAt: true, opportunity: { select: { categories: { select: { category: { select: { name: true } } } } } } },
    }),
    prisma.volunteerOpportunity.findMany({
      where: { ...realOpp, status: "OPEN", AND: [notEndedWhere()] },
      select: { organizationId: true, city: true, categories: { select: { category: { select: { name: true } } } } },
    }),
    organizationId ? Promise.resolve([]) : prisma.studentProfile.findMany({ where: realStudent, select: { interests: true, city: true } }),
    organizationId ? prisma.organization.findUnique({ where: { id: organizationId }, select: { name: true } }) : null,
  ]);

  // Verified hours: completed shifts plus hours an organization logged
  const entries = [
    ...done.map((d) => ({ studentId: d.studentId, hours: shiftHours(d.shift.startTime, d.shift.endTime), date: d.shift.date, orgId: d.shift.opportunity.organizationId, causes: d.shift.opportunity.categories.map((c) => canonicalCause(c.category.name)) })),
    ...logged.map((l) => ({ studentId: l.studentId, hours: l.hours, date: l.date, orgId: l.opportunity.organizationId, causes: l.opportunity.categories.map((c) => canonicalCause(c.category.name)) })),
  ];
  const months = monthsBack(12);
  const monthly = months.map((m) => {
    const e = entries.filter((x) => x.date >= since && x.date.toISOString().slice(0, 7) === m);
    return {
      month: new Date(`${m}-15T00:00:00Z`).toLocaleDateString("en-US", { month: "short", year: "2-digit", timeZone: "UTC" }),
      hours: r1(e.reduce((s, x) => s + x.hours, 0)),
      volunteers: new Set(e.map((x) => x.studentId)).size,
      applications: apps.filter((a) => a.createdAt.toISOString().slice(0, 7) === m).length,
    };
  });

  const causes = CAUSES.map((cause) => {
    const hours = r1(entries.filter((e) => e.causes.includes(cause)).reduce((s, e) => s + e.hours, 0));
    const applications = apps.filter((a) => a.opportunity.categories.some((c) => canonicalCause(c.category.name) === cause)).length;
    const openListings = open.filter((o) => o.categories.some((c) => canonicalCause(c.category.name) === cause)).length;
    const interestedStudents = students.filter((s) => list(s.interests).map(canonicalCause).includes(cause)).length;
    // Interest vs supply, only when both are big enough to mean something
    const gap: ImpactFacts["causes"][number]["gap"] =
      organizationId || interestedStudents + openListings < 3
        ? "no data"
        : interestedStudents >= 2 * Math.max(1, openListings)
          ? "more interest than listings"
          : openListings >= 3 * Math.max(1, interestedStudents)
            ? "more listings than interest"
            : "balanced";
    return { cause, verifiedHours: hours, applications, openListings, interestedStudents, gap };
  }).filter((c) => c.verifiedHours || c.applications || c.openListings || c.interestedStudents);

  // Places: listings by town; students only as a range, and only when there are enough to stay anonymous
  const towns = Array.from(new Set(open.map((o) => o.city).filter((c): c is string => !!c)));
  const places = towns
    .map((city) => {
      const n = students.filter((s) => s.city?.toLowerCase() === city.toLowerCase()).length;
      return { city, openListings: open.filter((o) => o.city === city).length, students: organizationId ? "–" : n >= K_MIN ? String(n) : `fewer than ${K_MIN}` };
    })
    .sort((a, b) => b.openListings - a.openListings)
    .slice(0, 12);

  const accepted = apps.filter((a) => a.status === "ACCEPTED" || a.status === "COMPLETED").length;
  const completedApps = apps.filter((a) => a.status === "COMPLETED").length;
  return {
    scope: organizationId ? "organization" : "platform",
    name: org?.name ?? "ServiceHeroLink",
    verifiedHours: r1(entries.reduce((s, e) => s + e.hours, 0)),
    verifiedVolunteers: new Set(entries.map((e) => e.studentId)).size,
    completedShifts: done.length,
    selfReportedHours: r1(plans.reduce((s, p) => s + (p.hours ?? 0), 0)),
    organizationsActive: new Set([...entries.map((e) => e.orgId), ...open.map((o) => o.organizationId)]).size,
    openOpportunities: open.length,
    applications: apps.length,
    acceptedOrCompleted: accepted,
    completionRatePct: accepted ? Math.round((completedApps / accepted) * 100) : null,
    monthly,
    causes,
    places,
  };
}

const Narrative = z.object({
  headline: z.string().describe("One sentence on the most important pattern"),
  findings: z.array(z.string()).describe("3 short findings, each using the numbers given"),
  suggestions: z.array(z.string()).describe("2-3 practical ideas to grow participation"),
});
export type ImpactNarrative = z.infer<typeof Narrative> & { source: "ai" | "rules"; rejected?: string[] };

/** The facts as numbers the AI may use (and the number guard checks against). */
function factNumbers(f: ImpactFacts): (number | string)[] {
  return [
    f.verifiedHours, f.verifiedVolunteers, f.completedShifts, f.selfReportedHours, f.organizationsActive, f.openOpportunities, f.applications, f.acceptedOrCompleted,
    f.completionRatePct ?? 0, f.causes.length, f.places.length,
    ...f.monthly.flatMap((m) => [m.hours, m.volunteers, m.applications]),
    ...f.causes.flatMap((c) => [c.verifiedHours, c.applications, c.openListings, c.interestedStudents]),
    ...f.places.flatMap((p) => [p.openListings, p.students]),
  ];
}

function rulesNarrative(f: ImpactFacts): ImpactNarrative {
  const top = [...f.causes].sort((a, b) => b.verifiedHours - a.verifiedHours || b.applications - a.applications)[0];
  const gaps = f.causes.filter((c) => c.gap === "more interest than listings");
  return {
    headline: f.verifiedHours ? `${f.verifiedHours} verified volunteer hours from ${f.verifiedVolunteers} students so far.` : `${f.applications} applications so far; verified hours appear once shifts are completed.`,
    findings: [
      top ? `${top.cause} is the most active cause (${top.verifiedHours} verified hours, ${top.applications} applications).` : "Not enough activity yet to compare causes.",
      `${f.openOpportunities} open opportunities across ${f.organizationsActive} organizations.`,
      gaps.length ? `More students are interested in ${gaps.map((g) => g.cause).slice(0, 2).join(" and ")} than there are listings.` : "Interest and listings are fairly balanced across causes.",
    ],
    suggestions: gaps.length ? [`Recruit organizations working on ${gaps[0].cause}.`] : ["Keep inviting matched students to listings that are filling slowly."],
    source: "rules",
  };
}

export async function impactNarrative(f: ImpactFacts): Promise<ImpactNarrative> {
  if (!aiEnabled()) return rulesNarrative(f);
  try {
    const { data } = await askAIWithMeta(
      Narrative,
      "You summarize volunteering data for a community report. Use only the numbers given, copied exactly; don't calculate new percentages or totals. " +
        "Describe patterns as patterns: never say one thing caused another. Don't mention individual people. Keep each sentence short. " +
        DATA_RULE,
      untrusted("impact data", JSON.stringify(f)),
      { feature: f.scope === "platform" ? "impact-platform" : "impact-org", maxTokens: 1200, cacheMs: 6 * 3600000 }
    );
    // Number guard: drop any sentence with a number our code didn't compute
    const allowed = factNumbers(f);
    const rejected: string[] = [];
    const keep = (s: string) => {
      const bad = unsupportedNumbers(s, allowed);
      if (bad.length) rejected.push(s);
      return !bad.length;
    };
    const headline = keep(data.headline) ? data.headline : rulesNarrative(f).headline;
    return { headline, findings: data.findings.filter(keep).slice(0, 3), suggestions: data.suggestions.filter(keep).slice(0, 3), source: "ai", rejected };
  } catch (err) {
    console.error("AI impact summary failed, using rules:", err);
    return rulesNarrative(f);
  }
}
