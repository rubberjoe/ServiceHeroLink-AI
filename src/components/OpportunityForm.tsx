"use client";

import { useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Camera } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { FlyerLoading } from "@/components/FlyerLoading";
import { CATEGORIES, DAYS_OF_WEEK, SKILLS } from "@/lib/utils";
import { shrinkImage } from "@/lib/shrink-image";
import { ImproveWithAi, ListingAssistant, WriteWithAi, type ListingDraft, type SuggestedTag } from "@/components/ListingAiTools";

type FormState = {
  title: string;
  description: string;
  requirements: string;
  address: string;
  city: string;
  state: string;
  zipCode: string;
  startDate: string;
  startTime: string;
  endTime: string;
  daysOfWeek: string[];
  spotsAvailable: number;
  minAge: number;
  maxAge: string;
  categories: string[];
  requiredSkills: string[];
  preferredSkills: string[];
  questions: string;
};

/** The listing form, used both to post a new opportunity and to edit one (`editId`). */
export function OpportunityForm({ editId }: { editId?: string }) {
  const { status } = useSession();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [reading, setReading] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const flyerAbort = useRef<AbortController | null>(null);
  const [flyerNote, setFlyerNote] = useState<{ ok: boolean; warnings: string[]; text?: string } | null>(null);
  const [held, setHeld] = useState<{ label: string; evidence: string }[] | null>(null);
  const [loaded, setLoaded] = useState(!editId);
  const [approvedTags, setApprovedTags] = useState<SuggestedTag[] | null>(null);
  const [form, setForm] = useState<FormState>({
    title: "",
    description: "",
    requirements: "",
    address: "",
    city: "",
    state: "",
    zipCode: "",
    startDate: "",
    startTime: "09:00",
    endTime: "12:00",
    daysOfWeek: [] as string[],
    spotsAvailable: 10,
    minAge: 14,
    maxAge: "",
    categories: [] as string[],
    requiredSkills: [] as string[],
    preferredSkills: [] as string[],
    questions: "",
  });

  // Editing: load the listing into the form
  useEffect(() => {
    if (!editId) return;
    fetch(`/api/org/opportunities/${editId}`)
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "Couldn't load this listing.");
        setForm(d.form);
        setLoaded(true);
      })
      .catch((e) => setError(e.message));
  }, [editId]);

  if (status === "unauthenticated") {
    router.push("/login");
    return null;
  }

  function toggle(arr: string[], item: string) {
    return arr.includes(item) ? arr.filter((x) => x !== item) : [...arr, item];
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const res = await fetch(editId ? `/api/org/opportunities/${editId}` : "/api/opportunities/create", {
      method: editId ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        approvedSkillTags: approvedTags ?? undefined,
        maxAge: form.maxAge ? parseInt(form.maxAge) : null,
        applicationQuestions: form.questions
          ? form.questions.split("\n").filter(Boolean)
          : [],
        skills: [
          ...form.requiredSkills.map((s) => ({ name: s, required: true })),
          ...form.preferredSkills.map((s) => ({ name: s, required: false })),
        ],
      }),
    });

    const data = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(data.error || (editId ? "Couldn't save your changes." : "Failed to create"));
      return;
    }
    // Flagged by the safety check: tell the organization instead of silently not posting
    if (data.pendingReview) {
      setHeld(data.safetyFlags || []);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    // A new listing goes straight to its forecast and matched-volunteer count
    router.push(editId ? "/org-dashboard/opportunities" : data.id ? `/org-dashboard/ai?created=${data.id}` : "/org-dashboard");
    router.refresh();
  }

  async function readFlyer(file: File | undefined) {
    if (!file) return;
    setReading(true);
    setFlyerNote(null);
    setPreview(null);
    const ctl = new AbortController();
    flyerAbort.current = ctl;
    try {
      const image = await shrinkImage(file);
      setPreview(image);
      const res = await fetch("/api/opportunities/from-flyer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image }),
        signal: ctl.signal,
      });
      const d = await res.json();
      if (!res.ok) {
        setFlyerNote({ ok: false, warnings: [], text: d.error || "Couldn't read that flyer." });
        return;
      }
      const f = d.fields;
      setForm((prev) => ({
        ...prev,
        title: f.title || prev.title,
        description: f.description || prev.description,
        requirements: f.requirements || prev.requirements,
        address: f.address || prev.address,
        city: f.city || prev.city,
        state: f.state || prev.state,
        zipCode: f.zipCode || prev.zipCode,
        startDate: f.startDate || prev.startDate,
        startTime: f.startTime || prev.startTime,
        endTime: f.endTime || prev.endTime,
        daysOfWeek: f.daysOfWeek?.length ? f.daysOfWeek : prev.daysOfWeek,
        minAge: f.minAge ?? prev.minAge,
        maxAge: f.maxAge != null ? String(f.maxAge) : prev.maxAge,
        spotsAvailable: f.spotsAvailable ?? prev.spotsAvailable,
        categories: f.categories?.length ? f.categories : prev.categories,
      }));
      setFlyerNote({ ok: true, warnings: d.warnings || [] });
    } catch {
      if (!ctl.signal.aborted) setFlyerNote({ ok: false, warnings: [], text: "Couldn't read that flyer." });
    } finally {
      setReading(false);
      flyerAbort.current = null;
    }
  }

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
        <h1 className="text-2xl font-bold text-slate-900">
          {editId ? "Edit opportunity" : "Create Opportunity"}
        </h1>
        {editId && !loaded && !error && <p className="mt-4 text-slate-500">Loading...</p>}
        {held && (
          <div role="status" className="mt-6 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
            <p className="font-semibold">Your listing was saved and is waiting for a quick safety review.</p>
            <p className="mt-1">
              Because students as young as 13 use ServiceHeroLink, listings that might ask for money or personal details, or
              that may not be safe for minors, are checked by a person before they go live. We noticed:
            </p>
            <ul className="mt-2 list-disc pl-5">
              {held.map((f, i) => (
                <li key={i}>{f.label}: &ldquo;{f.evidence}&rdquo;</li>
              ))}
            </ul>
            <Link href={editId ? "/org-dashboard/opportunities" : "/org-dashboard"} className="mt-3 inline-block font-medium underline">
              {editId ? "Back to your opportunities" : "Back to dashboard"}
            </Link>
          </div>
        )}

        {loaded && !editId && (
        <section className="mt-6 rounded-xl border border-brand-200 bg-gradient-to-br from-brand-50 to-white p-4">
          <h2 className="flex items-center gap-2 font-semibold text-slate-900">
            <Camera className="h-5 w-5 text-brand-600" aria-hidden="true" /> Have a paper flyer? Snap it.
          </h2>
          <p className="mt-1 text-sm text-slate-600">Take a picture, or upload a saved image (PNG, JPG, WebP or GIF). We&apos;ll read it and fill in the form below. Check everything before you post.</p>
          <label className="btn-secondary mt-3 inline-flex cursor-pointer items-center gap-2">
            {reading ? "Reading flyer…" : "Take or choose a photo"}
            <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="sr-only" disabled={reading}
              onChange={(e) => { readFlyer(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
          {reading && <FlyerLoading image={preview} onCancel={() => flyerAbort.current?.abort()} />}
          {flyerNote && (
            <div role="status" className={`mt-3 text-sm ${flyerNote.ok ? "text-brand-800" : "text-red-700"}`}>
              {flyerNote.ok ? "Filled in from your flyer. Please check every field." : flyerNote.text}
              {flyerNote.warnings.length > 0 && (
                <ul className="mt-1 list-disc pl-5 text-amber-800">
                  {flyerNote.warnings.map((w) => <li key={w}>{w}</li>)}
                </ul>
              )}
            </div>
          )}
        </section>
        )}

        {loaded && !editId && (
          <WriteWithAi
            onDraft={(d: ListingDraft) =>
              setForm((prev) => ({
                ...prev,
                title: d.title || prev.title,
                description:
                  [d.description, d.responsibilities.length ? `\n\nWhat you'll do:\n${d.responsibilities.map((x) => `- ${x}`).join("\n")}` : ""].join("").trim() ||
                  prev.description,
                requirements: d.requirements || prev.requirements,
                categories: d.categories.length ? d.categories.filter((c) => CATEGORIES.includes(c)) : prev.categories,
                requiredSkills: d.skills.filter((sk) => SKILLS.includes(sk)).length ? d.skills.filter((sk) => SKILLS.includes(sk)) : prev.requiredSkills,
                minAge: d.suggestedMinAge ?? prev.minAge,
              }))
            }
          />
        )}

        {loaded && (
        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
          {error && (
            <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="card space-y-4 p-6">
            <div>
              <label className="label" htmlFor="title">Title *</label>
              <input
                id="title"
                className="input"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>
            <div>
              <label className="label" htmlFor="description">Description *</label>
              <textarea
                id="description"
                className="input min-h-[120px]"
                required
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
              />
              <ImproveWithAi text={form.description} onAccept={(t) => setForm((prev) => ({ ...prev, description: t }))} />
            </div>
            <div>
              <label className="label" htmlFor="requirements">Requirements</label>
              <textarea
                id="requirements"
                className="input min-h-[80px]"
                value={form.requirements}
                onChange={(e) =>
                  setForm({ ...form, requirements: e.target.value })
                }
              />
            </div>
          </div>

          <div className="card space-y-4 p-6">
            <h2 className="font-semibold">Location & Schedule</h2>
            <div>
              <label className="label" htmlFor="address">Street address (a public place)</label>
              <input
                id="address"
                className="input"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="label" htmlFor="city">City</label>
                <input
                  id="city"
                  className="input"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                />
              </div>
              <div>
                <label className="label" htmlFor="state">State</label>
                <input
                  id="state"
                  className="input"
                  value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                />
              </div>
              <div>
                <label className="label" htmlFor="zipCode">ZIP</label>
                <input
                  id="zipCode"
                  className="input"
                  pattern="[0-9]{5}"
                  maxLength={5}
                  title="Enter a 5-digit ZIP code"
                  value={form.zipCode}
                  onChange={(e) =>
                    setForm({ ...form, zipCode: e.target.value })
                  }
                />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="label" htmlFor="startDate">Start date</label>
                <input
                  id="startDate"
                  type="date"
                  className="input"
                  min={editId ? undefined : new Date().toISOString().split("T")[0]}
                  value={form.startDate}
                  onChange={(e) =>
                    setForm({ ...form, startDate: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="label" htmlFor="startTime">Start time</label>
                <input
                  id="startTime"
                  type="time"
                  className="input"
                  value={form.startTime}
                  onChange={(e) =>
                    setForm({ ...form, startTime: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="label" htmlFor="endTime">End time</label>
                <input
                  id="endTime"
                  type="time"
                  className="input"
                  value={form.endTime}
                  onChange={(e) =>
                    setForm({ ...form, endTime: e.target.value })
                  }
                />
              </div>
            </div>
            <div>
              <label className="label">Days of week</label>
              <div className="flex flex-wrap gap-2">
                {DAYS_OF_WEEK.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        daysOfWeek: toggle(form.daysOfWeek, d),
                      })
                    }
                    className={`rounded-full px-3 py-1 text-sm ${
                      form.daysOfWeek.includes(d)
                        ? "bg-brand-600 text-white"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {d.slice(0, 3)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="card space-y-4 p-6">
            <h2 className="font-semibold">Details</h2>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="label" htmlFor="spotsAvailable">Spots available</label>
                <input
                  id="spotsAvailable"
                  type="number"
                  className="input"
                  min={1}
                  value={form.spotsAvailable}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      spotsAvailable: parseInt(e.target.value) || 10,
                    })
                  }
                />
              </div>
              <div>
                <label className="label" htmlFor="minAge">Min age</label>
                <input
                  id="minAge"
                  type="number"
                  className="input"
                  min={13}
                  value={form.minAge}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      minAge: parseInt(e.target.value) || 14,
                    })
                  }
                />
              </div>
              <div>
                <label className="label" htmlFor="maxAge">Max age (optional)</label>
                <input
                  id="maxAge"
                  type="number"
                  className="input"
                  min={13}
                  value={form.maxAge}
                  onChange={(e) =>
                    setForm({ ...form, maxAge: e.target.value })
                  }
                />
              </div>
            </div>
            <div>
              <label className="label">Categories</label>
              <div className="flex flex-wrap gap-2">
                {CATEGORIES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        categories: toggle(form.categories, c),
                      })
                    }
                    className={`rounded-full px-3 py-1 text-sm ${
                      form.categories.includes(c)
                        ? "bg-brand-600 text-white"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="label">Required skills</label>
              <div className="flex flex-wrap gap-2">
                {SKILLS.slice(0, 12).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        requiredSkills: toggle(form.requiredSkills, s),
                      })
                    }
                    className={`rounded-full px-3 py-1 text-sm ${
                      form.requiredSkills.includes(s)
                        ? "bg-amber-500 text-white"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="label" htmlFor="questions">
                Application questions (one per line)
              </label>
              <textarea
                id="questions"
                className="input min-h-[80px]"
                placeholder="What experience do you have?&#10;Why do you want to volunteer?"
                value={form.questions}
                onChange={(e) =>
                  setForm({ ...form, questions: e.target.value })
                }
              />
            </div>
          </div>

          <ListingAssistant fields={form} approved={approvedTags} onApprove={setApprovedTags} />

          <div className="flex flex-wrap gap-2">
            <button type="submit" className="btn-primary" disabled={loading}>
              {editId ? (loading ? "Saving..." : "Save changes") : loading ? "Creating..." : "Create Opportunity"}
            </button>
            {editId && (
              <Link href="/org-dashboard/opportunities" className="btn-secondary">Cancel</Link>
            )}
          </div>
        </form>
        )}
      </main>
    </div>
  );
}
