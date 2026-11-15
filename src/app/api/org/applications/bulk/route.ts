import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// Accept or decline several applications at once (only this organization's own).
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  const organizationId = session?.user?.organizationId;
  if (!organizationId) return NextResponse.json({ error: "Organizations only" }, { status: 401 });
  const { ids, status } = await req.json().catch(() => ({}));
  if (!Array.isArray(ids) || !["ACCEPTED", "REJECTED"].includes(status)) {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
  const r = await prisma.application.updateMany({
    where: { id: { in: ids.map(String) }, status: "SUBMITTED", opportunity: { organizationId } },
    data: { status },
  });
  return NextResponse.json({ ok: true, updated: r.count });
}
