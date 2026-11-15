import { Navbar } from "@/components/Navbar";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "About",
};

export default function AboutPage() {
  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <h1 className="text-3xl font-bold text-slate-900">About ServiceHeroLink</h1>
        <p className="mt-4 text-lg text-slate-700">
          ServiceHeroLink connects volunteers with opportunities that actually fit —
          based on interests, skills, schedule, age requirements, and location.
        </p>

        <div className="card mt-8 space-y-4 p-6">
          <h2 className="text-lg font-semibold text-slate-900">How matching works</h2>
          <p className="text-slate-600">
            Every opportunity gets a real match percentage calculated from your profile:
          </p>
          <ul className="list-disc space-y-1 pl-5 text-slate-600">
            <li>Interests &amp; categories (25%)</li>
            <li>Skills (20%)</li>
            <li>Distance / travel range (20%)</li>
            <li>Age requirements (15%)</li>
            <li>Available days (12%)</li>
            <li>Available times (8%)</li>
          </ul>
          <p className="text-sm text-slate-500">
            Distance is estimated from ZIP code centroids using the Haversine formula —
            we never store or share exact street addresses.
          </p>
        </div>

        <div className="card mt-6 p-6">
          <h2 className="text-lg font-semibold text-slate-900">Project</h2>
          <p className="mt-2 text-slate-600">
            ServiceHeroLink is an independent student project built to help people find meaningful
            local service opportunities. It is not affiliated with VolunteerMatch.org or any
            other commercial platform.
          </p>
        </div>

        <p className="mt-8 text-sm text-slate-500">
          <Link href="/privacy" className="text-brand-600 hover:underline">
            Privacy Policy
          </Link>
          {" · "}
          <Link href="/" className="text-brand-600 hover:underline">
            Home
          </Link>
        </p>
      </main>
    </div>
  );
}
