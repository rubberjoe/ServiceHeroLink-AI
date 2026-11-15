import { z } from "zod/v4";
import { aiEnabled, askClaude, redactForAI } from "@/lib/ai";
import { CAUSES, DAYS } from "@/lib/causes";
import { clauses, startsWord } from "@/lib/negation";

/**
 * Feature 3: make "avoid" really work.
 * The AI (or the keyword reader without a key) only translates what the student typed into
 * these rules. applyAvoid() is plain code that uses them as hard filters, so a listing the
 * student wants to avoid can never sneak into their recommendations.
 */

export type AvoidRules = {
  avoidCategories: string[]; // canonical causes
  earliestStart: string | null; // "HH:MM" — hide listings that start before this
  latestEnd: string | null; // "HH:MM" — hide listings that end after this
  avoidDays: string[];
  indoorOnly: boolean;
  outdoorOnly: boolean;
};

export const NO_RULES: AvoidRules = { avoidCategories: [], earliestStart: null, latestEnd: null, avoidDays: [], indoorOnly: false, outdoorOnly: false };

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Makes any object safe to use as rules: unknown causes/days dropped, bad times nulled. */
export function cleanRules(v: unknown): AvoidRules {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const list = (x: unknown, allowed: string[]) =>
    Array.isArray(x) ? allowed.filter((a) => x.some((y) => typeof y === "string" && y.toLowerCase() === a.toLowerCase())) : [];
  const time = (x: unknown) => (typeof x === "string" && HHMM.test(x) ? x : null);
  const indoorOnly = o.indoorOnly === true;
  return {
    avoidCategories: list(o.avoidCategories, CAUSES),
    earliestStart: time(o.earliestStart),
    latestEnd: time(o.latestEnd),
    avoidDays: list(o.avoidDays, DAYS),
    indoorOnly,
    outdoorOnly: !indoorOnly && o.outdoorOnly === true,
  };
}

export function parseStoredRules(raw: string | null | undefined): AvoidRules {
  if (!raw) return NO_RULES;
  try {
    return cleanRules(JSON.parse(raw));
  } catch {
    return NO_RULES;
  }
}

export function hasRules(r: AvoidRules) {
  return r.avoidCategories.length > 0 || r.avoidDays.length > 0 || !!r.earliestStart || !!r.latestEnd || r.indoorOnly || r.outdoorOnly;
}

