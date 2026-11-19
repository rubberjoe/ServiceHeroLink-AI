import { z } from "zod/v4";
import { prisma } from "@/lib/prisma";
import { aiEnabled, aiProvider, askClaude, mapLimit, quoteIsInText } from "@/lib/ai";
import { CAREER_SKILLS, SKILL_BLURBS, isCareerSkill, type CareerSkill, type SkillTag } from "@/lib/skills";
import { stripDemoMarker } from "@/lib/utils";
import { isNegatedAt } from "@/lib/negation";

/**
 * Feature 1: AI skill tags for every listing.
 *
 * Pipeline: listing text → Claude reads it with the fixed 8-skill list and a required JSON
 * shape → our code keeps only skills on the list whose evidence quote really appears in
 * the listing (hallucination guard) → saved on the listing → used by the growth formula.
 * keywordTags() is the simple baseline the AI is measured against (scripts/eval-tagger.ts).
 */

export type Setting = "indoor" | "outdoor" | "both" | "unknown";
export type TagResult = { tags: SkillTag[]; setting: Setting; source: "ai" | "keywords" | "org" };

type ListingText = { title: string; description: string; requirements?: string | null };

/** The text both taggers read: title, description and requirements, minus import bookkeeping. */
export function listingText(l: ListingText): string {
  const clean = (t: string | null | undefined) =>
    (stripDemoMarker(t) ?? "")
      .replace(/Source \(public\):\s*\S+/gi, "")
      .replace(/\s+\n/g, "\n")
      .trim();
  return [l.title, clean(l.description), clean(l.requirements)].filter(Boolean).join("\n");
}

// ─── Baseline: keyword rules ────────────────────────────────────────────────

// Each entry matches at the start of a word ("tutor" matches "tutoring", "app" does not match "apply").
const SKILL_WORDS: Record<CareerSkill, string[]> = {
  Communication: ["greet", "answer questions", "talk", "speak", "tours?\\b", "guided?\\b", "guides\\b", "explain", "read to", "phone", "welcom", "shoppers", "visitor", "guests", "patrons", "translat", "present", "customer", "interact", "check-?in", "front desk", "chat with", "engage with", "conversation", "assist (?:visitors|guests|patrons|clients|shoppers)", "outreach", "informat(?:ion|ive) (?:table|booth)"],
  Teamwork: ["team", "together", "alongside", "crew", "group", "sort", "pack", "stock", "set ?up", "assist staff", "support staff", "help staff", "collaborat", "cooperat", "work with (?:other|staff|fellow)", "fellow volunteers", "assembl", "distribut", "event support"],
  Leadership: ["lead", "coach", "mentor", "teach", "supervis", "organiz(?:e|es|ing)\\b", "coordinat", "train(?:s|ing)? (?:new|other|volunteers|kids|children|students)", "captain", "tutor", "role model", "oversee", "in charge", "run (?:a|the) (?:station|table|activity|game)"],
  "Critical thinking": ["problem", "solv", "plan(?:s|ning)?\\b", "research", "decid", "troubleshoot", "analyz", "science", "data\\b", "experiment", "evaluat", "assess", "figure out", "creative"],
  Professionalism: ["orientation", "background check", "reliab", "commit", "on time", "punctual", "responsib", "confidential", "training required", "dependab", "dress code", "attend (?:a )?training", "consistent", "follow (?:safety )?(?:rules|procedures|guidelines|instructions)", "minimum of \\d", "every week", "weekly shift"],
  Technology: ["computer", "tech\\b", "technolog", "digital", "website", "social media", "data entry", "software", "apps?\\b", "coding", "photo", "video", "spreadsheet", "database", "tablet", "laptop", "excel", "graphic design", "online (?:tools|platform|forms?|database)"],
  "Equity & inclusion": ["disabilit", "special needs", "divers", "refugee", "immigrant", "seniors?\\b", "elderly", "inclusi", "accessib", "low-income", "in need", "homeless", "veteran", "neighbors", "bilingual", "spanish", "underserved", "families facing", "food insecur", "all backgrounds", "cultures", "multicultural", "cross-cultural", "wheelchair"],
  "Career & self-development": ["learn", "gain experience", "career", "develop", "explor", "hands-on", "skills", "resume", "résumé", "letter of recommendation", "reference", "certificat", "internship", "behind the scenes"],
};
const wordRe = (w: string) => new RegExp(`\\b${w}`, "gi");

// "No tutoring experience needed" still means the role tutors; only a negated keyword with no
// such prerequisite wording after it ("no phone calls", "not a teaching role") is dropped.
const PREREQ_AFTER = /^[\w\s-]{0,30}\b(?:experience|required|necessary|needed|expected|a must)\b/i;
function liveMatches(w: string, text: string): RegExpExecArray[] {
  return Array.from(text.matchAll(wordRe(w))).filter(
    (m) => !isNegatedAt(text, m.index!) || PREREQ_AFTER.test(text.slice(m.index! + m[0].length))
  ) as RegExpExecArray[];
}

const OUTDOOR = ["outdoor", "outside", "park", "garden", "trail", "prairie", "river", "creek", "forest", "farm", "cleanup", "clean-up", "planting", "restoration", "nature", "field"];
const INDOOR = ["library", "museum", "hospital", "pantry", "office", "kitchen", "store", "shop", "warehouse", "classroom", "indoor", "center", "gallery"];

function guessSetting(lower: string): Setting {
  const out = OUTDOOR.some((w) => new RegExp(`\\b${w}(?!ing)`).test(lower));
  const inn = INDOOR.some((w) => new RegExp(`\\b${w}`).test(lower));
  return out && inn ? "both" : out ? "outdoor" : inn ? "indoor" : "unknown";
}

