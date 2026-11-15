import { z } from "zod/v4";
import { prisma } from "@/lib/prisma";
import { aiEnabled, askAIWithMeta, DATA_RULE, quoteIsInText, redactForAI, unsupportedNumbers, untrusted } from "@/lib/ai";
import { CAUSES, canonicalCauses } from "@/lib/causes";
import { SKILLS, stripDemoMarker } from "@/lib/utils";
import { withKeywords } from "@/lib/profile-from-text";
import { ruleFlags } from "@/lib/safety";
import { loadStudentContext, scoreListing, SCORING_INCLUDE } from "@/lib/recommend";
import { hasEnded } from "@/lib/listing-dates";
import { notify } from "@/lib/notify";
import { DEMO_DOMAIN } from "@/lib/demo-shared";
import type { Prediction } from "@/lib/demand";

/**
 * The organization recruitment assistant. The AI drafts; the organization decides.
 *   - Never ranks, scores or rejects applicants. Applicant summaries only check the listing's
 *     own stated requirements against what the applicant wrote, name-blind, with quotes.
 *   - Messages are written (or approved) by the organization before anything is sent, and
 *     the organization never learns which students received them.
 */

// ─── Write a listing from a short description ───────────────────────────────

const ListingDraft = z.object({
  title: z.string().describe("Short, specific title, e.g. 'Saturday Food Pantry Sorter'"),
  description: z.string().describe("3-5 friendly sentences for high-school volunteers: what they'll do and why it matters"),
  responsibilities: z.array(z.string()).describe("3-5 short bullet points of tasks"),
  requirements: z.string().describe("What volunteers need (age, training, what to bring). Only what the description says or what is clearly needed for safety; empty if nothing"),
  categories: z.array(z.enum(CAUSES as [string, ...string[]])).describe("1-3 causes"),
  skills: z.array(z.string()).describe("2-4 helpful skills"),
  suggestedMinAge: z.number().int().nullable().describe("Only if the description implies one, else null"),
});
export type ListingDraftT = z.infer<typeof ListingDraft> & { source: "ai" | "rules"; provider?: string };

export async function draftListing(short: string): Promise<ListingDraftT> {
  const text = short.trim().slice(0, 1000);
  if (aiEnabled()) {
    try {
      const { data, meta } = await askAIWithMeta(
        ListingDraft,
        "You help small nonprofits write volunteer listings for teen volunteers (13-18). Write clearly and warmly. " +
          "Use only facts from the organization's description; never invent dates, times, addresses, numbers or requirements. " +
          "Never ask volunteers for money, personal social media, or to meet at a private home. " +
          DATA_RULE,
        untrusted("organization's description", text),
        { feature: "recruit-draft-listing", maxTokens: 2000 }
      );
      return {
        ...data,
        categories: canonicalCauses(data.categories).slice(0, 3),
        skills: data.skills.map((s) => s.trim()).filter(Boolean).slice(0, 4),
        suggestedMinAge: data.suggestedMinAge != null && data.suggestedMinAge >= 13 && data.suggestedMinAge <= 21 ? data.suggestedMinAge : null,
        source: "ai",
        provider: meta.provider,
      };
    } catch (err) {
      console.error("AI listing draft failed, using rules:", err);
    }
  }
  // Rules: causes and skills from keywords, title from the first words
  const parsed = withKeywords(text, CAUSES, SKILLS);
  const first = text.split(/[.!?\n]/)[0].trim();
  return {
    title: first.length > 4 && first.length <= 70 ? first.charAt(0).toUpperCase() + first.slice(1) : `${parsed.interests[0] ?? "Community"} Volunteer`,
    description: text,
    responsibilities: [],
    requirements: "",
    categories: parsed.interests.slice(0, 3),
    skills: parsed.skills.slice(0, 4),
    suggestedMinAge: null,
    source: "rules",
  };
}

// ─── Improve a description (facts can't change) ─────────────────────────────

const Improved = z.object({ description: z.string(), changes: z.array(z.string()).describe("2-4 short notes on what you changed") });

