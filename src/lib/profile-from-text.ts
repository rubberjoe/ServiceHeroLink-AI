import { z } from "zod/v4";
import { DAYS, TIMES } from "@/lib/causes";
import { aiEnabled, askClaude, redactForAI } from "@/lib/ai";
import { CAREER_SKILLS, cleanGoalSkills, type CareerSkill } from "@/lib/skills";
import { clauses, normalize, startsWord } from "@/lib/negation";

export type ParsedProfile = {
  age: number | null;
  zipCode: string | null;
  interests: string[];
  skills: string[];
  days: string[];
  times: string[];
  travel: number | null;
  summary: string;
  goalSkills: CareerSkill[];
  source: "ai" | "keywords";
};

/**
 * Turns "I'm 16, love animals, free Saturday mornings near 60187" into profile fields.
 * Uses Claude when ANTHROPIC_API_KEY is set; otherwise a simple keyword reader, so the
 * feature still works in a demo with no key. The ZIP code is always read by our own code
 * and removed before the text goes to the AI.
 */
export async function profileFromText(text: string, categories: string[], skills: string[]): Promise<ParsedProfile> {
  if (aiEnabled()) {
    try {
      return await withClaude(text, categories, skills);
    } catch (err) {
      console.error("AI profile failed, using keyword reader:", err);
    }
  }
  return withKeywords(text, categories, skills);
}

async function withClaude(text: string, categories: string[], skills: string[]): Promise<ParsedProfile> {
  const Schema = z.object({
    age: z.number().int().nullable().describe("Age in years if stated, else null"),
    interests: z.array(z.string()).describe("Causes from the allowed list that fit what they care about"),
    skills: z.array(z.string()).describe("Skills from the allowed list they clearly have"),
    days: z.array(z.enum(DAYS as [string, ...string[]])).describe("Days they said they are free; weekends = Saturday and Sunday"),
    times: z.array(z.enum(TIMES)).describe("Parts of the day they are free"),
    travel: z.number().int().nullable().describe("How many miles they will travel if stated or clearly implied, else null"),
    goalSkills: z
      .array(z.enum(CAREER_SKILLS))
      .describe("Career skills they say they want to get better at or build (not ones they already have); empty if not said"),
    summary: z.string().describe("One friendly sentence, addressed to the student, saying what you understood"),
  });

  const p = await askClaude(
    Schema,
    "You fill in a volunteer-matching profile for a high-school student from their own description. " +
      "Only use the allowed values. Leave a field empty or null when the student did not say it; never guess an age. " +
      "Location details were removed for privacy; ignore placeholders like [zip].\n" +
      `Allowed causes: ${categories.join(", ")}\nAllowed skills: ${skills.join(", ")}`,
    redactForAI(text),
    { maxTokens: 2000 }
  );
  const pick = (allowed: string[], got: string[]) => allowed.filter((a) => got.some((g) => g.toLowerCase() === a.toLowerCase()));
  return {
    ...p,
    interests: pick(categories, p.interests),
    skills: pick(skills, p.skills),
    age: p.age != null && p.age >= 10 && p.age <= 100 ? p.age : null,
    zipCode: /\b(\d{5})\b/.exec(text)?.[1] ?? null,
    goalSkills: cleanGoalSkills(p.goalSkills),
    travel: p.travel != null ? Math.min(50, Math.max(1, p.travel)) : null,
    source: "ai",
  };
}

