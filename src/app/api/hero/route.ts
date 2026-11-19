import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { aiEnabled, allowAiCall } from "@/lib/ai";
import { heroAgent } from "@/lib/hero/agent";
import { heroBasic } from "@/lib/hero/basic";
import { isDemoEmail } from "@/lib/demo-shared";
import type { HeroMessage } from "@/lib/hero/types";

export const dynamic = "force-dynamic";

/**
 * One ServiceHero AI turn for the signed-in student. Nothing is stored: the page sends the recent
 * conversation each time, and only an AI-usage line (no text) is logged.
 */
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  const studentId = session?.user?.studentProfileId;
  if (!studentId) return NextResponse.json({ error: "ServiceHero AI is for students. Sign in with a student account." }, { status: 401 });

  const b = await req.json().catch(() => ({}));
  const message = typeof b.message === "string" ? b.message.trim().slice(0, 600) : "";
  if (!message) return NextResponse.json({ error: "Type a question first." }, { status: 400 });
  const history: HeroMessage[] = Array.isArray(b.history)
    ? b.history
        .filter((m: unknown): m is HeroMessage => !!m && typeof m === "object" && ((m as HeroMessage).role === "user" || (m as HeroMessage).role === "assistant") && typeof (m as HeroMessage).text === "string")
        .slice(-8)
        .map((m: HeroMessage) => ({ role: m.role, text: m.text.slice(0, 600) }))
    : [];
  const about = typeof b.about === "string" && /^[a-z0-9]{10,40}$/i.test(b.about) ? b.about : null;
  const squadCodes: string[] = Array.isArray(b.squadCodes) ? b.squadCodes.filter((c: unknown) => typeof c === "string").slice(0, 5) : [];
  const h = { studentId, isDemo: isDemoEmail(session.user.email), squadCodes };

  // Each turn can make several AI calls, so a person gets a fair share, not unlimited use
  const aiOk = aiEnabled() && allowAiCall(`hero:${studentId}`, 8, 120);
  try {
    if (aiOk) {
      try {
        return NextResponse.json(await heroAgent(h, history, message, about));
      } catch (err) {
        console.error("ServiceHero AI agent failed, using basic mode:", err instanceof Error ? err.message.slice(0, 300) : err);
        return NextResponse.json(await heroBasic(h, message, about, "(The AI is busy right now, so here's a quick answer.)"));
      }
    }
    const note = aiEnabled() ? "(You've asked a lot of questions; for a few minutes I'll give quick answers.)" : undefined;
    return NextResponse.json(await heroBasic(h, message, about, note));
  } catch (err) {
    console.error("ServiceHero AI failed:", err);
    return NextResponse.json({ error: "ServiceHero AI couldn't answer that. Try again." }, { status: 500 });
  }
}
