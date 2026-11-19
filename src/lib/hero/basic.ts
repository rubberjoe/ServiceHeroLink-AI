import { CAUSES } from "@/lib/causes";
import { CAREER_SKILLS, toCareerSkill, type CareerSkill } from "@/lib/skills";
import { SKILLS } from "@/lib/utils";
import { keywordGoals, withKeywords } from "@/lib/profile-from-text";
import { runTool, type HeroCtx } from "@/lib/hero/tools";
import type { HeroCard, HeroReply } from "@/lib/hero/types";

/**
 * ServiceHero AI without an AI provider (no key, or every provider is down): the same tools, picked
 * by keyword rules instead of a language model, with template answers. Less flexible, but
 * every fact still comes from the database.
 */

const say = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export type Intent =
  | { tool: "my_progress" }
  | { tool: "my_history" }
  | { tool: "my_schedule" }
  | { tool: "squad_opportunities" }
  | { tool: "my_recommendations" }
  | { tool: "career_plan"; goal: string }
  | { tool: "organization_info"; name: string }
  | { tool: "application_help"; opportunityId: string }
  | { tool: "opportunity_details"; opportunityId: string }
  | { tool: "search_opportunities"; args: Record<string, unknown> };

/** Picks a tool and its arguments from the student's words. Exported for tests. */
export function routeIntent(message: string, about?: string | null): Intent {
  const t = message.toLowerCase();
  if (about && /\b(apply|application|write|draft|cover|answer|question)/.test(t)) return { tool: "application_help", opportunityId: about };
  if (about && /\b(this|it|tell me|details|more|requirement|when|where)\b/.test(t)) return { tool: "opportunity_details", opportunityId: about };
  if (/\b(hours?|goal|progress|on track|pace|how close)\b/.test(t) && !/\b(find|search|opportunit)/.test(t)) return { tool: "my_progress" };
  if (/\b(my )?(history|done so far|have i done|summar(y|ize))\b/.test(t)) return { tool: "my_history" };
  if (/\b(schedule|upcoming|calendar|organi[sz]e|plans? this week)\b/.test(t)) return { tool: "my_schedule" };
  if (/\b(friends?|squad|together|my group)\b/.test(t)) return { tool: "squad_opportunities" };
  const career = /\b(?:want to (?:be|become)|become|be) (?:an? )?([a-z ]{3,40}?)(?:\b(?:when|someday|one day|later)\b|[.,!?]|$)/.exec(t) ?? /\bcareer (?:in|as) (?:an? )?([a-z ]{3,40})/.exec(t);
  if (career && !/\bvolunteer\b/.test(career[1])) return { tool: "career_plan", goal: career[1].trim() };
  if (/\bcareer\b/.test(t)) return { tool: "my_recommendations" };
  const org = /\b(?:tell me about|what is|what's|who (?:is|are)|about) (?:the )?([a-z0-9&' .-]{3,80}?)(?:[?.!]|$)/.exec(t);
  if (org && !/\b(this|it|opportunit|volunteer|me)\b/.test(org[1])) return { tool: "organization_info", name: org[1].trim() };
  if (/\b(what should i|recommend|suggest|fits? me|for me|match)/.test(t) && !/\b(with|about|in) [a-z]/.test(t)) return { tool: "my_recommendations" };

  // Everything else is a search. Reuse the profile reader to pick out causes, days and times.
  const parsed = withKeywords(message, CAUSES, SKILLS);
  const skill =
    keywordGoals(message)[0] ??
    CAREER_SKILLS.find((s) => t.includes(s.toLowerCase())) ??
    (/\blead(er|ership)?\b/.test(t) ? "Leadership" : null);
  const args: Record<string, unknown> = { query: message.slice(0, 200) };
  if (parsed.interests.length) args.causes = parsed.interests.slice(0, 3);
  if (parsed.days.length && parsed.days.length < 7) args.days = parsed.days;
  if (parsed.times.length === 1) args.timeOfDay = parsed.times[0];
  if (skill && toCareerSkill(skill)) args.buildsSkill = skill as CareerSkill;
  if (/\b(no (?:previous |prior )?experience|beginner|never volunteered|first time)\b/.test(t)) args.beginnerFriendly = true;
  if (parsed.travel) args.withinMiles = parsed.travel;
  return { tool: "search_opportunities", args };
}

