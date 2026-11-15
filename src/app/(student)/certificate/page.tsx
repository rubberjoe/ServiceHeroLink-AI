"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Printer, Link2, ShieldCheck } from "lucide-react";

type Org = { id: string; name: string; hours: number; shifts: number };
type Summary = { name: string; hours: number; shifts: number; orgs: Org[] };
type Issued = Summary & { code: string; url: string; qrSvg: string; issued: string; from: string | null; to: string | null; orgId: string | null; skill: string | null };

const DESIGNS = {
  classic: {
    label: "Classic",
    card: "bg-[#fffdf6] text-slate-900 border-[10px] border-double border-amber-700/70",
    accent: "text-amber-800", sub: "text-slate-600", rule: "bg-amber-700/40", font: "font-serif",
  },
  modern: {
    label: "Modern",
    card: "bg-white text-slate-900 border border-slate-200 shadow-[inset_0_10px_0_0_#16a34a]",
    accent: "text-brand-700", sub: "text-slate-500", rule: "bg-brand-600/30", font: "font-sans",
  },
  midnight: {
    label: "Midnight",
    card: "bg-slate-900 text-white border-4 border-amber-400/80",
    accent: "text-amber-300", sub: "text-slate-300", rule: "bg-amber-300/40", font: "font-serif",
  },
} as const;
type Design = keyof typeof DESIGNS;

const TITLES = ["Certificate of Service", "Certificate of Achievement", "Certificate of Appreciation"];

const today = () => new Date().toISOString().slice(0, 10);
function periodRange(p: string, from: string, to: string): { from: string | null; to: string | null } {
  const now = new Date();
  if (p === "year") return { from: `${now.getFullYear()}-01-01`, to: today() };
  if (p === "school") {
    const y = now.getMonth() >= 7 ? now.getFullYear() : now.getFullYear() - 1; // school year starts Aug 1
    return { from: `${y}-08-01`, to: today() };
  }
  if (p === "custom") return { from: from || null, to: to || null };
  return { from: null, to: null };
}
const fmt = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });

