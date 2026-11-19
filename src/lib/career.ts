import { z } from "zod/v4";
import { prisma } from "@/lib/prisma";
import { aiEnabled, askClaude, redactForAI } from "@/lib/ai";
import { growthScore } from "@/lib/growth";
import { applyAvoid } from "@/lib/avoid";
import { CAREER_SKILLS, GOAL_HOURS, SKILL_BLURBS, parseSkillTags, toCareerSkill, type CareerSkill } from "@/lib/skills";
import type { StudentContext } from "@/lib/recommend";
import { stripDemoMarker } from "@/lib/utils";
import { notEndedWhere } from "@/lib/listing-dates";
import { CAUSES } from "@/lib/causes";

import { skillPortfolio, type SkillRow } from "@/lib/next-step";

/**
 * Feature 6: career path planner. This is retrieval: the AI works from our database
 * instead of from memory, so it can't invent an opportunity.
 *   1. The student types a goal ("I want to be a nurse").
 *   2. The AI picks 3 target skills from our 8.
 *   3. Our code finds the real listings with the highest growth score for those skills.
 *   4. The AI writes a 3-step plan using ONLY the listings our code gave it.
 *   5. Our code checks every listing in the plan exists in that set. If one doesn't,
 *      the whole plan is thrown away and our code writes a plain plan instead.
 */

export type PlanStep = { title: string; detail: string; opportunity: { id: string; title: string; organization: string; city: string | null } };
export type CareerPlan = {
  goal: string;
  skills: CareerSkill[];
  why: string;
  steps: PlanStep[];
  source: "ai" | "rules";
  discardedAiPlan?: boolean;
  roadmap?: Roadmap;
};

/**
 * The 3-stage roadmap. Computed by our code from the student's own records, never by the AI:
 *   1. Current position: for each target skill, verified hours + reflection evidence.
 *   2. Development goals: what's still missing to show that skill (hours, evidence).
 *   3. Recommended actions: the plan's real listings, plus reflections to write.
 */
export type SkillStatus = "strong" | "some" | "gap";
export type Roadmap = {
  current: { skill: CareerSkill; verifiedHours: number; evidence: number; status: SkillStatus }[];
  goals: { skill: CareerSkill; hoursToGo: number; evidenceToGo: number; text: string }[];
  actions: { kind: "volunteer" | "reflect"; text: string; opportunityId?: string; skill: CareerSkill | null }[];
  gaps: CareerSkill[];
  progress: number; // 0-100, across the target skills
};

export const TARGET_EVIDENCE = 2;

export function skillStatus(hours: number, evidence: number): SkillStatus {
  if (hours >= GOAL_HOURS && evidence >= TARGET_EVIDENCE) return "strong";
  if (hours > 0 || evidence > 0) return "some";
  return "gap";
}

export function buildRoadmap(skills: CareerSkill[], portfolio: SkillRow[], steps: PlanStep[], stepSkills: (CareerSkill[] | undefined)[] = []): Roadmap {
  const row = (s: CareerSkill) => portfolio.find((p) => p.skill === s) ?? { verifiedHours: 0, evidence: 0 };
  const current = skills.map((skill) => {
    const r = row(skill);
    return { skill, verifiedHours: r.verifiedHours, evidence: r.evidence, status: skillStatus(r.verifiedHours, r.evidence) };
  });
  const goals = current
    .filter((c) => c.status !== "strong")
    .map((c) => {
      const hoursToGo = Math.max(0, Math.round((GOAL_HOURS - c.verifiedHours) * 10) / 10);
      const evidenceToGo = Math.max(0, TARGET_EVIDENCE - c.evidence);
      const parts = [hoursToGo > 0 && `${hoursToGo} more verified ${hoursToGo === 1 ? "hour" : "hours"}`, evidenceToGo > 0 && `${evidenceToGo} more reflection ${evidenceToGo === 1 ? "example" : "examples"}`].filter(Boolean);
      return { skill: c.skill, hoursToGo, evidenceToGo, text: `${c.skill}: ${parts.join(" and ")}` };
    });
  const actions: Roadmap["actions"] = steps.map((s, i) => ({ kind: "volunteer" as const, text: s.title, opportunityId: s.opportunity.id, skill: stepSkills[i]?.find((k) => skills.includes(k)) ?? null }));
  for (const g of goals) {
    if (g.evidenceToGo > 0 && current.find((c) => c.skill === g.skill)!.verifiedHours > 0) {
      actions.push({ kind: "reflect", text: `Write a reflection about a time you used ${g.skill} at a shift you already did`, skill: g.skill });
    }
  }
  const progress = Math.round(
    (current.reduce((n, c) => n + Math.min(1, c.verifiedHours / GOAL_HOURS) * 0.6 + Math.min(1, c.evidence / TARGET_EVIDENCE) * 0.4, 0) / Math.max(1, current.length)) * 100
  );
  return { current, goals, actions, gaps: current.filter((c) => c.status === "gap").map((c) => c.skill), progress };
}

