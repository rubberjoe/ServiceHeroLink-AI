"use client";

import { useEffect, useRef, useState } from "react";
import { pos, miles, escapeHtml, loadLeaflet, pinIcon } from "@/lib/geo";

export type MapOpp = {
  id: string; title: string; city?: string; latitude?: number | null; longitude?: number | null;
  spotsFilled?: number; spotsAvailable?: number; organizationName?: string; organization?: { name: string };
};
/* eslint-disable @typescript-eslint/no-explicit-any */

/** Map view for Find: shows the same listings as the list (with the same search and filters). */
export function OpportunityMap({ opps }: { opps: MapOpp[] }) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<any>(null);
  const layer = useRef<any>(null);
  const [me, setMe] = useState<[number, number] | null>(null);
  const [radius, setRadius] = useState(25);
  const [ready, setReady] = useState(false);

  useEffect(() => {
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

  const located = opps.map((o) => ({ o, p: pos(o) })).filter((x): x is { o: MapOpp; p: [number, number] } => x.p !== null);
  const shown = located.filter((x) => !me || miles(me, x.p) <= radius);
  const key = shown.map((x) => x.o.id).join(",");

  useEffect(() => {
    if (!ready) return;
    const L = window.L;
    layer.current.clearLayers();
    shown.forEach(({ o, p }) =>
      L.marker(p, { icon: pinIcon(L, o.spotsFilled, o.spotsAvailable) }).addTo(layer.current)
        .bindPopup(`<b>${escapeHtml(o.title)}</b><br>${escapeHtml(o.organizationName || o.organization?.name || "")}<br>${escapeHtml(o.city || "")}<br><a href="/opportunities/${encodeURIComponent(o.id)}">View opportunity →</a>`)
    );
    if (me) L.circleMarker(me, { radius: 8 }).addTo(layer.current).bindPopup("You are here");
    const pts = shown.map((x) => x.p).concat(me ? [me] : []);
    if (pts.length) map.current.fitBounds(L.latLngBounds(pts).pad(0.2), { maxZoom: 12 });
    else map.current.setView([41.85, -88.05], 10);
  }, [ready, key, me]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div>
      <div className="flex flex-wrap items-center gap-4 text-sm text-slate-700">
        <button className="btn-secondary" onClick={() => navigator.geolocation.getCurrentPosition((p) => setMe([p.coords.latitude, p.coords.longitude]))}>
          Use my location
        </button>
        <label className="flex items-center gap-2">Within {radius} miles
          <input type="range" min={2} max={50} value={radius} onChange={(e) => setRadius(+e.target.value)} disabled={!me} />
        </label>
        <span>{`${shown.length} of ${opps.length} listings on the map`}</span>
        <span className="flex items-center gap-3 text-xs text-slate-500">
          <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-brand-500" /> Open</span>
          <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> Filling fast</span>
        </span>
      </div>
      <div ref={el} className="mt-4 h-[65vh] w-full overflow-hidden rounded-xl border border-slate-200" />
    </div>
  );
}
