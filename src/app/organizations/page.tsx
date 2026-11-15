"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { VerifiedBadge } from "@/components/VerifiedBadge";
import { Search, Building2, ChevronLeft, ChevronRight } from "lucide-react";

export default function OrganizationsPage() {
  const [items, setItems] = useState<any[]>([]);
  const [q, setQ] = useState("");
  const [qDebounced, setQDebounced] = useState("");
  const [verified, setVerified] = useState(false);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => setQDebounced(q), 250);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    setPage(1);
  }, [qDebounced, verified]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (qDebounced) params.set("q", qDebounced);
    if (verified) params.set("verified", "true");
    params.set("page", String(page));
    params.set("take", "48");
    setLoading(true);
    fetch(`/api/organizations/search?${params}`)
      .then((r) => r.json())
      .then((d) => {
        setItems(d.items || []);
        setTotal(d.total || 0);
        setPages(d.pages || 1);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [qDebounced, verified, page]);

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
          Organizations
        </h1>
        <p className="mt-1 text-slate-600">
          Discover nonprofits and community groups looking for volunteers.
          {!loading && (
            <span className="ml-1 font-medium text-slate-800">
              ({total} listed)
            </span>
          )}
        </p>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              className="input pl-10"
              placeholder="Search by name, city, or description..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={verified}
              onChange={(e) => setVerified(e.target.checked)}
            />
            Verified only
          </label>
        </div>

        {loading ? (
          <p className="py-16 text-center text-slate-500">Loading...</p>
        ) : items.length === 0 ? (
          <div className="py-16 text-center text-slate-500">
            <p>No organizations found.</p>
            <p className="mt-2 text-sm">
              If you expected demo data, run the seed script once against the
              database, then refresh this page.
            </p>
          </div>
        ) : (
          <>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((o) => (
                <Link
                  key={o.id}
                  href={`/organizations/${o.slug}`}
                  className="card flex flex-col p-5 transition hover:border-brand-300 hover:shadow-md"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                      <Building2 className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-semibold text-slate-900 line-clamp-2">
                          {o.name}
                        </h2>
                        <VerifiedBadge status={o.verificationStatus} />
                      </div>
                      <p className="mt-0.5 text-sm text-slate-500">
                        {[o.city, o.state].filter(Boolean).join(", ")}
                      </p>
                    </div>
                  </div>
                  {o.description && (
                    <p className="mt-3 line-clamp-3 text-sm text-slate-600">
                      {o.description.replace(/\[DEMO SEED\]\s*/g, "")}
                    </p>
                  )}
                  <p className="mt-auto pt-3 text-xs font-medium text-brand-700">
                    {o.activeOpportunities} open{" "}
                    {o.activeOpportunities === 1 ? "opportunity" : "opportunities"}
                  </p>
                </Link>
              ))}
            </div>

            {pages > 1 && (
              <div className="mt-8 flex items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" /> Previous
                </button>
                <span className="text-sm text-slate-600">
                  Page {page} of {pages}
                </span>
                <button
                  type="button"
                  disabled={page >= pages}
                  onClick={() => setPage((p) => Math.min(pages, p + 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm disabled:opacity-40"
                >
                  Next <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