export async function improveDescription(original: string): Promise<{ description: string; changes: string[]; source: "ai" | "none"; rejected?: string }> {
  const text = original.trim().slice(0, 4000);
  if (!aiEnabled()) return { description: text, changes: [], source: "none" };
  const { data } = await askAIWithMeta(
    Improved,
    "Rewrite this volunteer listing so teens understand it quickly: clear first sentence about what they'll do, short sentences, friendly tone, " +
      "under 150 words. Keep every fact exactly as given (dates, times, places, ages, numbers, requirements). Don't add new facts. " +
      DATA_RULE,
    untrusted("listing description", text),
    { feature: "recruit-improve", maxTokens: 1500 }
  );
  // Number guard: the rewrite may not contain a number the original didn't have
  const allowed = text.match(/\d+(?:\.\d+)?/g) ?? [];
  const bad = unsupportedNumbers(data.description, allowed);
  if (bad.length) return { description: text, changes: [], source: "ai", rejected: `The rewrite added numbers that weren't in your text (${bad.join(", ")}), so we kept yours.` };
  return { description: data.description.trim(), changes: data.changes.slice(0, 4), source: "ai" };
}

// ─── Applicant summary against stated requirements ──────────────────────────

const Check = z.object({
  requirements: z.array(
    z.object({
      requirement: z.string().describe("One requirement, copied or closely paraphrased from the listing"),
      status: z.enum(["shown", "not shown"]).describe("'shown' only if the applicant's own words show it"),
      evidence: z.string().describe("If shown: the applicant's exact words that show it, copied character for character. Else empty."),
    })
  ),
  summary: z.string().describe("1-2 neutral sentences on what the applicant says they bring. No judgment, no recommendation, no score."),
});

export type ApplicantSummary = {
  requirements: { requirement: string; status: "shown" | "not shown"; evidence: string }[];
  summary: string;
  ageEligible: boolean | null;
  source: "ai" | "rules";
  note: string;
};

/** What the applicant wrote, minus anything identifying (no name, email, school or age). */
export function applicantText(a: { message: string | null; answers: string | null; student: { skills: string | null; interests: string | null; school?: string | null; user?: { name: string } | null } }) {
  const list = (raw: string | null) => {
    try {
      const v = JSON.parse(raw || "[]");
      return Array.isArray(v) ? v : [];
    } catch {
      return [];
    }
  };
  const answers = list(a.answers).map((x: { question?: string; answer?: string }) => `Q: ${x.question ?? ""}\nA: ${x.answer ?? ""}`);
  return blindText(
    redactForAI(
      [a.message && `Message: ${a.message}`, ...answers, list(a.student.skills).length && `Skills listed on profile: ${list(a.student.skills).join(", ")}`, list(a.student.interests).length && `Interests: ${list(a.student.interests).join(", ")}`]
        .filter(Boolean)
        .join("\n")
    ),
    { name: a.student.user?.name, school: a.student.school }
  );
}

/** Replaces the applicant's own name and school wherever they typed them, so the AI reads it name-blind. */
export function blindText(text: string, who: { name?: string | null; school?: string | null }) {
  const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  let out = text;
  if (who.school && who.school.trim().length >= 3) out = out.replace(new RegExp(escape(who.school.trim()), "gi"), "[school]");
  const names = (who.name ?? "").split(/\s+/).filter((p) => p.length >= 2);
  for (const n of names) out = out.replace(new RegExp(`\\b${escape(n)}\\b`, "gi"), "[name]");
  return out;
}

function requirementList(o: { requirements: string | null; requiredSkills: { isRequired: boolean; skill: { name: string } }[] }): string[] {
  const fromText = (o.requirements ?? "")
    .split(/[\n;•]|\.\s/)
    .map((s) => s.replace(/^[-*\s]+/, "").trim())
    .filter((s) => s.length > 3 && !/^source \(public\)/i.test(s))
    // Age is checked by our code, not by reading what the applicant wrote
    .filter((s) => !/\b(ages?|years? old|\d+\+)\b/i.test(s));
  return [...fromText, ...o.requiredSkills.filter((s) => s.isRequired).map((s) => `Skill: ${s.skill.name}`)].slice(0, 8);
}

