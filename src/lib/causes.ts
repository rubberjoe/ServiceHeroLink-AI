// Values stay in English because they are what the matching code compares; only the labels are translated.
// This is the ONE list of causes. Listings, profiles and filters all use these names, so
// counts like the skill balance score are not thrown off by two names for one thing.
export const CAUSES = [
  "Animals",
  "Arts & Culture",
  "Community Service",
  "Disability Services",
  "Education",
  "Environment",
  "Family Support",
  "Food Assistance",
  "Healthcare",
  "History",
  "Housing",
  "Senior Assistance",
  "Sports & Recreation",
  "STEM",
  "Veterans",
  "Youth",
];
export const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
export const TIMES = ["morning", "afternoon", "evening"] as const;

/** Old or duplicate names (lowercase) → the canonical cause. */
const ALIASES: Record<string, string> = {
  "food security": "Food Assistance",
  "food & hunger": "Food Assistance",
  hunger: "Food Assistance",
  arts: "Arts & Culture",
  art: "Arts & Culture",
  music: "Arts & Culture",
  sports: "Sports & Recreation",
  recreation: "Sports & Recreation",
  seniors: "Senior Assistance",
  "youth & children": "Youth",
  "youth mentoring": "Youth",
  children: "Youth",
  "health & wellness": "Healthcare",
  health: "Healthcare",
  technology: "STEM",
  library: "Education",
  "community development": "Community Service",
  "disaster relief": "Community Service",
  transportation: "Community Service",
  "poverty relief": "Family Support",
  clothing: "Family Support",
};

/** Returns the canonical cause for any known name or alias; unknown names are returned trimmed. */
export function canonicalCause(name: string): string {
  const t = name.trim();
  const exact = CAUSES.find((c) => c.toLowerCase() === t.toLowerCase());
  return exact ?? ALIASES[t.toLowerCase()] ?? t;
}

export function canonicalCauses(names: string[]): string[] {
  return Array.from(new Set(names.map(canonicalCause)));
}
