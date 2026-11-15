/** Helpers for shift scheduling: time overlap + capacity checks */

/** Parse "HH:mm" or "H:mm" to minutes from midnight */
export function timeToMinutes(t: string): number {
  const m = /^(\d{1,2}):(\d{2})$/.exec((t || "").trim());
  if (!m) return 0;
  return parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
}

export function timesOverlap(
  aStart: string,
  aEnd: string,
  bStart: string,
  bEnd: string
): boolean {
  const as = timeToMinutes(aStart);
  const ae = timeToMinutes(aEnd);
  const bs = timeToMinutes(bStart);
  const be = timeToMinutes(bEnd);
  return as < be && bs < ae;
}

/** Same calendar day (UTC date parts of Date) */
export function sameCalendarDay(a: Date, b: Date): boolean {
  return (
    a.getUTCFullYear() === b.getUTCFullYear() &&
    a.getUTCMonth() === b.getUTCMonth() &&
    a.getUTCDate() === b.getUTCDate()
  );
}

export function formatShiftDate(d: Date | string): string {
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function formatTimeRange(start: string, end: string): string {
  const fmt = (t: string) => {
    const [h, m] = t.split(":").map(Number);
    const ampm = h >= 12 ? "PM" : "AM";
    const h12 = h % 12 || 12;
    return `${h12}:${String(m).padStart(2, "0")} ${ampm}`;
  };
  return `${fmt(start)} – ${fmt(end)}`;
}

/** Length of a shift in hours, rounded to 2 decimals. 0 if the end is not after the start. */
export function shiftHours(start: string, end: string): number {
  const mins = timeToMinutes(end) - timeToMinutes(start);
  return mins > 0 ? Math.round((mins / 60) * 100) / 100 : 0;
}

/** The app serves DuPage County, so shift times are Chicago wall-clock times. */
export const SHIFT_TZ = "America/Chicago";

/** The real instant a shift starts (or ends): its calendar date + "HH:mm" in SHIFT_TZ. */
export function shiftInstant(date: Date | string, time: string, tz = SHIFT_TZ): Date {
  const d = typeof date === "string" ? new Date(date) : date;
  const mins = timeToMinutes(time);
  const guess = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), Math.floor(mins / 60), mins % 60);
  // How far that wall-clock reading is from UTC in the zone, then correct for it
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" })
      .formatToParts(new Date(guess))
      .map((p) => [p.type, p.value])
  );
  const asZone = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute);
  return new Date(guess - (asZone - guess));
}