export async function heroBasic(h: HeroCtx, message: string, about?: string | null, note?: string): Promise<HeroReply> {
  const intent = routeIntent(message, about);
  const args =
    intent.tool === "search_opportunities"
      ? intent.args
      : intent.tool === "career_plan"
        ? { goal: intent.goal }
        : intent.tool === "organization_info"
          ? { name: intent.name }
          : "opportunityId" in intent
            ? { opportunityId: intent.opportunityId }
            : {};
  const r = await runTool(h, intent.tool, args);
  const s = (r.result.summary ?? {}) as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
  const cards: HeroCard[] = r.result.cards ?? [];
  let answer = "";
  const followUps: string[] = [];

  if (!r.ok || s.error) answer = s.error ?? "I couldn't look that up. Try asking another way.";
  else if (intent.tool === "search_opportunities") {
    answer = cards.length
      ? `${s.relaxedFilters?.length ? `Nothing matched every filter, so I didn't limit by ${s.relaxedFilters.join(" or ")}. ` : ""}I found ${say(s.found, "opportunity", "opportunities")} that fit${s.found > cards.length ? `; here are the top ${cards.length}` : ""}, ranked by ${s.rankedBy}.${s.hiddenBecauseNotEligible ? ` ${say(s.hiddenBecauseNotEligible, "listing was", "listings were")} left out because of your age, your avoid list, or no open spots.` : ""}`
      : "I couldn't find an open opportunity that matches all of that. Try fewer filters, like a different day or a wider distance.";
    followUps.push("What fits me best overall?", "Help me reach my hour goal");
  } else if (intent.tool === "my_recommendations") {
    answer = cards.length ? `Here are your top ${cards.length} matches, with why each one fits.` : "I don't have matches for you yet. Add your interests and free days on your profile.";
    followUps.push("Find opportunities this weekend", "Which ones build leadership?");
  } else if (intent.tool === "my_progress") {
    const g = s.goal;
    answer = `You have ${s.verifiedHours} verified hours.`;
    if (g) {
      answer += ` Your ${g.label ? `${g.label} ` : ""}goal is ${g.hours} hours, so ${g.hoursLeft} to go.`;
      if (s.weeksUntilDue != null) answer += ` With ${say(s.weeksUntilDue, "week", "weeks")} left, that's about ${s.hoursPerWeekNeeded} hours a week${s.onPace === false ? `, more than your recent ${s.averagePerWeekLast8Weeks} a week` : s.onPace ? ", and you're on pace" : ""}.`;
    } else answer += " Set an hour goal on My Hours and I can track your pace.";
    followUps.push("What fits me best overall?", "Find opportunities this weekend");
  } else if (intent.tool === "my_history") {
    const v = s.verified ?? [];
    answer = v.length
      ? `You've done ${say(v.length, "verified activity", "verified activities")} recently, most recently ${v[v.length - 1].title} at ${v[v.length - 1].organization}. You also have ${say((s.applications ?? []).length, "application", "applications")} and wrote ${say(s.reflectionsWritten ?? 0, "reflection", "reflections")}.`
      : `No verified volunteering yet. You have ${say((s.applications ?? []).length, "application", "applications")} so far.`;
  } else if (intent.tool === "my_schedule") {
    const up = s.upcomingShifts ?? [];
    answer = up.length
      ? `Your next shift is ${up[0].what} on ${up[0].date} (${up[0].time}). You have ${say(up.length, "upcoming shift", "upcoming shifts")} and ${say((s.ownPlans ?? []).length, "own plan", "own plans")}.`
      : `Nothing scheduled yet. You told us you're free on ${(s.freeDays ?? []).join(", ") || "no days yet"}.`;
    followUps.push("Find opportunities this weekend");
  } else if (intent.tool === "squad_opportunities") {
    answer = s.needFriends ? "Add your friends' squad codes on the Squad page first, then ask me again." : cards.length ? `These work for everyone in your squad (${(s.squad ?? []).join(", ")}).` : "Nothing fits everyone in your squad right now.";
  } else if (intent.tool === "career_plan") {
    answer = `For ${s.goal}, the skills that matter most are ${(s.skillsThatMatter ?? []).join(", ")}. Here's a ${say(cards.length, "step", "step")} path using real opportunities.`;
  } else if (intent.tool === "organization_info") {
    answer = `${s.name}${s.verified ? " (verified)" : ""}${s.city ? ` in ${s.city}` : ""}: ${s.about || "no description yet."}${s.openOpportunities?.length ? ` They have ${say(s.openOpportunities.length, "open opportunity", "open opportunities")}.` : ""}`;
  } else if (intent.tool === "opportunity_details") {
    answer = `${s.title} at ${s.organization}. ${s.when ? `When: ${s.when}. ` : ""}Ages ${s.ages}. ${s.spotsLeft} spots left. Requirements: ${s.requirements}. ${s.eligibleForYou ? "You're eligible." : "You're not eligible for this one."}`;
  } else if (intent.tool === "application_help") {
    const f = s.studentFacts ?? {};
    const qs: string[] = s.questions ?? [];
    answer =
      `Draft for ${s.opportunity?.title} (edit it before you send): ` +
      `"I'd like to volunteer with ${s.opportunity?.organization}${f.interests?.length ? ` because I care about ${f.interests.slice(0, 2).join(" and ")}` : ""}.` +
      `${f.pastVolunteering?.length ? ` I've volunteered at ${f.pastVolunteering.slice(0, 2).join(" and ")}.` : ""}` +
      `${f.skills?.length ? ` I can bring ${f.skills.slice(0, 2).join(" and ")}.` : ""}"` +
      (qs.length ? ` They also ask: ${qs.join(" / ")}` : "");
  }

  return {
    answer: note ? `${note} ${answer}` : answer,
    cards: cards.slice(0, 6),
    actions: [],
    followUps: followUps.slice(0, 3),
    steps: [r.label],
    mode: "basic",
    provider: null,
    model: null,
    usedBackup: false,
  };
}
