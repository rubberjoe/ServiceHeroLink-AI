import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BadgeCheck, Download, Printer } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { PrintButton } from "@/components/PrintButton";
import { prisma } from "@/lib/prisma";
import { completedShifts, skillBadges, sumHours } from "@/lib/impact";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Volunteer record", robots: { index: false, follow: false } };

const fmt = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

/** Read-only record a student shared with a counselor or parent. Anyone with the link can view it. */
export default async function RecordPage({ params }: { params: { token: string } }) {
  const p = await prisma.studentProfile.findUnique({
    where: { recordToken: params.token },
    select: { id: true, school: true, hourGoal: true, hourGoalLabel: true, hourGoalDue: true, user: { select: { name: true, status: true } } },
  });
  if (!p || p.user.status !== "ACTIVE") notFound();

  const rows = await completedShifts(p.id);
  const total = sumHours(rows);
  const orgs = new Map<string, { name: string; hours: number; shifts: number }>();
  for (const r of rows) {
    const o = orgs.get(r.orgId) ?? { name: r.organization, hours: 0, shifts: 0 };
    o.hours = Math.round((o.hours + r.hours) * 100) / 100;
    o.shifts++;
    orgs.set(r.orgId, o);
  }
  const badges = skillBadges(rows).filter((b) => b.tier);
  const pct = p.hourGoal ? Math.min(100, Math.round((total / p.hourGoal) * 100)) : null;

  return (
    <div className="min-h-screen">
      <div className="print:hidden"><Navbar /></div>
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="flex items-center gap-1 text-sm font-medium text-brand-700"><BadgeCheck className="h-4 w-4" aria-hidden="true" /> Verified volunteer record</p>
            <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">{p.user.name}</h1>
            {p.school && <p className="text-slate-600">{p.school}</p>}
          </div>
          <div className="flex gap-2 print:hidden">
            <a href={`/record/${params.token}/csv`} className="btn-secondary inline-flex items-center gap-2 text-sm"><Download className="h-4 w-4" aria-hidden="true" /> Download CSV</a>
            <PrintButton className="btn-secondary inline-flex items-center gap-2 text-sm"><Printer className="h-4 w-4" aria-hidden="true" /> Print / PDF</PrintButton>
          </div>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-sm text-slate-500">Verified hours</p>
            <p className="text-3xl font-bold text-brand-700">{total}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-sm text-slate-500">Shifts completed</p>
            <p className="text-3xl font-bold text-slate-900">{rows.length}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-sm text-slate-500">{p.hourGoal ? `Goal${p.hourGoalLabel ? ` (${p.hourGoalLabel})` : ""}` : "Organizations"}</p>
            <p className="text-3xl font-bold text-slate-900">{p.hourGoal ? `${pct}%` : orgs.size}</p>
            {p.hourGoal && <p className="text-xs text-slate-500">{total} of {p.hourGoal} hrs{p.hourGoalDue ? `, due ${fmt(p.hourGoalDue)}` : ""}</p>}
          </div>
        </div>

        {orgs.size > 0 && (
          <section className="mt-6">
            <h2 className="font-semibold text-slate-900">By organization</h2>
            <ul className="mt-2 grid gap-2 sm:grid-cols-2">
              {Array.from(orgs.values()).sort((a, b) => b.hours - a.hours).map((o) => (
                <li key={o.name} className="flex justify-between rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm">
                  <span>{o.name}</span><span className="font-medium">{o.hours} hrs · {o.shifts} shift{o.shifts === 1 ? "" : "s"}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {badges.length > 0 && (
          <section className="mt-6">
            <h2 className="font-semibold text-slate-900">Skills &amp; causes</h2>
            <div className="mt-2 flex flex-wrap gap-2">
              {badges.map((b) => (
                <span key={b.kind + b.name} className="rounded-full bg-brand-50 px-3 py-1 text-sm text-brand-800">{b.tier!.emoji} {b.name} · {b.hours} hrs</span>
              ))}
            </div>
          </section>
        )}

        <section className="mt-6 overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr><th className="p-3">Date</th><th className="p-3">Organization</th><th className="p-3">Opportunity</th><th className="p-3 text-right">Hours</th></tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr><td colSpan={4} className="p-4 text-slate-500">No completed shifts yet.</td></tr>
              ) : rows.map((r) => (
                <tr key={r.id} className="border-b border-slate-100 last:border-0">
                  <td className="p-3 whitespace-nowrap">{fmt(r.date)}</td>
                  <td className="p-3">{r.organization}</td>
                  <td className="p-3">{r.opportunity} — {r.shift}</td>
                  <td className="p-3 text-right font-medium">{r.hours}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <p className="mt-4 text-xs text-slate-500">
          Hours count only after the organization marks a shift completed, so these totals come from the organizations, not from the student.
          Generated {fmt(new Date())}. <Link href="/" className="underline print:no-underline">ServiceHeroLink</Link>
        </p>
      </main>
    </div>
  );
}
