import { NextResponse } from "next/server";
import { impactFacts, impactNarrative } from "@/lib/impact-intel";

export const dynamic = "force-dynamic";

// Platform-wide impact report (public, aggregate only). Rebuilt at most every 30 minutes.
let memo: { at: number; body: unknown } | null = null;

export async function GET() {
  if (memo && Date.now() - memo.at < 30 * 60000) return NextResponse.json(memo.body);
  const facts = await impactFacts();
  const narrative = await impactNarrative(facts);
  const body = { facts, narrative, generatedAt: new Date().toISOString() };
  memo = { at: Date.now(), body };
  return NextResponse.json(body);
}
