import { sanitizeText } from "@/lib/permissions";

/**
 * Checks what a student typed (or what the flyer reader filled in) before it is saved as
 * their private plan or used to look for matches. Returns clean fields or an error message.
 */
export type PlanInput = {
  title: string;
  organizationName: string | null;
  description: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  zipCode: string | null;
  date: Date | null;
  startTime: string | null;
  endTime: string | null;
  categories: string[];
};

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

export function cleanPlanInput(b: Record<string, unknown>): { plan: PlanInput } | { error: string } {
  const text = (v: unknown, max: number) => sanitizeText(typeof v === "string" ? v : "", max) || null;
  const title = text(b.title, 200);
  if (!title) return { error: "Give it a title, like \"Park cleanup\"." };

  const dateStr = typeof b.startDate === "string" ? b.startDate : typeof b.date === "string" ? b.date : "";
  let date: Date | null = null;
  if (dateStr) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr) || isNaN(Date.parse(`${dateStr}T12:00:00Z`))) return { error: "That date doesn't look right." };
    date = new Date(`${dateStr}T12:00:00Z`);
  }
  const time = (v: unknown) => (typeof v === "string" && HHMM.test(v) ? v : null);
  const startTime = time(b.startTime);
  const endTime = time(b.endTime);
  if (startTime && endTime && endTime <= startTime) return { error: "The end time needs to be after the start time." };

  const zip = typeof b.zipCode === "string" ? b.zipCode.replace(/\D/g, "") : "";
  return {
    plan: {
      title,
      organizationName: text(b.organizationName, 200),
      description: text(b.description, 2000),
      address: text(b.address, 300),
      city: text(b.city, 100),
      state: text(b.state, 2)?.toUpperCase() ?? null,
      zipCode: zip.length === 5 ? zip : null,
      date,
      startTime,
      endTime,
      categories: Array.isArray(b.categories) ? b.categories.filter((c): c is string => typeof c === "string").slice(0, 3) : [],
    },
  };
}
