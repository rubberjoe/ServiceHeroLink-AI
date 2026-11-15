import { NextRequest, NextResponse } from "next/server";
import { sendReminders, sendUrgentAlerts } from "@/lib/jobs";
import { ensureDemandModel } from "@/lib/demand";

export const dynamic = "force-dynamic";

/**
 * Background jobs: shift reminders + "help needed now" alerts, and retraining the demand
 * model once a week (it switches to real data on its own once there is enough).
 * Call every 10–15 minutes from a Render Cron Job or a free pinger (e.g. cron-job.org):
 *   GET /api/cron?key=CRON_SECRET   (or header  Authorization: Bearer CRON_SECRET)
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const given = req.nextUrl.searchParams.get("key") || req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!secret || given !== secret) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const [reminders, urgent, demand] = await Promise.all([
    sendReminders(),
    sendUrgentAlerts(),
    ensureDemandModel().then((r) => (r.trained ? `retrained (${r.report.dataSource})` : "up to date")).catch(() => "failed"),
  ]);
  return NextResponse.json({ ok: true, reminders, urgent, demand });
}
