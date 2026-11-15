import { prisma } from "@/lib/prisma";
import { CountUp } from "@/components/CountUp";
import { shiftHours } from "@/lib/shifts";
import { VOLUNTEER_HOUR_VALUE } from "@/lib/utils";
import { DEMO_ORG_SLUG, DEMO_STATUS } from "@/lib/demo";
import { notEndedWhere } from "@/lib/listing-dates";

/** Live numbers from the database. Renders nothing if the database is empty or unreachable. */
export async function HeroStats() {
  let orgs = 0;
  let opps = 0;
  let hours = 0;
  try {
    const [o, p, done] = await Promise.all([
      prisma.organization.count({ where: { verificationStatus: { not: "SUSPENDED" }, slug: { not: DEMO_ORG_SLUG } } }),
      // Same rule as search and the map: ended listings don't count
      prisma.volunteerOpportunity.count({ where: { status: "OPEN", AND: [notEndedWhere()] } }),
      prisma.shiftAssignment.findMany({
        where: { status: "COMPLETED", shift: { opportunity: { status: { not: DEMO_STATUS } } } },
        select: { shift: { select: { startTime: true, endTime: true } } },
      }),
    ]);
    orgs = o;
    opps = p;
    hours = Math.round(done.reduce((n, a) => n + shiftHours(a.shift.startTime, a.shift.endTime), 0));
  } catch {
    return null;
  }
  if (orgs === 0 && opps === 0) return null;
  const value = Math.round(hours * VOLUNTEER_HOUR_VALUE);
  const items: [number, string, string?][] = [
    [orgs, "organizations"],
    [opps, "open opportunities"],
    [hours, "verified volunteer hours"],
    [value, "of service given to the community", "$"],
  ];
  return (
    <div className="fade-up border-t border-white/20 pt-6">
      <dl className="flex flex-wrap gap-x-10 gap-y-3">
        {items.filter(([n]) => n > 0).map(([n, label, prefix]) => (
          <div key={label}>
            <dt className="text-sm text-white/70">{label}</dt>
            <dd className="text-3xl font-bold tabular-nums">
              <CountUp to={n} prefix={prefix} />
            </dd>
          </div>
        ))}
      </dl>
      {value > 0 && (
        <p className="mt-3 text-xs text-white/60">
          Dollar value uses ${VOLUNTEER_HOUR_VALUE.toFixed(2)} per volunteer hour, the 2026 national estimate from Independent Sector.
        </p>
      )}
    </div>
  );
}
