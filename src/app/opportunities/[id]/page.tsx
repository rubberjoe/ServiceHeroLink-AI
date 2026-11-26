"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { VoiceButton } from "@/components/VoiceButton";
import { StudentsSay, type RatingSummary } from "@/components/StudentsSay";
import { Navbar } from "@/components/Navbar";
import {
  MapPin,
  Calendar,
  Users,
  Clock,
  Bookmark,
  BookmarkCheck,
  ArrowLeft,
} from "lucide-react";
import Link from "next/link";
import { formatDate, formatTime, cn, formatMiles, spotsText } from "@/lib/utils";
import { VerifiedBadge } from "@/components/VerifiedBadge";
import { MatchRadar } from "@/components/MatchRadar";

interface OppDetail {
  id: string;
  title: string;
  description: string;
  requirements?: string;
  organization: {
    id: string;
    name: string;
    description?: string;
    email?: string;
    phone?: string;
    city?: string;
    state?: string;
    ratings?: RatingSummary;
  };
  city?: string;
  state?: string;
  startDate?: string;
  startTime?: string;
  endTime?: string;
  daysOfWeek: string[];
  spotsAvailable: number;
  spotsFilled: number;
  minAge?: number;
  maxAge?: number;
  isRemote?: boolean;
  status: string;
  applicationQuestions: string[];
  categories: string[];
  skills: { name: string; required: boolean }[];
  matchScore?: number;
  fitScore?: number;
  growthScore?: number;
  hiddenBecause?: string | null;
  outsideAge?: boolean;
  hasEnded?: boolean;
  careerSkills?: { skill: string; level: number; evidence: string }[];
  skillTagSource?: string | null;
  verificationStatus?: string | null;
  matchReasons?: string[];
  matchBreakdown?: { label: string; earned: number; weight: number }[];
  distance?: number;
  hasApplied?: boolean;
  isSaved?: boolean;
  applicationStatus?: string;
}

