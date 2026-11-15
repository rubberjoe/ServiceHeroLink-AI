import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import QRCode from "qrcode";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getAppUrl } from "@/lib/app-url";
import { encodeCertificate, verifiedHours } from "@/lib/certificates";

const DATE = /^\d{4}-\d{2}-\d{2}$/;

async function student() {
  const session = await getServerSession(authOptions);
  const id = session?.user?.studentProfileId;
  if (!id) return null;
  return prisma.studentProfile.findUnique({ where: { id }, select: { id: true, user: { select: { name: true } } } });
}

// What the generator needs to show its options: the student's name and hours per organization.
export async function GET() {
  const s = await student();
  if (!s) return NextResponse.json({ error: "Students only" }, { status: 401 });
  const all = await verifiedHours(s.id);
  return NextResponse.json({ name: s.user.name, ...all });
}

// Issue a certificate for the chosen period/organization. Hours are always counted here on the server.
export async function POST(req: Request) {
  const s = await student();
  if (!s) return NextResponse.json({ error: "Students only" }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const from = typeof b.from === "string" && DATE.test(b.from) ? b.from : null;
  const to = typeof b.to === "string" && DATE.test(b.to) ? b.to : null;
  if (from && to && from > to) return NextResponse.json({ error: "The start date is after the end date." }, { status: 400 });

  let orgId: string | null = null;
  if (typeof b.orgId === "string" && b.orgId) {
    const org = await prisma.organization.findUnique({ where: { id: b.orgId }, select: { id: true } });
    if (!org) return NextResponse.json({ error: "Organization not found" }, { status: 400 });
    orgId = org.id;
  }

  const skill = typeof b.skill === "string" && b.skill.trim() ? b.skill.trim().slice(0, 60).replace(/\|/g, "") : null;
  const result = await verifiedHours(s.id, { from, to, orgId, skill });
  if (result.hours <= 0) {
    return NextResponse.json({ error: "No verified hours in that period yet." }, { status: 400 });
  }

  // The app serves DuPage County, so "today" is Chicago's date, not the server's UTC date
  const issued = new Date().toLocaleDateString("en-CA", { timeZone: "America/Chicago" });
  const code = encodeCertificate({ studentId: s.id, hours: result.hours, from, to, orgId, issued, skill });
  const url = `${getAppUrl()}/verify/${code}`;
  const qrSvg = await QRCode.toString(url, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#0f172a", light: "#0000" } });

  return NextResponse.json({ name: s.user.name, code, url, qrSvg, issued, from, to, orgId, skill, ...result });
}