export async function summarizeApplicant(applicationId: string, organizationId: string): Promise<ApplicantSummary | null> {
  const a = await prisma.application.findFirst({
    where: { id: applicationId, opportunity: { organizationId } },
    include: { opportunity: { include: { requiredSkills: { include: { skill: true } } } }, student: { select: { skills: true, interests: true, age: true, school: true, user: { select: { name: true } } } } },
  });
  if (!a) return null;
  const o = a.opportunity;
  const reqs = requirementList(o);
  const text = applicantText(a);
  const age = a.student.age;
  const ageEligible = age == null ? null : (o.minAge == null || age >= o.minAge) && (o.maxAge == null || age <= o.maxAge);
  const note = "Checks only the requirements your listing states, using the applicant's own words. Names, school and contact details are never sent to the AI. You decide.";
  if (!reqs.length) return { requirements: [], summary: "Your listing doesn't state specific requirements, so there's nothing to check.", ageEligible, source: "rules", note };

  if (aiEnabled() && text.trim()) {
    try {
      const { data } = await askAIWithMeta(
        Check,
        "You help a volunteer organization read an application. For each listed requirement, say whether the applicant's own words show it, and quote them. " +
          "Do not judge, rank, score, or recommend accepting or rejecting. Do not guess about anything the applicant didn't write, " +
          "and don't consider names, gender, ethnicity, religion, disability, family, income or school. " +
          DATA_RULE,
        `${untrusted("listing requirements", reqs.map((r, i) => `${i + 1}. ${r}`).join("\n"))}\n\n${untrusted("application", text)}`,
        { feature: "recruit-applicant-summary", maxTokens: 1500, cacheMs: 3600000 }
      );
      return {
        // A "shown" needs a quote that really is in the application; otherwise it's "not shown"
        requirements: data.requirements.slice(0, 8).map((r) =>
          r.status === "shown" && quoteIsInText(r.evidence, text) ? { ...r, evidence: r.evidence.trim() } : { requirement: r.requirement, status: "not shown" as const, evidence: "" }
        ),
        summary: data.summary.trim().slice(0, 400),
        ageEligible,
        source: "ai",
        note,
      };
    } catch (err) {
      console.error("AI applicant summary failed, using rules:", err);
    }
  }
  // Rules: a requirement is "shown" when its key words appear in what they wrote
  const lower = text.toLowerCase();
  return {
    requirements: reqs.map((r) => {
      const words = r.toLowerCase().replace(/^skill:\s*/, "").split(/\W+/).filter((w) => w.length > 3);
      const hit = words.find((w) => lower.includes(w));
      const at = hit ? lower.indexOf(hit) : -1;
      return { requirement: r, status: hit ? ("shown" as const) : ("not shown" as const), evidence: at >= 0 ? text.slice(Math.max(0, at - 30), at + 50).trim() : "" };
    }),
    summary: "Keyword check (the AI isn't on): a requirement counts as shown when its key words appear in the application.",
    ageEligible,
    source: "rules",
    note,
  };
}

// ─── Matched volunteers and invitations ─────────────────────────────────────

/** Students the matching engine thinks fit a listing well and who haven't applied. Ids stay on the server. */
async function matchedStudents(opportunityId: string, demo: boolean) {
  const o = await prisma.volunteerOpportunity.findUnique({ where: { id: opportunityId }, include: SCORING_INCLUDE });
  if (!o) return { listing: null, eligible: 0, strong: [] as { id: string; userId: string; score: number }[] };
  const students = await prisma.studentProfile.findMany({
    where: {
      applications: { none: { opportunityId } },
      // Demo listings only reach demo students, and real listings only real students
      user: { status: "ACTIVE", ...(demo ? { email: { endsWith: `@${DEMO_DOMAIN}` } } : { NOT: { email: { endsWith: `@${DEMO_DOMAIN}` } } }) },
    },
    select: { id: true, userId: true },
    orderBy: { updatedAt: "desc" },
    take: 300,
  });
  let eligible = 0;
  const strong: { id: string; userId: string; score: number }[] = [];
  for (const s of students) {
    const ctx = await loadStudentContext(s.id);
    if (!ctx) continue;
    const sc = scoreListing(ctx, o);
    if (sc.hiddenBecause || sc.outsideAge) continue;
    eligible++;
    if (sc.score >= 60) strong.push({ id: s.id, userId: s.userId, score: sc.score });
  }
  strong.sort((a, b) => b.score - a.score);
  return { listing: o, eligible, strong };
}

