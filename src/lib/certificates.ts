import { createHmac, timingSafeEqual } from "crypto";
import { prisma } from "@/lib/prisma";
import { shiftHours } from "@/lib/shifts";

/**
 * Certificates are not stored in the database. Each one carries a short signed code
 * (what it certifies + an HMAC made with NEXTAUTH_SECRET), so anyone can scan the QR
 * code and the /verify page can prove the certificate came from ServiceHeroLink and
 * was not edited.
 */
export type CertClaim = {
  studentId: string;
  hours: number;
  from: string | null; // YYYY-MM-DD, inclusive
  to: string | null; // YYYY-MM-DD, inclusive
  orgId: string | null; // null = all organizations
  issued: string; // YYYY-MM-DD
  skill?: string | null; // only hours from opportunities using this skill or serving this cause
};

const b64 = (s: string | Buffer) => Buffer.from(s).toString("base64url");

function sign(body: string) {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) throw new Error("NEXTAUTH_SECRET is not set");
  return createHmac("sha256", `certificate:${secret}`).update(body).digest().subarray(0, 12);
}

export function encodeCertificate(c: CertClaim): string {
  // The skill is appended only when set, so codes without one keep the original format
  const body = b64([c.studentId, c.hours, c.from ?? "", c.to ?? "", c.orgId ?? "", c.issued, ...(c.skill ? [c.skill] : [])].join("|"));
  return `${body}.${b64(sign(body))}`;
}

/** Returns the claim if the code is genuine and unedited, otherwise null. */
export function decodeCertificate(code: string): CertClaim | null {
  const [body, sig] = code.split(".");
  if (!body || !sig) return null;
  const given = Buffer.from(sig, "base64url");
  const want = sign(body);
  if (given.length !== want.length || !timingSafeEqual(given, want)) return null;
  const [studentId, hours, from, to, orgId, issued, skill] = Buffer.from(body, "base64url").toString().split("|");
  if (!studentId || !issued || Number.isNaN(Number(hours))) return null;
  return { studentId, hours: Number(hours), from: from || null, to: to || null, orgId: orgId || null, issued, skill: skill || null };
}

/** Verified hours (shifts the organization marked completed) for one student, optionally filtered. */
export async function verifiedHours(studentId: string, f: { from?: string | null; to?: string | null; orgId?: string | null; skill?: string | null } = {}) {
  const rows = await prisma.shiftAssignment.findMany({
    where: {
      studentId,
      status: "COMPLETED",
      shift: {
        date: {
          ...(f.from ? { gte: new Date(`${f.from}T00:00:00.000Z`) } : {}),
          ...(f.to ? { lte: new Date(`${f.to}T23:59:59.999Z`) } : {}),
        },
        ...(f.orgId || f.skill
          ? {
              opportunity: {
                ...(f.orgId ? { organizationId: f.orgId } : {}),
                ...(f.skill
                  ? { OR: [{ requiredSkills: { some: { skill: { name: f.skill } } } }, { categories: { some: { category: { name: f.skill } } } }] }
                  : {}),
              },
            }
          : {}),
      },
    },
    include: { shift: { include: { opportunity: { include: { organization: { select: { id: true, name: true } } } } } } },
  });
  const byOrg = new Map<string, { id: string; name: string; hours: number; shifts: number }>();
  let total = 0;
  for (const r of rows) {
    const h = shiftHours(r.shift.startTime, r.shift.endTime);
    total += h;
    const o = r.shift.opportunity.organization;
    const cur = byOrg.get(o.id) ?? { id: o.id, name: o.name, hours: 0, shifts: 0 };
    cur.hours = Math.round((cur.hours + h) * 100) / 100;
    cur.shifts += 1;
    byOrg.set(o.id, cur);
  }
  return {
    hours: Math.round(total * 100) / 100,
    shifts: rows.length,
    orgs: Array.from(byOrg.values()).sort((a, b) => b.hours - a.hours),
  };
}
