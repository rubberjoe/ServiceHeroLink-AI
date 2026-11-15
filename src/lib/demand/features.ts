import { canonicalCause } from "@/lib/causes";

/**
 * One volunteer event (a shift, or a dated one-time listing) as the demand model sees it.
 * Only facts about the event and the organization's own past events are used. Nothing about
 * individual volunteers (no ages, names, schools or any personal characteristics) is a feature.
 */
export type DemandEvent = {
  id: string;
  orgId: string;
  date: Date; // the event's day (UTC midnight)
  startHour: number; // 0-23.99
  durationHours: number;
  leadDays: number; // days between posting and the event
  capacity: number; // volunteers needed
  cause: string;
  minAge: number | null;
  isRemote: boolean;
  orgPriorFill: number | null; // the org's average fill rate on earlier events, or null if none
  nearbyStudents: number; // students within ~10 miles (an aggregate count, never who)
  signups?: number; // what happened (past events) or sign-ups so far (upcoming events; never a feature)
  title?: string;
  listingId?: string;
  source: "real" | "synthetic";
};

// Causes grouped so each group has enough examples
export const CAUSE_GROUPS = ["Animals", "Food", "Environment", "Education & Youth", "Health & Seniors", "Arts & History", "Sports", "Community"] as const;
export function causeGroup(cause: string): (typeof CAUSE_GROUPS)[number] {
  const c = canonicalCause(cause);
  if (c === "Animals") return "Animals";
  if (c === "Food Assistance") return "Food";
  if (c === "Environment") return "Environment";
  if (["Education", "Youth", "STEM"].includes(c)) return "Education & Youth";
  if (["Healthcare", "Senior Assistance", "Disability Services"].includes(c)) return "Health & Seniors";
  if (["Arts & Culture", "History"].includes(c)) return "Arts & History";
  if (c === "Sports & Recreation") return "Sports";
  return "Community";
}

export const FEATURE_NAMES = [
  "Day of week",
  "Weekend",
  "Month (sin)",
  "Month (cos)",
  "School break",
  "Holiday season",
  "Start hour",
  "Length (hours)",
  "Days of notice (log)",
  "Spots needed (log)",
  "Minimum age",
  "Remote",
  "Org's past fill rate",
  "Org has history",
  "Students nearby (log)",
  ...CAUSE_GROUPS.map((g) => `Cause: ${g}`),
];
export const CAPACITY_FEATURE = FEATURE_NAMES.indexOf("Spots needed (log)");

export function featurize(e: DemandEvent): number[] {
  const dow = e.date.getUTCDay();
  const month = e.date.getUTCMonth(); // 0-11
  const day = e.date.getUTCDate();
  const schoolBreak = month === 5 || month === 6 || month === 7 || (month === 11 && day >= 20) || (month === 0 && day <= 3) ? 1 : 0;
  const holiday = (month === 10 && day >= 15) || month === 11 ? 1 : 0;
  const group = causeGroup(e.cause);
  return [
    dow,
    dow === 0 || dow === 6 ? 1 : 0,
    Math.sin((2 * Math.PI * month) / 12),
    Math.cos((2 * Math.PI * month) / 12),
    schoolBreak,
    holiday,
    e.startHour,
    e.durationHours,
    Math.log1p(Math.max(0, e.leadDays)),
    Math.log1p(Math.max(1, e.capacity)),
    e.minAge ?? 13,
    e.isRemote ? 1 : 0,
    e.orgPriorFill ?? 0.6,
    e.orgPriorFill == null ? 0 : 1,
    Math.log1p(Math.max(0, e.nearbyStudents)),
    ...CAUSE_GROUPS.map((g) => (g === group ? 1 : 0)),
  ];
}