/** Counts only: how many eligible students exist, and how many are strong matches. */
export async function matchedVolunteerCounts(opportunityId: string, demo: boolean) {
  const { eligible, strong } = await matchedStudents(opportunityId, demo);
  return { eligible, strongMatches: strong.length };
}

const Message = z.object({ message: z.string().describe("Under 70 words, warm, specific about what volunteers do; no links, no contact details") });

export async function draftRecruitMessage(opportunityId: string, organizationId: string): Promise<{ message: string; source: "ai" | "rules" }> {
  const o = await prisma.volunteerOpportunity.findFirst({ where: { id: opportunityId, organizationId }, include: { organization: { select: { name: true } } } });
  if (!o) throw new Error("Not found");
  const title = stripDemoMarker(o.title) ?? o.title;
  if (aiEnabled()) {
    try {
      const { data } = await askAIWithMeta(
        Message,
        "Write a short invitation from a nonprofit to high-school students whose interests fit a volunteer opportunity. " +
          "Be warm and specific, mention what they'd do, and invite them to look at the listing. Don't promise anything the listing doesn't say. " +
          "No links, emails, phone numbers or social media. " +
          DATA_RULE,
        untrusted("listing", `${title} at ${o.organization.name}\n${(stripDemoMarker(o.description) ?? "").slice(0, 1200)}`),
        { feature: "recruit-message", maxTokens: 800 }
      );
      return { message: data.message.trim().slice(0, 500), source: "ai" };
    } catch (err) {
      console.error("AI recruitment message failed, using a template:", err);
    }
  }
  return { message: `${o.organization.name} is looking for volunteers for "${title}". Based on your interests, we think you'd be a great fit. Take a look and apply if it works for you!`, source: "rules" };
}

export const RECRUIT_LIMITS = { recipients: 25, perListingDays: 7 };

/**
 * Sends an approved invitation to the strongest matched students who haven't applied (up to 25),
 * at most once a week per listing. The organization only learns how many got it.
 */
export async function sendRecruitMessage(opts: { organizationId: string; opportunityId: string; sentById: string; body: string; demoOrg: boolean }) {
  const body = opts.body.trim().replace(/https?:\/\/\S+/g, "").slice(0, 500);
  if (body.length < 20) return { error: "Write a little more (at least 20 characters)." };
  // Same safety rules as new listings: no money, personal contact, private places
  const flags = ruleFlags(body);
  if (flags.length) return { error: `This message can't be sent: ${flags.map((f) => `"${f.evidence}"`).join(", ")} looks like ${flags[0].why.toLowerCase()}` };
  const o = await prisma.volunteerOpportunity.findFirst({ where: { id: opts.opportunityId, organizationId: opts.organizationId }, include: { organization: { select: { name: true } } } });
  if (!o) return { error: "Not found" };
  if (hasEnded(o)) return { error: "This event has ended." };
  const recent = await prisma.recruitmentMessage.findFirst({ where: { opportunityId: o.id, createdAt: { gte: new Date(Date.now() - RECRUIT_LIMITS.perListingDays * 86400000) } } });
  if (recent) return { error: "You already sent an invitation for this listing this week. Students get at most one a week per listing." };
  const { strong } = await matchedStudents(o.id, opts.demoOrg);
  const to = strong.slice(0, RECRUIT_LIMITS.recipients);
  if (!to.length) return { error: "No strongly matched students who haven't applied yet. Try again after more students join." };
  const title = stripDemoMarker(o.title) ?? o.title;
  for (const s of to) {
    await notify(s.userId, { title: `${o.organization.name} invites you: ${title}`, body, link: `/opportunities/${o.id}` }).catch(() => {});
  }
  await prisma.recruitmentMessage.create({ data: { organizationId: opts.organizationId, opportunityId: o.id, sentById: opts.sentById, body, recipients: to.length } });
  return { sent: to.length };
}

