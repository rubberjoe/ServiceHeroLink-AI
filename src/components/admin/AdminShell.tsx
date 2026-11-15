"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/admin", label: "Dashboard", exact: true },
  { href: "/admin/organizations", label: "Organizations" },
  { href: "/admin/verification", label: "Verification queue" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/opportunities", label: "Opportunities" },
  { href: "/admin/ai", label: "AI tools" },
  { href: "/admin/reports", label: "Reports" },
  { href: "/admin/audit-log", label: "Audit log" },
];

export function AdminShell({
  children,
  title,
}: {
  children: React.ReactNode;
  title?: string;
}) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="flex">
        <aside className="hidden w-56 shrink-0 border-r border-slate-800 bg-slate-900 p-4 md:block min-h-screen">
          <p className="mb-6 text-sm font-bold tracking-wide text-brand-400">
            VOLUNTEERMATCH ADMIN
          </p>
          <nav className="flex flex-col gap-1 text-sm">
            {NAV.map((item) => {
              const active = item.exact
                ? pathname === item.href
                : pathname === item.href || pathname.startsWith(item.href + "/");
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "rounded-lg px-3 py-2",
                    active
                      ? "bg-slate-800 text-white"
                      : "text-slate-300 hover:bg-slate-800 hover:text-white"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/"
              className="mt-6 rounded-lg px-3 py-2 text-slate-500 hover:text-slate-300"
            >
              ← Back to site
            </Link>
          </nav>
        </aside>
        <main className="flex-1 p-6 sm:p-8">
          {/* Mobile nav */}
          <div className="mb-4 flex flex-wrap gap-2 md:hidden">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-lg bg-slate-800 px-2 py-1 text-xs"
              >
                {item.label}
              </Link>
            ))}
          </div>
          {title && <h1 className="mb-6 text-2xl font-bold">{title}</h1>}
          {children}
        </main>
      </div>
    </div>
  );
}
