"use client";

import { useState } from "react";

/**
 * A small single-series bar chart (one measure per chart, so no dual axes). Bars are thin with
 * rounded tops, gridlines are faint, and every bar shows its value on hover or keyboard focus.
 */
export function MiniBars({ title, unit, data }: { title: string; unit: string; data: { label: string; value: number }[] }) {
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.value));
  const W = 300;
  const H = 110;
  const pad = { l: 26, r: 4, t: 8, b: 18 };
  const bw = (W - pad.l - pad.r) / data.length;
  const y = (v: number) => pad.t + (H - pad.t - pad.b) * (1 - v / max);
  const total = Math.round(data.reduce((s, d) => s + d.value, 0) * 10) / 10;
  return (
    <figure className="rounded-xl border border-slate-200 bg-white p-3">
      <figcaption className="flex items-baseline justify-between text-sm">
        <span className="font-medium text-slate-900">{title}</span>
        <span className="text-xs text-slate-500">{`${total} ${unit} in 12 months`}</span>
      </figcaption>
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} className="mt-1 w-full" role="img" aria-label={`${title}: ${data.map((d) => `${d.label} ${d.value}`).join(", ")}`}>
          {[0, 0.5, 1].map((f) => (
            <g key={f}>
              <line x1={pad.l} x2={W - pad.r} y1={y(max * f)} y2={y(max * f)} className="stroke-slate-100" strokeWidth={1} />
              <text x={pad.l - 4} y={y(max * f) + 3} textAnchor="end" className="fill-slate-400 text-[8px]">
                {Math.round(max * f * 10) / 10}
              </text>
            </g>
          ))}
          {data.map((d, i) => {
            const x = pad.l + i * bw + 2;
            const w = Math.max(2, bw - 4);
            const top = y(d.value);
            const h = H - pad.b - top;
            return (
              <g key={d.label}>
                {h > 0 && <path d={`M${x},${H - pad.b} V${top + Math.min(4, h)} Q${x},${top} ${x + Math.min(4, w / 2)},${top} H${x + w - Math.min(4, w / 2)} Q${x + w},${top} ${x + w},${top + Math.min(4, h)} V${H - pad.b} Z`} className={active === i ? "fill-brand-700" : "fill-brand-500"} />}
                {/* Hit target bigger than the bar */}
                <rect
                  x={pad.l + i * bw}
                  y={pad.t}
                  width={bw}
                  height={H - pad.t - pad.b}
                  fill="transparent"
                  tabIndex={0}
                  aria-label={`${d.label}: ${d.value} ${unit}`}
                  onMouseEnter={() => setActive(i)}
                  onMouseLeave={() => setActive(null)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                />
                {(i % 2 === 0 || data.length <= 6) && (
                  <text x={pad.l + i * bw + bw / 2} y={H - 5} textAnchor="middle" className="fill-slate-500 text-[8px]">
                    {d.label}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
        {active != null && (
          <div className="pointer-events-none absolute top-0 rounded-md bg-slate-900 px-2 py-1 text-xs text-white shadow" style={{ left: `${((pad.l + active * bw + bw / 2) / W) * 100}%`, transform: "translateX(-50%)" }}>
            {`${data[active].label}: ${data[active].value} ${unit}`}
          </div>
        )}
      </div>
    </figure>
  );
}
