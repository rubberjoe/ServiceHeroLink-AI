import path from "path";
import { prisma } from "@/lib/prisma";
import { stripDemoMarker } from "@/lib/utils";

/**
 * Feature 4: matching by meaning, with embeddings.
 *
 * A small free model (all-MiniLM-L6-v2, run by transformers.js inside our own server, no
 * paid API) turns text into 384 numbers so that texts with similar meaning point the same
 * way. "I love little kids" lands near "Early Childhood Program Volunteer" even though no
 * tag says "kids". Listings are embedded once and saved; a student's profile is embedded
 * when they save it. Cosine similarity is blended into the Interests part of fit.
 *
 * If the model can't load (or DISABLE_EMBEDDINGS=true), everything still works without it.
 */

export const EMBED_MODEL = "Xenova/all-MiniLM-L6-v2";

type Extractor = (texts: string[], opts: { pooling: "mean"; normalize: boolean }) => Promise<{ tolist(): number[][] }>;
let extractor: Promise<Extractor | null> | null = null;

async function getExtractor(): Promise<Extractor | null> {
  if (process.env.DISABLE_EMBEDDINGS === "true") return null;
  extractor ??= (async () => {
    try {
      const { pipeline, env } = await import("@huggingface/transformers");
      // Cache the model inside the app folder: downloaded once during the build, reused at runtime.
      env.cacheDir = path.join(process.cwd(), ".models");
      const pipe = await pipeline("feature-extraction", EMBED_MODEL, { dtype: "q8" });
      return pipe as unknown as Extractor;
    } catch (err) {
      console.error("Embedding model unavailable; meaning-based matching is off:", err);
      return null;
    }
  })();
  return extractor;
}

/** Unit-length vectors, one per text, or null if the model is unavailable. */
export async function embed(texts: string[]): Promise<number[][] | null> {
  const ex = await getExtractor();
  if (!ex || !texts.length) return null;
  const out = await ex(texts, { pooling: "mean", normalize: true });
  return out.tolist().map((v) => v.map((x) => Math.round(x * 1e5) / 1e5));
}

/** Cosine similarity. Our vectors are already unit length, so this is the dot product. */
export function cosine(a: number[], b: number[]): number | null {
  if (!a?.length || a.length !== b?.length) return null;
  let dot = 0;
  for (let i = 0; i < a.length; i++) dot += a[i] * b[i];
  return dot;
}

/**
 * Raw cosine numbers bunch together (every listing is about "volunteering"), so we scale them
 * per student: their 10th-percentile listing maps to 0 and their closest listing to 1.
 * Returns null when there isn't enough to compare.
 */
export function makeSemanticScaler(profile: number[], listings: number[][]): ((v: number[]) => number | null) | null {
  if (!profile?.length) return null;
  const sims = listings.map((v) => cosine(profile, v)).filter((x): x is number => x != null).sort((a, b) => a - b);
  if (sims.length < 5) return null;
  const lo = sims[Math.floor(sims.length * 0.1)];
  // Top end = their best match, not the 90th percentile: clamping the top made the best ~10%
  // tie at 1.0, so the order among the closest listings (the ones that get shown) was lost
  const hi = sims[sims.length - 1];
  if (hi - lo < 1e-6) return null;
  return (v) => {
    const s = cosine(profile, v);
    return s == null ? null : Math.max(0, Math.min(1, (s - lo) / (hi - lo)));
  };
}

export function listingEmbedText(l: { title: string; description: string }) {
  return `${l.title}. ${(stripDemoMarker(l.description) ?? "").replace(/Source \(public\):\s*\S+/gi, "").trim()}`;
}

/**
 * The profile text we embed: what the student wrote about themselves and the causes and
 * skills they picked. No name, email or ZIP. Goal skills are left out on purpose: the growth
 * score handles those, and generic skill words would make every listing look alike.
 */
/**
 * Takes names out of text before it is embedded, so a name can't change anyone's matches
 * (the fairness evaluation found that "My name is Emily…" and "My name is Jamal…" moved the
 * meaning vector). Removes "my name is X", "I'm X," greetings and the student's own name.
 */
export function withoutNames(text: string, ownName?: string | null): string {
  const lead = "(?:[Mm]y name is|[Mm]y name's|[Cc]all me|[Tt]his is|(?:[Hh]i|[Hh]ello|[Hh]ey)[,!]?\\s+(?:[Ii]'?m|[Ii] am))";
  let out = text.replace(new RegExp(`\\b${lead}\\s+[A-Z][a-z'-]+(?:\\s+[A-Z][a-z'-]+)?[,.!]?`, "g"), "");
  const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  for (const n of (ownName ?? "").split(/\s+/).filter((x) => x.length >= 2)) {
    out = out.replace(new RegExp(`\\b${escape(n)}\\b`, "gi"), "");
  }
  return out.replace(/\s{2,}/g, " ").replace(/^[\s.,!]+/, "").trim();
}

export function profileEmbedText(p: { bio?: string | null; interests?: string | null; skills?: string | null }, ownName?: string | null) {
  const list = (raw: string | null | undefined) => {
    try {
      const v = JSON.parse(raw || "[]");
      return Array.isArray(v) ? v.join(", ") : "";
    } catch {
      return "";
    }
  };
  const bio = withoutNames((stripDemoMarker(p.bio) ?? "").replace(/fictional demo student\.?\s*not a real person\.?/i, "").trim(), ownName);
  return [bio, list(p.interests) && `I care about ${list(p.interests)}.`, list(p.skills) && `I'm good at ${list(p.skills)}.`]
    .filter(Boolean)
    .join(" ");
}

export async function embedProfile(profileId: string) {
  const p = await prisma.studentProfile.findUnique({ where: { id: profileId }, select: { bio: true, interests: true, skills: true, user: { select: { name: true } } } });
  if (!p) return;
  const text = profileEmbedText(p, p.user.name);
  const vec = text.length >= 3 ? (await embed([text]))?.[0] : undefined;
  await prisma.studentProfile.update({ where: { id: profileId }, data: { embedding: vec ?? [] } });
}

/** Embeds listings that have no vector yet (or all of them with force). */
export async function embedAllListings(opts: { force?: boolean } = {}) {
  const listings = await prisma.volunteerOpportunity.findMany({
    where: opts.force ? {} : { embedding: { isEmpty: true } },
    select: { id: true, title: true, description: true },
  });
  if (!listings.length) return { embedded: 0 };
  let done = 0;
  for (let i = 0; i < listings.length; i += 16) {
    const batch = listings.slice(i, i + 16);
    const vecs = await embed(batch.map(listingEmbedText));
    if (!vecs) return { embedded: done, unavailable: true };
    await prisma.$transaction(batch.map((l, j) => prisma.volunteerOpportunity.update({ where: { id: l.id }, data: { embedding: vecs[j] } })));
    done += batch.length;
  }
  return { embedded: done };
}
