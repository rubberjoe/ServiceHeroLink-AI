import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Navbar } from "@/components/Navbar";
import { OpportunityCard } from "@/components/OpportunityCard";
import { getCoordsFromZip, haversineDistance } from "@/lib/matching";
import { loadStudentContext, rankListings, SCORING_INCLUDE } from "@/lib/recommend";
import Link from "next/link";
import { Clock, Bookmark, FileText, ArrowRight, Flame, Target } from "lucide-react";
import { completedShifts, sumHours, weekStreak } from "@/lib/impact";
import { notEndedWhere } from "@/lib/listing-dates";
import { AiInsights } from "@/components/AiInsights";
import { isDemoEmail } from "@/lib/demo-shared";

export default async function StudentDashboard() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/login");
  if (session.user.role !== "STUDENT") redirect("/org-dashboard");

  const profile = await prisma.studentProfile.findUnique({
    where: { id: session.user.studentProfileId! },
    include: {
      applications: {
        include: {
          opportunity: { include: { organization: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 5,
      },
      savedOpportunities: {
        include: {
          opportunity: {
            include: {
              organization: true,
              categories: { include: { category: true } },
            },
          },
        },
        take: 4,
      },
      volunteerHours: true,
    },
  });

  if (!profile) redirect("/profile");

  // Recommended opportunities
  const [allOpps, ctx] = await Promise.all([
    prisma.volunteerOpportunity.findMany({ where: { status: "OPEN", AND: [notEndedWhere()] }, include: SCORING_INCLUDE }),
    loadStudentContext(profile),
  ]);

  // Same ranking as everywhere else: avoid rules first, then fit + growth
  const recommended = (ctx ? rankListings(ctx, allOpps) : [])
    .slice(0, 6)
    .map(({ scored, ...opp }) => {
      let distance: number | null = null;
      if (!opp.isRemote && profile.zipCode && opp.zipCode) {
        const s = getCoordsFromZip(profile.zipCode);
        const o =
          opp.latitude && opp.longitude
            ? { lat: opp.latitude, lng: opp.longitude }
            : getCoordsFromZip(opp.zipCode);
        if (s && o) distance = haversineDistance(s.lat, s.lng, o.lat, o.lng);
      }
      return {
        ...opp,
        matchScore: scored.score,
        matchReasons: scored.reasons,
        distance,
        categories: opp.categories.map((c) => c.category.name),
      };
    });

  // Verified hours come from completed shifts, same as My Hours and certificates
  const done = await completedShifts(profile.id);
  const totalHours = sumHours(done);
  const streak = weekStreak(done.map((d) => d.date));
  const goalPct = profile.hourGoal ? Math.min(100, Math.round((totalHours / profile.hourGoal) * 100)) : null;
  const pendingApps = profile.applications.filter(
    (a) => a.status === "SUBMITTED" || a.status === "REVIEWING"
  );

  return (
    <div className="min-h-screen">
      <Navbar />
      {/* shift shortcut is in nav; keep page intact */}
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Welcome back, {session.user.name.split(" ")[0]}
          </h1>
          <p className="mt-1 text-slate-600">
            Here’s what’s happening with your volunteering.
          </p>
        </div>

        {/* Stats */}
        <div className="mb-10 grid gap-4 sm:grid-cols-3">
          <div className="card flex items-center gap-4 p-5">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-100 text-brand-600">
              <Clock className="h-6 w-6" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{totalHours.toFixed(1)}</p>
              <p className="text-sm text-slate-500"><Link href="/service" className="hover:underline">Verified hours</Link></p>
            </div>
          </div>
          <div className="card flex items-center gap-4 p-5">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent-100 text-accent-600">
              <FileText className="h-6 w-6" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{pendingApps.length}</p>
              <p className="text-sm text-slate-500">Pending applications</p>
            </div>
          </div>
          <div className="card flex items-center gap-4 p-5">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
              <Bookmark className="h-6 w-6" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">
                {profile.savedOpportunities.length}
              </p>
              <p className="text-sm text-slate-500">Saved opportunities</p>
            </div>
          </div>
        </div>

        {/* Streak + goal */}
        <div className="mb-10 grid gap-4 sm:grid-cols-2">
          <Link href="/service" className="card flex items-center gap-4 p-5 transition hover:-translate-y-0.5 hover:shadow-md">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
              <Flame className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{streak.current}-week streak</p>
              <p className="text-sm text-slate-500">
                {streak.current === 0
                  ? "Complete a shift this week to start one."
                  : streak.activeThisWeek
                  ? "You've volunteered this week. Keep it going!"
                  : "Volunteer before Sunday night to keep it alive."}
              </p>
            </div>
          </Link>
          <Link href="/service" className="card flex items-center gap-4 p-5 transition hover:-translate-y-0.5 hover:shadow-md">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-100 text-brand-600">
              <Target className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              {goalPct == null ? (
                <>
                  <p className="font-semibold text-slate-900">Set an hours goal</p>
                  <p className="text-sm text-slate-500">Graduation, honor society, scholarship? Track your pace.</p>
                </>
              ) : (
                <>
                  <p className="font-semibold text-slate-900">{profile.hourGoalLabel || "Hours goal"}: {goalPct}%</p>
                  <div className="mt-1.5 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-brand-500" style={{ width: `${goalPct}%` }} /></div>
                  <p className="mt-1 text-sm text-slate-500">{totalHours} of {profile.hourGoal} hours</p>
                </>
              )}
            </div>
          </Link>
        </div>

        {ctx && <AiInsights ctx={ctx} demo={isDemoEmail(session.user.email)} />}

        {/* Recommended */}
        <section className="mb-12">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-semibold text-slate-900">
              Recommended for You
            </h2>
            <Link
              href="/opportunities"
              className="flex items-center gap-1 text-sm font-medium text-brand-600 hover:text-brand-700"
            >
              View all <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recommended.map((opp) => (
              <OpportunityCard
                key={opp.id}
                id={opp.id}
                title={opp.title}
                organizationName={opp.organization.name}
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
                verificationStatus={(opp.organization as any).verificationStatus}
              />
            ))}
          </div>
        </section>

        {/* Applications & Saved */}
        <div className="grid gap-8 lg:grid-cols-2">
          <section>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-semibold text-slate-900">
                Recent Applications
              </h2>
              <Link
                href="/service/applications"
                className="text-sm font-medium text-brand-600 hover:text-brand-700"
              >
                View all
              </Link>
            </div>
            <div className="card divide-y divide-slate-100">
              {profile.applications.length === 0 ? (
                <p className="p-5 text-sm text-slate-500">
                  No applications yet.{" "}
                  <Link href="/opportunities" className="text-brand-600">
                    Find opportunities
                  </Link>
                </p>
              ) : (
                profile.applications.map((app) => (
                  <div key={app.id} className="flex items-center justify-between p-4">
                    <div>
                      <p className="font-medium text-slate-900">
                        {app.opportunity.title}
                      </p>
                      <p className="text-sm text-slate-500">
                        {app.opportunity.organization.name}
                      </p>
                    </div>
                    <span
                      className={`badge ${
                        app.status === "ACCEPTED"
                          ? "bg-brand-100 text-brand-800"
                          : app.status === "REJECTED"
                          ? "bg-red-100 text-red-800"
                          : app.status === "COMPLETED"
                          ? "bg-slate-100 text-slate-700"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {app.status}
                    </span>
                  </div>
                ))
              )}
            </div>
          </section>

          <section>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-semibold text-slate-900">
                Saved Opportunities
              </h2>
            </div>
            <div className="card divide-y divide-slate-100">
              {profile.savedOpportunities.length === 0 ? (
                <p className="p-5 text-sm text-slate-500">
                  No saved opportunities yet.
                </p>
              ) : (
                profile.savedOpportunities.map((s) => (
                  <Link
                    key={s.id}
                    href={`/opportunities/${s.opportunity.id}`}
                    className="block p-4 hover:bg-slate-50"
                  >
                    <p className="font-medium text-slate-900">
                      {s.opportunity.title}
                    </p>
                    <p className="text-sm text-slate-500">
                      {s.opportunity.organization.name}
                    </p>
                  </Link>
                ))
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
