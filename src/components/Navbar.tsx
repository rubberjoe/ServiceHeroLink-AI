"use client";

import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import { usePathname } from "next/navigation";
import { Menu, X, LogOut, User, LayoutDashboard, ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/Logo";
import { InstallButton } from "@/components/InstallButton";
import { NotificationBell } from "@/components/NotificationBell";
import { isDemoEmail } from "@/lib/demo-shared";

export function Navbar() {
  const { data: session } = useSession();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);

  // Close the "More" menu on navigation, outside click, or Escape
  useEffect(() => setMoreOpen(false), [pathname]);
  useEffect(() => {
    if (!moreOpen) return;
    const onClick = (e: MouseEvent) => { if (!moreRef.current?.contains(e.target as Node)) setMoreOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setMoreOpen(false); };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onClick); document.removeEventListener("keydown", onKey); };
  }, [moreOpen]);

  const isStudent = session?.user?.role === "STUDENT";
  const isOrg = session?.user?.role === "ORGANIZATION";
  const isAdmin = session?.user?.role === "ADMIN";

  // `more: true` links live in the desktop "More" menu; phones show every link in the hamburger menu.
  const links: { href: string; label: string; more?: boolean }[] = isAdmin
    ? [
        { href: "/admin", label: "Admin" },
        { href: "/opportunities", label: "Opportunities" },
        { href: "/organizations", label: "Organizations" },
      ]
    : session
    ? isStudent
      ? [
          { href: "/hero", label: "ServiceHero AI" },
          { href: "/matches", label: "Matches" },
          { href: "/discover", label: "Discover", more: true },
          { href: "/opportunities", label: "Find Opportunities" },
          { href: "/squad", label: "Squad" },
          { href: "/map", label: "Map", more: true },
          { href: "/hours", label: "My Hours" },
          { href: "/growth", label: "Skill Growth" },
          { href: "/recap", label: "My Year", more: true },
          { href: "/leaderboard", label: "School leaderboard", more: true },
          { href: "/dashboard", label: "Dashboard", more: true },
          { href: "/applications", label: "My Applications", more: true },
          { href: "/my-shifts", label: "My Shifts", more: true },
          { href: "/scan-flyer", label: "Scan a flyer", more: true },
          { href: "/impact", label: "Community impact", more: true },
          { href: "/how-our-ai-works", label: "How our AI works", more: true },
          { href: "/organizations", label: "Organizations", more: true },
          { href: "/stories", label: "Student stories", more: true },
          { href: "/quickstart", label: "Quick start", more: true },
          { href: "/certificate", label: "Certificates", more: true },
          { href: "/profile", label: "Profile", more: true },
        ]
      : [
          { href: "/org-dashboard", label: "Dashboard" },
          { href: "/org-dashboard/opportunities", label: "Opportunities" },
          { href: "/org-dashboard/ai", label: "AI Insights" },
          { href: "/org-dashboard/applications", label: "Applications" },
          { href: "/org-dashboard/schedule", label: "Schedule" },
          { href: "/org-dashboard/impact", label: "Impact" },
          { href: "/org-dashboard/checkin", label: "Check-in", more: true },
          { href: "/org-dashboard/applicants", label: "Applicants", more: true },
          { href: "/org-dashboard/repeat-shifts", label: "Repeat shifts", more: true },
          { href: "/org-dashboard/dayof", label: "Day-of", more: true },
          { href: "/org-dashboard/thanks", label: "Thank volunteers", more: true },
        ]
    : [
        { href: "/opportunities", label: "Browse Opportunities" },
        { href: "/organizations", label: "Organizations" },
        { href: "/impact", label: "Impact" },
        { href: "/how-our-ai-works", label: "Our AI" },
        { href: "/stories", label: "Stories" },
        { href: "/about", label: "About" },
        { href: "/login", label: "Log in" },
        { href: "/register", label: "Sign up" },
      ];

  // Exact match for dashboard roots so "/org-dashboard" isn't active on every org page
  const isActive = (href: string) =>
    pathname === href || (href !== "/org-dashboard" && href !== "/admin" && pathname.startsWith(href + "/"));

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href={session ? (isStudent ? "/dashboard" : "/org-dashboard") : "/"} aria-label="ServiceHeroLink home" className="flex items-center">
          <Logo />
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {links.filter((l) => !l.more).map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition",
                isActive(link.href)
                  ? "bg-brand-50 text-brand-700"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              )}
            >
              {link.label}
            </Link>
          ))}
          {links.some((l) => l.more) && (
            <div ref={moreRef} className="relative">
              <button
                type="button"
                onClick={() => setMoreOpen((o) => !o)}
                aria-expanded={moreOpen}
                aria-haspopup="menu"
                className={cn(
                  "flex items-center gap-1 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition",
                  links.some((l) => l.more && isActive(l.href))
                    ? "bg-brand-50 text-brand-700"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                )}
              >
                More <ChevronDown className={cn("h-4 w-4 transition", moreOpen && "rotate-180")} aria-hidden="true" />
              </button>
              {moreOpen && (
                <div role="menu" className="pop-in absolute right-0 mt-1 w-52 rounded-xl border border-slate-200 bg-white p-1 shadow-lg">
                  {links.filter((l) => l.more).map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      role="menuitem"
                      className={cn(
                        "block rounded-lg px-3 py-2 text-sm font-medium",
                        isActive(link.href) ? "bg-brand-50 text-brand-700" : "text-slate-700 hover:bg-slate-50"
                      )}
                    >
                      {link.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}
          <InstallButton className="whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-brand-700 transition hover:bg-brand-50" />
          {session && <NotificationBell />}
          {session && (
            <button
              onClick={() => signOut({ callbackUrl: "/" })}
              className="ml-2 flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sign out
            </button>
          )}
        </nav>

        <div className="flex items-center gap-1 md:hidden">
        {session && <NotificationBell />}
        <button
          type="button"
          className="-mr-2 rounded-lg p-2.5 text-slate-600 hover:bg-slate-100 md:hidden"
          onClick={() => setOpen(!open)}
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
        >
          {open ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
        </button>
        </div>
      </div>

      {isDemoEmail(session?.user?.email) && (
        <div className="bg-amber-100 px-4 py-1.5 text-center text-sm text-amber-900 print:hidden">
          You&apos;re exploring a demo account. Nothing here is real, so click around freely.{" "}
          <button type="button" onClick={() => signOut({ callbackUrl: "/register" })} className="font-semibold underline">
            Create your free account
          </button>
        </div>
      )}

      {open && (
        <div className="slide-down max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-slate-200 bg-white px-4 py-3 md:hidden">
          <div className="stagger flex flex-col gap-1">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className={cn(
                  "rounded-lg px-3 py-3 text-base font-medium",
                  isActive(link.href)
                    ? "bg-brand-50 text-brand-700"
                    : "text-slate-700 hover:bg-slate-50"
                )}
              >
                {link.label}
              </Link>
            ))}
            <InstallButton className="w-full rounded-lg px-3 py-3 text-base font-medium text-brand-700 hover:bg-brand-50" />
            {session && (
              <button
                onClick={() => signOut({ callbackUrl: "/" })}
                className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Sign out
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
