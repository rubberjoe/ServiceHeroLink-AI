import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { prisma } from "@/lib/prisma";
import type { StudentContext } from "@/lib/recommend";
import { nextStep, skillPortfolio } from "@/lib/next-step";
import { buildRoadmap, keywordCareerSkills } from "@/lib/career";
import { parseEvidence, countsAsEvidence } from "@/lib/reflections";

/**
 * The dashboard's AI insights. Everything here is computed by our code from the student's
 * records (no AI call on page load): skill overview, skills from reflections, suggested
 * skills to grow, roadmap progress for their career goal, and their next step.
 */
export async function AiInsights({ ctx, demo }: { ctx: StudentContext; demo: boolean }) {
  const id = ctx.profile.id;
  const [portfolio, next, latest] = await Promise.all([
    skillPortfolio(ctx),
    nextStep(id, demo, ctx).catch(() => null),
    prisma.reflection.findMany({ where: { studentId: id }, orderBy: { createdAt: "desc" }, take: 5, select: { evidence: true } }),
  ]);
  const goal = (ctx.profile as { careerGoal?: string | null }).careerGoal ?? null;
  const roadmap = goal ? buildRoadmap(keywordCareerSkills(goal), portfolio, []) : null;
  const fromReflections = Array.from(new Set(latest.flatMap((r) => parseEvidence(r.evidence).filter(countsAsEvidence).map((e) => e.skill)))).slice(0, 5);
  const suggested = portfolio
    .filter((p) => p.limited)
    .sort((a, b) => Number(b.goal) - Number(a.goal))
    .slice(0, 3)
    .map((p) => p.skill);
  const shown = portfolio.filter((p) => p.verifiedHours > 0 || p.evidence > 0).sort((a, b) => b.verifiedHours + b.evidence * 2 - (a.verifiedHours + a.evidence * 2));

  return (
    <section className="ai-surface mb-10 p-5" aria-labelledby="ai-insights">
      <div className="flex items-center justify-between gap-3">
        <h2 id="ai-insights" className="flex items-center gap-2 text-lg font-semibold text-slate-900">
          <Sparkles className="h-5 w-5 text-violet-600" aria-hidden="true" /> Your AI insights
        </h2>
        <Link href="/growth" className="text-sm font-medium text-brand-700 hover:underline">
          Skill Growth →
        </Link>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Skill overview</h3>
          {shown.length ? (
            <ul className="mt-2 space-y-1 text-sm">
              {shown.slice(0, 5).map((p) => (
                <li key={p.skill} className="flex justify-between gap-2">
                  <span className="text-slate-700">{p.skill}</span>
                  <span className="text-xs text-slate-500">{`${p.verifiedHours} h · ${p.evidence} ex.`}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-slate-500">Complete a shift or write a reflection to start your skill record.</p>
          )}
          {fromReflections.length > 0 && <p className="mt-2 text-xs text-slate-500">{`From your recent reflections: ${fromReflections.join(", ")}`}</p>}
        </div>

        <div>
          <h3 className="text-sm font-semibold text-slate-900">{roadmap ? `Roadmap: ${goal}` : "Suggested skills to grow"}</h3>
          {roadmap ? (
            <>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={roadmap.progress} aria-valuemin={0} aria-valuemax={100} aria-label="Career roadmap progress">
                <div className="h-full rounded-full bg-brand-500" style={{ width: `${roadmap.progress}%` }} />
              </div>
              <p className="mt-1 text-xs text-slate-500">{`${roadmap.progress}% of the way`}</p>
              <ul className="mt-2 list-disc pl-4 text-sm text-slate-700">
                {roadmap.goals.slice(0, 3).map((g) => (
                  <li key={g.skill}>{g.text}</li>
                ))}
              </ul>
            </>
          ) : (
            <>
              <p className="mt-2 text-sm text-slate-700">{suggested.length ? suggested.join(", ") : "You have evidence for every skill. Nice work!"}</p>
              <Link href="/growth#career" className="mt-2 inline-block text-xs font-medium text-brand-700 hover:underline">
                Plan a career path to get a roadmap
              </Link>
            </>
          )}
        </div>

        <div>
          <h3 className="text-sm font-semibold text-slate-900">Your next step</h3>
          {next ? (
            <Link href={`/opportunities/${next.id}`} className="mt-2 flex items-start gap-2 rounded-lg border border-brand-200 bg-brand-50/60 p-3 hover:border-brand-400">
              <span className="min-w-0 flex-1">
                <span className="block font-medium text-slate-900">{next.title}</span>
                <span className="block text-xs text-slate-600">{`${next.organization} · ${next.why}`}</span>
              </span>
              <ArrowRight className="h-4 w-4 shrink-0 text-brand-700" aria-hidden="true" />
            </Link>
          ) : (
            <p className="mt-2 text-sm text-slate-500">No open listings fit right now. Check back soon.</p>
          )}
        </div>
      </div>
      <p className="mt-4 text-xs text-slate-400">Built from your verified hours and reflections. &ldquo;ex.&rdquo; = reflection examples you haven&apos;t marked as wrong.</p>
    </section>
  );
}
