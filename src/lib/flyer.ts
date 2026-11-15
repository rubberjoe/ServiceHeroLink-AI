import { z } from "zod/v4";
import { askClaude } from "@/lib/ai";
import { CAUSES, DAYS } from "@/lib/causes";

/**
 * Add-on B: snap a flyer, get a listing. Small organizations post on paper flyers, not in
 * apps. The AI reads a photo of the flyer and fills in the listing form; our code checks the
 * answer (no dates in the past, a real 5-digit ZIP, sane times and ages) and the organization
 * reviews everything before tapping Post. Students use the same reader to look up a flyer they
 * found (see flyer-match.ts).
 */

const FlyerSchema = z.object({
  title: z.string().describe("A short listing title, like 'Food Pantry Volunteer'"),
  organizationName: z.string().nullable().describe("The organization or group running it, exactly as on the flyer, or null"),
  description: z.string().describe("2-4 sentences describing what volunteers will do, using the flyer's information only"),
  requirements: z.string().nullable().describe("Requirements stated on the flyer (age, training, what to bring), or null"),
  address: z.string().nullable(),
  city: z.string().nullable(),
  state: z.string().nullable().describe("2-letter US state code"),
  zipCode: z.string().nullable(),
  startDate: z.string().nullable().describe("YYYY-MM-DD if a date is shown, else null"),
  startTime: z.string().nullable().describe("24-hour HH:MM, else null"),
  endTime: z.string().nullable().describe("24-hour HH:MM, else null"),
  daysOfWeek: z.array(z.enum(DAYS as [string, ...string[]])),
  minAge: z.number().int().nullable(),
  spotsAvailable: z.number().int().nullable().describe("How many volunteers are needed, if the flyer says (e.g. 'We need 15 volunteers' = 15), else null"),
  maxAge: z.number().int().nullable(),
  categories: z.array(z.enum(CAUSES as [string, ...string[]])).describe("1-3 causes that fit"),
  readable: z.boolean().describe("False if the image is not a volunteer flyer or is too blurry to read"),
});

export type FlyerFields = {
  title: string;
  organizationName: string;
  description: string;
  requirements: string;
  address: string;
  city: string;
  state: string;
  zipCode: string;
  startDate: string;
  startTime: string;
  endTime: string;
  daysOfWeek: string[];
  minAge: number | null;
  spotsAvailable: number | null;
  maxAge: number | null;
  categories: string[];
};

const MEDIA = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;
type Media = (typeof MEDIA)[number];

export async function readFlyer(dataUrl: string, today = new Date()): Promise<{ fields: FlyerFields; warnings: string[] } | { error: string }> {
  const m = /^data:(image\/[a-z]+);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!m || !(MEDIA as readonly string[]).includes(m[1])) return { error: "Please upload a JPG, PNG, WebP or GIF photo." };
  if (m[2].length > 7_000_000) return { error: "That photo is too large. Try a smaller one." };

  const out = await askClaude(
    FlyerSchema,
    "You read a photo of a volunteer flyer and fill in a volunteer listing form for a person to review. " +
      `Today is ${today.toISOString().slice(0, 10)}. Only use what is on the flyer; leave a field null or empty if it isn't there. ` +
      "Do not include personal phone numbers or emails in the description.",
    [
      { type: "image", source: { type: "base64", media_type: m[1] as Media, data: m[2] } },
      { type: "text", text: "Fill in the listing from this flyer." },
    ],
    { maxTokens: 3000 }
  );
  if (!out.readable) return { error: "We couldn't read a volunteer flyer in that photo. Try a clearer, straight-on picture." };

  // Our code checks the AI's answer before it reaches the form
  const warnings: string[] = [];
  const hhmm = (t: string | null) => (t && /^([01]\d|2[0-3]):[0-5]\d$/.test(t) ? t : "");
  let startDate = out.startDate && /^\d{4}-\d{2}-\d{2}$/.test(out.startDate) ? out.startDate : "";
  if (startDate && startDate < today.toISOString().slice(0, 10)) {
    warnings.push(`The flyer's date (${startDate}) is in the past, so we left the date empty.`);
    startDate = "";
  }
  let zipCode = (out.zipCode ?? "").replace(/\D/g, "");
  if (zipCode && zipCode.length !== 5) {
    warnings.push("The ZIP code didn't look like a real 5-digit ZIP, so we left it empty.");
    zipCode = "";
  }
  const age = (a: number | null) => (a != null && a >= 10 && a <= 100 ? a : null);
  let minAge = age(out.minAge);
  let maxAge = age(out.maxAge);
  if (minAge != null && maxAge != null && minAge > maxAge) {
    warnings.push("The age range didn't make sense, so we cleared it.");
    minAge = maxAge = null;
  }
  const startTime = hhmm(out.startTime);
  let endTime = hhmm(out.endTime);
  if (startTime && endTime && endTime <= startTime) {
    warnings.push("The end time was before the start time, so we cleared it.");
    endTime = "";
  }
  if (!out.title.trim() || !out.description.trim()) warnings.push("Add a title and description before posting.");

  return {
    fields: {
      title: out.title.trim().slice(0, 200),
      organizationName: (out.organizationName ?? "").trim().slice(0, 200),
      description: out.description.trim().slice(0, 2000),
      requirements: (out.requirements ?? "").trim(),
      address: (out.address ?? "").trim(),
      city: (out.city ?? "").trim(),
      state: (out.state ?? "").trim().toUpperCase().slice(0, 2),
      zipCode,
      startDate,
      startTime,
      endTime,
      daysOfWeek: out.daysOfWeek,
      minAge,
      spotsAvailable: out.spotsAvailable != null && out.spotsAvailable >= 1 && out.spotsAvailable <= 500 ? out.spotsAvailable : null,
      maxAge,
      categories: out.categories.slice(0, 3),
    },
    warnings,
  };
}
