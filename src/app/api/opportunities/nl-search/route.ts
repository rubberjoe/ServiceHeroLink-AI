import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { aiEnabled, allowAiCall } from "@/lib/ai";
import { runTool } from "@/lib/hero/tools";
import { parseSearch } from "@/lib/nl-search";
import { isDemoEmail } from "@/lib/demo-shared";

export const dynamic = "force-dynamic";

// Natural-language search: the AI reads the sentence into criteria (lib/nl-search.ts), then our
// code runs the database search with hard rules (age, avoid list, open spots) the AI can't override.
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  const studentId = session?.user?.studentProfileId;
  if (!studentId) return NextResponse.json({ error: "Sign in with a student account to search in your own words." }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const text = typeof b.q === "string" ? b.q.trim().slice(0, 200) : "";
  if (text.length < 3) return NextResponse.json({ error: "Describe what you're looking for." }, { status: 400 });

  const useAi = aiEnabled() && allowAiCall(`nlsearch:${studentId}`, 10, 150);
  const parsed = await parseSearch(text, useAi);
  const criteria = { ...parsed.criteria, limit: 6 };
  const source = parsed.source;

  const h = { studentId, isDemo: isDemoEmail(session.user.email), squadCodes: [] };
  const r = await runTool(h, "search_opportunities", criteria);
  if (!r.ok) {
    // The AI's criteria didn't validate: fall back to the plain query
    const retry = await runTool(h, "search_opportunities", { query: text, limit: 6 });
    return NextResponse.json({ criteria: { query: text }, source: "rules", cards: retry.result.cards ?? [], summary: retry.result.summary });
  }
  return NextResponse.json({ criteria, source, cards: r.result.cards ?? [], summary: r.result.summary });
}