const fmt = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 ? "AM" : "PM"}`;
};

/** Human-readable chips so the student can check what we understood. */
export function describeRules(r: AvoidRules): string[] {
  return [
    ...r.avoidCategories.map((c) => `No ${c}`),
    ...(r.earliestStart ? [`Nothing before ${fmt(r.earliestStart)}`] : []),
    ...(r.latestEnd ? [`Nothing after ${fmt(r.latestEnd)}`] : []),
    ...r.avoidDays.map((d) => `Not on ${d}s`),
    ...(r.indoorOnly ? ["Indoors only"] : []),
    ...(r.outdoorOnly ? ["Outdoors only"] : []),
  ];
}

// ─── Applying the rules (our code decides) ──────────────────────────────────

export type AvoidableListing = {
  categories?: { category: { name: string } }[];
  startTime?: string | null;
  endTime?: string | null;
  daysOfWeek?: string | null;
  setting?: string | null;
};

/** Returns why the listing is hidden, or null if it passes every rule. Unknown details never hide a listing. */
export function applyAvoid(r: AvoidRules, l: AvoidableListing): string | null {
  const cats = (l.categories ?? []).map((c) => c.category.name.toLowerCase());
  const hitCat = r.avoidCategories.find((c) => cats.includes(c.toLowerCase()));
  if (hitCat) return `You asked to avoid ${hitCat}`;
  if (r.earliestStart && l.startTime && HHMM.test(l.startTime) && l.startTime < r.earliestStart) return `Starts before ${fmt(r.earliestStart)}`;
  if (r.latestEnd && l.endTime && HHMM.test(l.endTime) && l.endTime > r.latestEnd) return `Ends after ${fmt(r.latestEnd)}`;
  if (r.avoidDays.length) {
    let days: string[] = [];
    try {
      days = JSON.parse(l.daysOfWeek || "[]");
    } catch {}
    const avoid = r.avoidDays.map((d) => d.toLowerCase());
    if (days.length && days.every((d) => avoid.includes(String(d).toLowerCase()))) return `Only on days you asked to avoid`;
  }
  if (r.indoorOnly && (l.setting === "outdoor" || l.setting === "both")) return "Outdoor work";
  if (r.outdoorOnly && (l.setting === "indoor" || l.setting === "both")) return "Indoor work";
  return null;
}

// ─── Translating words into rules ───────────────────────────────────────────

const RuleSchema = z.object({
  avoidCategories: z.array(z.enum(CAUSES as [string, ...string[]])).describe("Causes whose listings should be hidden"),
  earliestStart: z.string().nullable().describe("24-hour HH:MM. Hide listings starting before this. 'No mornings' = 12:00. Null if not stated."),
  latestEnd: z.string().nullable().describe("24-hour HH:MM. Hide listings ending after this. 'No evenings' = 17:00. Null if not stated."),
  avoidDays: z.array(z.enum(DAYS as [string, ...string[]])).describe("Days to avoid; weekends = Saturday and Sunday; weekdays = Monday to Friday"),
  indoorOnly: z.boolean().describe("True if they want to avoid outdoor work"),
  outdoorOnly: z.boolean().describe("True if they want to avoid indoor work"),
});

const RULE_SYSTEM =
  "A high-school student typed what they want to AVOID when volunteering. Turn it into filter rules. " +
  "Everything they wrote is something to avoid. Think about what each phrase implies: an allergy to cats or dogs means avoiding Animals; " +
  "being squeamish about blood or needles means avoiding Healthcare; 'I can't do mornings' means earliestStart 12:00; " +
  "'nothing before 9' means earliestStart 09:00; 'no late nights' means latestEnd 20:00. Only set what they actually said; leave the rest empty, null or false.\n" +
  `Causes: ${CAUSES.join(", ")}`;

export async function rulesFromText(text: string): Promise<{ rules: AvoidRules; source: "ai" | "keywords" }> {
  const t = text.trim().slice(0, 500);
  if (!t) return { rules: NO_RULES, source: "keywords" };
  if (aiEnabled()) {
    try {
      const out = await askClaude(RuleSchema, RULE_SYSTEM, redactForAI(t), { maxTokens: 1500 });
      return { rules: cleanRules(out), source: "ai" };
    } catch (err) {
      console.error("AI avoid rules failed, using keyword reader:", err);
    }
  }
  return { rules: keywordRules(t), source: "keywords" };
}

/**
 * The simple baseline: word lists and time patterns, read one clause at a time.
 * Everything typed in the avoid box is something to avoid, except clauses that say what the
 * student likes ("I love animals", "I don't mind kids"), which are skipped, and clauses that
 * say what they can only do ("only weekends work", "I'm only free 3-6pm"), which avoid the rest.
 * Words may use regex; each matches at the start of a word ("art" doesn't fire on "start").
 */
const CAUSE_WORDS: Record<string, string[]> = {
  Animals: ["animal", "dogs?\\b", "puppy", "puppies", "cats?\\b", "kitten", "pets?\\b", "zoo", "horse", "fur\\b", "dander", "birds?\\b", "reptile", "snake", "rabbit", "litter box", "vet\\b", "veterinar", "shelter animals", "kennel"],
  "Arts & Culture": ["arts?\\b", "artsy", "crafts?\\b", "painting\\b", "museum", "theater", "theatre", "drama", "music", "concert", "choir", "dance", "dancing", "gallery"],
  "Community Service": ["community service", "community events?"],
  "Disability Services": ["disab", "special needs", "wheelchair", "autis", "special olympics"],
  Education: ["tutor", "teach", "school ?work", "homework", "classroom", "lesson", "reading to", "after-school program"],
  Environment: ["environment", "garden", "trash", "litter\\b", "cleanup", "clean-up", "clean up", "planting", "plant trees", "weeding", "weeds", "recycl", "compost", "prairie", "trail", "nature", "parks?\\b"],
  "Family Support": ["family support", "foster", "parenting"],
  "Food Assistance": ["food", "pantry", "pantries", "soup kitchen", "kitchen", "cooking", "meals?\\b", "groceries", "grocery", "hunger", "serving food", "dishes"],
  Healthcare: ["hospital", "blood", "needle", "shots?\\b", "medical", "sick people", "sick kids", "illness", "germs", "clinic", "doctor", "nurse", "nursing\\b", "patients?\\b", "hospice", "injur", "vomit", "puke"],
  History: ["history", "historic", "heritage", "archive"],
  Housing: ["housing", "construction", "build(?:ing)? houses", "building homes", "habitat", "power tools", "hammer", "roofing", "drywall", "homeless shelter"],
  "Senior Assistance": ["senior", "elderly", "old people", "old folks", "older people", "older adults", "nursing home", "retirement home", "assisted living", "grandparent"],
  "Sports & Recreation": ["sports?\\b", "athlet", "soccer", "basketball", "football", "baseball", "softball", "volleyball", "hockey", "tennis", "gym\\b", "running", "races?\\b", "5k", "marathon", "exercise"],
  STEM: ["stem\\b", "coding", "code\\b", "robot", "science", "math", "engineer", "computer", "tech\\b", "technology"],
  Veterans: ["veteran", "military", "troops"],
  Youth: ["kids?\\b", "child", "toddler", "baby", "babies", "little ones", "babysit", "daycare", "day care", "preschool", "teenagers", "camps?\\b", "camp counselor"],
};

// Words that mean "outdoors" or "indoors" when they show up in what to avoid.
const OUTDOOR_WORDS = ["outdoor", "outside", "heat\\b", "hot weather", "the sun\\b", "sunburn", "bugs", "insects", "mosquito", "bees\\b", "spiders?", "rain\\b", "cold weather", "the cold\\b", "freezing", "weather", "hay fever", "pollen", "allergy season", "dirt\\b", "dirty", "mud\\b", "muddy", "sweat", "yard ?work", "manual labor"];
const INDOOR_WORDS = ["indoor", "inside", "stuck in", "cooped up", "office", "desk", "sitting (?:all day|around|still)", "a building", "being indoors"];

function to24(h: number, min: string | undefined, ampm: string | undefined, fallbackPm: boolean) {
  const pm = ampm ? ampm.toLowerCase().startsWith("p") : fallbackPm;
  const hh = (h % 12) + (pm ? 12 : 0);
  return `${String(hh).padStart(2, "0")}:${min ?? "00"}`;
}
const TIME = "(\\d{1,2})(?::([0-5]\\d))?\\s*(am|pm|a\\.m\\.|p\\.m\\.)?";
const NAMED_TIME: Record<string, string> = { noon: "12:00", midnight: "23:59", lunch: "12:00", dinner: "18:00", dark: "19:00", sunset: "19:00" };

// Whole words only. "Sun" and "Wed" are left out as abbreviations ("the sun", "wed" is rare).
const dayWord = (d: string) => {
  const full = d.toLowerCase();
  const short = full.slice(0, 3);
  return new RegExp(`\\b(${full}${short === "sun" || short === "wed" ? "" : `|${short}`})s?\\b`);
};
const WEEKDAYS = DAYS.slice(0, 5);
const WEEKEND = ["Saturday", "Sunday"];

function daysIn(t: string): string[] {
  let days = DAYS.filter((d) => dayWord(d).test(t));
  if (/\bweekends?\b|\bsat(?:urday)?s? (?:and|or|&) sun(?:day)?s?\b/.test(t)) days = days.concat(WEEKEND);
  if (/\bweekdays?\b|\bweeknights?\b|\bschool (?:nights?|days?)\b|\bduring the week\b|\bmon(?:day)?s? (?:through|thru|to|-) fri(?:day)?s?\b/.test(t)) days = days.concat(WEEKDAYS);
  return Array.from(new Set(days));
}

export function keywordRules(text: string): AvoidRules {
  const avoidCategories = new Set<string>();
  const avoidDays = new Set<string>();
  let earliestStart: string | null = null;
  let latestEnd: string | null = null;
  let outdoor = false; // avoid outdoor work
  let indoor = false; // avoid indoor work
  const later = (a: string | null, b: string) => (!a || b > a ? b : a);
  const sooner = (a: string | null, b: string) => (!a || b < a ? b : a);

  for (const { text: c, polarity } of clauses(text, "neg")) {
    const has = (w: string) => startsWord(c, w);
    const restricts = polarity === "pos" && /\b(?:only|just|free|available|works? for me|can do|best)\b/.test(c);

    if (polarity === "pos") {
      // Something they like is never avoided. "Only …" clauses avoid everything else.
      if (!restricts) continue;
      const days = daysIn(c);
      if (days.length) DAYS.filter((d) => !days.includes(d)).forEach((d) => avoidDays.add(d));
      const window = new RegExp(`(?:between|from)?\\s*${TIME}\\s*(?:-|to|until|till)\\s*${TIME}`).exec(c);
      const after = new RegExp(`\\b(?:after|from)\\s+${TIME}`).exec(c);
      const before = new RegExp(`\\b(?:before|until|till)\\s+${TIME}`).exec(c);
      if (window) {
        const endPm = window[6] ? window[6].startsWith("p") : Number(window[4]) < 12;
        earliestStart = later(earliestStart, to24(Number(window[1]), window[2], window[3] ?? (endPm && Number(window[1]) < Number(window[4]) ? "pm" : undefined), Number(window[1]) < 7));
        latestEnd = sooner(latestEnd, to24(Number(window[4]), window[5], window[6], Number(window[4]) < 12));
      } else {
        if (after) earliestStart = later(earliestStart, to24(Number(after[1]), after[2], after[3], Number(after[1]) < 12));
        if (before) latestEnd = sooner(latestEnd, to24(Number(before[1]), before[2], before[3], Number(before[1]) < 8));
      }
      if (!window && !after && !before) {
        if (has("mornings?\\b")) latestEnd = sooner(latestEnd, "12:00");
        if (has("afternoons?\\b")) earliestStart = later(earliestStart, "12:00");
        if (has("evenings?\\b") || has("nights?\\b")) earliestStart = later(earliestStart, "17:00");
        if (has("after school")) earliestStart = later(earliestStart, "15:00");
      }
      if (OUTDOOR_WORDS.slice(0, 2).some(has)) indoor = true;
      if (INDOOR_WORDS.slice(0, 2).some(has)) outdoor = true;
      continue;
    }

    // A clause to avoid (said so, or nothing said: the box is for things to avoid)
    CAUSES.filter((cause) => (CAUSE_WORDS[cause] ?? []).some(has)).forEach((cause) => avoidCategories.add(cause));

    const before = new RegExp(`\\b(?:before|earlier than)\\s+${TIME}`).exec(c);
    const after = new RegExp(`\\b(?:after|past|later than)\\s+${TIME}`).exec(c);
    const namedBefore = /\b(?:before|earlier than)\s+(noon|lunch)\b/.exec(c);
    const namedAfter = /\b(?:after|past|later than)\s+(noon|midnight|lunch|dinner|dark|sunset)\b/.exec(c);
    if (before) earliestStart = later(earliestStart, to24(Number(before[1]), before[2], before[3], Number(before[1]) < 7));
    else if (namedBefore) earliestStart = later(earliestStart, NAMED_TIME[namedBefore[1]]);
    else if (has("mornings?\\b") || has("morning person") || has("wake up early") || has("get up early")) earliestStart = later(earliestStart, "12:00");
    else if (has("early\\b")) earliestStart = later(earliestStart, "09:00");
    if (after) latestEnd = sooner(latestEnd, to24(Number(after[1]), after[2], after[3], Number(after[1]) < 12));
    else if (namedAfter) latestEnd = sooner(latestEnd, NAMED_TIME[namedAfter[1]]);
    else if (has("evenings?\\b")) latestEnd = sooner(latestEnd, "17:00");
    else if (has("(?<!school )nights?\\b") || has("late\\b") || has("curfew")) latestEnd = sooner(latestEnd, "20:00");
    if (has("afternoons?\\b") && !after && !before) latestEnd = sooner(latestEnd, "12:00");

    daysIn(c).forEach((d) => avoidDays.add(d));
    if (OUTDOOR_WORDS.some(has)) outdoor = true;
    if (INDOOR_WORDS.some(has)) indoor = true;
  }

  // Avoiding every day of the week would hide everything; that's not what anyone means.
  const days = avoidDays.size === 7 ? [] : Array.from(avoidDays);
  return cleanRules({
    avoidCategories: Array.from(avoidCategories),
    earliestStart,
    latestEnd: earliestStart && latestEnd && latestEnd <= earliestStart ? null : latestEnd,
    avoidDays: days,
    indoorOnly: outdoor && !indoor,
    outdoorOnly: indoor && !outdoor,
  });
}
