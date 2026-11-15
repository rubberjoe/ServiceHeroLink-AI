import { prisma } from "@/lib/prisma";
import { realEvents } from "@/lib/demand/dataset";
import { getDemandModel, ensureDemandModel, predictEvent, type Prediction } from "@/lib/demand";
import type { DemandEvent } from "@/lib/demand/features";
import type { DemandReport } from "@/lib/demand/train";
import { haversineDistance } from "@/lib/matching";
import { todayUtc } from "@/lib/listing-dates";
import { stripDemoMarker } from "@/lib/utils";
import { DEMO_STATUS } from "@/lib/demo-shared";

/**
 * What an organization sees on its AI Insights page: a demand forecast for each upcoming
 * event, understaffing warnings, when to start recruiting, and trends. Forecasts come from
 * the demand model (src/lib/demand); trends are plain counts from the database.
 */

export type EventForecast = {
  id: string;
  listingId: string | null;
  title: string;
  date: string;
  kind: "shift" | "one-time" | "weekly";
  signedUpSoFar: number | null;
  prediction: Prediction;
  recruitBy: string; // YYYY-MM-DD
};

const DAY = 86400000;
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** Weekly listings (no date, no shifts): their next occurrence, as an event to forecast. */
async function nextWeeklyEvents(organizationId: string, includeDemo: boolean): Promise<DemandEvent[]> {
  const today = todayUtc();
  const [listings, students, past] = await Promise.all([
    prisma.volunteerOpportunity.findMany({
      where: { organizationId, status: { in: includeDemo ? ["OPEN", DEMO_STATUS] : ["OPEN"] }, startDate: null, shifts: { none: { date: { gte: today } } } },
      include: { categories: { select: { category: { select: { name: true } } }, take: 1 } },
    }),
    prisma.studentProfile.findMany({ where: { latitude: { not: null } }, select: { latitude: true, longitude: true } }),
    realEvents({ organizationId, includeDemo }).then((r) => r.past),
  ]);
  const filled = past.reduce((n, e) => n + Math.min(e.capacity, e.signups ?? 0), 0);
  const cap = past.reduce((n, e) => n + e.capacity, 0);
  return listings.flatMap((l) => {
    let days: string[] = [];
    try {
      days = JSON.parse(l.daysOfWeek || "[]");
    } catch {}
    if (!days.length) return [];
    let next = today;
    for (let i = 0; i < 7; i++) {
      const d = new Date(today.getTime() + i * DAY);
      if (days.includes(DAY_NAMES[d.getUTCDay()])) {
        next = d;
        break;
      }
    }
    const [h, m] = (l.startTime ?? "10:00").split(":").map(Number);
    const [eh, em] = (l.endTime ?? "").split(":").map(Number);
    const at = l.latitude && l.longitude ? { lat: l.latitude, lng: l.longitude } : null;
    return [
      {
        id: `weekly-${l.id}`,
        listingId: l.id,
        title: l.title,
        orgId: organizationId,
        date: next,
        startHour: (h || 10) + (m || 0) / 60,
        durationHours: Number.isFinite(eh) ? Math.max(1, eh + (em || 0) / 60 - ((h || 10) + (m || 0) / 60)) : 2,
        // Posted weeks ago and running every week: treat as two weeks' notice
        leadDays: Math.min(30, Math.max(7, Math.round((next.getTime() - l.createdAt.getTime()) / DAY))),
        capacity: Math.max(1, l.spotsAvailable - l.spotsFilled),
        cause: l.categories[0]?.category.name ?? "Community Service",
        minAge: l.minAge,
        isRemote: l.isRemote,
        orgPriorFill: cap ? filled / cap : null,
        nearbyStudents: at ? students.filter((s) => haversineDistance(at.lat, at.lng, s.latitude!, s.longitude!) <= 10).length : 0,
        source: "real" as const,
      },
    ];
  });
}

export async function orgForecasts(organizationId: string): Promise<{ events: EventForecast[]; report: DemandReport | null }> {
  const org = await prisma.organization.findUnique({ where: { id: organizationId }, select: { opportunities: { where: { status: DEMO_STATUS }, select: { id: true }, take: 1 } } });
  const includeDemo = !!org?.opportunities.length;
  const model = (await getDemandModel()) ?? (await ensureDemandModel().then(getDemandModel));
  if (!model) return { events: [], report: null };
  const [{ upcoming }, weekly] = await Promise.all([realEvents({ organizationId, includeDemo }), nextWeeklyEvents(organizationId, includeDemo)]);
  const events = [...upcoming, ...weekly]
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .slice(0, 30)
    .map((e) => {
      const prediction = predictEvent(model, e);
      const recruitBy = new Date(Math.max(Date.now(), e.date.getTime() - prediction.recommendedNoticeDays * DAY)).toISOString().slice(0, 10);
      return {
        id: e.id,
        listingId: e.listingId ?? null,
        title: stripDemoMarker(e.title) ?? e.title ?? "Event",
        date: e.date.toISOString().slice(0, 10),
        kind: e.id.startsWith("shift-") ? ("shift" as const) : e.id.startsWith("weekly-") ? ("weekly" as const) : ("one-time" as const),
        signedUpSoFar: e.id.startsWith("weekly-") ? null : e.signups ?? 0,
        prediction,
        recruitBy,
      };
    });
  return { events, report: model.report };
}

/** Last 12 months of activity, by month. All verified counts from the database. */
export async function orgTrends(organizationId: string) {
  const since = new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth() - 11, 1));
  const [apps, signups, done] = await Promise.all([
    prisma.application.findMany({ where: { opportunity: { organizationId }, createdAt: { gte: since } }, select: { createdAt: true } }),
    prisma.shiftAssignment.findMany({ where: { shift: { opportunity: { organizationId } }, assignedAt: { gte: since } }, select: { assignedAt: true } }),
    prisma.shiftAssignment.findMany({ where: { status: "COMPLETED", shift: { opportunity: { organizationId }, date: { gte: since } } }, select: { shift: { select: { date: true, startTime: true, endTime: true } } } }),
  ]);
  const months = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(Date.UTC(since.getUTCFullYear(), since.getUTCMonth() + i, 1));
    return { key: d.toISOString().slice(0, 7), label: d.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" }), applications: 0, signups: 0, hours: 0 };
  });
  const at = (d: Date) => months.find((m) => m.key === d.toISOString().slice(0, 7));
  for (const a of apps) at(a.createdAt) && at(a.createdAt)!.applications++;
  for (const s of signups) at(s.assignedAt) && at(s.assignedAt)!.signups++;
  for (const c of done) {
    const m = at(c.shift.date);
    if (!m) continue;
    const [sh, sm] = c.shift.startTime.split(":").map(Number);
    const [eh, em] = c.shift.endTime.split(":").map(Number);
    m.hours += Math.max(0, (eh * 60 + em - sh * 60 - sm) / 60);
  }
  return months.map((m) => ({ ...m, hours: Math.round(m.hours * 10) / 10 }));
}