const CAREER_WORDS: [string[], CareerSkill[]][] = [
  [["biomed", "bioengineer", "biotech", "genetic"], ["Critical thinking", "Technology", "Communication"]],
  [["nurse", "doctor", "medic", "medical", "physician", "pharmac", "dentist", "paramedic", "emt", "health"], ["Communication", "Professionalism", "Teamwork"]],
  [["teach", "tutor", "professor", "educat", "coach"], ["Communication", "Leadership", "Equity & inclusion"]],
  [["engineer", "programmer", "software", "developer", "coder", "computer", "data", "it "], ["Technology", "Critical thinking", "Teamwork"]],
  [["vet", "zoo", "animal"], ["Professionalism", "Critical thinking", "Communication"]],
  [["lawyer", "attorney", "judge", "politic", "law"], ["Critical thinking", "Communication", "Professionalism"]],
  [["business", "entrepreneur", "manager", "ceo", "marketing", "sales", "finance"], ["Leadership", "Communication", "Critical thinking"]],
  [["social work", "counsel", "therap", "psycholog"], ["Equity & inclusion", "Communication", "Professionalism"]],
  [["artist", "design", "architect", "music", "writer", "film", "photograph"], ["Technology", "Career & self-development", "Communication"]],
  [["police", "firefight", "military", "army", "navy", "marine"], ["Teamwork", "Professionalism", "Leadership"]],
  [["scien", "research", "biolog", "chemist", "physic", "lab"], ["Critical thinking", "Technology", "Communication"]],
];

// Causes whose listings fit a career, so a future vet sees animal listings first
const CAREER_CAUSES: [string[], string[]][] = [
  [["biomed", "bioengineer", "biotech", "genetic"], ["Healthcare", "STEM"]],
  [["vet", "zoo", "animal", "wildlife", "biologist"], ["Animals", "Environment"]],
  [["nurse", "doctor", "medic", "medical", "physician", "pharmac", "dentist", "paramedic", "emt", "health", "therap"], ["Healthcare", "Senior Assistance", "Disability Services"]],
  [["teach", "tutor", "professor", "educat", "coach", "librar"], ["Education", "Youth"]],
  [["engineer", "programmer", "software", "developer", "coder", "computer", "data", "it ", "scien", "research", "chemist", "physic", "lab"], ["STEM", "Education"]],
  [["environment", "ecolog", "conservation", "forest", "park ranger", "climate", "farmer", "agricult"], ["Environment", "Animals"]],
  [["social work", "counsel", "psycholog"], ["Family Support", "Housing", "Disability Services", "Senior Assistance"]],
  [["lawyer", "attorney", "judge", "politic", "law", "government"], ["Community Service", "Veterans", "Housing"]],
  [["artist", "design", "architect", "music", "writer", "film", "photograph", "museum", "histor"], ["Arts & Culture", "History"]],
  [["chef", "cook", "culinary", "nutrition", "dietitian"], ["Food Assistance", "Healthcare"]],
  [["police", "firefight", "military", "army", "navy", "marine", "air force"], ["Veterans", "Community Service"]],
  [["athlet", "trainer", "sports", "pe teacher"], ["Sports & Recreation", "Youth"]],
  [["construct", "contractor", "carpenter", "electrician", "plumber"], ["Housing", "Community Service"]],
];

export function keywordCareerCauses(goal: string): string[] {
  // "veteran" is not "vet"
  const g = ` ${goal.toLowerCase()} `.replace(/\bveteran/g, "vtrn");
  return Array.from(new Set(CAREER_CAUSES.filter(([w]) => w.some((x) => g.includes(x))).flatMap(([, c]) => c)));
}

export function keywordCareerSkills(goal: string): CareerSkill[] {
  const g = ` ${goal.toLowerCase()} `;
  return CAREER_WORDS.find(([words]) => words.some((w) => g.includes(w)))?.[1] ?? ["Communication", "Teamwork", "Professionalism"];
}

