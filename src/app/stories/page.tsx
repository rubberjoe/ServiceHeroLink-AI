import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, Clock, Sparkles, Trophy, Building2, Zap } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Reveal } from "@/components/Reveal";
import { CountUp } from "@/components/CountUp";
import { STORIES, signupHours, storyHours, type StudentStory } from "@/lib/student-stories";

export const metadata: Metadata = {
  title: "Student stories",
  description: "Example student journeys that show what you can do on ServiceHeroLink.",
};

export default function StoriesPage() {
  const totalHours = STORIES.reduce((n, s) => n + storyHours(s), 0);
  const totalSignups = STORIES.reduce((n, s) => n + s.signups.length, 0);

  return (
    <div className="min-h-screen">
      <Navbar />

      <section className="relative overflow-hidden bg-gradient-to-br from-brand-700 via-brand-800 to-brand-950 text-white">
        <div className="blob left-[-80px] top-[-60px] h-72 w-72 bg-emerald-400" aria-hidden="true" />
        <div className="blob bottom-[-100px] right-[-40px] h-80 w-80 bg-sky-400 [animation-delay:-6s]" aria-hidden="true" />
        <div className="relative mx-auto max-w-5xl px-4 py-14 text-center sm:px-6 sm:py-20">
          <p className="fade-up inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-sm backdrop-blur">
            <Sparkles className="h-4 w-4" aria-hidden="true" /> Student stories
          </p>
          <h1 data-i18n-whole className="word-rise mt-4 text-3xl font-bold tracking-tight sm:text-5xl">
            {"Every student's path looks ".split(" ").filter(Boolean).map((w, i) => (
              <span key={i} style={{ "--i": i } as React.CSSProperties}>{w}&nbsp;</span>
            ))}
            <span className="text-shimmer" style={{ "--i": 4 } as React.CSSProperties}>different.</span>
          </h1>
          <p className="fade-up mx-auto mt-4 max-w-2xl text-base text-brand-100 sm:text-lg [animation-delay:0.4s]">
            Six example journeys, each showing a different way ServiceHeroLink helps students find, join and
            prove their volunteer work.
          </p>
          <dl className="mx-auto mt-10 grid max-w-2xl grid-cols-3 gap-3 sm:gap-6">
            {[
              [STORIES.length, "example journeys"],
              [totalSignups, "opportunities"],
              [totalHours, "hours of service"],
            ].map(([n, label], i) => (
              <div key={label} className="fade-up rounded-2xl bg-white/10 px-2 py-4 backdrop-blur sm:px-4" style={{ animationDelay: `${0.5 + i * 0.1}s` }}>
                <dd className="text-2xl font-bold tabular-nums sm:text-4xl"><CountUp to={n as number} /></dd>
                <dt className="mt-1 text-xs text-white/75 sm:text-sm">{label}</dt>
              </div>
            ))}
          </dl>
          {/* Jump links, one per feature */}
          <nav aria-label="Stories" className="mt-8 flex flex-wrap justify-center gap-2">
            {STORIES.map((s, i) => (
              <a
                key={s.slug}
                href={`#${s.slug}`}
                className="fade-up inline-flex items-center gap-1.5 rounded-full bg-white/10 py-1.5 pl-1.5 pr-3 text-sm font-medium backdrop-blur transition hover:-translate-y-0.5 hover:bg-white/20"
                style={{ animationDelay: `${0.7 + i * 0.06}s` }}
              >
                <span className={`flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br text-xs ${s.color}`}>{s.emoji}</span>
                {s.feature.name}
              </a>
            ))}
          </nav>
        </div>
      </section>

      <div className="mx-auto max-w-5xl space-y-10 overflow-x-clip px-4 py-12 sm:space-y-14 sm:px-6 sm:py-16">
        {STORIES.map((story, idx) => (
          <StoryCard key={story.slug} story={story} flip={idx % 2 === 1} />
        ))}

        <Reveal variant="zoom" className="rounded-3xl bg-gradient-to-r from-brand-600 to-brand-800 px-6 py-10 text-center text-white sm:px-12">
          <h2 className="text-2xl font-bold sm:text-3xl">Your story starts with one shift</h2>
          <p className="mx-auto mt-2 max-w-xl text-brand-100">Tell us what you care about and when you&apos;re free. We&apos;ll find the fit.</p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href="/register?role=student" className="shine pulse-soft inline-flex items-center justify-center gap-2 rounded-lg bg-white px-6 py-3 font-semibold text-brand-700 shadow-lg">
              Start mine <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link href="/opportunities" className="inline-flex items-center justify-center rounded-lg border border-white/40 bg-white/10 px-6 py-3 font-semibold backdrop-blur transition hover:bg-white/20">
              Browse opportunities
            </Link>
          </div>
        </Reveal>

        <p className="text-center text-xs text-slate-500">
          These are example journeys to show how ServiceHeroLink works. They are not real students or real organizations.
        </p>
      </div>
    </div>
  );
}

