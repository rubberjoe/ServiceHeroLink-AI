import { NextResponse } from "next/server";
import { orgAiAuth } from "@/lib/org-ai-auth";
import { summarizeApplicant } from "@/lib/recruit";

// Which of the listing's stated requirements an applicant's own words show. Never a score.
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const auth = await orgAiAuth({ verified: true, aiCall: true });
  if ("error" in auth) return auth.error;
  const s = await summarizeApplicant(params.id, auth.organizationId);
  if (!s) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(s);
}
