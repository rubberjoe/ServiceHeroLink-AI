import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { CAUSES } from "@/lib/causes";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * A listing or shift date. These are saved as midnight UTC ("2026-10-24" → 2026-10-24T00:00Z),
 * so they must be shown in UTC too; in Central time midnight UTC is still the day before.
 */
export function formatDate(date: Date | string | null | undefined): string {
  if (!date) return "TBD";
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** A moment in time (when something was created or sent), shown in the viewer's own time zone. */
export function formatTimestamp(date: Date | string | null | undefined): string {
  if (!date) return "";
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

/** "Under 1 mi" instead of "0 mi" (two places in the same ZIP code share one map point). */
export function formatMiles(miles: number, long = false): string {
  if (miles < 1) return long ? "Less than 1 mile away" : "Under 1 mi";
  const n = Math.round(miles * 10) / 10;
  return long ? `${n} ${n === 1 ? "mile" : "miles"} away` : `${n} mi`;
}

/** "1 open spot", "3 open spots". */
export function spotsText(n: number): string {
  return `${n} open ${n === 1 ? "spot" : "spots"}`;
}

export function formatTime(time: string | null | undefined): string {
  if (!time) return "";
  const [h, m] = time.split(":");
  const hour = parseInt(h, 10);
  const ampm = hour >= 12 ? "PM" : "AM";
  const h12 = hour % 12 || 12;
  return `${h12}:${m || "00"} ${ampm}`;
}

// Interests, listing categories and filters all share the one canonical cause list,
// so a filter value always matches what is stored on listings.
export const INTERESTS = CAUSES;
export const CATEGORIES = CAUSES;

export const SKILLS = [
  "Tutoring",
  "Mentoring",
  "Coding",
  "Robotics",
  "Public Speaking",
  "Event Planning",
  "First Aid",
  "Cooking",
  "Gardening",
  "Animal Care",
  "Teaching",
  "Photography",
  "Graphic Design",
  "Writing",
  "Sports Coaching",
  "Music Instruction",
  "Tech Support",
  "Customer Service",
  "Fundraising",
  "Translation",
];

export const DAYS_OF_WEEK = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

export const TIME_SLOTS = ["morning", "afternoon", "evening"];

/**
 * National value of one volunteer hour, from Independent Sector and the Do Good Institute
 * (2026 release, based on 2025 data): https://independentsector.org/research/value-of-volunteer-time/
 * Update this each April when the new figure comes out.
 */
export const VOLUNTEER_HOUR_VALUE = 36.14;

const DEMO_MARKER = /\[DEMO SEED\]\s*/g;

/**
 * Imported listings carry a "[DEMO SEED]" marker so the importer can recognize its own rows.
 * The listings themselves are real, so the marker is never shown to people.
 */
export function stripDemoMarker(text: string): string;
export function stripDemoMarker(text: string | null | undefined): string | null;
export function stripDemoMarker(text: string | null | undefined): string | null {
  if (text == null) return null;
  return text.replace(DEMO_MARKER, "").trim();
}
