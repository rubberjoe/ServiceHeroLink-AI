import { NextResponse } from "next/server";
import { orgAiAuth } from "@/lib/org-ai-auth";
import { draftListing } from "@/lib/recruit";
import { checkListingSafety } from "@/lib/safety";

// Short description → a full listing draft for the organization to edit. Nothing is saved.
export async function POST(req: Request) {
  const auth = await orgAiAuth({ verified: true, aiCall: true });
  if ("error" in auth) return auth.error;
  const b = await req.json().catch(() => ({}));
  const text = typeof b.text === "string" ? b.text.trim() : "";
  if (text.length < 15) return NextResponse.json({ error: "Describe the opportunity in a sentence or two first." }, { status: 400 });
  const draft = await draftListing(text);
  // Warn early if the draft would be held for safety review when posted
  const safety = await checkListingSafety({ title: draft.title, description: draft.description, requirements: draft.requirements });
  return NextResponse.json({ draft, safetyFlags: safety.flags.map((f) => f.evidence) });
}
