import { NextResponse } from "next/server";
import { orgAiAuth } from "@/lib/org-ai-auth";
import { impactFacts, impactNarrative } from "@/lib/impact-intel";

export const dynamic = "force-dynamic";

// This organization's impact report: verified counts plus a checked written summary.
export async function GET() {
  const auth = await orgAiAuth({ minRole: "VIEWER" });
  if ("error" in auth) return auth.error;
  const facts = await impactFacts(auth.organizationId);
  const narrative = await impactNarrative(facts);
  return NextResponse.json({ facts, narrative, generatedAt: new Date().toISOString() });
}
