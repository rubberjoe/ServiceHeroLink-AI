"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { AiBadge } from "@/components/AiBadge";
import { ImpactIntelView } from "@/components/ImpactIntelView";
import { HeartHandshake } from "lucide-react";
import type { ImpactFacts, ImpactNarrative } from "@/lib/impact-intel";

export default function CommunityImpactPage() {
  const [d, setD] = useState<{ facts: ImpactFacts; narrative: ImpactNarrative; generatedAt: string } | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    fetch("/api/impact")
      .then((r) => r.json())
      .then(setD)
      .catch(() => setError("Couldn't load the impact report."));
  }, []);
  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <AiBadge label="AI impact insights" className="mb-2" />
        <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900 sm:text-3xl">
          <HeartHandshake className="h-7 w-7 text-brand-600" aria-hidden="true" /> Community impact
        </h1>
        <p className="mt-1 text-slate-600">
          What students and organizations on ServiceHeroLink have done together. Every number is counted from real records, and each one says how sure it is.
        </p>
        {error && <p className="mt-6 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800">{error}</p>}
        {!d && !error && <div className="card mt-6 h-48 animate-pulse bg-slate-100" aria-busy="true" />}
        {d && (
          <div className="mt-6">
            <ImpactIntelView facts={d.facts} narrative={d.narrative} />
            <section className="mt-10 rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-600">
              <h2 className="font-semibold text-slate-900">How these numbers work</h2>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                <li><strong>Verified</strong> hours come from shifts an organization marked completed, or hours an organization logged. Students can&apos;t add verified hours themselves.</li>
                <li><strong>Self-reported</strong> hours (from students&apos; own plans) are shown separately and never added to verified totals.</li>
                <li>Practice accounts from the demo are left out.</li>
                <li>Patterns here show what happened together, not what caused what.</li>
              </ul>
              <p className="mt-2">
                Updated {new Date(d.generatedAt).toLocaleString()}. Read <Link href="/how-our-ai-works" className="font-medium text-brand-700 underline">how our AI works</Link>.
              </p>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
