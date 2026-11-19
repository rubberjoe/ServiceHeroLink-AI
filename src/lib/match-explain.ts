import type { StudentContext, Scored } from "@/lib/recommend";
import { applyAvoid } from "@/lib/avoid";
import { getCoordsFromZip, haversineDistance } from "@/lib/matching";
import { hasEnded } from "@/lib/listing-dates";
import { GOAL_HOURS, careerSkillsFromHave, parseSkillTags } from "@/lib/skills";
import { formatMiles } from "@/lib/utils";

/**
 * Turns a listing's score into an explanation a student can check. Nothing here is a guess:
 * every number comes from the scoring in recommend.ts / matching.ts.
 *
 *   final score = fit weight × fit + growth weight × growth
 *   fit = the six weighted parts below (interests blend category match with meaning similarity)
 */

export type Check = { label: string; status: "ok" | "warn" | "fail" | "unknown"; detail: string };
export type Explanation = {
  score: number;
  formula: { fit: number; growth: number; fitWeight: number; growthWeight: number; learned: boolean };
  parts: { label: string; earned: number; weight: number; pct: number }[];
  reasons: string[];
  eligibility: Check[];
  eligible: boolean;
  skillsYouBring: string[];
  skillsYouBuild: { skill: string; evidence: string; hoursSoFar: number; goal: boolean }[];
  nextSteps: string[];
  /** Computed from the listing's tags and the student's records. Hard rules are in eligibility, not here. */
  skillGap: { requiredYouHaventListed: string[]; closes: { skill: string; hoursToGo: number }[]; notCovered: string[] };
};

type ExplainListing = {
  title: string;
  minAge?: number | null;
  maxAge?: number | null;
  startDate?: Date | null;
  endDate?: Date | null;
  daysOfWeek?: string | null;
  spotsAvailable: number;
  spotsFilled: number;
  isRemote?: boolean;
  latitude?: number | null;
  longitude?: number | null;
  zipCode?: string | null;
  requirements?: string | null;
  skillTags?: string | null;
  categories?: { category: { name: string } }[];
  requiredSkills?: { isRequired: boolean; skill: { name: string } }[];
  startTime?: string | null;
  endTime?: string | null;
  setting?: string | null;
};

const list = (raw: string | null | undefined): string[] => {
  try {
    const v = JSON.parse(raw || "[]");
    return Array.isArray(v) ? v.map(String) : [];
  } catch {
    return [];
  }
};

