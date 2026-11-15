import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { requireOrgPermission } from "@/lib/permissions";
import { allowAiCall } from "@/lib/ai";
import { DEMO_STATUS } from "@/lib/demo-shared";

/**
 * Who may use the organization AI tools: a signed-in member of the organization with at
 * least the given role. Recruitment tools (writing listings, reading applications with AI,
 * inviting students) also need a verified organization. Each person gets a fair share of AI calls.
 */
export async function orgAiAuth(opts: { minRole?: "VIEWER" | "EDITOR"; verified?: boolean; aiCall?: boolean } = {}) {
  const session = await getServerSession(authOptions);
  const organizationId = session?.user?.organizationId;
  if (!session?.user?.id || !organizationId) return { error: NextResponse.json({ error: "Organizations only" }, { status: 401 }) };
  const perm = await requireOrgPermission(session.user.id, organizationId, opts.minRole ?? "EDITOR");
  if (perm.error) return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  const org = await prisma.organization.findUnique({
    where: { id: organizationId },
    select: { verificationStatus: true, opportunities: { where: { status: DEMO_STATUS }, select: { id: true }, take: 1 } },
  });
  const verified = org?.verificationStatus === "VERIFIED";
  if (opts.verified && !verified) {
    return {
      error: NextResponse.json({ error: "AI recruiting tools are for verified organizations. Your verification is still pending.", needsVerification: true }, { status: 403 }),
    };
  }
  if (opts.aiCall && !allowAiCall(`org:${session.user.id}`, 10, 200)) {
    return { error: NextResponse.json({ error: "You've used the AI a lot in the last few minutes. Try again shortly." }, { status: 429 }) };
  }
  return { organizationId, userId: session.user.id, verified, demoOrg: !!org?.opportunities.length };
}
