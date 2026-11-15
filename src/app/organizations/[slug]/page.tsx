"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { VerifiedBadge } from "@/components/VerifiedBadge";
import { StudentsSay } from "@/components/StudentsSay";
import { Building2, MapPin, Globe, ExternalLink } from "lucide-react";

export default function OrgProfilePage() {
  const params = useParams();
  const [org, setOrg] = useState<any>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/organizations/${params.slug}`)
      .then(async (r) => {
        if (!r.ok) throw new Error("Not found");
        return r.json();
      })
      .then(setOrg)
      .catch(() => setError("Organization not found"));
  }, [params.slug]);

  if (error) {
    return (
      <div className="min-h-screen">
        <Navbar />
        <p className="py-20 text-center text-slate-500">{error}</p>
      </div>
    );
  }

  if (!org) {
    return (
      <div className="min-h-screen">
        <Navbar />
        <p className="py-20 text-center text-slate-500">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Navbar />
      {org.coverUrl && (
        <div className="h-40 w-full bg-slate-200 sm:h-56">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={org.coverUrl}
            alt=""
            className="h-full w-full object-cover"
          />
        </div>
      )}
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
          <div className="-mt-12 flex h-24 w-24 items-center justify-center overflow-hidden rounded-2xl border-4 border-white bg-brand-50 shadow sm:-mt-16 sm:h-28 sm:w-28">
            {org.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={org.logoUrl} alt="" className="h-full w-full object-cover" />
            ) : (
              <Building2 className="h-10 w-10 text-brand-600" aria-hidden="true" />
            )}
          </div>
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
                {org.name}
              </h1>
              <VerifiedBadge status={org.verificationStatus} size="md" />
            </div>
            {org.tagline && (
              <p className="mt-1 text-slate-600">{org.tagline}</p>
            )}
            <StudentsSay summary={org.ratings} className="mt-2" />
            <div className="mt-2 flex flex-wrap gap-3 text-sm text-slate-500">
              {(org.city || org.state) && (
                <span className="flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  {[org.city, org.state].filter(Boolean).join(", ")}
                </span>
              )}
              {org.website && (
                <a
                  href={org.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 text-brand-600 hover:underline"
                >
                  <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                  Website
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        </div>

        {org.verificationStatus === "PENDING" && (
          <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            This organization is awaiting verification. Opportunities may still be listed,
            but ServiceHeroLink has not yet reviewed this organization&apos;s profile.
          </div>
        )}

        <div className="mt-8 grid gap-8 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            {org.mission && (
              <section className="card p-6">
                <h2 className="font-semibold text-slate-900">Mission</h2>
                <p className="mt-2 whitespace-pre-wrap text-slate-600">{org.mission}</p>
              </section>
            )}
            {org.description && (
              <section className="card p-6">
                <h2 className="font-semibold text-slate-900">About</h2>
                <p className="mt-2 whitespace-pre-wrap text-slate-600">{org.description}</p>
              </section>
            )}
            {org.whyVolunteer && (
              <section className="card p-6">
                <h2 className="font-semibold text-slate-900">Why volunteer with us</h2>
                <p className="mt-2 whitespace-pre-wrap text-slate-600">{org.whyVolunteer}</p>
              </section>
            )}
            {org.ourImpact && (
              <section className="card p-6">
                <h2 className="font-semibold text-slate-900">Our impact</h2>
                <p className="mt-2 whitespace-pre-wrap text-slate-600">{org.ourImpact}</p>
              </section>
            )}

            <section>
              <h2 className="mb-4 text-xl font-semibold text-slate-900">
                Opportunities ({org.activeOpportunities})
              </h2>
              <div className="space-y-3">
                {(org.opportunities || []).map((o: any) => (
                  <Link
                    key={o.id}
                    href={`/opportunities/${o.id}`}
                    className="card block p-4 hover:border-brand-200"
                  >
                    <p className="font-medium text-slate-900">{o.title}</p>
                    <p className="text-sm text-slate-500">
                      {[o.city, o.state].filter(Boolean).join(", ")} · {o.status}
                    </p>
                  </Link>
                ))}
                {(org.opportunities || []).length === 0 && (
                  <p className="text-sm text-slate-500">No opportunities listed yet.</p>
                )}
              </div>
            </section>
          </div>

          <aside className="space-y-4">
            {org.causes?.length > 0 && (
              <div className="card p-5">
                <h3 className="font-semibold text-slate-900">Causes</h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {org.causes.map((c: string) => (
                    <span key={c} className="badge bg-brand-50 text-brand-800">
                      {c}
                    </span>
                  ))}
                </div>
              </div>
            )}
            <div className="card p-5 text-sm text-slate-600">
              <p>
                <strong className="text-slate-800">Type:</strong> {org.orgType || "Organization"}
              </p>
              {org.email && (
                <p className="mt-2">
                  <strong className="text-slate-800">Contact:</strong> {org.email}
                </p>
              )}
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