export function explainMatch(ctx: StudentContext, l: ExplainListing, scored: Scored): Explanation {
  const p = ctx.profile;
  const checks: Check[] = [];

  // Age is a hard rule
  if (l.minAge == null && l.maxAge == null) checks.push({ label: "Age", status: "ok", detail: "No age limit" });
  else if (p.age == null) checks.push({ label: "Age", status: "unknown", detail: `Ages ${l.minAge ?? 13}${l.maxAge ? `–${l.maxAge}` : "+"}. Add your age to your profile to check.` });
  else if (scored.outsideAge) checks.push({ label: "Age", status: "fail", detail: `For ages ${l.minAge ?? 13}${l.maxAge ? `–${l.maxAge}` : "+"}; you're ${p.age}` });
  else checks.push({ label: "Age", status: "ok", detail: `You're ${p.age}; ages ${l.minAge ?? 13}${l.maxAge ? `–${l.maxAge}` : "+"} welcome` });

  if (hasEnded(l)) checks.push({ label: "Date", status: "fail", detail: "This event has ended" });

  const left = l.spotsAvailable - l.spotsFilled;
  checks.push(left > 0 ? { label: "Spots", status: "ok", detail: `${left} open` } : { label: "Spots", status: "fail", detail: "Full right now" });

  const avoid = applyAvoid(ctx.avoid, l as Parameters<typeof applyAvoid>[1]);
  if (avoid) checks.push({ label: "Your avoid list", status: "fail", detail: avoid });

  const myDays = list(p.availableDays).map((d) => d.toLowerCase());
  const itsDays = list(l.daysOfWeek);
  if (itsDays.length && myDays.length) {
    const both = itsDays.filter((d) => myDays.includes(d.toLowerCase()));
    checks.push(
      both.length
        ? { label: "Schedule", status: "ok", detail: `You're free on ${both.join(", ")}` }
        : { label: "Schedule", status: "warn", detail: `Happens on ${itsDays.join(", ")}, which isn't in your free days` }
    );
  } else if (itsDays.length) checks.push({ label: "Schedule", status: "unknown", detail: `Happens on ${itsDays.join(", ")}. Add your free days to check.` });

  if (l.isRemote) checks.push({ label: "Distance", status: "ok", detail: "Remote, no travel" });
  else {
    const me = p.latitude && p.longitude ? { lat: p.latitude, lng: p.longitude } : getCoordsFromZip(p.zipCode);
    const it = l.latitude && l.longitude ? { lat: l.latitude, lng: l.longitude } : getCoordsFromZip(l.zipCode);
    if (me && it) {
      const d = haversineDistance(me.lat, me.lng, it.lat, it.lng);
      const range = p.travelDistance || 15;
      checks.push(
        d <= range
          ? { label: "Distance", status: "ok", detail: `${formatMiles(d, true)} (your range: ${range} mi)` }
          : { label: "Distance", status: "warn", detail: `${formatMiles(d)}, outside your ${range}-mile range` }
      );
    } else checks.push({ label: "Distance", status: "unknown", detail: "Add your ZIP code to check" });
  }
  if (l.requirements?.trim()) checks.push({ label: "Requirements", status: "warn", detail: `Read before applying: ${l.requirements.trim().slice(0, 140)}` });

  const eligible = !checks.some((c) => c.status === "fail");

  // Skills: what they already bring, and what this builds toward their goals
  const mine = list(p.skills);
  const required = (l.requiredSkills ?? []).map((s) => s.skill.name);
  const bring = required.filter((r) => mine.some((m) => m.toLowerCase().includes(r.toLowerCase()) || r.toLowerCase().includes(m.toLowerCase())));
  const tags = parseSkillTags(l.skillTags);
  const haveCareer = careerSkillsFromHave(mine);
  for (const t of tags) if (haveCareer.includes(t.skill) && !bring.includes(t.skill)) bring.push(t.skill);
  const build = tags
    .map((t) => ({ skill: t.skill, evidence: t.evidence, hoursSoFar: Math.round((ctx.skillHours[t.skill] ?? 0) * 10) / 10, goal: ctx.goalSkills.includes(t.skill) }))
    .sort((a, b) => Number(b.goal) - Number(a.goal) || a.hoursSoFar - b.hoursSoFar);

  const steps: string[] = [];
  if (!eligible) steps.push("Look at the opportunities below that fit you instead");
  else {
    if (l.requirements?.trim()) steps.push("Read the requirements");
    steps.push(left > 0 ? "Apply. The organization reviews every application." : "Save it and check back when a spot opens");
    if (build.some((b) => b.goal && b.hoursSoFar < GOAL_HOURS)) steps.push(`Log a reflection afterward to show your ${build.find((b) => b.goal)!.skill} growth`);
    steps.push("Ask ServiceHero AI to help you write your application");
  }

  const required_ = (l.requiredSkills ?? []).filter((s) => s.isRequired).map((s) => s.skill.name);
  const skillGap = {
    requiredYouHaventListed: required_.filter((r) => !bring.includes(r)).slice(0, 5),
    closes: build.filter((b) => b.goal && b.hoursSoFar < GOAL_HOURS).map((b) => ({ skill: b.skill, hoursToGo: Math.round((GOAL_HOURS - b.hoursSoFar) * 10) / 10 })),
    notCovered: ctx.goalSkills.filter((g) => !tags.some((t) => t.skill === g)),
  };
  if (skillGap.requiredYouHaventListed.length && eligible) steps.unshift(`Check you're comfortable with: ${skillGap.requiredYouHaventListed.join(", ")}`);

  return {
    skillGap,
    score: scored.score,
    formula: ctx.goalSkills.length
      ? { fit: scored.fit, growth: scored.growth, fitWeight: ctx.weights.fit, growthWeight: ctx.weights.growth, learned: !!ctx.weights.learned }
      : { fit: scored.fit, growth: scored.growth, fitWeight: 1, growthWeight: 0, learned: false },
    parts: scored.breakdown.map((b) => ({ ...b, earned: Math.round(b.earned * 10) / 10, pct: b.weight ? Math.round((b.earned / b.weight) * 100) : 0 })),
    reasons: scored.reasons,
    eligibility: checks,
    eligible,
    skillsYouBring: bring.slice(0, 5),
    skillsYouBuild: build.slice(0, 4),
    nextSteps: steps,
  };
}

/** Words a keyword search would use for this student: their causes, skills and bio words. */
export function keywordTerms(p: { interests?: string | null; skills?: string | null; bio?: string | null; preferredCategories?: string | null }): string[] {
  const stop = new Set("i im a an the and or to of in on for with my me is am at be it this that like love want volunteer volunteering help people".split(" "));
  const words = [...list(p.interests), ...list(p.preferredCategories), ...list(p.skills), ...(p.bio ?? "").split(/\W+/)]
    .flatMap((w) => w.toLowerCase().split(/[^a-z]+/))
    .filter((w) => w.length > 3 && !stop.has(w));
  return Array.from(new Set(words));
}

/**
 * True when a keyword search for this student would NOT have found the listing: none of their
 * words (or word stems) appear in its title, description or causes. A high meaning match on
 * such a listing is a "hidden gem".
 */
export function missedByKeywords(terms: string[], l: { title: string; description: string; categories?: { category: { name: string } }[] }): boolean {
  if (!terms.length) return false;
  const hay = `${l.title} ${l.description} ${(l.categories ?? []).map((c) => c.category.name).join(" ")}`.toLowerCase();
  return !terms.some((t) => hay.includes(t.slice(0, Math.max(4, t.length - 2))));
}
