import { z } from "zod/v4";
import { prisma } from "@/lib/prisma";
import { CAUSES, DAYS, canonicalCause } from "@/lib/causes";
import { CAREER_SKILLS, parseSkillTags } from "@/lib/skills";
import { loadStudentContext, rankListings, scoreListing, SCORING_INCLUDE, type StudentContext } from "@/lib/recommend";
import { notEndedWhere, todayUtc } from "@/lib/listing-dates";
import { embed, cosine } from "@/lib/embeddings";
import { getCoordsFromZip, haversineDistance } from "@/lib/matching";
import { explainMatch } from "@/lib/match-explain";
import { studentMatches } from "@/lib/match-service";
import { loadVerifiedHours } from "@/lib/growth";
import { planCareer } from "@/lib/career";
import { parseSquadCode } from "@/lib/squad";
import { squadMatches } from "@/lib/squad-match";
import { formatTime, stripDemoMarker } from "@/lib/utils";
import { DEMO_STATUS } from "@/lib/demo-shared";
import type { HeroCard } from "@/lib/hero/types";

/**
 * ServiceHero AI's tools. The AI can only ask for one of these by name; our code checks the
 * arguments against the tool's schema and runs it for the signed-in student only (no tool
 * takes a student id, so it can never read someone else's data). Tools only read. Anything
 * that changes something (applying, saving, setting a goal) is returned as a proposal the
 * student must confirm in the page, which then calls the normal, permission-checked API.
 */

export type HeroCtx = {
  studentId: string;
  isDemo: boolean;
  /** Squad codes the student already added on the Squad page (signed; checked here). */
  squadCodes: string[];
  ctx?: StudentContext | null;
};

export type ToolResult = { summary: unknown; cards?: HeroCard[]; note?: string };
type Tool<A extends z.ZodType> = {
  name: string;
  description: string;
  args: A;
  /** One short phrase for the "what ServiceHero AI did" line, e.g. "Searched opportunities". */
  label: string;
  run: (h: HeroCtx, args: z.infer<A>) => Promise<ToolResult>;
};
const tool = <A extends z.ZodType>(t: Tool<A>) => t;

async function context(h: HeroCtx) {
  h.ctx ??= await loadStudentContext(h.studentId);
  if (!h.ctx) throw new Error("Profile not found");
  return h.ctx;
}
const statuses = (h: HeroCtx) => (h.isDemo ? ["OPEN", DEMO_STATUS] : ["OPEN"]);
const parseList = (raw: string | null | undefined): string[] => {
  try {
    const v = JSON.parse(raw || "[]");
    return Array.isArray(v) ? v.map(String) : [];
  } catch {
    return [];
  }
};
const whenText = (l: { startDate: Date | null; daysOfWeek: string | null; startTime: string | null; endTime: string | null }) => {
  const date = l.startDate
    ? l.startDate.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" })
    : parseList(l.daysOfWeek).join(", ");
  const time = l.startTime && l.endTime ? `${formatTime(l.startTime)}–${formatTime(l.endTime)}` : "";
  return [date, time].filter(Boolean).join(" · ") || null;
};

type Row = Awaited<ReturnType<typeof loadOpen>>[number];
function loadOpen(h: HeroCtx) {
  return prisma.volunteerOpportunity.findMany({ where: { status: { in: statuses(h) }, AND: [notEndedWhere()] }, include: SCORING_INCLUDE });
}
function toCard(l: Row & { scored: { score: number; reasons: string[] } }): HeroCard {
  return {
    id: l.id,
    title: stripDemoMarker(l.title) ?? l.title,
    organization: l.organization.name,
    city: l.isRemote ? "Remote" : l.city,
    when: whenText(l),
    score: l.scored.score,
    reasons: l.scored.reasons.slice(0, 2),
    skills: parseSkillTags(l.skillTags).map((t) => t.skill).slice(0, 3),
  };
}

