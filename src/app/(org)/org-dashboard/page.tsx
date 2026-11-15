import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Navbar } from "@/components/Navbar";
import { DeleteAccount } from "@/components/DeleteAccount";
import Link from "next/link";
import { Plus, Users, Briefcase, FileText } from "lucide-react";
import { formatDate } from "@/lib/utils";

export default async function OrgDashboard() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/login");
  if (session.user.role !== "ORGANIZATION") redirect("/dashboard");

  const org = await prisma.organization.findUnique({
    where: { id: session.user.organizationId! },
    include: {
      opportunities: {
        include: {
          applications: true,
          categories: { include: { category: true } },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!org) redirect("/");

  const totalApps = org.opportunities.reduce(
    (s, o) => s + o.applications.length,
    0
  );
  const pendingApps = org.opportunities.reduce(
    (s, o) =>
      s +
      o.applications.filter(
        (a) => a.status === "SUBMITTED" || a.status === "REVIEWING"
      ).length,
    0
  );

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
              {org.name}
            </h1>
            <p className="mt-1 text-slate-600">Organization dashboard</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/org-dashboard/schedule" className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
              Schedule
            </Link>
            <Link href="/org-dashboard/opportunities/new" className="btn-primary">
              <Plus className="mr-2 h-4 w-4" />
              New Opportunity
            </Link>
          </div>
        </div>

        <div className="mb-10 grid gap-4 sm:grid-cols-3">
          <div className="card flex items-center gap-4 p-5">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-100 text-brand-600">
              <Briefcase className="h-6 w-6" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">
                {org.opportunities.length}
              </p>
              <p className="text-sm text-slate-500">Opportunities</p>
            </div>
          </div>
          <div className="card flex items-center gap-4 p-5">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent-100 text-accent-600">
              <FileText className="h-6 w-6" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{totalApps}</p>
              <p className="text-sm text-slate-500">Total applications</p>
            </div>
          </div>
          <div className="card flex items-center gap-4 p-5">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
              <Users className="h-6 w-6" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{pendingApps}</p>
              <p className="text-sm text-slate-500">Pending review</p>
            </div>
          </div>
        </div>

        <section>
          <h2 className="mb-4 text-xl font-semibold text-slate-900">
            Your Opportunities
          </h2>
          {org.opportunities.length === 0 ? (
            <div className="card py-12 text-center text-slate-500">
              No opportunities yet.{" "}
              <Link
                href="/org-dashboard/opportunities/new"
                className="text-brand-600"
              >
                Create one
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {org.opportunities.map((opp) => (
                <div
                  key={opp.id}
                  className="card flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <Link
                      href={`/opportunities/${opp.id}`}
                      className="font-semibold text-slate-900 hover:text-brand-700"
                    >
                      {opp.title}
                    </Link>
                    <p className="text-sm text-slate-500">
                      {opp.status} · {opp.applications.length} applications ·{" "}
                      {opp.spotsFilled}/{opp.spotsAvailable} spots filled
                      {opp.startDate && ` · ${formatDate(opp.startDate)}`}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Link
                      href={`/org-dashboard/applications?opportunity=${opp.id}`}
                      className="btn-secondary text-sm"
                    >
                      View applications
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
        <DeleteAccount organization />
      </main>
    </div>
  );
}
