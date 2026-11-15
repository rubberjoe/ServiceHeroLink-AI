"use client";

import { useEffect, useRef, useState } from "react";
import { Navbar } from "@/components/Navbar";
import { pos, miles, escapeHtml, loadLeaflet, pinIcon } from "@/lib/geo";

type Opp = {
  id: string; title: string; city: string; latitude?: number | null; longitude?: number | null;
  spotsFilled?: number; spotsAvailable?: number; organization?: { name: string };
};
/* eslint-disable @typescript-eslint/no-explicit-any */

export default function MapPage() {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<any>(null);
  const layer = useRef<any>(null);
  const [opps, setOpps] = useState<Opp[]>([]);
  const [me, setMe] = useState<[number, number] | null>(null);
  const [radius, setRadius] = useState(25);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    fetch("/api/opportunities").then((r) => r.json()).then((d) => setOpps(Array.isArray(d) ? d : d.opportunities || []));
    let gone = false;
    loadLeaflet().then((L) => {
      if (gone || !el.current) return;
      map.current = L.map(el.current).setView([41.85, -88.05], 10);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "© OpenStreetMap" }).addTo(map.current);
      layer.current = L.layerGroup().addTo(map.current);
      setReady(true);
    });
    return () => { gone = true; map.current?.remove(); };
  }, []);

  const located = opps.map((o) => ({ o, p: pos(o) })).filter((x): x is { o: Opp; p: [number, number] } => x.p !== null);
  const shown = located.filter((x) => !me || miles(me, x.p) <= radius);

  useEffect(() => {
    if (!ready) return;
    const L = window.L;
    layer.current.clearLayers();
    shown.forEach(({ o, p }) =>
      L.marker(p, { icon: pinIcon(L, o.spotsFilled, o.spotsAvailable) }).addTo(layer.current)
        .bindPopup(`<b>${escapeHtml(o.title)}</b><br>${escapeHtml(o.organization?.name || "")}<br>${escapeHtml(o.city || "")}<br><a href="/opportunities/${encodeURIComponent(o.id)}">View opportunity →</a>`)
    );
    if (me) L.circleMarker(me, { radius: 8 }).addTo(layer.current).bindPopup("You are here");
    const pts = shown.map((x) => x.p).concat(me ? [me] : []);
    if (pts.length) map.current.fitBounds(L.latLngBounds(pts).pad(0.2), { maxZoom: 12 });
    else map.current.setView([41.85, -88.05], 10);
  }, [ready, shown.length, me, opps.length]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <h1 className="text-2xl font-bold text-slate-900">Opportunities map</h1>
        <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-slate-700">
          <button className="btn-secondary" onClick={() => navigator.geolocation.getCurrentPosition((p) => { const c: [number, number] = [p.coords.latitude, p.coords.longitude]; setMe(c); })}>
            Use my location
          </button>
          <label className="flex items-center gap-2">Within {radius} miles
            <input type="range" min={2} max={50} value={radius} onChange={(e) => setRadius(+e.target.value)} disabled={!me} />
          </label>
          <span>{shown.length} of {opps.length} opportunities shown{opps.length === 0 ? " — none loaded yet" : ""}</span>
          <span className="flex items-center gap-3 text-xs text-slate-500">
            <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-brand-500" /> Open</span>
            <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> Filling fast</span>
          </span>
        </div>
        <div ref={el} className="mt-4 h-[70vh] w-full overflow-hidden rounded-xl border border-slate-200" />
      </main>
    </div>
  );
}
