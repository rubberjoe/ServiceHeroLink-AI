import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isDemoEmail } from "@/lib/demo-shared";
import { writeAuditLog } from "@/lib/permissions";

/**
 * Delete your own account for good. Deleting the user cascades to the student profile
 * (applications, hours, reflections…) or the organization it owns. An organization can only
 * go while no student has applied or signed up, so students never lose verified hours.
 */
export async function DELETE(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { confirm } = (await req.json().catch(() => ({}))) as { confirm?: string };
  if (confirm !== "DELETE") return NextResponse.json({ error: 'Type DELETE to confirm.' }, { status: 400 });

  const user = await prisma.user.findUnique({ where: { id: session.user.id }, include: { organization: { select: { id: true } } } });
  if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (isDemoEmail(user.email)) return NextResponse.json({ error: "Demo accounts reset on their own, so they can't be deleted." }, { status: 400 });
  if (user.role === "ADMIN") return NextResponse.json({ error: "Admin accounts can't be deleted from here." }, { status: 400 });

  if (user.organization) {
    const where = { opportunity: { organizationId: user.organization.id } };
    const [applications, signups] = await Promise.all([
      prisma.application.count({ where }),
      prisma.shiftAssignment.count({ where: { shift: where } }),
    ]);
    if (applications + signups > 0) {
      return NextResponse.json(
        { error: "Students have volunteer records with your organization, so it can't be deleted. Close your listings instead, or email support to hand the organization over." },
        { status: 400 }
      );
    }
  }

  await prisma.user.delete({ where: { id: user.id } });
  await writeAuditLog({ actorId: null, action: "ACCOUNT_DELETED", targetType: "USER", targetId: user.id, metadata: { role: user.role } }).catch(() => {});
  return NextResponse.json({ ok: true });
}
