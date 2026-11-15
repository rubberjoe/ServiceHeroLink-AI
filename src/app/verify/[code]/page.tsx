import Link from "next/link";
import type { Metadata } from "next";
import { BadgeCheck, ShieldAlert } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { prisma } from "@/lib/prisma";
import { decodeCertificate, verifiedHours } from "@/lib/certificates";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Verify a certificate", robots: { index: false } };

const fmt = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });

/** Public page the QR code on a certificate points to. Shows whether the certificate is genuine. */
export default async function VerifyPage({ params }: { params: { code: string } }) {
  const claim = decodeCertificate(decodeURIComponent(params.code));
  const profile = claim
    ? await prisma.studentProfile.findUnique({ where: { id: claim.studentId }, select: { user: { select: { name: true } } } })
    : null;
  const org = claim?.orgId ? await prisma.organization.findUnique({ where: { id: claim.orgId }, select: { name: true } }) : null;
  const live = claim && profile ? await verifiedHours(claim.studentId, claim) : null;

  const ok = !!(claim && profile && live);
  const period =
    claim?.from && claim.to ? `${fmt(claim.from)} – ${fmt(claim.to)}`
    : claim?.from ? `since ${fmt(claim.from)}`
    : claim?.to ? `through ${fmt(claim.to)}`
    : "all time";

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-xl px-4 py-12">
        {ok ? (
          <div className="fade-up overflow-hidden rounded-2xl border border-brand-200 bg-white shadow-sm">
            <div className="flex items-center gap-3 bg-brand-600 px-6 py-4 text-white">
              <BadgeCheck className="h-8 w-8" aria-hidden="true" />
              <div>
                <p className="text-lg font-bold">Genuine certificate</p>
                <p className="text-sm text-brand-100">Issued by ServiceHeroLink and not altered.</p>
              </div>
            </div>
            <dl className="divide-y divide-slate-100 px-6">
              {[
                ["Volunteer", profile!.user.name],
                ["Hours certified", `${claim!.hours} verified hours`],
                ["Organization", org?.name ?? "All organizations"],
                ...(claim!.skill ? [["Skill / cause", claim!.skill]] : []),
                ["Period", period],
                ["Issued", fmt(claim!.issued)],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 py-3 text-sm">
                  <dt className="text-slate-500">{k}</dt>
                  <dd className="text-right font-medium text-slate-900">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="border-t border-slate-100 bg-slate-50 px-6 py-4 text-sm text-slate-600">
              {live!.hours >= claim!.hours ? (
                <p>
                  Today&apos;s records show <strong>{live!.hours} hours</strong> for this period, which matches the certificate.
                  Hours only count after the organization marks a shift completed.
                </p>
              ) : (
                <p className="text-amber-800">
                  Note: today&apos;s records show {live!.hours} hours for this period, fewer than the {claim!.hours} on the certificate.
                  An organization may have corrected a shift since it was issued.
                </p>
              )}
              {live!.orgs.length > 0 && (
                <ul className="mt-2 list-disc pl-5">
                  {live!.orgs.map((o) => <li key={o.id}>{o.name}: {o.hours} hours ({o.shifts} shift{o.shifts === 1 ? "" : "s"})</li>)}
                </ul>
              )}
            </div>
          </div>
        ) : (
          <div className="fade-up rounded-2xl border border-red-200 bg-white p-6 text-center shadow-sm">
            <ShieldAlert className="mx-auto h-10 w-10 text-red-600" aria-hidden="true" />
            <h1 className="mt-3 text-xl font-bold text-slate-900">This certificate could not be verified</h1>
            <p className="mt-2 text-slate-600">
              The code is incomplete, was changed, or the volunteer&apos;s account no longer exists.
              Ask the volunteer for a fresh certificate link.
            </p>
          </div>
        )}
        <p className="mt-6 text-center text-sm text-slate-500">
          <Link href="/" className="text-brand-700 underline">What is ServiceHeroLink?</Link>
        </p>
      </main>
    </div>
  );
}
