/**
 * Shared helpers for the no-key keyword readers: split text into clauses and tell whether
 * each clause is negative ("no", "don't", "can't", "hate", "scared of"), positive ("love",
 * "fine with") or a double negative that really means yes ("don't mind", "not afraid of").
 *
 *   "I love animals, but kids scare me"  →  [pos "i love animals"] [neg "kids scare me"]
 *   "I'm not afraid of dogs"             →  [pos]
 *   "no Fridays or Saturdays"            →  [neg "no fridays"] [neg "saturdays"]  (inherits)
 */

export type Polarity = "neg" | "pos";
export type Clause = { text: string; polarity: Polarity | null };

/** Lowercases and spells contractions one way, so "dont", "don’t" and "do not" all match. */
export function normalize(text: string): string {
  return ` ${text
    .toLowerCase()
    .replace(/[‘’`]/g, "'")
    .replace(/\b(do|does|did|is|are|was|were|would|could|should|have|has|had)\s?n'?t\b/g, "$1 not")
    .replace(/\bcan'?t\b|\bcan not\b/g, "cannot")
    .replace(/\bwon'?t\b/g, "will not")
    .replace(/\bain'?t\b/g, "is not")
    .replace(/\bi'?m\b/g, "i am")
    .replace(/\bi'?d\b/g, "i would")
    .replace(/\bwanna\b/g, "want to")
    .replace(/\s+/g, " ")} `;
}

// "Yes" phrases that contain a negative word. Checked first.
const DOUBLE_NEG =
  /\b(?:do not|did not|would not|will not) mind\b|\bnot (?:afraid|scared|worried|nervous|bothered|opposed|against)\b|\bno (?:problem|issue|issues|trouble)\b|\bnot a problem\b|\bnever had (?:a|any) problem\b|\bnot bad\b|\bcannot wait\b|\bwhy not\b/;

const NEG =
  /\b(?:no|not|never|nothing|none|nope|nobody|without|cannot|avoid|avoiding|skip|hate|hates|dislike|dislikes|detest|allergic|allergy|allergies|afraid|scared|scare|scares|scary|fear|fears|terrified|freak|nervous|anxious|uncomfortable|faint|gross|grosses|disgust|squeamish|asthma|phobia|sad|depress|stressful|hard for me|too hard|tough for me|difficult|impossible|busy|unable|rather not|prefer not|stay away|keep away|sick of|tired of|bored|boring|anything but|except|nor)\b/;

const POS =
  /\b(?:love|loves|like|likes|enjoy|enjoys|into|prefer|interested|passionate|care about|fine|ok|okay|cool|alright|good with|happy to|glad to|want|would like|wish|hope|excited|fun|great|awesome|favorite|can do|works for me|work for me|free|available|open to|down for|only|just)\b/;

export function clausePolarity(clause: string): Polarity | null {
  const c = ` ${clause} `;
  if (DOUBLE_NEG.test(c)) return "pos";
  if (NEG.test(c)) return "neg";
  if (POS.test(c)) return "pos";
  if (/\bworks?(?: best| well| great)?\s*$/.test(c.trimEnd())) return "pos"; // "afternoons work"
  return null;
}

// Words that start a new clause. "but"/"except" also flip the mood for an unmarked clause.
const FLIP = /^(?:but|except|although|though|however|whereas|yet)\b/;

/**
 * Splits normalized text into clauses. A clause with no marker of its own inherits the mood
 * of the one before ("no Fridays or Saturdays"), flipped after "but" ("love dogs but cats").
 * `fallback` is the mood of an unmarked first clause (the avoid box is negative by default).
 */
export function clauses(text: string, fallback: Polarity | null = null): Clause[] {
  const t = normalize(text)
    // keep "between 3 and 6" and "3 or 4" together
    .replace(/\b(between \d{1,2}(?::\d\d)?\s*(?:am|pm)?) and (\d)/g, "$1 to $2")
    .replace(/(\d) or (\d)/g, "$1-$2");
  const parts = t
    .split(/[!?;,\n()]+|\.(?!\d)|(?<!\d):(?!\d)|\s(?=(?:but|except|although|though|however|whereas|yet|and|or|because|so|plus|also)\b)/)
    .map((p) => p.trim())
    .filter(Boolean);
  const out: Clause[] = [];
  let prev: Polarity | null = fallback;
  for (const raw of parts) {
    const flips = FLIP.test(raw);
    const joined = /^(?:and|or|nor|plus)\b/.test(raw);
    const p = raw.replace(/^(?:and|or|nor|because|so|plus|also)\s+/, "");
    const own = clausePolarity(p);
    // Only list items ("no Fridays, Saturdays or Sundays") carry the mood forward; a clause
    // that is a thought of its own ("I wasn't late, I got there early") starts fresh.
    const carries = joined || p.split(" ").length <= 3;
    const polarity = own ?? (flips ? (prev === "neg" ? "pos" : prev === "pos" ? "neg" : null) : carries ? prev : fallback);
    out.push({ text: ` ${p} `, polarity });
    prev = polarity;
  }
  return out;
}

/** Word-start match ("tutor" matches "tutoring"; "art" doesn't match "start"). Words may use regex. */
export const startsWord = (text: string, w: string) => new RegExp(`\\b${w}`).test(text);

// Words that cancel a keyword right after them: "no fee", "never ask for", "not required".
const CANCEL = /\b(?:no|not|never|without|none|nor)\b(?:\s+\S+){0,3}\s*$/;

/**
 * True when the match at `index` is cancelled by a negative word up to four words before it
 * in the same clause, e.g. "No background check needed" or "we never ask for your address".
 */
export function isNegatedAt(text: string, index: number): boolean {
  const before = normalize(text.slice(Math.max(0, index - 60), index).split(/[.!?;,:\n]|\bbut\b/).pop() ?? "").trimEnd();
  return CANCEL.test(before) && !DOUBLE_NEG.test(before);
}
