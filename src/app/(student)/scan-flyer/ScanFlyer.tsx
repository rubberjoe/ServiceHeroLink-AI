"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Camera, PenLine, Search, CalendarPlus, CheckCircle2 } from "lucide-react";
import { shrinkImage } from "@/lib/shrink-image";
import { FlyerLoading } from "@/components/FlyerLoading";

type Fields = {
  title: string;
  organizationName: string;
  startDate: string;
  startTime: string;
  endTime: string;
  address: string;
  city: string;
  zipCode: string;
  description: string;
  categories: string[];
};
type Match = {
  id: string;
  title: string;
  organizationName: string;
  city: string | null;
  startDate: string | null;
  startTime: string | null;
  endTime: string | null;
  likelySame: boolean;
  reasons: string[];
};

const EMPTY: Fields = { title: "", organizationName: "", startDate: "", startTime: "", endTime: "", address: "", city: "", zipCode: "", description: "", categories: [] };

const dateLabel = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });

export function ScanFlyer({ aiOn }: { aiOn: boolean }) {
  const [step, setStep] = useState<"start" | "form" | "results" | "saved">("start");
  const [fields, setFields] = useState<Fields>(EMPTY);
  const [fromFlyer, setFromFlyer] = useState(false);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [busy, setBusy] = useState<"" | "reading" | "searching" | "saving">("");
  const [error, setError] = useState("");
  const [photoAi, setPhotoAi] = useState(aiOn);
  const [preview, setPreview] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);

  // Each step replaces the page content, so start it at the top
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [step]);

  const set = (k: keyof Fields) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setFields((f) => ({ ...f, [k]: e.target.value }));

  async function readPhoto(file: File | undefined) {
    if (!file) return;
    setBusy("reading");
    setError("");
    setPreview(null);
    const ctl = new AbortController();
    abort.current = ctl;
    try {
      const image = await shrinkImage(file);
      setPreview(image);
      const res = await fetch("/api/student/flyer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image }),
        signal: ctl.signal,
      });
      const d = await res.json();
      if (!res.ok) {
        if (d.noAi) setPhotoAi(false);
        setError(d.error || "Couldn't read that flyer.");
        return;
      }
      const f = d.fields;
      setFields({
        title: f.title || "",
        organizationName: f.organizationName || "",
        startDate: f.startDate || "",
        startTime: f.startTime || "",
        endTime: f.endTime || "",
        address: f.address || "",
        city: f.city || "",
        zipCode: f.zipCode || "",
        description: f.description || "",
        categories: f.categories || [],
      });
      setWarnings(d.warnings || []);
      setFromFlyer(true);
      setStep("form");
    } catch {
      if (!ctl.signal.aborted) setError("Couldn't read that flyer. Try again, or type the details in.");
    } finally {
      abort.current = null;
      setBusy("");
    }
  }

  async function search(e: React.FormEvent) {
    e.preventDefault();
    setBusy("searching");
    setError("");
    try {
      const res = await fetch("/api/student/flyer/match", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(fields) });
      const d = await res.json();
      if (!res.ok) return setError(d.error || "Something went wrong. Try again.");
      setMatches(d.matches || []);
      setStep("results");
    } catch {
      setError("Something went wrong. Try again.");
    } finally {
      setBusy("");
    }
  }

  async function save() {
    setBusy("saving");
    setError("");
    try {
      const res = await fetch("/api/student/plans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...fields, source: fromFlyer ? "flyer" : "manual" }),
      });
      const d = await res.json();
      if (!res.ok) return setError(d.error || "Couldn't save it. Try again.");
      setStep("saved");
    } catch {
      setError("Couldn't save it. Try again.");
    } finally {
      setBusy("");
    }
  }

  function restart() {
    setFields(EMPTY);
    setWarnings([]);
    setMatches([]);
    setFromFlyer(false);
    setError("");
    setStep("start");
  }

  const errorBox = error && <p className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800">{error}</p>;

  if (step === "start") {
    return (
      <section className="mt-6">
        <div className="grid gap-3 sm:grid-cols-2">
          {photoAi ? (
            <label className={`card flex cursor-pointer flex-col items-center gap-2 p-6 text-center hover:border-brand-300 ${busy ? "opacity-60" : ""}`}>
              <Camera className="h-8 w-8 text-brand-600" />
              <span className="font-semibold text-slate-900">{busy === "reading" ? "Reading the flyer..." : "Take or upload a photo"}</span>
              <span className="text-sm text-slate-500">Take a picture, or pick a saved image. We&apos;ll read the details off the flyer for you.</span>
              {/* No capture attribute: on Android it forces the camera, so saved images couldn't be picked */}
              <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="sr-only" disabled={!!busy} onChange={(e) => readPhoto(e.target.files?.[0])} />
            </label>
          ) : (
            <div className="card flex flex-col items-center gap-2 p-6 text-center opacity-70">
              <Camera className="h-8 w-8 text-slate-400" />
              <span className="font-semibold text-slate-700">Photo reading isn&apos;t on yet</span>
              <span className="text-sm text-slate-500">It turns on when the site&apos;s AI is set up. You can type the details in for now.</span>
            </div>
          )}
          <button type="button" onClick={() => setStep("form")} className="card flex flex-col items-center gap-2 p-6 text-center hover:border-brand-300">
            <PenLine className="h-8 w-8 text-brand-600" />
            <span className="font-semibold text-slate-900">Type it in instead</span>
            <span className="text-sm text-slate-500">Copy the name, date and place from the flyer.</span>
          </button>
        </div>
        {busy === "reading" && <FlyerLoading image={preview} onCancel={() => abort.current?.abort()} />}
        {errorBox}
      </section>
    );
  }

  if (step === "form") {
    return (
      <form onSubmit={search} className="card mt-6 space-y-4 p-5">
        {fromFlyer && (
          <div className="rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-800">
            Here&apos;s what we read from the flyer. Check it and fix anything that&apos;s wrong.
            {warnings.length > 0 && (
              <ul className="mt-1 list-disc pl-5 text-amber-800">
                {warnings.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            )}
          </div>
        )}
        <div>
          <label className="label" htmlFor="title">What is it? *</label>
          <input id="title" className="input" required maxLength={200} placeholder="e.g. Park cleanup" value={fields.title} onChange={set("title")} />
        </div>
        <div>
          <label className="label" htmlFor="org">Who&apos;s running it?</label>
          <input id="org" className="input" maxLength={200} placeholder="e.g. Wheaton Park District" value={fields.organizationName} onChange={set("organizationName")} />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="label" htmlFor="date">Date</label>
            <input id="date" type="date" className="input" value={fields.startDate} onChange={set("startDate")} />
          </div>
          <div>
            <label className="label" htmlFor="start">Starts</label>
            <input id="start" type="time" className="input" value={fields.startTime} onChange={set("startTime")} />
          </div>
          <div>
            <label className="label" htmlFor="end">Ends</label>
            <input id="end" type="time" className="input" value={fields.endTime} onChange={set("endTime")} />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="address">Where?</label>
          <input id="address" className="input" maxLength={300} placeholder="Street address or place name" value={fields.address} onChange={set("address")} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="city">City</label>
            <input id="city" className="input" maxLength={100} value={fields.city} onChange={set("city")} />
          </div>
          <div>
            <label className="label" htmlFor="zip">ZIP code</label>
            <input id="zip" className="input" inputMode="numeric" maxLength={5} value={fields.zipCode} onChange={set("zipCode")} />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="desc">Notes</label>
          <textarea id="desc" className="input min-h-[90px]" maxLength={2000} placeholder="What you'll do, what to bring..." value={fields.description} onChange={set("description")} />
        </div>
        {errorBox}
        <div className="flex flex-wrap gap-2">
          <button type="submit" className="btn-primary" disabled={!!busy || !fields.title.trim()}>
            <Search className="mr-2 h-4 w-4" />
            {busy === "searching" ? "Looking..." : "Check if it's already on ServiceHeroLink"}
          </button>
          <button type="button" className="btn-secondary" onClick={restart}>Start over</button>
        </div>
      </form>
    );
  }

  if (step === "results") {
    return (
      <section className="mt-6 space-y-4">
        {matches.length > 0 ? (
          <>
            <h2 className="text-lg font-semibold text-slate-900">
              {matches.some((m) => m.likelySame) ? "This looks like it's already here" : "Similar opportunities on ServiceHeroLink"}
            </h2>
            <p className="text-sm text-slate-600">
              Signing up through ServiceHeroLink means the organization can verify your hours.
            </p>
            <ul className="space-y-3">
              {matches.map((m) => (
                <li key={m.id} className="card p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-slate-900">{m.title}</span>
                        {m.likelySame && <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800">Probably the same one</span>}
                      </div>
                      <p className="text-sm text-slate-500">
                        {[m.organizationName, m.city, m.startDate ? dateLabel(m.startDate) : null, m.startTime && m.endTime ? `${m.startTime}–${m.endTime}` : null]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                      <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-sm text-slate-700">
                        {m.reasons.map((r) => (
                          <span key={r}><span aria-hidden="true">✓ </span>{r}</span>
                        ))}
                      </p>
                    </div>
                    <Link href={`/opportunities/${m.id}`} className="btn-primary shrink-0 text-sm">View and sign up</Link>
                  </div>
                </li>
              ))}
            </ul>
            <div className="card p-4">
              <p className="font-medium text-slate-900">None of these is it?</p>
              <p className="mt-1 text-sm text-slate-600">Save &ldquo;{fields.title}&rdquo; as your own plan instead. Only you will see it.</p>
              <button type="button" className="btn-secondary mt-3" onClick={save} disabled={!!busy}>
                <CalendarPlus className="mr-2 h-4 w-4" />
                {busy === "saving" ? "Saving..." : "Save it to my plans"}
              </button>
            </div>
          </>
        ) : (
          <div className="card p-5">
            <h2 className="text-lg font-semibold text-slate-900">It&apos;s not on ServiceHeroLink yet</h2>
            <p className="mt-1 text-sm text-slate-600">
              You can still save &ldquo;{fields.title}&rdquo; as your own plan. It won&apos;t be posted for anyone else. Only you will see it, on
              My Shifts and in your calendar.
            </p>
            <button type="button" className="btn-primary mt-4" onClick={save} disabled={!!busy}>
              <CalendarPlus className="mr-2 h-4 w-4" />
              {busy === "saving" ? "Saving..." : "Save it to my plans"}
            </button>
          </div>
        )}
        {errorBox}
        <button type="button" className="text-sm font-medium text-brand-700 underline" onClick={() => setStep("form")}>
          Back to the details
        </button>
      </section>
    );
  }

  return (
    <section className="card mt-6 p-6 text-center">
      <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
      <h2 className="mt-2 text-lg font-semibold text-slate-900">Saved to your plans</h2>
      <p className="mt-1 text-sm text-slate-600">&ldquo;{fields.title}&rdquo; is on your My Shifts page. Only you can see it.</p>
      <p className="mt-1 text-sm text-slate-600">
        Hours from your own plans aren&apos;t verified by an organization, so they&apos;re shown apart from your verified hours.
      </p>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        <Link href="/service/shifts" className="btn-primary">Go to My Shifts</Link>
        {fields.startDate && fields.startTime && fields.endTime && (
          <a href="/api/student/calendar" className="btn-secondary">Add to my calendar (.ics)</a>
        )}
        <button type="button" className="btn-secondary" onClick={restart}>Scan another</button>
      </div>
    </section>
  );
}