// Words that point to a cause, for the no-key fallback. Keys are lowercase category names.
// Each word matches at the start of a word ("art" doesn't fire on "start"); words may use regex.
const CAUSE_WORDS: Record<string, string[]> = {
  animals: ["animal", "dogs?\\b", "puppy", "puppies", "cats?\\b", "kitten", "pets?\\b", "zoo", "horse", "wildlife", "birds?\\b", "vet\\b", "veterinar"],
  environment: ["environment", "nature", "outdoor", "outside", "parks?\\b", "trees?\\b", "garden", "climate", "clean ?up", "recycl", "planet", "earth\\b", "hiking", "trail"],
  education: ["tutor", "teach", "(?<!after )(?<!after-)school", "read(?:ing)?\\b", "math", "homework", "library", "books?\\b"],
  youth: ["kids?\\b", "child", "youth", "camps?\\b", "mentor", "little ones", "babysit"],
  "food assistance": ["food", "pantry", "pantries", "meals?\\b", "hunger", "cook", "kitchen", "bak(?:e|ing)\\b"],
  healthcare: ["hospital", "health", "medical", "medicine", "doctor", "nurs(?:e|ing)\\b", "pre-?med", "clinic"],
  "senior assistance": ["senior", "elderly", "older (?:people|adults)", "grandparent", "nursing home", "retirement home"],
  "arts & culture": ["arts?\\b", "artist", "music", "museum", "paint", "theater", "theatre", "draw", "drama", "dance", "crafts?\\b", "photograph", "sing"],
  history: ["history", "museum", "historic", "heritage"],
  "sports & recreation": ["sports?\\b", "soccer", "basketball", "baseball", "softball", "football", "volleyball", "tennis", "hockey", "swim", "coach", "recreation", "athlet", "running"],
  stem: ["stem\\b", "science", "coding", "code\\b", "robot", "engineer", "computer", "tech\\b", "technology", "math"],
  housing: ["housing", "habitat", "build(?:ing)? homes", "homeless", "construction"],
  veterans: ["veteran", "military"],
  "disability services": ["disab", "special needs", "accessib", "wheelchair", "special olympics", "autis"],
  "community service": ["community", "neighbor", "help out", "helping people"],
};
const SKILL_WORDS: Record<string, string[]> = {
  "animal care": ["animal", "dogs?\\b", "pets?\\b", "cats?\\b"],
  driving: ["drive", "driving", "driver'?s? licen", "licen[cs]e", "my car\\b", "have a car"],
  leadership: ["lead", "captain", "president", "in charge"],
  teamwork: ["team"],
  "customer service": ["customer", "cashier", "retail", "barista", "waiter", "waitress", "server\\b"],
  organization: ["organiz", "sort", "organis"],
  lifting: ["lift", "strong", "heavy"],
  "outdoor work": ["outdoor", "outside", "garden", "yard ?work"],
  sports: ["sports?\\b", "soccer", "basketball", "football", "baseball"],
};

