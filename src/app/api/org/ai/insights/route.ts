import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { orgAiAuth } from "@/lib/org-ai-auth";
import { orgForecasts, orgTrends } from "@/lib/org-insights";
import { recruitmentPerformance, recruitmentStrategies } from "@/lib/recruit";

export const dynamic = "force-dynamic";

// Demand forecasts, understaffing warnings, trends and recruitment performance for the org.
export async function GET() {
  const auth = await orgAiAuth({ minRole: "VIEWER" });
  if ("error" in auth) return auth.error;
  const [{ events, report }, trends, performance] = await Promise.all([
    orgForecasts(auth.organizationId),
    orgTrends(auth.organizationId),
    recruitmentPerformance(auth.organizationId),
  ]);
  const listingIds = Array.from(new Set(events.map((e) => e.listingId).filter((x): x is string => !!x)));
  const listings = await prisma.volunteerOpportunity.findMany({
    where: { id: { in: listingIds } },
    select: { id: true, description: true, minAge: true, daysOfWeek: true, startTime: true, skillTags: true },
  });
  const withAdvice = events.map((e) => {
    const l = listings.find((x) => x.id === e.listingId);
    return { ...e, strategies: l && e.prediction.risk !== "low" ? recruitmentStrategies(e.prediction, l, { strongMatches: 0 }) : [] };
  });
  return NextResponse.json({ events: withAdvice, report, trends, performance, verified: auth.verified });
}