const TIME_WINDOWS = { morning: ["00:00", "12:00"], afternoon: ["12:00", "17:00"], evening: ["17:00", "23:59"] } as const;
const BEGINNER = /\b(no (?:prior )?experience|training (?:is )?provided|we(?:'ll| will) train|beginners? welcome|orientation)\b/i;

export const search_opportunities = tool({
  name: "search_opportunities",
  label: "Searched opportunities",
  description:
    "Search real, open opportunities the student is eligible for (age, avoid list and full listings are removed by the system). " +
    "Ranked by meaning similarity to the query plus the student's personal match score. Use for any 'find me…' request.",
  args: z.object({
    query: z.string().max(200).optional().describe("What they're looking for, in their words, e.g. 'working with animals'"),
    causes: z.array(z.enum(CAUSES as [string, ...string[]])).max(4).optional(),
    days: z.array(z.enum(DAYS as [string, ...string[]])).max(7).optional().describe("Only listings on these days. 'This weekend' = Saturday, Sunday"),
    timeOfDay: z.enum(["morning", "afternoon", "evening"]).optional(),
    withinMiles: z.number().min(1).max(100).optional(),
    buildsSkill: z.enum(CAREER_SKILLS).optional().describe("Only listings that build this career skill"),
    beginnerFriendly: z.boolean().optional().describe("True when they say they have no experience"),
    limit: z.number().int().min(1).max(6).optional(),
  }),
  async run(h, a) {
    const ctx = await context(h);
    const rows = await loadOpen(h);
    const ranked = rankListings(ctx, rows).filter((l) => l.spotsAvailable - l.spotsFilled > 0);
    const removed = rows.length - ranked.length;
    const me = ctx.profile.latitude && ctx.profile.longitude ? { lat: ctx.profile.latitude, lng: ctx.profile.longitude } : getCoordsFromZip(ctx.profile.zipCode);
    const causes = (a.causes ?? []).map(canonicalCause);
    // Filters, from the one that matters most to the one we'd drop first if nothing matches
    type Filter = { name: string; keep: (l: (typeof ranked)[number]) => boolean };
    const filters: Filter[] = [];
    if (causes.length) filters.push({ name: "cause", keep: (l) => l.categories.some((c) => causes.includes(c.category.name)) });
    if (a.buildsSkill) filters.push({ name: "skill", keep: (l) => parseSkillTags(l.skillTags).some((t) => t.skill === a.buildsSkill) });
    if (a.withinMiles)
      filters.push({
        name: "distance",
        keep: (l) => {
          if (l.isRemote) return true;
          const it = l.latitude && l.longitude ? { lat: l.latitude, lng: l.longitude } : getCoordsFromZip(l.zipCode);
          return !!me && !!it && haversineDistance(me.lat, me.lng, it.lat, it.lng) <= a.withinMiles!;
        },
      });
    if (a.timeOfDay)
      filters.push({
        name: "time of day",
        keep: (l) => {
          if (!l.startTime) return true;
          const [from, to] = TIME_WINDOWS[a.timeOfDay!];
          return l.startTime >= from && l.startTime < to;
        },
      });
    if (a.days?.length)
      filters.push({
        name: "days",
        keep: (l) => {
          const days = parseList(l.daysOfWeek);
          const onDate = l.startDate ? l.startDate.toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" }) : null;
          return a.days!.some((d) => days.includes(d) || onDate === d);
        },
      });
    // Nothing fits every filter: drop the least important ones, one at a time, and say so
    const relaxed: string[] = [];
    let active = [...filters];
    let list = ranked.filter((l) => active.every((f) => f.keep(l)));
    while (!list.length && active.length > 0) {
      relaxed.push(active.pop()!.name);
      list = ranked.filter((l) => active.every((f) => f.keep(l)));
    }
    // "No experience": a boost for listings that welcome beginners, not a filter
    const beginnerOk = (l: (typeof ranked)[number]) =>
      !l.requiredSkills.some((s) => s.isRequired) && !(l.requirements && /experience required|must have experience/i.test(l.requirements));
    // Meaning: how close each listing is to what they asked for
    let usedMeaning = false;
    if (a.query?.trim()) {
      const q = (await embed([a.query.trim()]))?.[0];
      if (q) {
        usedMeaning = true;
        const sims = new Map(list.map((l) => [l.id, cosine(q, l.embedding) ?? 0]));
        const vals = Array.from(sims.values());
        const lo = Math.min(...vals);
        const hi = Math.max(...vals);
        const rel = (id: string) => (hi - lo > 1e-6 ? ((sims.get(id) ?? lo) - lo) / (hi - lo) : 0.5);
        list = list
          .map((l) => ({ l, r: 0.55 * rel(l.id) + 0.45 * (l.scored.score / 100) + (a.beginnerFriendly ? (beginnerOk(l) ? 0.1 : 0) + (BEGINNER.test(`${l.description} ${l.requirements ?? ""}`) ? 0.05 : 0) : 0) }))
          .sort((x, y) => y.r - x.r)
          .map((x) => x.l);
      } else {
        // No embedding model: plain word matching on the query
        const words = a.query.toLowerCase().split(/\W+/).filter((w) => w.length > 3);
        list = list
          .map((l) => ({ l, hits: words.filter((w) => `${l.title} ${l.description}`.toLowerCase().includes(w.slice(0, -1))).length }))
          .sort((x, y) => y.hits - x.hits || y.l.scored.score - x.l.scored.score)
          .map((x) => x.l);
      }
    }
    const cards = list.slice(0, a.limit ?? 4).map(toCard);
    return {
      summary: {
        found: list.length,
        showing: cards.length,
        rankedBy: usedMeaning ? "meaning of your request + your match score" : "your match score",
        hiddenBecauseNotEligible: removed,
        relaxedFilters: relaxed,
        results: cards.map((c) => ({ id: c.id, title: c.title, organization: c.organization, when: c.when, city: c.city, matchScore: c.score, why: c.reasons, buildsSkills: c.skills })),
      },
      cards,
    };
  },
});

export const my_recommendations = tool({
  name: "my_recommendations",
  label: "Checked your top matches",
  description: "The student's top personal matches from the recommendation engine, with reasons. Use for 'what should I do?' or 'what fits me?'.",
  args: z.object({ limit: z.number().int().min(1).max(6).optional() }),
  async run(h, a) {
    const res = await studentMatches(h.studentId, { limit: a.limit ?? 4, demo: h.isDemo });
    if (!res) throw new Error("Profile not found");
    const cards: HeroCard[] = res.matches.map((m) => ({
      id: m.id,
      title: m.title,
      organization: m.organization,
      city: m.isRemote ? "Remote" : m.city,
      when: m.startDate ?? (m.daysOfWeek.join(", ") || null),
      score: m.explanation.score,
      reasons: m.explanation.reasons.slice(0, 2),
      skills: m.explanation.skillsYouBuild.map((s) => s.skill).slice(0, 3),
    }));
    return { summary: { matches: cards.map((c) => ({ id: c.id, title: c.title, matchScore: c.score, why: c.reasons })), learnedFrom: res.learnedFrom }, cards };
  },
});

export const opportunity_details = tool({
  name: "opportunity_details",
  label: "Read the listing",
  description: "Full details of one opportunity by id: schedule, requirements, age limits, application questions, and whether this student is eligible.",
  args: z.object({ opportunityId: z.string().min(5).max(40) }),
  async run(h, a) {
    const l = await prisma.volunteerOpportunity.findFirst({ where: { id: a.opportunityId, status: { in: statuses(h) } }, include: SCORING_INCLUDE });
    if (!l) return { summary: { error: "No open opportunity with that id." } };
    const ctx = await context(h);
    const s = scoreListing(ctx, l);
    const ex = explainMatch(ctx, l, s);
    const card = toCard({ ...l, scored: s });
    return {
      summary: {
        id: l.id,
        title: card.title,
        organization: l.organization.name,
        description: (stripDemoMarker(l.description) ?? "").replace(/Source \(public\):\s*\S+/gi, "").slice(0, 900),
        requirements: l.requirements ?? "none listed",
        when: card.when,
        where: l.isRemote ? "Remote" : [l.address, l.city].filter(Boolean).join(", "),
        ages: l.minAge || l.maxAge ? `${l.minAge ?? 13}${l.maxAge ? `-${l.maxAge}` : "+"}` : "any",
        spotsLeft: l.spotsAvailable - l.spotsFilled,
        applicationQuestions: parseList(l.applicationQuestions),
        requiredSkills: l.requiredSkills.filter((r) => r.isRequired).map((r) => r.skill.name),
        buildsSkills: parseSkillTags(l.skillTags).map((t) => ({ skill: t.skill, evidence: t.evidence })),
        skillGap: ex.skillGap,
        matchScore: s.score,
        eligibleForYou: ex.eligible,
        eligibilityChecks: ex.eligibility.map((c) => `${c.label}: ${c.status} (${c.detail})`),
      },
      cards: [card],
    };
  },
});

export const organization_info = tool({
  name: "organization_info",
  label: "Looked up the organization",
  description: "About an organization by name: what it does, its causes, whether it's verified, and its open opportunities.",
  args: z.object({ name: z.string().min(2).max(100) }),
  async run(h, a) {
    const org = await prisma.organization.findFirst({
      where: { name: { contains: a.name.trim(), mode: "insensitive" }, verificationStatus: { not: "SUSPENDED" } },
      include: { opportunities: { where: { status: { in: statuses(h) }, AND: [notEndedWhere()] }, select: { id: true, title: true }, take: 5 } },
    });
    if (!org) return { summary: { error: `No organization found matching "${a.name}".` } };
    return {
      summary: {
        name: org.name,
        about: (stripDemoMarker(org.description) ?? org.mission ?? "").slice(0, 600),
        causes: parseList(org.causes),
        city: org.city,
        verified: org.verificationStatus === "VERIFIED",
        profile: `/organizations/${org.slug}`,
        openOpportunities: org.opportunities.map((o) => ({ id: o.id, title: stripDemoMarker(o.title) ?? o.title })),
      },
    };
  },
});

export const my_progress = tool({
  name: "my_progress",
  label: "Checked your hours",
  description: "The student's verified hours, hour goal and pace, and hours per career skill. Use for goal and progress questions.",
  args: z.object({}),
  async run(h) {
    const ctx = await context(h);
    const entries = await loadVerifiedHours(h.studentId);
    const total = Math.round(entries.reduce((n, e) => n + e.hours, 0) * 10) / 10;
    const since = Date.now() - 8 * 7 * 86400000;
    const recent = entries.filter((e) => e.date.getTime() >= since).reduce((n, e) => n + e.hours, 0);
    const perWeek = Math.round((recent / 8) * 10) / 10;
    const p = ctx.profile;
    const left = p.hourGoal ? Math.max(0, Math.round((p.hourGoal - total) * 10) / 10) : null;
    const weeksLeft = p.hourGoalDue ? Math.max(0, Math.ceil((p.hourGoalDue.getTime() - Date.now()) / (7 * 86400000))) : null;
    return {
      summary: {
        verifiedHours: total,
        goal: p.hourGoal ? { hours: p.hourGoal, label: p.hourGoalLabel, due: p.hourGoalDue?.toISOString().slice(0, 10) ?? null, hoursLeft: left } : null,
        averagePerWeekLast8Weeks: perWeek,
        weeksUntilDue: weeksLeft,
        hoursPerWeekNeeded: left != null && weeksLeft ? Math.round((left / Math.max(1, weeksLeft)) * 10) / 10 : null,
        onPace: left != null && weeksLeft ? perWeek * weeksLeft >= left : null,
        skillHours: ctx.skillHours,
        goalSkills: ctx.goalSkills,
      },
    };
  },
});

export const my_history = tool({
  name: "my_history",
  label: "Read your history",
  description: "What the student has done: completed shifts, applications and their status, reflections. Use to summarize their volunteering.",
  args: z.object({}),
  async run(h) {
    const [entries, apps, reflections, plans] = await Promise.all([
      loadVerifiedHours(h.studentId),
      prisma.application.findMany({ where: { studentId: h.studentId }, include: { opportunity: { select: { title: true } } }, orderBy: { createdAt: "desc" }, take: 10 }),
      prisma.reflection.count({ where: { studentId: h.studentId } }),
      prisma.personalPlan.findMany({ where: { studentId: h.studentId, status: "DONE" }, select: { title: true, hours: true } }),
    ]);
    return {
      summary: {
        verified: entries.slice(-15).map((e) => ({ title: e.title, organization: e.organization, hours: e.hours, date: e.date.toISOString().slice(0, 10), skills: e.tags.map((t) => t.skill) })),
        applications: apps.map((a) => ({ title: stripDemoMarker(a.opportunity.title) ?? a.opportunity.title, status: a.status, applied: a.createdAt.toISOString().slice(0, 10) })),
        reflectionsWritten: reflections,
        ownPlansDone: plans.map((p) => ({ title: p.title, hours: p.hours, verified: false })),
      },
    };
  },
});

export const my_schedule = tool({
  name: "my_schedule",
  label: "Checked your schedule",
  description: "The student's upcoming shifts and own plans, and the days they said they're free. Use to plan or organize their schedule.",
  args: z.object({}),
  async run(h) {
    const ctx = await context(h);
    const today = todayUtc();
    const [shifts, plans] = await Promise.all([
      prisma.shiftAssignment.findMany({
        where: { studentId: h.studentId, status: { in: ["ASSIGNED", "CONFIRMED"] }, shift: { date: { gte: today } } },
        include: { shift: { include: { opportunity: { select: { title: true, organization: { select: { name: true } } } } } } },
        orderBy: { shift: { date: "asc" } },
        take: 10,
      }),
      prisma.personalPlan.findMany({ where: { studentId: h.studentId, status: "PLANNED" }, orderBy: { date: "asc" }, take: 10 }),
    ]);
    return {
      summary: {
        freeDays: parseList(ctx.profile.availableDays),
        upcomingShifts: shifts.map((a) => ({
          date: a.shift.date.toISOString().slice(0, 10),
          time: `${formatTime(a.shift.startTime)}–${formatTime(a.shift.endTime)}`,
          what: a.shift.opportunity.title,
          organization: a.shift.opportunity.organization.name,
          status: a.status,
        })),
        ownPlans: plans.map((p) => ({ date: p.date?.toISOString().slice(0, 10) ?? null, what: p.title, time: p.startTime ? `${formatTime(p.startTime)}${p.endTime ? `–${formatTime(p.endTime)}` : ""}` : null })),
      },
    };
  },
});

export const career_plan = tool({
  name: "career_plan",
  label: "Planned a career path",
  description: "A career roadmap: the student's current position on the skills that matter (their real hours and reflection evidence), skill gaps, development goals, and 3 real open listings as next actions. Use for career questions.",
  args: z.object({ goal: z.string().min(3).max(200).describe("The career, e.g. 'veterinarian'") }),
  async run(h, a) {
    const ctx = await context(h);
    const plan = await planCareer(a.goal, ctx);
    const ids = plan.steps.map((s) => s.opportunity.id);
    const rows = ids.length ? await prisma.volunteerOpportunity.findMany({ where: { id: { in: ids } }, include: SCORING_INCLUDE }) : [];
    const scored = rankListings(ctx, rows);
    const cards = ids.map((id) => scored.find((r) => r.id === id)).filter((r): r is NonNullable<typeof r> => !!r).map(toCard);
    return { summary: { goal: plan.goal, skillsThatMatter: plan.skills, why: plan.why, steps: plan.steps.map((s) => ({ title: s.title, detail: s.detail, opportunityId: s.opportunity.id, opportunity: s.opportunity.title })), roadmap: plan.roadmap ? { currentPosition: plan.roadmap.current, developmentGoals: plan.roadmap.goals.map((g) => g.text), skillGaps: plan.roadmap.gaps, progressPercent: plan.roadmap.progress } : null }, cards };
  },
});

export const squad_opportunities = tool({
  name: "squad_opportunities",
  label: "Checked Squad Match",
  description: "Opportunities that work for the student AND the friends they added on the Squad page (everyone's age and avoid list, room for all).",
  args: z.object({}),
  async run(h) {
    const ids = Array.from(new Set(h.squadCodes.map(parseSquadCode).filter((x): x is string => !!x && x !== h.studentId))).slice(0, 5);
    if (!ids.length) return { summary: { needFriends: true, howTo: "Add friends' squad codes on the Squad page (/squad), then ask again." } };
    const profiles = await prisma.studentProfile.findMany({ where: { id: { in: [h.studentId, ...ids] } }, include: { user: { select: { name: true, status: true } } } });
    const members = [h.studentId, ...ids].map((id) => profiles.find((p) => p.id === id)).filter((p): p is (typeof profiles)[number] => !!p && p.user.status === "ACTIVE");
    // Only first names are shared, as on the Squad page
    const memberList = members.map((m) => ({ id: m.id, firstName: m.user.name.split(" ")[0], isMe: m.id === h.studentId }));
    const matches = members.length > 1 ? await squadMatches(members, memberList) : [];
    const cards: HeroCard[] = matches.slice(0, 4).map((m) => ({
      id: m.id,
      title: stripDemoMarker(m.title) ?? m.title,
      organization: m.organization,
      city: m.isRemote ? "Remote" : m.city,
      when: m.sharedDays.join(", ") || null,
      score: m.groupScore,
      reasons: [m.sharedDays.length ? `Everyone's free on ${m.sharedDays.join(", ")}` : "Fits everyone's age and avoid list", `${m.spotsLeft} spots left`],
      skills: [],
    }));
    return { summary: { squad: memberList.map((m) => m.firstName), matches: cards.map((c) => ({ id: c.id, title: c.title, groupScore: c.score, why: c.reasons })) }, cards };
  },
});

export const application_help = tool({
  name: "application_help",
  label: "Gathered what you need to apply",
  description:
    "For helping write an application: the listing's questions and requirements, plus facts the student shared on their profile " +
    "(interests, skills, past volunteering). Write a draft from these only; never invent experience.",
  args: z.object({ opportunityId: z.string().min(5).max(40) }),
  async run(h, a) {
    const l = await prisma.volunteerOpportunity.findFirst({ where: { id: a.opportunityId, status: { in: statuses(h) } }, include: { organization: { select: { name: true } } } });
    if (!l) return { summary: { error: "No open opportunity with that id." } };
    const ctx = await context(h);
    const done = await loadVerifiedHours(h.studentId);
    const { redactForAI } = await import("@/lib/ai");
    return {
      summary: {
        opportunity: { id: l.id, title: stripDemoMarker(l.title) ?? l.title, organization: l.organization.name, requirements: l.requirements ?? "none listed" },
        questions: parseList(l.applicationQuestions),
        studentFacts: {
          aboutThem: redactForAI(stripDemoMarker(ctx.profile.bio) ?? "").slice(0, 500),
          interests: parseList(ctx.profile.interests),
          skills: parseList(ctx.profile.skills),
          goalSkills: ctx.goalSkills,
          pastVolunteering: Array.from(new Set(done.map((d) => d.title))).slice(0, 6),
        },
      },
    };
  },
});

export const TOOLS = [
  search_opportunities,
  my_recommendations,
  opportunity_details,
  organization_info,
  my_progress,
  my_history,
  my_schedule,
  career_plan,
  squad_opportunities,
  application_help,
] as const;
export type ToolName = (typeof TOOLS)[number]["name"];
export const TOOL_NAMES = TOOLS.map((t) => t.name) as [ToolName, ...ToolName[]];

/**
 * Runs a tool the AI (or the basic router) asked for. Unknown tools and invalid arguments
 * are rejected here with a message the AI can read and correct, never run.
 */
export async function runTool(h: HeroCtx, name: string, rawArgs: unknown): Promise<{ ok: boolean; result: ToolResult; label: string }> {
  const t = TOOLS.find((x) => x.name === name);
  if (!t) return { ok: false, result: { summary: { error: `Unknown tool "${String(name).slice(0, 40)}".` } }, label: "Tried an unknown tool" };
  let args: unknown = rawArgs;
  if (typeof rawArgs === "string") {
    try {
      args = rawArgs.trim() ? JSON.parse(rawArgs) : {};
    } catch {
      return { ok: false, result: { summary: { error: "Arguments weren't valid JSON." } }, label: t.label };
    }
  }
  const parsed = (t.args as z.ZodType).safeParse(args ?? {});
  if (!parsed.success) {
    const issues = parsed.error.issues.slice(0, 3).map((i) => `${i.path.join(".") || "args"}: ${i.message}`).join("; ");
    return { ok: false, result: { summary: { error: `Invalid arguments (${issues}).` } }, label: t.label };
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return { ok: true, result: await (t.run as any)(h, parsed.data), label: t.label };
  } catch (err) {
    console.error(`Hero tool ${name} failed:`, err);
    return { ok: false, result: { summary: { error: "That lookup failed. Try again." } }, label: t.label };
  }
}
