"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { PushToggle } from "@/components/PushToggle";
import { DeleteAccount } from "@/components/DeleteAccount";
import { INTERESTS, SKILLS, DAYS_OF_WEEK } from "@/lib/utils";
import { canonicalCauses } from "@/lib/causes";
import { CAREER_SKILLS, SKILL_BLURBS } from "@/lib/skills";

export default function ProfilePage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [avoidChips, setAvoidChips] = useState<string[]>([]);
  const [form, setForm] = useState({
    name: "",
    age: 16,
    zipCode: "",
    travelDistance: 15,
    bio: "",
    interests: [] as string[],
    skills: [] as string[],
    preferredCategories: [] as string[],
    availableDays: [] as string[],
    school: "",
    leaderboardOptIn: false,
    urgentAlerts: true,
    goalSkills: [] as string[],
    avoidText: "",
  });

  useEffect(() => {
    if (status === "unauthenticated") router.push("/login");
    if (status === "authenticated" && session?.user?.role !== "STUDENT") {
      router.push("/org-dashboard");
    }
  }, [status, session, router]);

  useEffect(() => {
    if (status !== "authenticated") return;
    fetch("/api/profile")
      .then((r) => r.json())
      .then((data) => {
        if (!data.error) {
          setForm({
            name: data.name || "",
            age: data.age || 16,
            zipCode: data.zipCode || "",
            travelDistance: data.travelDistance || 15,
            bio: data.bio || "",
            // Older profiles may use retired names ("Arts", "Sports"); show them as today's causes
            interests: canonicalCauses([...(data.interests || []), ...(data.preferredCategories || [])]),
            skills: data.skills || [],
            preferredCategories: [],
            availableDays: data.availableDays || [],
            school: data.school || "",
            leaderboardOptIn: !!data.leaderboardOptIn,
            urgentAlerts: data.urgentAlerts !== false,
            goalSkills: data.goalSkills || [],
            avoidText: data.avoidText || "",
          });
          setAvoidChips(data.avoidRules || []);
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [status]);

  function toggle(arr: string[], item: string) {
    return arr.includes(item) ? arr.filter((x) => x !== item) : [...arr, item];
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSuccess(false);
    const res = await fetch("/api/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      // Interests and preferred categories are one list now
      body: JSON.stringify({ ...form, preferredCategories: form.interests }),
    });
    setSaving(false);
    if (res.ok) {
      const d = await res.json().catch(() => ({}));
      setAvoidChips(d.avoidRules || []);
      setSuccess(true);
    }
  }

  if (loading || status === "loading") {
    return (
      <div className="min-h-screen">
        <Navbar />
        <div className="py-20 text-center text-slate-500">Loading profile...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
        <h1 className="text-2xl font-bold text-slate-900">Your Profile</h1>
        <p className="mt-1 text-slate-600">
          The more complete your profile, the better your match scores will be.
        </p>

        <form onSubmit={handleSave} className="mt-8 space-y-8">
          {success && (
            <div className="rounded-lg bg-brand-50 px-4 py-3 text-sm text-brand-800">
              Profile saved successfully!
            </div>
          )}

          <div className="card space-y-4 p-6">
            <h2 className="font-semibold text-slate-900">Basics</h2>
            <div>
              <label className="label">Name</label>
              <input
                className="input"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="label">Age</label>
                <input
                  type="number"
                  className="input"
                  value={form.age}
                  onChange={(e) =>
                    setForm({ ...form, age: parseInt(e.target.value) || 16 })
                  }
                  min={13}
                  max={120}
                />
              </div>
              <div>
                <label className="label">ZIP code</label>
                <input
                  className="input"
                  value={form.zipCode}
                  onChange={(e) => setForm({ ...form, zipCode: e.target.value })}
                />
              </div>
              <div>
                <label className="label">Travel distance (miles)</label>
                <input
                  type="number"
                  className="input"
                  value={form.travelDistance}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      travelDistance: parseInt(e.target.value) || 15,
                    })
                  }
                  min={1}
                  max={100}
                />
              </div>
            </div>
            <div>
              <label className="label">Bio (optional)</label>
              <textarea
                className="input min-h-[80px]"
                value={form.bio}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
              />
            </div>
          </div>

          <div className="card space-y-4 p-6">
            <h2 className="font-semibold text-slate-900">Interests</h2>
            <div className="flex flex-wrap gap-2">
              {INTERESTS.map((i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      interests: toggle(form.interests, i),
                    })
                  }
                  className={`rounded-full px-3 py-1.5 text-sm font-medium transition ${
                    form.interests.includes(i)
                      ? "bg-brand-600 text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {i}
                </button>
              ))}
            </div>
          </div>

          <div className="card space-y-4 p-6">
            <h2 className="font-semibold text-slate-900">Skills</h2>
            <div className="flex flex-wrap gap-2">
              {SKILLS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() =>
                    setForm({ ...form, skills: toggle(form.skills, s) })
                  }
                  className={`rounded-full px-3 py-1.5 text-sm font-medium transition ${
                    form.skills.includes(s)
                      ? "bg-brand-600 text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="card space-y-4 p-6">
            <div>
              <h2 className="font-semibold text-slate-900">Skills I want to build</h2>
              <p className="text-sm text-slate-500">
                Pick 2 or 3. Your matches will favor opportunities that grow these skills, and you can track them on{" "}
                <a href="/growth" className="text-brand-700 underline">Skill Growth</a>.
              </p>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {CAREER_SKILLS.map((s) => {
                const on = form.goalSkills.includes(s);
                return (
                  <button
                    key={s}
                    type="button"
                    aria-pressed={on}
                    disabled={!on && form.goalSkills.length >= 3}
                    onClick={() => setForm({ ...form, goalSkills: toggle(form.goalSkills, s) })}
                    className={`rounded-xl border px-3 py-2 text-left text-sm transition disabled:opacity-40 ${
                      on ? "border-brand-600 bg-brand-50" : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <span className="font-medium text-slate-900">{on ? "✓ " : ""}{s}</span>
                    <span className="block text-xs text-slate-500">{SKILL_BLURBS[s]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="card space-y-3 p-6">
            <div>
              <h2 className="font-semibold text-slate-900">Anything you want to avoid?</h2>
              <p className="text-sm text-slate-500">
                Say it in your own words, like &quot;allergic to cats, nothing before 9, not on Sundays&quot;. Listings that break these rules
                are never shown to you.
              </p>
            </div>
            <textarea
              className="input min-h-[70px]"
              maxLength={500}
              value={form.avoidText}
              onChange={(e) => setForm({ ...form, avoidText: e.target.value })}
              placeholder="e.g. I can't do mornings and I'm scared of dogs"
            />
            {avoidChips.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 text-sm">
                <span className="text-slate-500">We&apos;ll hide:</span>
                {avoidChips.map((c) => (
                  <span key={c} className="rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-medium text-red-800 ring-1 ring-red-200">{c}</span>
                ))}
              </div>
            )}
            {form.avoidText.trim() && avoidChips.length === 0 && (
              <p className="text-xs text-slate-500">Save to see the rules we understood.</p>
            )}
          </div>

          <div className="card space-y-4 p-6">
            <h2 className="font-semibold text-slate-900">Available Days</h2>
            <div className="flex flex-wrap gap-2">
              {DAYS_OF_WEEK.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      availableDays: toggle(form.availableDays, d),
                    })
                  }
                  className={`rounded-full px-3 py-1.5 text-sm font-medium transition ${
                    form.availableDays.includes(d)
                      ? "bg-brand-600 text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          <div className="card space-y-4 p-6">
            <h2 className="font-semibold text-slate-900">School &amp; leaderboard</h2>
            <div>
              <label className="label">School (optional)</label>
              <input
                className="input"
                maxLength={80}
                placeholder="e.g. Wheaton North High School"
                value={form.school}
                onChange={(e) => setForm({ ...form, school: e.target.value })}
              />
            </div>
            <label className="flex items-start gap-3 text-sm text-slate-700">
              <input
                type="checkbox"
                className="mt-1"
                checked={form.leaderboardOptIn}
                onChange={(e) => setForm({ ...form, leaderboardOptIn: e.target.checked })}
              />
              <span>
                Count my verified hours toward my school on the{" "}
                <a href="/leaderboard" className="text-brand-700 underline">school leaderboard</a>.
                Only your first name and last initial are shown.
              </span>
            </label>
          </div>

          <div className="card space-y-4 p-6">
            <h2 className="font-semibold text-slate-900">Notifications</h2>
            <PushToggle />
            <label className="flex items-start gap-3 text-sm text-slate-700">
              <input
                type="checkbox"
                className="mt-1"
                checked={form.urgentAlerts}
                onChange={(e) => setForm({ ...form, urgentAlerts: e.target.checked })}
              />
              <span>
                Tell me when a good match nearby needs help in the next 48 hours.
                Shift reminders are always sent.
              </span>
            </label>
          </div>

          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? "Saving..." : "Save Profile"}
          </button>
        </form>
        <DeleteAccount />
      </main>
    </div>
  );
}
