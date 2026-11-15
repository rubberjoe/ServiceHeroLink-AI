import { z } from "zod/v4";
import { aiEnabled, askClaude, quoteIsInText } from "@/lib/ai";
import { FLAG_LABELS, FLAG_TYPES, type FlagType, type SafetyFlag } from "@/lib/safety-flags";
import { isNegatedAt } from "@/lib/negation";

/**
 * Add-on A: safety check on new listings. Our users can be 13, so before a new listing goes
 * live we look for warning signs. Keyword rules always run (a safety net that never depends
 * on the AI); the AI adds anything the rules miss and must quote the words it's worried
 * about. A flagged listing waits for an admin instead of being posted.
 */

export { FLAG_TYPES, FLAG_LABELS, type FlagType, type SafetyFlag };

const RULES: { type: FlagType; re: RegExp; why: string }[] = [
  { type: "money", re: /\b(?:pay (?:a |the |to |for |us |\$)|payment|(?<!no )fees?\b|deposit|venmo|cash ?app|zelle|paypal|gift cards?|wire (?:money|transfer)|buy (?:a |your |their )(?:own )?(?:\w+ )?(?:kit|uniform|starter|supplies)|registration cost)|\$\s?\d+/i, why: "Volunteers should never have to pay to help." },
  { type: "personal_info", re: /\b(home address|social security|ssn|text me|dm me|snap(?:chat)?|instagram|tiktok|whatsapp|send (?:a )?(?:photo|picture|selfie)|your phone number|personal (?:phone|email))/i, why: "Listings shouldn't ask minors for personal contact details or photos." },
  { type: "unsafe_for_minors", re: /\b(alcohol|beer|wine\b|casino|firearms?|guns?\b|chainsaws?|power tools?|on the roof|roofing|overnight|sleep ?over|hazardous|unsupervised|ride in my car|alone with)/i, why: "This task may not be safe for a teenager." },
  { type: "private_location", re: /\b(my (?:house|home|apartment|place)|private residence|meet (?:me )?(?:at|in) (?:a|my) (?:car|van)|address (?:given|sent) (?:later|privately)|location (?:shared|sent) (?:after|privately))/i, why: "The meeting place should be public and listed." },
];

export function ruleFlags(text: string): SafetyFlag[] {
  const out: SafetyFlag[] = [];
  for (const r of RULES) {
    // Skip mentions that say the opposite: "we never ask for your home address", "no alcohol"
    const m = Array.from(text.matchAll(new RegExp(r.re.source, "gi"))).find((x) => !isNegatedAt(text, x.index!));
    if (m) out.push({ type: r.type, evidence: m[0], why: r.why, by: "rules" });
  }
  return out;
}

const FlagSchema = z.object({
  flags: z.array(
    z.object({
      type: z.enum(FLAG_TYPES),
      evidence: z.string().describe("The exact words from the listing that raise the concern, copied exactly"),
      why: z.string().describe("One short sentence explaining the concern"),
    })
  ),
});

const SYSTEM =
  "You review new volunteer listings on an app used by students as young as 13, before they go live. Flag only real warning signs:\n" +
  "- money: volunteers are asked to pay, donate, or buy something to take part\n" +
  "- personal_info: asks for a home address, personal phone, social media, photos, or other private details\n" +
  "- unsafe_for_minors: tasks unsafe for a teen (alcohol, weapons, dangerous tools or heights, overnight stays, being alone with an adult)\n" +
  "- private_location: meeting at a private home or vehicle, or a location that is hidden until later\n" +
  "Normal things like orientation, background checks by the organization, lifting boxes, or a minimum age are NOT warning signs. " +
  "Most listings have no flags. Copy the exact words from the listing for each flag.";

export async function checkListingSafety(l: { title: string; description: string; requirements?: string | null; address?: string | null }) {
  const text = [l.title, l.description, l.requirements, l.address].filter(Boolean).join("\n");
  const flags = ruleFlags(text);
  if (aiEnabled()) {
    try {
      const out = await askClaude(FlagSchema, SYSTEM, text, { maxTokens: 1500 });
      for (const f of out.flags) {
        // Only keep AI flags we can point to in the listing, and don't repeat a rule flag
        if (quoteIsInText(f.evidence, text) && !flags.some((x) => x.type === f.type)) flags.push({ ...f, by: "ai" });
      }
    } catch (err) {
      console.error("AI safety check failed; keyword rules still applied:", err);
    }
  }
  return { flagged: flags.length > 0, flags };
}

export function parseFlags(raw: string | null | undefined): SafetyFlag[] {
  try {
    const v = JSON.parse(raw || "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
