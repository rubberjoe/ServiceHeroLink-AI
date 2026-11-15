import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.studentProfileId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { opportunityId } = await req.json();
  if (!opportunityId) {
    return NextResponse.json({ error: "Missing opportunityId" }, { status: 400 });
  }

  await prisma.savedOpportunity.upsert({
    where: {
      studentId_opportunityId: {
        studentId: session.user.studentProfileId,
        opportunityId,
      },
    },
    create: {
      studentId: session.user.studentProfileId,
      opportunityId,
    },
    update: {},
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.studentProfileId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { opportunityId } = await req.json();
  if (!opportunityId) {
    return NextResponse.json({ error: "Missing opportunityId" }, { status: 400 });
  }

  await prisma.savedOpportunity.deleteMany({
    where: {
      studentId: session.user.studentProfileId,
      opportunityId,
    },
  });

  return NextResponse.json({ ok: true });
}
