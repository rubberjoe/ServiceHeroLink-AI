import { prisma } from "@/lib/prisma";
import { canonicalCauses } from "@/lib/causes";
import { cosine, embed } from "@/lib/embeddings";
import { stripDemoMarker } from "@/lib/utils";
import { notEndedWhere } from "@/lib/listing-dates";

/**
 * A student found a volunteer flyer. Before they save it as their own plan, look for the same
 * (or a very similar) opportunity already on the site, so they can apply there instead and get
 * verified hours. Every point a match gets comes with a reason the student can read.
 */

export type FlyerDetails = {
  title: string;
  organizationName?: string;
  description?: string;
  city?: string;
  zipCode?: string;
  startDate?: string; // YYYY-MM-DD
  categories?: string[];
};

export type CandidateListing = {
  id: string;
  title: string;
  description: string;
  organizationName: string;
  city: string | null;
  zipCode: string | null;
  startDate: Date | null;
  startTime: string | null;
  endTime: string | null;
  daysOfWeek: string | null;
  categories: string[];
  embedding: number[];
};

export type FlyerMatch = {
  id: string;
  title: string;
  organizationName: string;
  city: string | null;
  startDate: string | null;
  startTime: string | null;
  endTime: string | null;
  score: number;
  likelySame: boolean;
  reasons: string[];
};

// Words that say nothing about which opportunity it is
const FILLER = new Set(
  "a an and the of for to in at on with by our your is are be we us you volunteer volunteers volunteering opportunity opportunities help needed wanted join event day inc org organization program".split(" ")
);

export function words(text: string | null | undefined): string[] {
  return (text ?? "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 1 && !FILLER.has(w))
    .map((w) => (w.length > 4 && w.endsWith("s") ? w.slice(0, -1) : w)); // pantries ≈ pantrie, shelters ≈ shelter
}

/** Share of words two names have in common (Dice coefficient, 0 to 1). */
export function overlap(a: string | null | undefined, b: string | null | undefined): number {
  const A = new Set(words(a));
  const B = new Set(words(b));
  if (!A.size || !B.size) return 0;
  let same = 0;
  A.forEach((w) => B.has(w) && same++);
  return (2 * same) / (A.size + B.size);
}

const SHOW_AT = 0.3;
const LIKELY_SAME_AT = 0.6;

/** Scores one listing against the flyer. `semantic` is the cosine between their embeddings, if known. */
export function scoreCandidate(f: FlyerDetails, l: CandidateListing, semantic: number | null): { score: number; reasons: string[] } {
  let score = 0;
  const reasons: string[] = [];

  const org = overlap(f.organizationName, l.organizationName);
  if (org >= 0.6) {
    score += 0.35;
    reasons.push(`Same organization: ${l.organizationName}`);
  } else if (org >= 0.34) {
    score += 0.15;
    reasons.push(`Similar organization name: ${l.organizationName}`);
  }

  const title = overlap(f.title, l.title);
  score += 0.25 * title;
  if (title >= 0.5) reasons.push("Similar title");

  if (f.startDate && l.startDate) {
    if (l.startDate.toISOString().slice(0, 10) === f.startDate) {
      score += 0.2;
      reasons.push("Same date");
    }
  } else if (f.startDate && l.daysOfWeek) {
    const day = new Date(`${f.startDate}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" });
    if (l.daysOfWeek.includes(day)) {
      score += 0.05;
      reasons.push(`Also happens on ${day}s`);
    }
  }

  if (f.zipCode && l.zipCode && f.zipCode === l.zipCode) {
    score += 0.1;
    reasons.push("Same ZIP code");
  } else if (f.city && l.city && f.city.trim().toLowerCase() === l.city.trim().toLowerCase()) {
    score += 0.07;
    reasons.push(`Also in ${l.city}`);
  }

  const causes = canonicalCauses(f.categories ?? []).filter((c) => l.categories.includes(c));
  if (causes.length) {
    score += Math.min(0.1, 0.05 * causes.length);
    reasons.push(`Same cause: ${causes.join(", ")}`);
  }

  if (semantic != null) {
    // MiniLM similarity: ~0.35 is "both are volunteering", ~0.75 is "describes the same thing"
    const s = Math.max(0, Math.min(1, (semantic - 0.35) / 0.4));
    score += 0.25 * s;
    if (s >= 0.5) reasons.push("Very similar description");
  }

  return { score: Math.round(score * 100) / 100, reasons };
}

/** Ranks candidate listings for a flyer; returns up to 3 worth showing. */
export function rankMatches(f: FlyerDetails, candidates: CandidateListing[], flyerVector: number[] | null): FlyerMatch[] {
  return candidates
    .map((l) => {
      const semantic = flyerVector && l.embedding.length === flyerVector.length ? cosine(flyerVector, l.embedding) : null;
      const { score, reasons } = scoreCandidate(f, l, semantic);
      return {
        id: l.id,
        title: stripDemoMarker(l.title) ?? l.title,
        organizationName: l.organizationName,
        city: l.city,
        startDate: l.startDate ? l.startDate.toISOString().slice(0, 10) : null,
        startTime: l.startTime,
        endTime: l.endTime,
        score,
        likelySame: score >= LIKELY_SAME_AT,
        reasons,
      };
    })
    .filter((m) => m.score >= SHOW_AT && m.reasons.length > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
}

/** Looks through every open listing on the site for ones like this flyer. */
export async function findSimilarListings(f: FlyerDetails): Promise<FlyerMatch[]> {
  const rows = await prisma.volunteerOpportunity.findMany({
    where: { status: "OPEN", AND: [notEndedWhere()] },
    select: {
      id: true,
      title: true,
      description: true,
      city: true,
      zipCode: true,
      startDate: true,
      startTime: true,
      endTime: true,
      daysOfWeek: true,
      embedding: true,
      organization: { select: { name: true } },
      categories: { select: { category: { select: { name: true } } } },
    },
  });
  const candidates: CandidateListing[] = rows.map((r) => ({
    ...r,
    organizationName: r.organization.name,
    categories: r.categories.map((c) => c.category.name),
  }));
  const vec = await embed([[f.title, f.organizationName, f.description].filter(Boolean).join(". ")])
    .then((v) => v?.[0] ?? null)
    .catch(() => null);
  return rankMatches(f, candidates, vec);
}
