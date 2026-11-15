import { rng } from "@/lib/ml/models";
import type { DemandEvent } from "@/lib/demand/features";

/**
 * SYNTHETIC training data, clearly labeled as such everywhere it's used.
 *
 * ServiceHeroLink doesn't have enough real history yet to train a demand model, so this
 * generates realistic past events from rules based on well-known volunteering patterns, with
 * random noise. The rules are written out below so anyone can check what the model could
 * possibly have learned. Real events replace synthetic ones as they accumulate
 * (see dataset.ts), and every prediction says which kind of data its model came from.
 *
 * Patterns built in (the "ground truth" the model has to discover):
 *   - Saturdays draw the most volunteers, then Sundays; weekdays fewer
 *   - Summer and school breaks help outdoor (environment) events and hurt school-year
 *     tutoring; Nov–Dec boosts food drives (holiday season)
 *   - Very early or late start times draw fewer people
 *   - More notice → more sign-ups (with diminishing returns)
 *   - 18+ events draw fewer of our (mostly teen) volunteers
 *   - More students nearby → more sign-ups
 *   - Each organization has a reputation that carries over between its events
 *   - Sign-ups stop when every spot is filled
 */

const CAUSE_BASE: Record<string, number> = {
  Animals: 1.25, "Food Assistance": 1.05, Environment: 1.0, Education: 0.9, Youth: 0.95, STEM: 0.85,
  Healthcare: 0.7, "Senior Assistance": 0.65, "Disability Services": 0.7, "Arts & Culture": 0.8, History: 0.7,
  "Sports & Recreation": 1.0, "Community Service": 0.9, Housing: 0.75, Veterans: 0.7, "Family Support": 0.75,
};
const CAUSES = Object.keys(CAUSE_BASE);

/** Draw from Poisson(λ) (Knuth for small λ, normal approximation for large). */
function poisson(lambda: number, r: () => number) {
  if (lambda > 30) return Math.max(0, Math.round(lambda + Math.sqrt(lambda) * gaussian(r)));
  const L = Math.exp(-lambda);
  let k = 0;
  let p = 1;
  do {
    k++;
    p *= r();
  } while (p > L);
  return k - 1;
}
function gaussian(r: () => number) {
  return Math.sqrt(-2 * Math.log(r() || 1e-9)) * Math.cos(2 * Math.PI * r());
}

/** The expected sign-ups for an event under the rules above (before noise and the capacity cap). */
export function trueRate(e: Omit<DemandEvent, "signups" | "orgPriorFill">, orgRep: number): number {
  const dow = e.date.getUTCDay();
  const month = e.date.getUTCMonth();
  const day = e.date.getUTCDate();
  const summer = month >= 5 && month <= 7;
  const winterBreak = (month === 11 && day >= 20) || (month === 0 && day <= 3);
  const holiday = (month === 10 && day >= 15) || month === 11;

  let m = CAUSE_BASE[e.cause] ?? 0.85;
  m *= [1.15, 0.8, 0.8, 0.82, 0.85, 0.95, 1.4][dow]; // Sun..Sat
  if (e.cause === "Environment") m *= summer ? 1.3 : month <= 1 || month === 11 ? 0.6 : 1;
  if (e.cause === "Education" || e.cause === "Youth") m *= summer ? 0.7 : 1.1;
  if (e.cause === "Food Assistance" && holiday) m *= 1.6;
  if (summer || winterBreak) m *= 1.1; // students have more free time
  if (e.startHour < 8) m *= 0.6;
  else if (e.startHour >= 19) m *= 0.7;
  else if (e.startHour >= 15 && dow >= 1 && dow <= 5) m *= 1.05; // after school
  m *= 1 - Math.exp(-(e.leadDays + 1) / 9); // notice
  if ((e.minAge ?? 13) >= 18) m *= 0.45;
  else if ((e.minAge ?? 13) >= 16) m *= 0.8;
  m *= 0.55 + 0.45 * Math.min(1, e.nearbyStudents / 50);
  if (e.isRemote) m *= 0.9;
  m *= orgRep;
  return Math.max(0.05, 0.95 * e.capacity * m);
}

export function syntheticEvents(n = 2400, seed = 2026, end = new Date(Date.UTC(2026, 9, 31))): DemandEvent[] {
  const r = rng(seed);
  const orgs = Array.from({ length: 40 }, (_, i) => ({
    id: `syn-org-${i}`,
    rep: Math.exp(0.35 * gaussian(r)), // reputation: some orgs consistently do better
    cause: CAUSES[Math.floor(r() * CAUSES.length)],
    nearby: Math.round(8 + r() * 80),
    remote: r() < 0.08,
  }));
  const start = end.getTime() - 730 * 86400000; // two years of history
  const events: (DemandEvent & { rep: number })[] = [];
  for (let i = 0; i < n; i++) {
    const org = orgs[Math.floor(r() * orgs.length)];
    // Weekends are scheduled more often, like real volunteering calendars
    let t = start + Math.floor(r() * 730) * 86400000;
    if (r() < 0.35) t += ((6 - new Date(t).getUTCDay() + 7) % 7) * 86400000;
    const date = new Date(Math.min(t, end.getTime()));
    const startHour = [7, 8, 9, 9, 10, 10, 13, 14, 15.5, 16, 17, 18, 19][Math.floor(r() * 13)];
    const durationHours = [1.5, 2, 2, 3, 3, 4][Math.floor(r() * 6)];
    const capacity = [3, 4, 5, 6, 8, 10, 12, 15, 20, 25][Math.floor(r() * 10)];
    const minAge = [13, 13, 14, 14, 16, 16, 18][Math.floor(r() * 7)];
    const leadDays = Math.round(Math.min(60, -Math.log(r() || 1e-9) * 12));
    const cause = r() < 0.8 ? org.cause : CAUSES[Math.floor(r() * CAUSES.length)];
    const base = { id: `syn-${i}`, orgId: org.id, date, startHour, durationHours, leadDays, capacity, cause, minAge, isRemote: org.remote, nearbyStudents: org.nearby, source: "synthetic" as const };
    // Extra randomness on top of the rules (gamma-Poisson: some events just do better)
    const lambda = trueRate(base, org.rep) * Math.exp(0.25 * gaussian(r));
    const signups = Math.min(capacity, poisson(lambda, r));
    events.push({ ...base, orgPriorFill: null, signups, rep: org.rep });
  }
  events.sort((a, b) => a.date.getTime() - b.date.getTime());
  // The org's past fill rate, using only events before this one (no peeking at the future)
  const hist = new Map<string, { filled: number; cap: number }>();
  return events.map(({ rep: _rep, ...e }) => {
    const h = hist.get(e.orgId);
    const out = { ...e, orgPriorFill: h && h.cap ? h.filled / h.cap : null };
    hist.set(e.orgId, { filled: (h?.filled ?? 0) + e.signups!, cap: (h?.cap ?? 0) + e.capacity });
    return out;
  });
}
