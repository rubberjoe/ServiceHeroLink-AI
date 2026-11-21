"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { useT } from "@/lib/i18n";
import { Sparkles, Search, Clock, User, LayoutDashboard, Users, CalendarDays, Bot, TrendingUp, BrainCircuit } from "lucide-react";

// `ai`: highlighted as an AI feature; `center`: the big ServiceHero AI button
const STUDENT = [
  { href: "/matches", label: "Matches", Icon: Sparkles, ai: true },
  { href: "/opportunities", label: "Find", Icon: Search, ai: true },
  { href: "/hero", label: "ServiceHero AI", Icon: Bot, ai: true, center: true },
  { href: "/growth", label: "Growth", Icon: TrendingUp, ai: true },
  { href: "/service", label: "Hours", Icon: Clock },
  { href: "/profile", label: "Profile", Icon: User },
];
const ORG = [
  { href: "/org-dashboard", label: "Home", Icon: LayoutDashboard },
  { href: "/org-dashboard/ai", label: "AI Insights", Icon: BrainCircuit, ai: true, center: true },
  { href: "/org-dashboard/applications", label: "Applicants", Icon: Users, ai: true },
  { href: "/org-dashboard/schedule", label: "Schedule", Icon: CalendarDays },
];

/** Phone-style bottom navigation for signed-in students and organizations. */
export function MobileTabBar() {
  const { data } = useSession();
  const { t } = useT();
  const path = usePathname();
  const tabs = data?.user?.studentProfileId ? STUDENT : data?.user?.organizationId ? ORG : null;
  if (!tabs) return null;
  return (
    <nav aria-label="Main" className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur md:hidden print:hidden">
      <ul className="mx-auto flex max-w-md justify-around">
        {tabs.map((tab) => {
          const { href, label, Icon } = tab;
          const ai = "ai" in tab && tab.ai;
          const center = "center" in tab && tab.center;
          const on = path === href || (href !== "/org-dashboard" && path.startsWith(href + "/"));
          if (center) {
            return (
              <li key={href} className="-mt-5">
                <Link href={href} className="flex flex-col items-center gap-0.5 px-1 text-[11px] font-semibold text-violet-700" aria-current={on ? "page" : undefined}>
                  <span className={`ai-btn h-12 w-12 rounded-full p-0 ${on ? "ai-glow" : ""}`}>
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </span>
                  {t("tab_" + label)}
                </Link>
              </li>
            );
          }
          return (
            <li key={href}>
              <Link
                href={href}
                className={`relative flex min-w-[52px] flex-col items-center gap-0.5 px-2 py-2 text-[11px] transition-colors ${ai ? `font-semibold ${on ? "tab-active text-violet-700" : "text-violet-600"}` : `font-medium ${on ? "tab-active text-slate-900" : "text-slate-400"}`}`}
                aria-current={on ? "page" : undefined}
              >
                <span className={`absolute inset-x-3 top-0 h-0.5 rounded-full transition-transform duration-300 ${ai ? "bg-violet-600" : "bg-slate-500"} ${on ? "scale-x-100" : "scale-x-0"}`} aria-hidden="true" />
                <Icon className="h-5 w-5" aria-hidden="true" />
                {t("tab_" + label)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
