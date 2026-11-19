import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-10 text-slate-700">
      <h1 className="text-3xl font-bold text-slate-900">Privacy</h1>
      <p className="mt-3">ServiceHeroLink is built for students, so we keep what we collect to what matching needs.</p>

      <h2 className="mt-6 text-lg font-semibold text-slate-900">What we store</h2>
      <p className="mt-1">
        Your name, email, and password (stored as a one-way hash, never in plain text). For students: age, ZIP code and city, interests,
        skills, availability, and travel distance. Also your applications, shifts, and verified volunteer hours.
      </p>

      <h2 className="mt-6 text-lg font-semibold text-slate-900">How it is used</h2>
      <p className="mt-1">
        To calculate match scores and to let organizations manage the applications and shifts you sign up for. We do not sell your data
        and we do not show ads.
      </p>

      <h2 className="mt-6 text-lg font-semibold text-slate-900">AI features</h2>
      <p className="mt-1">
        Some features send text or images to an AI service (Anthropic Claude, Google Gemini or OpenAI) to be read: listing text, what
        you type to ServiceHero AI, reflections, and flyer photos. We remove names, emails, phone numbers and ZIP codes first where we can. Voice
        input sends your recording to Google Gemini or OpenAI to be turned into text (or uses your browser&apos;s speech recognition).
        We don&apos;t store ServiceHero AI conversations or voice recordings. We log only which feature used the AI and whether it worked.
        If you turn on ServiceHero AI memory, it saves short volunteering preferences you state (like &ldquo;prefers weekends&rdquo;), never
        contact details or personal topics; you can see, delete or turn off memory at any time, and turning it off deletes it.
        Matching by meaning runs on our own server. More in{" "}
        <Link href="/how-our-ai-works" className="font-medium text-brand-700 underline">how our AI works</Link>.
      </p>

      <h2 className="mt-6 text-lg font-semibold text-slate-900">Who can see it</h2>
      <p className="mt-1">
        Organizations you apply to may see your application and the profile details tied to it. Site administrators can see accounts
        in order to run the service.
      </p>

      <h2 className="mt-6 text-lg font-semibold text-slate-900">Demo data</h2>
      <p className="mt-1">
        Some people and organizations on this site are fictional demo data, and some organizations are listed from public information
        and marked <em>verification pending</em> until they are checked.
      </p>

      <h2 className="mt-6 text-lg font-semibold text-slate-900">Questions or removing your data</h2>
      <p className="mt-1">Contact the site administrator to ask for your account and data to be deleted.</p>

      <p className="mt-8"><Link href="/" className="font-medium text-brand-700 underline">← Back home</Link></p>
    </main>
  );
}
