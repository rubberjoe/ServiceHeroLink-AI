import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { orgAiAuth } from "@/lib/org-ai-auth";
import { draftRecruitMessage, matchedVolunteerCounts, RECRUIT_LIMITS, sendRecruitMessage } from "@/lib/recruit";

export const dynamic = "force-dynamic";

// GET ?opportunityId=…: how many students match (counts only) and a draft invitation.
export async function GET(req: NextRequest) {
  const auth = await orgAiAuth({ verified: true, aiCall: true });
  if ("error" in auth) return auth.error;
  const id = req.nextUrl.searchParams.get("opportunityId") ?? "";
  const o = await prisma.volunteerOpportunity.findFirst({ where: { id, organizationId: auth.organizationId }, select: { id: true } });
  if (!o) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const [counts, draft, last] = await Promise.all([
    matchedVolunteerCounts(id, auth.demoOrg),
    draftRecruitMessage(id, auth.organizationId),
    prisma.recruitmentMessage.findFirst({ where: { opportunityId: id }, orderBy: { createdAt: "desc" }, select: { createdAt: true, recipients: true } }),
  ]);
  return NextResponse.json({ ...counts, draft, lastSent: last, limits: RECRUIT_LIMITS });
}

// POST { opportunityId, body }: send the organization's approved invitation.
export async function POST(req: Request) {
  const auth = await orgAiAuth({ verified: true });
  if ("error" in auth) return auth.error;
  const b = await req.json().catch(() => ({}));
  if (typeof b.opportunityId !== "string" || typeof b.body !== "string") return NextResponse.json({ error: "Missing fields" }, { status: 400 });
  const r = await sendRecruitMessage({ organizationId: auth.organizationId, opportunityId: b.opportunityId, sentById: auth.userId, body: b.body, demoOrg: auth.demoOrg });
  if ("error" in r) return NextResponse.json(r, { status: 400 });
  return NextResponse.json(r);
}
