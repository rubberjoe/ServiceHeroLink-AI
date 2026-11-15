"use client";

import { useT } from "@/lib/i18n";

type Factor = { label: string; earned: number; weight: number };

/**
 * Six-sided "why you matched" chart. Each spoke is one matching factor;
 * the further the green shape reaches out, the better that factor fits.
 */
export function MatchRadar({ breakdown, size = 240 }: { breakdown: Factor[]; size?: number }) {
  const { t } = useT();
  const factors = breakdown.filter((b) => b.weight > 0);
  if (factors.length < 3) return null;

  const pad = 30; // side room so long labels ("Times", "Distance") are never cut off
  const c = size / 2;
  const r = size / 2 - 42; // room for labels
  const n = factors.length;
  const angle = (i: number) => (Math.PI * 2 * i) / n - Math.PI / 2;
  const point = (i: number, f: number) => [c + Math.cos(angle(i)) * r * f, c + Math.sin(angle(i)) * r * f];
  const pct = (b: Factor) => Math.max(0, Math.min(1, b.earned / b.weight));
  const shape = factors.map((b, i) => point(i, Math.max(0.06, pct(b))).join(",")).join(" ");
  const ring = (f: number) => factors.map((_, i) => point(i, f).join(",")).join(" ");
  const summary = factors.map((b) => `${t("f_" + b.label)} ${Math.round(pct(b) * 100)}%`).join(", ");

  return (
    <svg viewBox={`${-pad} 0 ${size + 2 * pad} ${size}`} width={size + 2 * pad} height={size} role="img" aria-label={`Match breakdown: ${summary}`} className="max-w-full">
      {[0.25, 0.5, 0.75, 1].map((f) => (
        <polygon key={f} points={ring(f)} fill="none" className="stroke-slate-200" strokeWidth={1} />
      ))}
      {factors.map((_, i) => {
        const [x, y] = point(i, 1);
        return <line key={i} x1={c} y1={c} x2={x} y2={y} className="stroke-slate-200" strokeWidth={1} />;
      })}
      <g className="radar-grow" style={{ transformOrigin: `${c}px ${c}px` }}>
        <polygon points={shape} className="fill-brand-500/25 stroke-brand-600" strokeWidth={2} strokeLinejoin="round" />
        {factors.map((b, i) => {
          const [x, y] = point(i, Math.max(0.06, pct(b)));
          return <circle key={b.label} cx={x} cy={y} r={3.5} className="fill-brand-600" />;
        })}
      </g>
      {factors.map((b, i) => {
        const [x, y0] = point(i, 1.22);
        const y = y0 < c - 4 ? y0 - 12 : y0; // labels above the centre sit higher so their 2nd line clears the chart
        const anchor = Math.abs(x - c) < 4 ? "middle" : x > c ? "start" : "end";
        return (
          <text key={b.label} x={x} y={y} textAnchor={anchor} dominantBaseline="middle" className="fill-slate-600 text-[11px]">
            <tspan className="font-medium">{t("f_" + b.label)}</tspan>
            <tspan x={x} dy="1.2em" className="fill-slate-400 tabular-nums">{Math.round(pct(b) * 100)}%</tspan>
          </text>
        );
      })}
    </svg>
  );
}