/** Exactly 3 different skills from the list, topped up from the keyword map if needed. */
function threeSkills(picked: string[], goal: string): CareerSkill[] {
  const out: CareerSkill[] = [];
  for (const s of [...picked, ...keywordCareerSkills(goal), ...CAREER_SKILLS]) {
    const k = toCareerSkill(s);
    if (k && !out.includes(k)) out.push(k);
    if (out.length === 3) break;
  }
  return out;
}

const SkillPick = z.object({
  skills: z.array(z.enum(CAREER_SKILLS)).describe("The 3 skills from the list that matter most for this career"),
  causes: z.array(z.enum(CAUSES as [string, ...string[]])).describe("1-3 causes from the list whose volunteering is most related to this career"),
  why: z.string().describe("One sentence, to the student, on why these 3 skills matter for this career"),
});

const PlanSchema = z.object({
  steps: z
    .array(
      z.object({
        title: z.string().describe("Short step title, like 'Step 1: Start with patient-facing work'"),
        detail: z.string().describe("1-2 sentences: what to do and which skill it builds"),
        opportunityId: z.string().describe("The id of ONE listing from the list given, copied exactly"),
      })
    )
    .describe("Exactly 3 steps, in a sensible order, each using a different listing"),
});

async function planCareerSteps(goalRaw: string, ctx: StudentContext): Promise<CareerPlan> {
  const goal = goalRaw.trim().slice(0, 200);
  const safeGoal = redactForAI(goal);

  // Step 2: the AI picks 3 target skills from our 8
  let skills: CareerSkill[] = [];
  let why = "";
  let source: "ai" | "rules" = "rules";
  let causes: string[] = keywordCareerCauses(goal);
  if (aiEnabled()) {
    try {
      const out = await askClaude(
        SkillPick,
        "A high-school student told you a career goal. Pick the 3 career-readiness skills that matter most for it, " +
          "and the causes whose volunteering is most related to it (a future vet: Animals).\n" +
          CAREER_SKILLS.map((s) => `- ${s}: ${SKILL_BLURBS[s]}`).join("\n") +
          `\nCauses: ${CAUSES.join(", ")}`,
        safeGoal,
        { maxTokens: 1500 }
      );
      skills = threeSkills(out.skills, goal);
      causes = Array.from(new Set([...out.causes, ...causes]));
      why = out.why;
      source = "ai";
    } catch (err) {
      console.error("AI career skills failed, using keyword map:", err);
    }
  }
  if (!skills.length) {
    skills = threeSkills([], goal);
    why = `${skills.join(", ")} are skills people in this kind of work use every day.`;
  }

  // Step 3: our code ranks the real listings by growth for those skills (avoid rules still apply)
  // Only listings a student can still sign up for: an event whose date has passed is left out
  const listings = await prisma.volunteerOpportunity.findMany({
    where: { status: "OPEN", AND: [notEndedWhere()] },
    include: { organization: { select: { name: true } }, categories: { include: { category: true } } },
  });
  const age = ctx.profile.age;
  const ranked = listings
    .filter((l) => !applyAvoid(ctx.avoid, l))
    .filter((l) => age == null || ((l.minAge == null || age >= l.minAge) && (l.maxAge == null || age <= l.maxAge)))
    .map((l) => ({ l, tags: parseSkillTags(l.skillTags) }))
    .map(({ l, tags }) => ({
      l,
      tags,
      g: growthScore(tags, skills, ctx.skillHours),
      hits: tags.filter((t) => skills.includes(t.skill)),
      // In a cause that fits the career ("Animals" for a future vet). The first cause fits best:
      // 0 = Animals, 1 = Environment, … and Infinity = not related.
      fit: Math.min(...l.categories.map((c) => causes.indexOf(c.category.name)).filter((i) => i >= 0), Infinity),
    }))
    .map((x) => ({ ...x, related: x.fit !== Infinity }))
    .filter((x) => x.hits.length > 0 || x.related)
    .sort((a, b) => a.fit - b.fit || b.g - a.g || b.hits.length - a.hits.length);

  // A good path starts with work related to the career, then covers all 3 skills in different
  // places. Pick greedily: two career-related listings first, then ones that add a skill not
  // covered yet; one per organization, and at most two per cause (three for career causes).
  const candidates: typeof ranked = [];
  const covered = new Set<string>();
  const perCause = new Map<string, number>();
  const causeOf = (x: (typeof ranked)[number]) => x.l.categories[0]?.category.name ?? "";
  const fits = (x: (typeof ranked)[number]) =>
    !candidates.some((c) => c.l.organizationId === x.l.organizationId) && (perCause.get(causeOf(x)) ?? 0) < (causes.includes(causeOf(x)) ? 3 : 2);
  const take = (x: (typeof ranked)[number]) => {
    candidates.push(x);
    x.hits.forEach((h) => covered.add(h.skill));
    perCause.set(causeOf(x), (perCause.get(causeOf(x)) ?? 0) + 1);
  };
  for (const x of ranked) if (candidates.filter((c) => c.related).length < 2 && x.related && fits(x)) take(x);
  for (const x of ranked) if (candidates.length < 6 && !candidates.includes(x) && fits(x) && x.hits.some((h) => !covered.has(h.skill))) take(x);
  for (const x of ranked) if (candidates.length < 6 && !candidates.includes(x) && fits(x)) take(x);

  const info = (l: (typeof candidates)[number]["l"]) => ({ id: l.id, title: l.title, organization: l.organization.name, city: l.city });
  const fallbackSteps = (): PlanStep[] =>
    candidates.slice(0, 3).map((c, i) => ({
      title: `Step ${i + 1}: ${c.l.title}`,
      detail: c.hits.length
        ? `Builds ${c.hits.map((h) => h.skill).join(" and ")} at ${c.l.organization.name}${c.related ? ", close to the work you want to do" : ""}.`
        : `Hands-on experience at ${c.l.organization.name}, close to the work you want to do.`,
      opportunity: info(c.l),
    }));

  if (candidates.length < 3) {
    return { goal, skills, why, steps: fallbackSteps(), source };
  }

  // Step 4: the AI writes the plan, but may use only these listings
  if (source === "ai") {
    try {
      const list = candidates
        .map((c) => `[${c.l.id}] ${c.l.title} at ${c.l.organization.name}${c.related ? " (related to this career)" : ""}. Builds: ${c.tags.map((t) => `${t.skill} (${t.level})`).join(", ") || "not tagged yet"}. ${(stripDemoMarker(c.l.description) ?? "").replace(/Source \(public\):\s*\S+/gi, "").slice(0, 200)}`)
        .join("\n");
      const out = await askClaude(
        PlanSchema,
        "Write a 3-step volunteering plan that helps a high-school student build skills for their career goal. " +
          "Start with listings marked as related to this career. " +
          "You may ONLY use listings from the list below, by their exact id. Do not mention any other organization or opportunity.",
        `Career goal: ${safeGoal}\nTarget skills: ${skills.join(", ")}\n\nListings:\n${list}`,
        { maxTokens: 3000 }
      );
      // Step 5: every listing in the plan must be one we gave it, or the plan is thrown away
      const allowed = new Map(candidates.map((c) => [c.l.id, c.l]));
      const ids = out.steps.map((s) => s.opportunityId.trim());
      const valid = out.steps.length === 3 && ids.every((id) => allowed.has(id)) && new Set(ids).size === 3;
      if (valid) {
        return {
          goal,
          skills,
          why,
          source: "ai",
          steps: out.steps.map((s) => ({ title: s.title, detail: s.detail, opportunity: info(allowed.get(s.opportunityId.trim())!) })),
        };
      }
      console.warn("Career plan referenced a listing outside the given set; discarded.", ids);
      return { goal, skills, why, steps: fallbackSteps(), source: "rules", discardedAiPlan: true };
    } catch (err) {
      console.error("AI career plan failed, using our own plan:", err);
    }
  }
  return { goal, skills, why, steps: fallbackSteps(), source };
}

/** Career plan + roadmap (current position → development goals → recommended actions). */
export async function planCareer(goalRaw: string, ctx: StudentContext): Promise<CareerPlan> {
  const plan = await planCareerSteps(goalRaw, ctx);
  try {
    const ids = plan.steps.map((s) => s.opportunity.id);
    const [portfolio, rows] = await Promise.all([
      skillPortfolio(ctx),
      ids.length ? prisma.volunteerOpportunity.findMany({ where: { id: { in: ids } }, select: { id: true, skillTags: true } }) : [],
    ]);
    const stepSkills = ids.map((id) => parseSkillTags(rows.find((r) => r.id === id)?.skillTags ?? null).map((t) => t.skill));
    plan.roadmap = buildRoadmap(plan.skills, portfolio, plan.steps, stepSkills);
  } catch (err) {
    console.error("Roadmap failed:", err);
  }
  return plan;
}
