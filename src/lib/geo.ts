/** Map helpers shared by the opportunities map and the homepage impact map. */

export type Located = { id: string; city?: string | null; latitude?: number | null; longitude?: number | null };

export const CITY: Record<string, [number, number]> = {
  wheaton: [41.866, -88.107], naperville: [41.7508, -88.1535], "glen ellyn": [41.8775, -88.067],
  "downers grove": [41.8089, -88.0112], elmhurst: [41.8995, -87.9403], lombard: [41.88, -88.0078],
  lisle: [41.801, -88.074], hinsdale: [41.8009, -87.937], westmont: [41.7959, -87.9751],
  "oak brook": [41.8398, -87.9534], "carol stream": [41.9125, -88.1348], winfield: [41.8678, -88.1612],
  warrenville: [41.8181, -88.1812], "villa park": [41.8895, -87.9789], addison: [41.9317, -88.0092],
  bloomingdale: [41.9533, -88.0817], roselle: [41.9847, -88.0798], itasca: [41.975, -88.0073],
  "west chicago": [41.8848, -88.2034], woodridge: [41.7470, -88.0501], darien: [41.7519, -87.9739],
  bolingbrook: [41.6986, -88.0684], "wood dale": [41.9631, -87.9784], bensenville: [41.9553, -87.9400],
  "glendale heights": [41.9275, -88.0717], "clarendon hills": [41.7959, -87.9553], willowbrook: [41.7695, -87.9356],
  "burr ridge": [41.7498, -87.9187], "lombard il": [41.88, -88.0078],
};
export const pos = (o: Located): [number, number] | null => {
  if (o.latitude != null && o.longitude != null) return [o.latitude, o.longitude];
  const c = CITY[(o.city || "").trim().toLowerCase()];
  if (!c) return null;
  // tiny stable offset so several listings in one town don't sit exactly on top of each other
  const h = Array.from(o.id).reduce((n, ch) => n + ch.charCodeAt(0), 0);
  return [c[0] + ((h % 7) - 3) * 0.004, c[1] + (((h >> 3) % 7) - 3) * 0.004];
};

export const miles = (a: [number, number], b: [number, number]) => {
  const r = (x: number) => (x * Math.PI) / 180, R = 3958.8;
  const h = Math.sin(r(b[0] - a[0]) / 2) ** 2 + Math.cos(r(a[0])) * Math.cos(r(b[0])) * Math.sin(r(b[1] - a[1]) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};

/** Text from organizations goes into map popups as HTML, so escape it first. */
export const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);

/* eslint-disable @typescript-eslint/no-explicit-any */
declare global { interface Window { L?: any } }
let leaflet: Promise<any> | null = null;

/** Loads Leaflet from the CDN once per page, however many maps ask for it. */
export function loadLeaflet(): Promise<any> {
  if (window.L) return Promise.resolve(window.L);
  if (!leaflet) {
    leaflet = new Promise((resolve, reject) => {
      const css = document.createElement("link");
      css.rel = "stylesheet";
      css.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
      document.head.appendChild(css);
      const js = document.createElement("script");
      js.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
      js.onload = () => resolve(window.L);
      js.onerror = () => { leaflet = null; reject(new Error("Map failed to load")); };
      document.body.appendChild(js);
    });
  }
  return leaflet;
}

/** Glowing pin. Amber when at least half the spots are taken. */
export function pinIcon(L: any, spotsFilled = 0, spotsAvailable = 10) {
  const busy = spotsAvailable > 0 && spotsFilled / spotsAvailable >= 0.5;
  const size = Math.round(10 + Math.min(8, spotsAvailable / 4));
  return L.divIcon({
    className: "",
    html: `<div class="vm-pin${busy ? " busy" : ""}" style="width:${size}px;height:${size}px"><span class="ring"></span><span class="dot"></span></div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
}
