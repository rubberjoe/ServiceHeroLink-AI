import { z } from "zod/v4";
import { aiEnabled, askAI, DATA_RULE, untrusted } from "@/lib/ai";
import { tagListing, listingText, validateTags } from "@/lib/skill-tagger";
import type { SkillTag } from "@/lib/skills";

/**
 * The organization's listing assistant. It never changes or saves anything by itself:
 *   - Missing info: rule checks on the form's fields, plus questions a teen or parent
 *     would still have (AI, phrased as questions, so it can't add facts).
 *   - Suggested skill tags: the same quote-checked tagger used everywhere. The organization
 *     approves each tag; only approved tags are saved with the listing.
 */

export type ListingFields = {
  title: string;
  description: string;
  requirements?: string | null;
  address?: string | null;
  city?: string | null;
  zipCode?: string | null;
  isRemote?: boolean;
  startDate?: string | null;
  startTime?: string | null;
  endTime?: string | null;
  daysOfWeek?: string[];
  minAge?: number | null;
  spotsAvailable?: number | null;
};

export type Gap = { field: string; issue: string; by: "rules" | "ai" };
export type ListingCheck = { missing: Gap[]; suggestedTags: SkillTag[]; tagSource: "ai" | "keywords" | "org" };

export function ruleGaps(f: ListingFields): Gap[] {
  const g: Gap[] = [];
  const add = (field: string, issue: string) => g.push({ field, issue, by: "rules" });
  const desc = (f.description ?? "").trim();
  if ((f.title ?? "").trim().length < 8) add("Title", "Make the title say what volunteers do (e.g. “Sort food at the pantry”).");
  if (desc.length < 120) add("Description", "The description is short. Say what volunteers will do, who they help, and what a shift looks like.");
  if (!f.isRemote && !(f.address?.trim() || f.city?.trim() || f.zipCode?.trim())) add("Location", "Add an address, city or ZIP so students can see how far it is.");
  if (!f.startDate && !(f.daysOfWeek ?? []).length) add("Schedule", "Add a date or the days it happens.");
  if (!f.startTime) add("Time", "Add a start time.");
  if (f.minAge == null) add("Age", "Add a minimum age so students know if they can join.");
  if (!f.spotsAvailable || f.spotsAvailable < 1) add("Spots", "Add how many volunteers you need.");
  if (!/\b(wear|bring|dress|closed[- ]toe|clothes|shoes|gloves|water|lunch|provided)\b/i.test(`${desc} ${f.requirements ?? ""}`)) {
    add("What to bring", "Say what to wear or bring (or that everything is provided).");
  }
  if (!/\b(train|show you|teach|orientation|no experience|beginner|first[- ]time|we'?ll explain)\b/i.test(`${desc} ${f.requirements ?? ""}`)) {
    add("Training", "Say whether beginners are welcome and if there's training.");
  }
  return g;
}

const Questions = z.object({
  questions: z.array(z.string()).describe("Up to 4 short questions a teen volunteer or their parent would still have after reading this listing. Only things the listing doesn't answer. Questions only, no suggested answers."),
});

export async function checkListing(f: ListingFields): Promise<ListingCheck> {
  const missing = ruleGaps(f);
  const lt = { title: f.title, description: f.description, requirements: f.requirements };
  const [tags, ai] = await Promise.all([
    tagListing(lt),
    aiEnabled() && f.description.trim().length >= 40
      ? askAI(
          Questions,
          "You review volunteer listings written by nonprofits for high-school students. List what's unclear or missing. " +
            "Don't repeat things the listing already says. Never invent details about the organization. " +
            DATA_RULE,
          untrusted("listing", listingText(lt).slice(0, 4000)),
          { feature: "org-listing-check", maxTokens: 800 }
        ).catch(() => null)
      : Promise.resolve(null),
  ]);
  const seen = new Set(missing.map((m) => m.issue.toLowerCase()));
  for (const q of (ai?.questions ?? []).slice(0, 4)) {
    const t = q.replace(/https?:\/\/\S+/g, "").replace(/<[^>]+>/g, "").trim().slice(0, 160);
    if (t.length > 8 && !seen.has(t.toLowerCase())) missing.push({ field: "A volunteer might ask", issue: t, by: "ai" });
  }
  return { missing, suggestedTags: tags.tags, tagSource: tags.source };
}

/** Tags the organization approved, re-checked against the listing text (quotes must be in it). */
export function approvedTags(raw: unknown, l: { title: string; description: string; requirements?: string | null }): SkillTag[] | null {
  if (!Array.isArray(raw)) return null;
  const items = raw
    .filter((t): t is Record<string, unknown> => !!t && typeof t === "object")
    .slice(0, 8)
    .map((t) => ({ skill: String(t.skill ?? ""), level: Number(t.level ?? 2), evidence: String(t.evidence ?? ""), confidence: Number(t.confidence ?? 0.8) }));
  return validateTags(items, listingText(l));
}