function StoryCard({ story, flip }: { story: StudentStory; flip: boolean }) {
  const hours = storyHours(story);
  const maxHours = Math.max(...story.signups.map(signupHours));
  return (
    <Reveal as="article" id={story.slug} variant={flip ? "right" : "left"} className="scroll-mt-24 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
      <div className="grid md:grid-cols-5">
        {/* Persona + feature spotlight */}
        <div className={`relative flex flex-col bg-gradient-to-br p-6 text-white sm:p-8 md:col-span-2 ${story.color} ${flip ? "md:order-2" : ""}`}>
          <div className="float-slow flex h-20 w-20 items-center justify-center rounded-full bg-white/20 text-4xl shadow-inner ring-4 ring-white/30 backdrop-blur" aria-hidden="true">
            {story.emoji}
          </div>
          <h2 className="mt-4 text-2xl font-bold">{story.persona}</h2>
          <p className="mt-1 text-sm text-white/85">{story.about}</p>
          <div className="mt-6 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-white/15 p-3 backdrop-blur">
              <p className="text-2xl font-bold tabular-nums"><CountUp to={hours} /></p>
              <p className="text-xs text-white/80">hours</p>
            </div>
            <div className="rounded-xl bg-white/15 p-3 backdrop-blur">
              <p className="text-2xl font-bold tabular-nums">{story.signups.length}</p>
              <p className="text-xs text-white/80">{story.signups.length === 1 ? "opportunity" : "opportunities"}</p>
            </div>
          </div>
          <div className="mt-6 rounded-2xl bg-white/15 p-4 backdrop-blur md:mt-auto">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-white/80">
              <Zap className="h-3.5 w-3.5" aria-hidden="true" /> Feature spotlight
            </p>
            <p className="mt-1 text-lg font-bold">{story.feature.name}</p>
            <p className="mt-1 text-sm text-white/90">{story.feature.blurb}</p>
            <Link href={story.feature.href} className="group mt-3 inline-flex items-center gap-1 rounded-lg bg-white px-3 py-1.5 text-sm font-semibold text-slate-900 shadow transition hover:-translate-y-0.5">
              Try it <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Journey */}
        <div className="p-6 sm:p-8 md:col-span-3">
          <h3 className="text-xl font-bold text-slate-900 sm:text-2xl">{story.headline}</h3>

          <h4 className="mt-6 text-sm font-semibold uppercase tracking-wide text-slate-500">How it worked</h4>
          <ol className="mt-3 space-y-3">
            {story.steps.map((step, i) => (
              <li key={i} className="flex gap-3">
                <span
                  className={`dot-pop flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br text-sm font-bold text-white shadow ${story.color}`}
                  style={{ "--i": i } as React.CSSProperties}
                  aria-hidden="true"
                >
                  {i + 1}
                </span>
                <p className="pt-0.5 text-slate-700">{step}</p>
              </li>
            ))}
          </ol>

          <h4 className="mt-8 text-sm font-semibold uppercase tracking-wide text-slate-500">Signed up for</h4>
          <ul className="mt-3 space-y-4">
            {story.signups.map((s) => {
              const h = signupHours(s);
              return (
                <li key={s.title}>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <span className="font-semibold text-slate-900">{s.title}</span>
                    <span className="flex items-center gap-1 text-sm tabular-nums text-slate-500">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" /> {h} hrs · {s.shifts} shifts
                    </span>
                  </div>
                  <p className="flex items-center gap-1.5 text-sm text-slate-500">
                    <Building2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> {s.place}
                  </p>
                  <p className="mt-1 text-sm text-slate-700">{s.role}</p>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div className={`bar-fill h-full rounded-full bg-gradient-to-r ${story.color}`} style={{ width: `${(h / maxHours) * 100}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="mt-8 flex gap-3 rounded-2xl bg-brand-50 p-4">
            <Trophy className="h-5 w-5 shrink-0 text-brand-700" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-brand-800">The result</p>
              <p className="mt-0.5 text-sm text-brand-900/80">{story.outcome}</p>
            </div>
          </div>
        </div>
      </div>
    </Reveal>
  );
}
