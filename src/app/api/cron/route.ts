import { NextRequest, NextResponse } from "next/server";
import { sendReminders, sendUrgentAlerts } from "@/lib/jobs";

export const dynamic = "force-dynamic";

/**
 * Background jobs: shift reminders + "help needed now" alerts.
 * Call every 10–15 minutes from a Render Cron Job or a free pinger (e.g. cron-job.org):
 *   GET /api/cron?key=CRON_SECRET   (or header  Authorization: Bearer CRON_SECRET)
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const given = req.nextUrl.searchParams.get("key") || req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!secret || given !== secret) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const [reminders, urgent] = await Promise.all([sendReminders(), sendUrgentAlerts()]);
  return NextResponse.json({ ok: true, reminders, urgent });
}
