"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { pos, escapeHtml, loadLeaflet, pinIcon } from "@/lib/geo";

type Opp = {
  id: string; title: string; city: string; latitude?: number | null; longitude?: number | null;
  spotsFilled?: number; spotsAvailable?: number; organization?: { name: string };
};
/* eslint-disable @typescript-eslint/no-explicit-any */

/** Dark full-width map on the homepage: every open opportunity in the county as a glowing pin. */
export function ImpactMap() {
  const el = useRef<HTMLDivElement>(null);
  const [stats, setStats] = useState<{ opps: number; towns: number; spots: number } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let map: any = null;
    let gone = false;
    Promise.all([
      loadLeaflet(),
      fetch("/api/opportunities").then((r) => r.json()).then((d): Opp[] => (Array.isArray(d) ? d : [])),
    ])
      .then(([L, opps]) => {
        if (gone || !el.current) return;
        map = L.map(el.current, { scrollWheelZoom: false, zoomControl: false, attributionControl: true }).setView([41.85, -88.05], 10);
        L.control.zoom({ position: "bottomright" }).addTo(map);
        // Esri's dark canvas needs no API key (CARTO's dark tiles now do). Base layer + town names on top.
        const esri = "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas";
        L.tileLayer(`${esri}/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}`, {
          attribution: "Tiles © Esri — Esri, HERE, Garmin, © OpenStreetMap contributors",
          maxZoom: 16,
        }).addTo(map);
        L.tileLayer(`${esri}/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}`, { maxZoom: 16 }).addTo(map);

        const located = opps.map((o) => ({ o, p: pos(o) })).filter((x): x is { o: Opp; p: [number, number] } => x.p !== null);
        // Drop pins in one at a time so the county "lights up"
        located.forEach(({ o, p }, i) => {
          setTimeout(() => {
            if (gone) return;
            L.marker(p, { icon: pinIcon(L, o.spotsFilled, o.spotsAvailable) })
              .addTo(map)
              .bindPopup(
                `<b>${escapeHtml(o.title)}</b><br>${escapeHtml(o.organization?.name || "")} · ${escapeHtml(o.city || "")}` +
                  `<br><a href="/opportunities/${encodeURIComponent(o.id)}">See this opportunity →</a>`
              );
          }, Math.min(2500, i * 35));
        });
        if (located.length) map.fitBounds(L.latLngBounds(located.map((x) => x.p)).pad(0.15), { maxZoom: 11 });
        setStats({
          opps: opps.length,
          towns: new Set(opps.map((o) => (o.city || "").trim().toLowerCase()).filter(Boolean)).size,
          spots: opps.reduce((n, o) => n + Math.max(0, (o.spotsAvailable ?? 0) - (o.spotsFilled ?? 0)), 0),
        });
      })
      .catch(() => setFailed(true));
    return () => { gone = true; map?.remove(); };
  }, []);

  if (failed) return null;

  return (
    <section className="relative border-t border-slate-800 bg-slate-950">
      <div ref={el} className="h-[480px] w-full sm:h-[560px]" aria-label="Map of open volunteer opportunities" />
      <div className="pointer-events-none absolute inset-x-0 top-0 z-[400] mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
        <div className="pointer-events-auto max-w-sm rounded-2xl bg-slate-900/85 p-5 text-white shadow-2xl ring-1 ring-white/10 backdrop-blur">
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-400">Live right now</p>
          <h2 className="mt-1 text-2xl font-bold">Your county, lit up by people who help</h2>
          {stats ? (
            <dl className="mt-4 grid grid-cols-3 gap-3 text-center">
              {[
                [stats.opps, "opportunities"],
                [stats.towns, "towns"],
                [stats.spots, "open spots"],
              ].map(([n, label]) => (
                <div key={label as string}>
                  <dd className="text-2xl font-bold text-brand-400 tabular-nums">{(n as number).toLocaleString()}</dd>
                  <dt className="text-[11px] text-slate-400">{label}</dt>
                </div>
              ))}
            </dl>
          ) : (
            <div className="mt-4 h-12 animate-pulse rounded-lg bg-white/10" />
          )}
          <p className="mt-4 flex items-center gap-3 text-xs text-slate-400">
            <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-brand-500 shadow-[0_0_8px_2px_rgba(34,197,94,0.7)]" /> Open</span>
            <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-amber-500 shadow-[0_0_8px_2px_rgba(245,158,11,0.7)]" /> Filling fast</span>
          </p>
          <Link href="/opportunities" className="mt-4 inline-block text-sm font-semibold text-brand-400 hover:text-brand-300">
            Browse them all →
          </Link>
        </div>
      </div>
    </section>
  );
}
