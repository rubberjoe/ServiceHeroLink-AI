import { prisma } from "@/lib/prisma";
import { haversineDistance } from "@/lib/matching";
import { shiftHours, timeToMinutes } from "@/lib/shifts";
import { todayUtc } from "@/lib/listing-dates";
import { DEMO_STATUS } from "@/lib/demo-shared";
import type { DemandEvent } from "@/lib/demand/features";

/**
 * Real events from the database, for training (past) and predicting (upcoming):
 *   - shifts: capacity = the shift's role spots, sign-ups = volunteers assigned (not cancelled)
 *   - one-time listings with a date and no shifts: capacity = spots, sign-ups = applications
 * Demo-sandbox events are never used.
 */

const DAY = 86400000;
const NEARBY_MILES = 10;

type Coords = { lat: number; lng: number };
function nearbyCount(at: Coords | null, students: Coords[]) {
  if (!at) return 0;
  return students.filter((s) => haversineDistance(at.lat, at.lng, s.lat, s.lng) <= NEARBY_MILES).length;
}
const hourOf = (t: string | null | undefined) => (t && /^\d\d:\d\d$/.test(t) ? timeToMinutes(t) / 60 : 10);

export async function realEvents(opts: { organizationId?: string; includeDemo?: boolean } = {}): Promise<{ past: DemandEvent[]; upcoming: DemandEvent[] }> {
  const today = todayUtc();
  const orgFilter = opts.organizationId ? { organizationId: opts.organizationId } : {};
  const [students, shifts, listings] = await Promise.all([
    prisma.studentProfile.findMany({ where: { latitude: { not: null }, longitude: { not: null } }, select: { latitude: true, longitude: true } }),
    prisma.shift.findMany({
      // Demo events only when asked (the demo org's own forecasts); never for training
      where: { status: { not: "CANCELLED" }, opportunity: { ...(opts.includeDemo ? {} : { status: { not: DEMO_STATUS } }), ...orgFilter } },
      include: {
        roles: { select: { capacity: true } },
        assignments: { where: { status: { not: "CANCELLED" } }, select: { id: true } },
        opportunity: { select: { id: true, title: true, organizationId: true, minAge: true, isRemote: true, latitude: true, longitude: true, categories: { select: { category: { select: { name: true } } }, take: 1 } } },
      },
    }),
    prisma.volunteerOpportunity.findMany({
      where: { status: { notIn: opts.includeDemo ? ["DRAFT", "REMOVED"] : [DEMO_STATUS, "DRAFT", "REMOVED"] }, startDate: { not: null }, shifts: { none: {} }, ...orgFilter },
      include: { _count: { select: { applications: true } }, categories: { select: { category: { select: { name: true } } }, take: 1 } },
    }),
  ]);
  const studentCoords = students.map((s) => ({ lat: s.latitude!, lng: s.longitude! }));

  const events: DemandEvent[] = [
    ...shifts.map((s) => {
      const o = s.opportunity;
      const capacity = s.roles.reduce((n, r) => n + r.capacity, 0);
      return {
        id: `shift-${s.id}`,
        title: `${o.title} · ${s.title}`,
        listingId: o.id,
        orgId: o.organizationId,
        date: s.date,
        startHour: hourOf(s.startTime),
        durationHours: shiftHours(s.startTime, s.endTime) || 2,
        leadDays: Math.max(0, Math.round((s.date.getTime() - s.createdAt.getTime()) / DAY)),
        capacity,
        cause: o.categories[0]?.category.name ?? "Community Service",
        minAge: o.minAge,
        isRemote: o.isRemote,
        orgPriorFill: null,
        nearbyStudents: nearbyCount(o.latitude && o.longitude ? { lat: o.latitude, lng: o.longitude } : null, studentCoords),
        signups: s.assignments.length,
        source: "real" as const,
      };
    }),
    ...listings.map((l) => ({
      id: `listing-${l.id}`,
      title: l.title,
      listingId: l.id,
      orgId: l.organizationId,
      date: l.startDate!,
      startHour: hourOf(l.startTime),
      durationHours: l.startTime && l.endTime ? shiftHours(l.startTime, l.endTime) || 2 : 2,
      leadDays: Math.max(0, Math.round((l.startDate!.getTime() - l.createdAt.getTime()) / DAY)),
      capacity: l.spotsAvailable,
      cause: l.categories[0]?.category.name ?? "Community Service",
      minAge: l.minAge,
      isRemote: l.isRemote,
      orgPriorFill: null,
      nearbyStudents: nearbyCount(l.latitude && l.longitude ? { lat: l.latitude, lng: l.longitude } : null, studentCoords),
      signups: l._count.applications,
      source: "real" as const,
    })),
  ].filter((e) => e.capacity > 0);

  events.sort((a, b) => a.date.getTime() - b.date.getTime());
  // Each org's fill rate on its own earlier events (past only)
  const hist = new Map<string, { filled: number; cap: number }>();
  const withHistory = events.map((e) => {
    const h = hist.get(e.orgId);
    const out = { ...e, orgPriorFill: h && h.cap ? h.filled / h.cap : null };
    if (e.date < today) hist.set(e.orgId, { filled: (h?.filled ?? 0) + Math.min(e.capacity, e.signups ?? 0), cap: (h?.cap ?? 0) + e.capacity });
    return out;
  });
  return {
    past: withHistory.filter((e) => e.date < today),
    // Upcoming: no outcome yet (sign-ups so far are shown separately, not used as a feature)
    upcoming: withHistory.filter((e) => e.date >= today),
  };
}