export default function OpportunityDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { data: session } = useSession();
  const [opp, setOpp] = useState<OppDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [message, setMessage] = useState("");
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    fetch(`/api/opportunities/${params.id}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.error) setError(data.error);
        else {
          setOpp(data);
          setSaved(data.isSaved || false);
        }
        setLoading(false);
      })
      .catch(() => {
        setError("Failed to load");
        setLoading(false);
      });
  }, [params.id]);

  async function handleSave() {
    if (!session) {
      router.push("/login");
      return;
    }
    const res = await fetch("/api/saved", {
      method: saved ? "DELETE" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ opportunityId: params.id }),
    });
    if (res.ok) setSaved(!saved);
  }

  async function handleApply(e: React.FormEvent) {
    e.preventDefault();
    if (!session) {
      router.push("/login");
      return;
    }
    setApplying(true);
    setError("");
    const res = await fetch("/api/applications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        opportunityId: params.id,
        answers: Object.entries(answers).map(([i, a]) => ({
          question: opp?.applicationQuestions[parseInt(i)],
          answer: a,
        })),
        message,
      }),
    });
    const data = await res.json();
    setApplying(false);
    if (!res.ok) {
      setError(data.error || "Application failed");
      return;
    }
    setSuccess("Application submitted successfully!");
    setOpp((prev) =>
      prev
        ? { ...prev, hasApplied: true, applicationStatus: "SUBMITTED" }
        : prev
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen">
        <Navbar />
        <div className="py-20 text-center text-slate-500">Loading...</div>
      </div>
    );
  }

  if (!opp) {
    return (
      <div className="min-h-screen">
        <Navbar />
        <div className="py-20 text-center text-slate-500">
          Opportunity not found.
        </div>
      </div>
    );
  }

  const spotsLeft = opp.spotsAvailable - opp.spotsFilled;
  const matchClass =
    opp.matchScore == null
      ? ""
      : opp.matchScore >= 80
      ? "match-high"
      : opp.matchScore >= 60
      ? "match-medium"
      : "match-low";

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        <Link
          href="/opportunities"
          className="mb-6 inline-flex items-center gap-1 text-sm text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" /> Back to opportunities
        </Link>

        <div className="card overflow-hidden">
          <div className="border-b border-slate-100 bg-white p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
                  {opp.title}
                </h1>
                <p className="mt-1 flex flex-wrap items-center gap-2 text-lg text-slate-600">
                  {opp.organization.name}
                  <VerifiedBadge status={opp.verificationStatus} />
                </p>
              </div>
              {opp.matchScore != null && (
                <div className="text-right">
                  <span className={cn("badge text-base font-bold", matchClass)}>
                    {opp.matchScore}% Match
                  </span>
                </div>
              )}
            </div>

            {opp.hiddenBecause && (
              <p className="mt-4 rounded-lg bg-amber-50 px-4 py-2 text-sm text-amber-900">
                This listing is hidden from your recommendations because of your avoid rules: {opp.hiddenBecause.toLowerCase()}.{" "}
                <Link href="/profile" className="font-medium underline">Change them</Link>
              </p>
            )}

            {opp.matchScore != null && (
              <div className="mt-6 flex flex-col items-center gap-6 rounded-xl bg-slate-50 p-4 sm:flex-row sm:items-center">
                {opp.matchBreakdown && <MatchRadar breakdown={opp.matchBreakdown} />}
                <div>
                  <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">Why you scored {opp.matchScore}%</p>
                  {opp.matchReasons && opp.matchReasons.length > 0 && (
                    <ul className="mt-2 space-y-1 text-sm text-slate-700">
                      {opp.matchReasons.map((r, i) => (
                        <li key={i} className="flex gap-1.5">
                          <span className="text-brand-500">✓</span> {r}
                        </li>
                      ))}
                    </ul>
                  )}
                  {opp.fitScore != null && opp.growthScore != null && (
                    <p className="mt-3 text-sm text-slate-700">
                      <span className="font-medium">Fit {opp.fitScore}</span> (how well it suits you) and{" "}
                      <span className="font-medium">Growth {opp.growthScore}</span> (how much it builds the skills you want) make {opp.matchScore}%.
                    </p>
                  )}
                  <p className="mt-2 text-xs text-slate-500">
                    Each point on the chart is one part of the score. The further it reaches, the better that part fits.
                  </p>
                </div>
              </div>
            )}

            <div className="mt-6 flex flex-wrap gap-4 text-sm text-slate-600">
              <span className="flex items-center gap-1.5">
                <MapPin className="h-4 w-4" />
                {opp.isRemote
                  ? "Remote"
                  : [opp.city, opp.state].filter(Boolean).join(", ")}
                {opp.distance != null && !opp.isRemote && ` · ${formatMiles(opp.distance)}`}
              </span>
              {opp.startDate && (
                <span className="flex items-center gap-1.5">
                  <Calendar className="h-4 w-4" />
                  {formatDate(opp.startDate)}
                  {opp.startTime && ` · ${formatTime(opp.startTime)}`}
                  {opp.endTime && `–${formatTime(opp.endTime)}`}
                  {opp.hasEnded && <span className="ml-1 rounded-full bg-slate-200 px-2 py-0.5 text-xs font-medium text-slate-700">Ended</span>}
                </span>
              )}
              <span className="flex items-center gap-1.5">
                <Users className="h-4 w-4" />
                {spotsLeft > 0 ? `${spotsText(spotsLeft)} (accepted volunteers)` : "Full"}
              </span>
              {opp.daysOfWeek.length > 0 && (
                <span className="flex items-center gap-1.5">
                  <Clock className="h-4 w-4" />
                  {opp.daysOfWeek.join(", ")}
                </span>
              )}
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {opp.categories.map((c) => (
                <span key={c} className="badge bg-brand-50 text-brand-700">
                  {c}
                </span>
              ))}
              {opp.minAge && (
                <span className="badge bg-slate-100 text-slate-600">
                  Ages {opp.minAge}
                  {opp.maxAge ? `–${opp.maxAge}` : "+"}
                </span>
              )}
            </div>
          </div>

          <div className="space-y-6 p-6 sm:p-8">
            <section>
              <h2 className="text-lg font-semibold text-slate-900">About</h2>
              <p className="mt-2 whitespace-pre-wrap text-slate-600">
                {opp.description}
              </p>
            </section>

            {opp.requirements && (
              <section>
                <h2 className="text-lg font-semibold text-slate-900">
                  Requirements
                </h2>
                <p className="mt-2 text-slate-600">{opp.requirements}</p>
              </section>
            )}

            {opp.careerSkills && opp.careerSkills.length > 0 && (
              <section>
                <h2 className="text-lg font-semibold text-slate-900">Skills this builds</h2>
                <ul className="mt-2 space-y-2">
                  {opp.careerSkills.map((t) => (
                    <li key={t.skill} className="text-sm text-slate-700">
                      <span className="font-medium text-slate-900">{t.skill}</span>{" "}
                      <span className="text-brand-600" aria-label={`${["", "a little", "some", "a lot"][t.level]}`}>
                        {"●".repeat(t.level)}<span className="text-slate-300">{"●".repeat(3 - t.level)}</span>
                      </span>
                      {t.evidence && <span className="text-slate-500">: <q className="italic">{t.evidence}</q></span>}
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-xs text-slate-400">
                  {opp.skillTagSource === "org"
                    ? "Suggested by AI and approved by the organization. Each quote was checked to really appear in this listing."
                    : opp.skillTagSource === "ai"
                    ? "Tagged by AI. Each quote was checked to really appear in this listing."
                    : "Tagged by keyword rules."}
                </p>
              </section>
            )}

            {opp.skills.length > 0 && (
              <section>
                <h2 className="text-lg font-semibold text-slate-900">Helpful skills to have</h2>
                <div className="mt-2 flex flex-wrap gap-2">
                  {opp.skills.map((s) => (
                    <span
                      key={s.name}
                      className={cn(
                        "badge",
                        s.required
                          ? "bg-amber-100 text-amber-800"
                          : "bg-slate-100 text-slate-600"
                      )}
                    >
                      {s.name}
                      {s.required && " (required)"}
                    </span>
                  ))}
                </div>
              </section>
            )}

            <section>
              <h2 className="text-lg font-semibold text-slate-900">
                Organization
              </h2>
              <p className="mt-1 flex flex-wrap items-center gap-2 font-medium text-slate-800">
                {opp.organization.name}
                <VerifiedBadge status={opp.verificationStatus} />
              </p>
              {opp.organization.description && (
                <p className="mt-2 text-sm text-slate-600">
                  {opp.organization.description}
                </p>
              )}
              <StudentsSay summary={opp.organization.ratings} className="mt-3" />
              <p className="mt-3 text-sm">
                <a
                  href={`mailto:support@volunteermatch.example?subject=Report listing: ${encodeURIComponent(opp.title)}`}
                  className="text-slate-500 underline hover:text-slate-700"
                >
                  Report this listing
                </a>
              </p>
            </section>

            {/* Actions */}
            {session?.user?.role === "STUDENT" && (
              <div className="border-t border-slate-100 pt-6">
                <div className="flex flex-wrap gap-3">
                  <button
                    onClick={handleSave}
                    className="btn-secondary"
                  >
                    {saved ? (
                      <>
                        <BookmarkCheck className="mr-2 h-4 w-4" /> Saved
                      </>
                    ) : (
                      <>
                        <Bookmark className="mr-2 h-4 w-4" /> Save
                      </>
                    )}
                  </button>
                </div>

                {opp.hasApplied ? (
                  <div className="mt-4 rounded-lg bg-brand-50 px-4 py-3 text-sm text-brand-800">
                    You have applied. Status:{" "}
                    <strong>{opp.applicationStatus}</strong>
                  </div>
                ) : opp.hasEnded ? (
                  <div role="status" className="mt-4 rounded-lg bg-slate-100 px-4 py-3 text-sm text-slate-700">
                    <strong>This event has ended.</strong> It&apos;s no longer taking applications.{" "}
                    <Link href="/opportunities" className="font-medium text-brand-700 underline">Find upcoming opportunities</Link>
                  </div>
                ) : opp.outsideAge ? (
                  <div role="status" className="mt-4 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">
                    <strong>{`This opportunity is for ages ${opp.minAge ?? 13}${opp.maxAge ? `–${opp.maxAge}` : "+"}.`}</strong>{" "}
                    Your age is outside that range, so you can&apos;t apply.{" "}
                    <Link href="/opportunities" className="font-medium text-brand-700 underline">See opportunities that fit</Link>
                  </div>
                ) : success ? (
                  <div className="mt-4 rounded-lg bg-brand-50 px-4 py-3 text-sm text-brand-800">
                    {success}
                  </div>
                ) : (
                  <form onSubmit={handleApply} className="mt-6 space-y-4">
                    <h3 className="font-semibold text-slate-900">
                      Apply to this opportunity
                    </h3>
                    {error && (
                      <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                        {error}
                      </div>
                    )}
                    {opp.applicationQuestions.map((q, i) => (
                      <div key={i}>
                        <label className="label">{q}</label>
                        <div className="flex items-start gap-2">
                          <textarea
                            className="input min-h-[80px] flex-1"
                            value={answers[i] || ""}
                            onChange={(e) =>
                              setAnswers({ ...answers, [i]: e.target.value })
                            }
                            required
                          />
                          <VoiceButton onText={(t) => setAnswers((a) => ({ ...a, [i]: a[i] ? `${a[i]} ${t}` : t }))} />
                        </div>
                      </div>
                    ))}
                    <div>
                      <label className="label">
                        Message to organization (optional)
                      </label>
                      <div className="flex items-start gap-2">
                        <textarea
                          className="input min-h-[80px] flex-1"
                          value={message}
                          onChange={(e) => setMessage(e.target.value)}
                        />
                        <VoiceButton onText={(t) => setMessage((m) => (m ? `${m} ${t}` : t))} />
                      </div>
                    </div>
                    <button
                      type="submit"
                      className="btn-primary"
                      disabled={applying || spotsLeft <= 0}
                    >
                      {applying ? "Submitting..." : "Submit Application"}
                    </button>
                  </form>
                )}
              </div>
            )}

            {!session && (
              <div className="border-t border-slate-100 pt-6">
                <Link href="/login" className="btn-primary">
                  Log in to apply or save
                </Link>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