export default function CertificateGenerator() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [design, setDesign] = useState<Design>("classic");
  const [title, setTitle] = useState(TITLES[0]);
  const [orgId, setOrgId] = useState("");
  const [period, setPeriod] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [purpose, setPurpose] = useState("");
  const [cert, setCert] = useState<Issued | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  // Skill/cause certificates come from the badge cards on My Hours (?skill=Tutoring)
  const [skill, setSkill] = useState("");
  useEffect(() => {
    setSkill(new URLSearchParams(window.location.search).get("skill") || "");
  }, []);

  useEffect(() => {
    fetch("/api/student/certificate").then((r) => r.json()).then((d) => (d.error ? setError(d.error) : setSummary(d)));
  }, []);

  // Re-issue whenever what the certificate *claims* changes. Design, title and note are just looks.
  useEffect(() => {
    if (!summary || summary.hours <= 0) return;
    const range = periodRange(period, from, to);
    const ctl = new AbortController();
    setError("");
    fetch("/api/student/certificate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...range, orgId: orgId || null, skill: skill || null }),
      signal: ctl.signal,
    })
      .then((r) => r.json())
      .then((d) => { if (d.error) { setError(d.error); setCert(null); } else setCert(d); })
      .catch(() => {});
    return () => ctl.abort();
  }, [summary, orgId, period, from, to, skill]);

  async function copyLink() {
    if (!cert) return;
    try { await navigator.clipboard.writeText(cert.url); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch {}
  }

  const d = DESIGNS[design];
  const orgLine = cert ? (cert.orgId ? cert.orgs[0]?.name : cert.orgs.map((o) => o.name).slice(0, 3).join(", ") + (cert.orgs.length > 3 ? ` and ${cert.orgs.length - 3} more` : "")) : "";
  const periodLine = cert?.from && cert.to ? `between ${fmt(cert.from)} and ${fmt(cert.to)}` : cert?.from ? `since ${fmt(cert.from)}` : cert?.to ? `through ${fmt(cert.to)}` : "";

  return (
    <div className="min-h-screen">
      {/* Print just the certificate, sideways, on one page */}
      <style>{`@media print { @page { size: landscape; margin: 0.35in; } body { background: #fff !important; } }`}</style>
      <div className="print:hidden"><Navbar /></div>
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 print:max-w-none print:p-0">
        <div className="print:hidden">
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Certificate generator</h1>
          <p className="mt-1 text-slate-600">
            Make a certificate of your verified hours. Each one has a QR code anyone can scan to check it&apos;s real.
          </p>
        </div>

        {summary && summary.hours <= 0 ? (
          <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-8 text-center print:hidden">
            <p className="text-3xl">📜</p>
            <h2 className="mt-2 text-lg font-semibold text-slate-900">No verified hours yet</h2>
            <p className="mt-1 text-slate-600">Hours count once an organization marks your shift completed. Then come back here to make your certificate.</p>
            <Link href="/discover" className="btn-primary mt-4 inline-block">Find something to do</Link>
          </div>
        ) : (
          <div className="mt-6 grid gap-6 lg:grid-cols-[300px_1fr]">
            <aside className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 text-sm print:hidden">
              <fieldset>
                <legend className="font-semibold text-slate-900">Design</legend>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {(Object.keys(DESIGNS) as Design[]).map((k) => (
                    <button key={k} onClick={() => setDesign(k)} aria-pressed={design === k}
                      className={`rounded-lg border px-2 py-2 font-medium transition ${design === k ? "border-brand-600 bg-brand-50 text-brand-800" : "border-slate-200 text-slate-600 hover:bg-slate-50"}`}>
                      {DESIGNS[k].label}
                    </button>
                  ))}
                </div>
              </fieldset>
              <label className="block font-semibold text-slate-900">Title
                <select className="input mt-1 w-full font-normal" value={title} onChange={(e) => setTitle(e.target.value)}>
                  {TITLES.map((t) => <option key={t}>{t}</option>)}
                </select>
              </label>
              <label className="block font-semibold text-slate-900">Organization
                <select className="input mt-1 w-full font-normal" value={orgId} onChange={(e) => setOrgId(e.target.value)}>
                  <option value="">All organizations ({summary?.hours ?? "…"} hrs)</option>
                  {summary?.orgs.map((o) => <option key={o.id} value={o.id}>{o.name} ({o.hours} hrs)</option>)}
                </select>
              </label>
              <label className="block font-semibold text-slate-900">Time period
                <select className="input mt-1 w-full font-normal" value={period} onChange={(e) => setPeriod(e.target.value)}>
                  <option value="all">All time</option>
                  <option value="school">This school year</option>
                  <option value="year">This calendar year</option>
                  <option value="custom">Custom dates…</option>
                </select>
              </label>
              {period === "custom" && (
                <div className="grid grid-cols-2 gap-2">
                  <label className="text-slate-600">From<input type="date" className="input mt-1 w-full" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} /></label>
                  <label className="text-slate-600">To<input type="date" className="input mt-1 w-full" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} /></label>
                </div>
              )}
              {skill && (
                <p className="rounded-lg bg-brand-50 px-3 py-2 text-brand-800">
                  Only hours in <strong>{skill}</strong>.{" "}
                  <button type="button" className="underline" onClick={() => { setSkill(""); window.history.replaceState(null, "", "/certificate"); }}>Use all hours</button>
                </p>
              )}
              <label className="block font-semibold text-slate-900">Presented for <span className="font-normal text-slate-400">(optional)</span>
                <input className="input mt-1 w-full font-normal" maxLength={60} placeholder="e.g. National Honor Society" value={purpose} onChange={(e) => setPurpose(e.target.value)} />
              </label>
              <div className="space-y-2 border-t border-slate-100 pt-4">
                <button onClick={() => window.print()} disabled={!cert} className="btn-primary flex w-full items-center justify-center gap-2"><Printer className="h-4 w-4" /> Print / Save as PDF</button>
                <button onClick={copyLink} disabled={!cert} className="btn-secondary flex w-full items-center justify-center gap-2"><Link2 className="h-4 w-4" /> {copied ? "Link copied!" : "Copy verification link"}</button>
                {cert && <a href={cert.url} target="_blank" rel="noreferrer" className="block text-center text-brand-700 underline">Open the verification page</a>}
              </div>
              {error && <p role="alert" className="text-red-700">{error}</p>}
            </aside>

            <section aria-label="Certificate preview" className="min-w-0">
              {!cert ? (
                <div className="skeleton aspect-[11/8.5] w-full" />
              ) : (
                <div className={`fade-up relative flex aspect-[11/8.5] w-full flex-col items-center justify-center overflow-hidden rounded-xl p-[5%] text-center print:rounded-none print:shadow-none ${d.card} ${d.font}`}>
                  <p className={`text-[clamp(9px,1.4vw,13px)] font-semibold uppercase tracking-[0.3em] ${d.accent}`}>ServiceHeroLink</p>
                  <h2 className="mt-[1.5%] text-[clamp(18px,3.8vw,40px)] font-bold leading-tight">{title}</h2>
                  <div className={`mx-auto mt-[2%] h-px w-1/3 ${d.rule}`} />
                  <p className={`mt-[3%] text-[clamp(10px,1.5vw,15px)] ${d.sub}`}>This certifies that</p>
                  <p className="mt-[1%] text-[clamp(20px,4.2vw,46px)] font-semibold italic leading-tight">{cert.name}</p>
                  <p className={`mt-[2%] text-[clamp(10px,1.5vw,15px)] ${d.sub}`}>completed</p>
                  <p className={`text-[clamp(28px,6vw,64px)] font-bold leading-none ${d.accent}`}>{cert.hours}</p>
                  <p className={`mt-[1%] max-w-[80%] text-[clamp(10px,1.5vw,15px)] ${d.sub}`}>
                    verified volunteer hours{cert.skill ? ` in ${cert.skill}` : ""}{orgLine ? ` with ${orgLine}` : ""}{periodLine ? ` ${periodLine}` : ""}.
                  </p>
                  {purpose.trim() && <p className={`mt-[1.5%] text-[clamp(10px,1.4vw,14px)] font-medium ${d.accent}`}>Presented for {purpose.trim()}</p>}

                  <div className="absolute inset-x-[5%] bottom-[5%] flex items-end justify-between gap-4 text-left">
                    <div className={`text-[clamp(8px,1.1vw,12px)] ${d.sub}`}>
                      <p>Issued {fmt(cert.issued)}</p>
                      <p>Hours confirmed by each organization</p>
                    </div>
                    <div className="flex items-end gap-2">
                      <div className={`text-right text-[clamp(8px,1.1vw,12px)] ${d.sub}`}>
                        <p className="flex items-center justify-end gap-1 font-semibold"><ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> Scan to verify</p>
                        <p className="font-mono">{cert.code.slice(0, 10)}…</p>
                      </div>
                      <div className={`aspect-square w-[clamp(52px,9vw,96px)] rounded p-1 ${design === "midnight" ? "bg-white" : ""}`}
                        aria-label="QR code linking to the verification page"
                        // SVG produced by the qrcode library on our own server from our own URL
                        dangerouslySetInnerHTML={{ __html: cert.qrSvg }} />
                    </div>
                  </div>
                </div>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
