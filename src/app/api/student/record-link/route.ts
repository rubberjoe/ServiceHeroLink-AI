import { randomBytes } from "crypto";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getAppUrl } from "@/lib/app-url";

async function studentId() {
  const session = await getServerSession(authOptions);
  return session?.user?.studentProfileId ?? null;
}

// Current counselor/parent link, if any.
export async function GET() {
  const id = await studentId();
  if (!id) return NextResponse.json({ error: "Students only" }, { status: 401 });
  const p = await prisma.studentProfile.findUnique({ where: { id }, select: { recordToken: true } });
  return NextResponse.json({ url: p?.recordToken ? `${getAppUrl()}/record/${p.recordToken}` : null });
}

// Make a new link. Any older link stops working.
export async function POST() {
  const id = await studentId();
  if (!id) return NextResponse.json({ error: "Students only" }, { status: 401 });
  const token = randomBytes(18).toString("base64url");
  await prisma.studentProfile.update({ where: { id }, data: { recordToken: token } });
  return NextResponse.json({ url: `${getAppUrl()}/record/${token}` });
}

// Turn sharing off.
export async function DELETE() {
  const id = await studentId();
  if (!id) return NextResponse.json({ error: "Students only" }, { status: 401 });
  await prisma.studentProfile.update({ where: { id }, data: { recordToken: null } });
  return NextResponse.json({ url: null });
}
