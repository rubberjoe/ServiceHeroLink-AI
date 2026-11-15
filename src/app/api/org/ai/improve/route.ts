import { NextResponse } from "next/server";
import { orgAiAuth } from "@/lib/org-ai-auth";
import { improveDescription } from "@/lib/recruit";

// Clearer wording for a listing description, with every fact kept. Nothing is saved.
export async function POST(req: Request) {
  const auth = await orgAiAuth({ verified: true, aiCall: true });
  if ("error" in auth) return auth.error;
  const b = await req.json().catch(() => ({}));
  const text = typeof b.text === "string" ? b.text.trim() : "";
  if (text.length < 20) return NextResponse.json({ error: "Write a description first." }, { status: 400 });
  try {
    const r = await improveDescription(text);
    if (r.source === "none") return NextResponse.json({ error: "Improving descriptions needs the AI, which isn't turned on." }, { status: 503 });
    return NextResponse.json(r);
  } catch {
    return NextResponse.json({ error: "The AI couldn't do that right now. Try again." }, { status: 502 });
  }
}
