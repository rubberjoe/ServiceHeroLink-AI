"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { OpportunityCard } from "@/components/OpportunityCard";
import { CATEGORIES, DAYS_OF_WEEK } from "@/lib/utils";
import { Search, SlidersHorizontal, LayoutGrid, Map as MapIcon } from "lucide-react";
import dynamic from "next/dynamic";
import { useSession } from "next-auth/react";
import { NaturalSearch } from "@/components/NaturalSearch";

// The map (Leaflet) only loads when someone opens the map view
const OpportunityMap = dynamic(() => import("@/components/OpportunityMap").then((m) => m.OpportunityMap), { ssr: false });

interface Opp {
  id: string;
  title: string;
  organizationName: string;
  city?: string;
  state?: string;
  startDate?: string;
  startTime?: string;
  endTime?: string;
  spotsAvailable: number;
  spotsFilled: number;
  categories: string[];
  matchScore?: number;
  matchReasons?: string[];
  distance?: number;
  isRemote?: boolean;
  verificationStatus?: string;
}

export default function OpportunitiesPage() {
  const { data: session } = useSession();
  const isStudent = session?.user?.role === "STUDENT";
  const [opps, setOpps] = useState<Opp[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [day, setDay] = useState("");
  const [sort, setSort] = useState("match");
  const [maxDistance, setMaxDistance] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [hidden, setHidden] = useState(0);
  const [view, setView] = useState<"list" | "map">("list");

  // ?view=map opens the map (the old /map page redirects here)
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("view") === "map") setView("map");
  }, []);
  function pickView(v: "list" | "map") {
    setView(v);
    const u = new URL(window.location.href);
    if (v === "map") u.searchParams.set("view", "map");
    else u.searchParams.delete("view");
    window.history.replaceState(null, "", u.toString());
  }

  useEffect(() => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (category) params.set("category", category);
    if (day) params.set("day", day);
    if (sort) params.set("sort", sort);
    if (maxDistance) params.set("maxDistance", maxDistance);

    setLoading(true);
    fetch(`/api/opportunities?${params}`)
      .then((r) => {
        setHidden(Number(r.headers.get("X-Hidden-By-Avoid") || 0));
        return r.json();
      })
      .then((data) => {
        setOpps(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [q, category, day, sort, maxDistance]);

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Find Opportunities
          </h1>
          <p className="mt-1 text-slate-600">
            Search and filter by what matters to you. Match scores are calculated from your profile.
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Saw a volunteer flyer somewhere?{" "}
            <Link href="/scan-flyer" className="font-medium text-brand-700 underline">Scan it</Link> to see if it&apos;s here.
          </p>
        </div>

        {isStudent && <NaturalSearch />}

        {/* Search & filters */}
        <div className="mb-6 space-y-3">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                className="input pl-10"
                placeholder="Search titles, organizations, locations..."
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
            <select
              className="input w-full sm:w-44"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
            >
              <option value="match">Best Match</option>
              <option value="distance">Distance</option>
              <option value="date">Date</option>
              <option value="newest">Newest</option>
            </select>
            <button
              className="btn-secondary sm:w-auto"
              onClick={() => setShowFilters(!showFilters)}
            >
              <SlidersHorizontal className="mr-2 h-4 w-4" />
              Filters
            </button>
            <div className="inline-flex shrink-0 rounded-lg border border-slate-200 bg-white p-0.5" role="group" aria-label="View">
              {([["list", "List", LayoutGrid], ["map", "Map", MapIcon]] as const).map(([v, label, Icon]) => (
                <button key={v} type="button" aria-pressed={view === v} onClick={() => pickView(v)}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium ${view === v ? "bg-slate-100 text-slate-900" : "text-slate-500 hover:text-slate-800"}`}>
                  <Icon className="h-4 w-4" aria-hidden="true" /> {label}
                </button>
              ))}
            </div>
          </div>

          {showFilters && (
            <div className="card grid gap-4 p-4 sm:grid-cols-3">
              <div>
                <label className="label">Category</label>
                <select
                  className="input"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  <option value="">All categories</option>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Day of week</label>
                <select
                  className="input"
                  value={day}
                  onChange={(e) => setDay(e.target.value)}
                >
                  <option value="">Any day</option>
                  {DAYS_OF_WEEK.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Max distance (miles)</label>
                <input
                  type="number"
                  className="input"
                  placeholder="e.g. 20"
                  value={maxDistance}
                  onChange={(e) => setMaxDistance(e.target.value)}
                />
              </div>
            </div>
          )}
        </div>

        {!loading && hidden > 0 && (
          <p className="mb-4 text-sm text-slate-500">
            {`${hidden} ${hidden === 1 ? "listing is" : "listings are"} hidden because of what you asked to avoid.`}{" "}
            <Link href="/profile" className="font-medium text-brand-700 underline">Change that</Link>
          </p>
        )}

        {loading ? (
          <div className="py-20 text-center text-slate-500">Loading opportunities...</div>
        ) : opps.length === 0 ? (
          <div className="card py-16 text-center text-slate-500">
            No opportunities match your filters. Try broadening your search.
          </div>
        ) : view === "map" ? (
          <OpportunityMap opps={opps as never} />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {opps.map((opp) => (
              <OpportunityCard
                key={opp.id}
                id={opp.id}
                title={opp.title}
                organizationName={opp.organizationName}
                city={opp.city}
                state={opp.state}
                startDate={opp.startDate}
                startTime={opp.startTime}
                endTime={opp.endTime}
                spotsAvailable={opp.spotsAvailable}
                spotsFilled={opp.spotsFilled}
                categories={opp.categories}
                matchScore={opp.matchScore}
                matchReasons={opp.matchReasons}
                distance={opp.distance}
                isRemote={opp.isRemote}
                verificationStatus={opp.verificationStatus}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