export function withKeywords(text: string, categories: string[], skills: string[]): ParsedProfile {
  const t = normalize(text);
  const has = (w: string) => startsWord(t, w);
  // Read one clause at a time: "I love animals but hate sports" → animals only;
  // "I don't have a license" → no driving; "free weekends but not Sundays" → Saturday.
  const parts = clauses(text, "pos");
  const liked = parts.filter((c) => c.polarity !== "neg");
  const disliked = parts.filter((c) => c.polarity === "neg");
  const inLiked = (words: string[]) => liked.some((c) => words.some((w) => startsWord(c.text, w)));
  const inDisliked = (words: string[]) => disliked.some((c) => words.some((w) => startsWord(c.text, w)));
  const interests = categories.filter((c) => inLiked(CAUSE_WORDS[c.toLowerCase()] ?? [c.toLowerCase()]));
  const skillHits = skills.filter((s) => inLiked(SKILL_WORDS[s.toLowerCase()] ?? [s.toLowerCase()]));

  const dayWords = (d: string) => [`${d.toLowerCase()}s?\\b`, ...(d === "Sunday" || d === "Wednesday" ? [] : [`${d.toLowerCase().slice(0, 3)}\\b`])];
  const groupOf = (d: string) => (DAYS.indexOf(d) >= 5 ? ["weekends?\\b"] : ["weekdays?\\b", "after school", "school days?\\b", "during the week"]);
  const days = DAYS.filter((d) => {
    const own = dayWords(d);
    if (inDisliked(own)) return false; // "but not Sundays"
    return inLiked(own) || (inLiked(groupOf(d)) && !inDisliked(groupOf(d)));
  });
  const times = TIMES.filter((x) => inLiked([`${x}s?\\b`]) && !inDisliked([`${x}s?\\b`])).concat(
    inLiked(["after school"]) && !has("afternoons?\\b") ? ["afternoon" as const] : []
  );

  const age = Number(/\b(1[0-9]|[2-9][0-9])\s*(?:years?\s*old|yo\b|y\/o)/.exec(t)?.[1] ?? /\bi am\s+(1[0-9])\b/.exec(t)?.[1] ?? NaN);
  const zip = /\b(\d{5})\b/.exec(t)?.[1] ?? null;
  const travel = Number(/(\d{1,2})\s*(?:mi\b|miles?)/.exec(t)?.[1] ?? NaN);

  const bits = [
    interests.length ? `you care about ${interests.slice(0, 3).join(", ").toLowerCase()}` : "",
    days.length ? `you're free on ${days.length === 7 ? "any day" : days.join(", ")}` : "",
  ].filter(Boolean);
  return {
    age: Number.isFinite(age) ? age : null,
    zipCode: zip,
    interests,
    skills: skillHits,
    days,
    times,
    travel: Number.isFinite(travel) ? Math.min(50, Math.max(1, travel)) : null,
    summary: bits.length ? `Got it: ${bits.join(" and ")}.` : "I couldn't pick much out of that. Try mentioning causes you like and the days you're free.",
    goalSkills: keywordGoals(text),
    source: "keywords",
  };
}

// "I want to get better at public speaking" → Communication. Only counts in a sentence with a
// wanting phrase, and never in a clause that refuses it ("I don't want to lead").
const GOAL_WORDS: [CareerSkill, string[]][] = [
  ["Communication", ["public speaking", "speaking", "speak up", "talking to (?:people|strangers|adults)", "communicat", "presentations?\\b", "presenting", "shy\\b", "conversations?\\b", "confiden"]],
  ["Leadership", ["lead", "in charge", "mentor", "take charge", "being a role model"]],
  ["Teamwork", ["teamwork", "working with others", "work with others", "team", "collaborat", "cooperat"]],
  ["Technology", ["tech\\b", "technology", "coding", "code\\b", "computer", "programming", "software", "digital"]],
  ["Critical thinking", ["problem solving", "problem-solving", "solving problems", "critical thinking", "decision", "think on my feet", "planning"]],
  ["Professionalism", ["responsib", "on time", "professional", "time management", "reliab", "organized", "work ethic"]],
  ["Equity & inclusion", ["inclusion", "inclusive", "different backgrounds", "different cultures", "diversity", "empathy", "understanding others"]],
  ["Career & self-development", ["career", "figure out what i want", "future job", "college", "resume", "résumé", "experience\\b"]],
];
const WANTING = /\b(?:want to|would like to|hope to|trying to|try to|wish i|get better|improve|learn|work on|practice|grow|build|develop|gain|become|be better|more confident|goal)\b/;
const REFUSING = /\b(?:not want|not interested|no interest|never want|hate|do not like|would rather not)\b/;

export function keywordGoals(text: string): CareerSkill[] {
  const found = new Set<CareerSkill>();
  for (const sentence of normalize(text).split(/[.!?\n]+/)) {
    if (!WANTING.test(sentence)) continue;
    // "I'm shy and want to get better at talking to people": the shy part counts, the
    // refusing part of "I want to lead but don't want to code" does not.
    for (const c of clauses(sentence)) {
      if (REFUSING.test(c.text)) continue;
      for (const [skill, words] of GOAL_WORDS) if (words.some((w) => startsWord(c.text, w))) found.add(skill);
    }
  }
  return Array.from(found).slice(0, 3);
}
