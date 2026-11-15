/**
 * When a listing is over. A listing with a date is a one-time event: it has ended once its end
 * date (or its date, if it has no end date) is before today. A listing with no date repeats or
 * is ongoing, so it never ends on its own. Dates are stored as midnight UTC, so "today" is the
 * UTC calendar day too.
 */

/** Midnight UTC at the start of today. */
export function todayUtc(now = new Date()): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

export function hasEnded(l: { startDate?: Date | string | null; endDate?: Date | string | null }, now = new Date()): boolean {
  const last = l.endDate ?? l.startDate;
  if (!last) return false;
  return new Date(last).getTime() < todayUtc(now).getTime();
}

/** Prisma `where` piece that keeps only listings that haven't ended. */
export function notEndedWhere(now = new Date()) {
  const today = todayUtc(now);
  return {
    OR: [
      { startDate: null, endDate: null },
      { endDate: { gte: today } },
      { endDate: null, startDate: { gte: today } },
    ],
  };
}
