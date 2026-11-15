"use client";

import { CAREER_SKILLS, SKILL_SHORT, type CareerSkill } from "@/lib/skills";

type Hours = Partial<Record<string, number>>;

/**
 * Eight-sided chart of verified hours in each career skill. The further a point reaches,
 * the more hours in that skill. Goal skills are labeled in green. Same style as MatchRadar.
 */
export function SkillRadar({ hours, goals = [], size = 280 }: { hours: Hours; goals?: string[]; size?: number }) {
  const c = size / 2;
  const r = size / 2 - 52; // room for labels
  const n = CAREER_SKILLS.length;
  const max = Math.max(1, ...CAREER_SKILLS.map((s) => hours[s] ?? 0));
  const angle = (i: number) => (Math.PI * 2 * i) / n - Math.PI / 2;
  const point = (i: number, f: number) => [c + Math.cos(angle(i)) * r * f, c + Math.sin(angle(i)) * r * f];
  const frac = (s: CareerSkill) => Math.max(0.04, (hours[s] ?? 0) / max);
  const shape = CAREER_SKILLS.map((s, i) => point(i, frac(s)).join(",")).join(" ");
  const ring = (f: number) => CAREER_SKILLS.map((_, i) => point(i, f).join(",")).join(" ");
  const summary = CAREER_SKILLS.map((s) => `${s} ${hours[s] ?? 0} hours`).join(", ");
  const pad = 70; // extra room left and right so side labels like "Professionalism" aren't cut off

  return (
    <svg viewBox={`${-pad} 0 ${size + 2 * pad} ${size}`} width={size + 2 * pad} height={size} role="img" aria-label={`Hours by skill: ${summary}`} className="h-auto max-w-full shrink-0">
      {[0.25, 0.5, 0.75, 1].map((f) => (
        <polygon key={f} points={ring(f)} fill="none" className="stroke-slate-200" strokeWidth={1} />
      ))}
      {CAREER_SKILLS.map((_, i) => {
        const [x, y] = point(i, 1);
        return <line key={i} x1={c} y1={c} x2={x} y2={y} className="stroke-slate-200" strokeWidth={1} />;
      })}
      <g className="radar-grow" style={{ transformOrigin: `${c}px ${c}px` }}>
        <polygon points={shape} className="fill-brand-500/25 stroke-brand-600" strokeWidth={2} strokeLinejoin="round" />
        {CAREER_SKILLS.map((s, i) => {
          const [x, y] = point(i, frac(s));
          return <circle key={s} cx={x} cy={y} r={3.5} className="fill-brand-600" />;
        })}
      </g>
      {CAREER_SKILLS.map((s, i) => {
        const [x, y0] = point(i, 1.2);
        const y = y0 < c - 4 ? y0 - 10 : y0;
        const anchor = Math.abs(x - c) < 4 ? "middle" : x > c ? "start" : "end";
        const goal = goals.includes(s);
        return (
          <text key={s} x={x} y={y} textAnchor={anchor} dominantBaseline="middle" className="text-[11px]">
            <tspan className={goal ? "fill-brand-700 font-semibold" : "fill-slate-600 font-medium"}>
              {goal ? "★ " : ""}
              {SKILL_SHORT[s]}
            </tspan>
            <tspan x={x} dy="1.2em" className="fill-slate-400 tabular-nums">
              {Math.round((hours[s] ?? 0) * 10) / 10} h
            </tspan>
          </text>
        );
      })}
    </svg>
  );
}

/** One line telling the student what their balance score means. */
export function balanceLabel(score: number, totalHours: number) {
  if (totalHours === 0) return "Log some hours to see your balance.";
  if (score === 0) return "So far all your hours build one skill. Try something different next.";
  if (score < 34) return "Most of your hours build one or two skills. Try something different next.";
  if (score < 67) return "You're building a few different skills. Nice variety.";
  return "Your hours are spread across many skills. Great balance!";
}