// ─── Strategies and performance ─────────────────────────────────────────────

/** Plain, explainable advice from the demand forecast and the listing itself. */
export function recruitmentStrategies(p: Prediction, l: { description: string; minAge: number | null; daysOfWeek: string | null; startTime: string | null; skillTags: string | null }, matched: { strongMatches: number }): string[] {
  const out: string[] = [];
  if (p.risk !== "low") {
    const best = p.byNotice[p.byNotice.length - 1];
    if (best.expected > p.expected + 0.5) out.push(`Post or share it ${p.recommendedNoticeDays}+ days ahead: the model expects about ${best.expected} sign-ups with a month's notice versus ${p.expected} now.`);
    if (matched.strongMatches > 0) out.push(`Invite the ${matched.strongMatches} students who are strong matches and haven't applied (one message a week).`);
    if ((l.minAge ?? 13) >= 18) out.push("Most ServiceHeroLink volunteers are 13-17. If teens can safely do part of this, a 16+ role would reach far more of them.");
    let days: string[] = [];
    try {
      days = JSON.parse(l.daysOfWeek || "[]");
    } catch {}
    if (days.length && !days.some((d) => d === "Saturday" || d === "Sunday")) out.push("Weekend shifts draw the most students; consider adding a Saturday option.");
    if (l.startTime && (l.startTime < "08:00" || l.startTime >= "19:00")) out.push("Very early or late start times draw fewer volunteers; a mid-morning or after-school time may fill faster.");
  }
  if ((l.description ?? "").length < 200) out.push("Your description is short. Listings that say exactly what volunteers will do and why it matters are easier to say yes to (try 'Improve with AI').");
  if (!l.skillTags || l.skillTags === "[]") out.push("Mention the skills volunteers will build (teamwork, leadership…): students can filter by skills they want to grow.");
  return out.slice(0, 4);
}

export async function recruitmentPerformance(organizationId: string) {
  const listings = await prisma.volunteerOpportunity.findMany({
    where: { organizationId, status: { notIn: ["REMOVED"] } },
    select: {
      id: true,
      title: true,
      createdAt: true,
      spotsAvailable: true,
      spotsFilled: true,
      applications: { select: { status: true, createdAt: true }, orderBy: { createdAt: "asc" } },
      recruitmentMessages: { select: { createdAt: true, recipients: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 40,
  });
  return listings.map((l) => {
    const apps = l.applications;
    const accepted = apps.filter((a) => a.status === "ACCEPTED" || a.status === "COMPLETED").length;
    const first = apps[0]?.createdAt;
    const invites = l.recruitmentMessages.reduce((n, m) => n + m.recipients, 0);
    // Applications that came in within 7 days after an invitation (correlation, not proof it caused them)
    const afterInvite = apps.filter((a) => l.recruitmentMessages.some((m) => a.createdAt >= m.createdAt && a.createdAt.getTime() - m.createdAt.getTime() <= 7 * 86400000)).length;
    return {
      id: l.id,
      title: stripDemoMarker(l.title) ?? l.title,
      applications: apps.length,
      accepted,
      acceptanceRate: apps.length ? Math.round((accepted / apps.length) * 100) : null,
      daysToFirstApplicant: first ? Math.round((first.getTime() - l.createdAt.getTime()) / 86400000) : null,
      fillPct: l.spotsAvailable ? Math.round((l.spotsFilled / l.spotsAvailable) * 100) : null,
      invitationsSent: invites,
      applicationsWithin7DaysOfInvite: afterInvite,
    };
  });
}