export function keywordTags(l: ListingText): TagResult {
  const text = listingText(l);
  const tags: SkillTag[] = [];
  for (const skill of CAREER_SKILLS) {
    const hits = SKILL_WORDS[skill]
      .map((w) => liveMatches(w, text)[0])
      .filter((m): m is RegExpExecArray => !!m)
      .sort((a, b) => a.index - b.index);
    if (!hits.length) continue;
    // Evidence: the whole word that matched, straight from the listing text
    const first = hits[0];
    const end = text.slice(first.index).search(/[^\w-]|$/);
    tags.push({
      skill,
      level: Math.min(3, hits.length) as 1 | 2 | 3,
      evidence: text.slice(first.index, first.index + Math.max(first[0].length, end)),
      confidence: Math.min(0.9, 0.3 + 0.2 * hits.length),
    });
  }
  return { tags, setting: guessSetting(` ${text.toLowerCase()} `), source: "keywords" };
}

// ─── The AI tagger ──────────────────────────────────────────────────────────

const TagSchema = z.object({
  skills: z.array(
    z.object({
      skill: z.enum(CAREER_SKILLS),
      level: z.number().int().min(1).max(3).describe("How much the role builds this skill: 1 = a little, 2 = some, 3 = a lot"),
      evidence: z.string().describe("Exact words copied from the listing that show this skill. Copy them character for character."),
      confidence: z.number().min(0).max(1),
    })
  ),
  setting: z.enum(["indoor", "outdoor", "both", "unknown"]).describe("Where the volunteering happens"),
});

const TAG_SYSTEM =
  "You read volunteer listings for high-school students and say which career-readiness skills the role builds. " +
  "Use only these skills:\n" +
  CAREER_SKILLS.map((s) => `- ${s}: ${SKILL_BLURBS[s]}`).join("\n") +
  "\nOnly include a skill when the listing's own words show it. For each one, copy the exact words from the listing " +
  "as evidence (a short phrase is best). Do not guess from the organization's name alone. Most listings build 1 to 4 skills.";

/** Keeps only skills on the list whose quote really appears in the listing. One tag per skill. */
export function validateTags(raw: { skill: string; level: number; evidence: string; confidence: number }[], text: string): SkillTag[] {
  const best = new Map<CareerSkill, SkillTag>();
  for (const s of raw) {
    if (!isCareerSkill(s.skill)) continue; // only skills on the list
    if (!quoteIsInText(s.evidence, text)) continue; // quote must really be there
    const level = Math.min(3, Math.max(1, Math.round(s.level))) as 1 | 2 | 3;
    const tag = { skill: s.skill, level, evidence: s.evidence.trim(), confidence: Math.max(0, Math.min(1, s.confidence)) };
    const prev = best.get(s.skill);
    if (!prev || tag.confidence > prev.confidence) best.set(s.skill, tag);
  }
  return Array.from(best.values());
}

export async function aiTags(l: ListingText): Promise<TagResult> {
  const text = listingText(l);
  const out = await askClaude(TagSchema, TAG_SYSTEM, text);
  return { tags: validateTags(out.skills, text), setting: out.setting, source: "ai" };
}

/** AI when a key is set, keyword rules otherwise (or if the AI call fails). */
export async function tagListing(l: ListingText): Promise<TagResult> {
  if (aiEnabled()) {
    try {
      return await aiTags(l);
    } catch (err) {
      console.error("AI skill tagging failed, using keyword rules:", err);
    }
  }
  return keywordTags(l);
}

export async function saveTags(opportunityId: string, r: TagResult) {
  await prisma.volunteerOpportunity.update({
    where: { id: opportunityId },
    data: { skillTags: JSON.stringify(r.tags), skillTagSource: r.source, setting: r.setting, skillTaggedAt: new Date() },
  });
}

// Bump this when SKILL_WORDS changes, so the next deploy re-tags listings with the new rules.
const KEYWORD_RULES_UPDATED = new Date("2026-10-17T18:45:00Z");

/**
 * Tags every listing that has no tags yet. When the AI is available it also re-tags
 * listings that were only tagged by keyword rules, so adding the API key upgrades them all.
 * Without it, listings tagged by an older version of the keyword rules are re-tagged.
 */
export async function tagAllListings(opts: { force?: boolean } = {}) {
  const useAi = aiEnabled();
  const listings = await prisma.volunteerOpportunity.findMany({
    where: opts.force
      ? {}
      : {
          OR: [
            { skillTags: null },
            useAi
              ? { skillTagSource: { notIn: ["ai", "org"] } }
              : { skillTagSource: "keywords", skillTaggedAt: { lt: KEYWORD_RULES_UPDATED } },
          ],
        },
    select: { id: true, title: true, description: true, requirements: true },
    orderBy: { createdAt: "desc" },
  });
  // Gemini's free tier is ~10 requests a minute: upgrade a small batch per deploy (newest first)
  // instead of every listing at once. Untagged listings still all get keyword tags now.
  if (useAi && !opts.force && aiProvider() === "gemini") {
    const cap = Math.max(0, Number(process.env.GEMINI_TAGS_PER_DEPLOY ?? 8));
    const untagged = listings.filter((_, i) => i >= cap);
    const keep = new Set((await prisma.volunteerOpportunity.findMany({ where: { id: { in: untagged.map((l) => l.id) }, skillTags: null }, select: { id: true } })).map((l) => l.id));
    for (const l of untagged.filter((l) => keep.has(l.id))) await saveTags(l.id, keywordTags(l));
    listings.splice(cap);
  }
  let ai = 0;
  let keywords = 0;
  await mapLimit(listings, 4, async (l) => {
    const r = await tagListing(l);
    await saveTags(l.id, r);
    if (r.source === "ai") ai++;
    else keywords++;
  });
  return { tagged: listings.length, ai, keywords };
}
