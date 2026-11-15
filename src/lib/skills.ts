/**
 * The 8 career-readiness competencies from NACE (National Association of Colleges and
 * Employers), https://www.naceweb.org/career-readiness/competencies/career-readiness-defined/
 * Every "skill a listing builds" and every "skill I want to build" comes from this list.
 */
export const CAREER_SKILLS = [
  "Career & self-development",
  "Communication",
  "Critical thinking",
  "Equity & inclusion",
  "Leadership",
  "Professionalism",
  "Teamwork",
  "Technology",
] as const;

export type CareerSkill = (typeof CAREER_SKILLS)[number];

/** Verified hours in a goal skill at which we call that goal "reached". */
export const GOAL_HOURS = 10;

export const SKILL_BLURBS: Record<CareerSkill, string> = {
  "Career & self-development": "Learning about yourself, setting goals, and growing on purpose",
  Communication: "Talking, listening, and writing clearly with all kinds of people",
  "Critical thinking": "Spotting problems, weighing options, and making good calls",
  "Equity & inclusion": "Working respectfully with people of every background and ability",
  Leadership: "Guiding, teaching, or organizing others toward a goal",
  Professionalism: "Being on time, dependable, and responsible",
  Teamwork: "Working well with others to get the job done",
  Technology: "Using computers, apps, and tools to get work done",
};

/** Short labels for tight spaces like the radar chart. */
export const SKILL_SHORT: Record<CareerSkill, string> = {
  "Career & self-development": "Self-dev.",
  Communication: "Communication",
  "Critical thinking": "Critical thinking",
  "Equity & inclusion": "Inclusion",
  Leadership: "Leadership",
  Professionalism: "Professionalism",
  Teamwork: "Teamwork",
  Technology: "Technology",
};

export function isCareerSkill(s: unknown): s is CareerSkill {
  return typeof s === "string" && (CAREER_SKILLS as readonly string[]).includes(s);
}

/** Case-insensitive lookup that returns the exact list spelling, or null. */
export function toCareerSkill(s: unknown): CareerSkill | null {
  if (typeof s !== "string") return null;
  const t = s.trim().toLowerCase();
  return CAREER_SKILLS.find((k) => k.toLowerCase() === t) ?? null;
}

/** A student may pick 2-3 skills to build; we keep at most 3, all from the list, no repeats. */
export function cleanGoalSkills(v: unknown): CareerSkill[] {
  const arr = Array.isArray(v) ? v : [];
  return Array.from(new Set(arr.map(toCareerSkill).filter((s): s is CareerSkill => !!s))).slice(0, 3);
}

/** level: 1 = a little, 2 = some, 3 = a lot */
export type SkillTag = { skill: CareerSkill; level: 1 | 2 | 3; evidence: string; confidence: number };

export function parseSkillTags(raw: string | null | undefined): SkillTag[] {
  if (!raw) return [];
  try {
    const v = JSON.parse(raw);
    if (!Array.isArray(v)) return [];
    return v
      .filter((t) => isCareerSkill(t?.skill) && [1, 2, 3].includes(t?.level))
      .map((t) => ({ skill: t.skill, level: t.level, evidence: String(t.evidence ?? ""), confidence: Number(t.confidence ?? 0) }));
  } catch {
    return [];
  }
}

/**
 * Skills students say they already have (profile chips) mapped to the career skills they
 * show. Used so "skills you have" can be compared with a listing's career-skill tags.
 */
const HAVE_TO_CAREER: Record<string, CareerSkill[]> = {
  tutoring: ["Communication", "Leadership"],
  mentoring: ["Leadership", "Communication"],
  coding: ["Technology", "Critical thinking"],
  robotics: ["Technology", "Teamwork"],
  "public speaking": ["Communication"],
  "event planning": ["Leadership", "Professionalism"],
  "first aid": ["Professionalism", "Critical thinking"],
  cooking: ["Teamwork"],
  gardening: ["Teamwork"],
  "animal care": ["Professionalism"],
  teaching: ["Communication", "Leadership"],
  photography: ["Technology"],
  "graphic design": ["Technology"],
  writing: ["Communication"],
  "sports coaching": ["Leadership", "Teamwork"],
  "music instruction": ["Communication", "Leadership"],
  "tech support": ["Technology", "Communication"],
  "customer service": ["Communication", "Professionalism"],
  fundraising: ["Communication", "Leadership"],
  translation: ["Communication", "Equity & inclusion"],
  leadership: ["Leadership"],
  teamwork: ["Teamwork"],
  organization: ["Professionalism"],
  driving: ["Professionalism"],
};

export function careerSkillsFromHave(have: string[]): CareerSkill[] {
  const out = new Set<CareerSkill>();
  for (const h of have) for (const s of HAVE_TO_CAREER[h.toLowerCase()] ?? []) out.add(s);
  return Array.from(out);
}
