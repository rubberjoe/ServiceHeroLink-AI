"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { useT } from "@/lib/i18n";
import { Sparkles, Search, CalendarDays, Clock, User, LayoutDashboard, Users, QrCode, BarChart3, Bot } from "lucide-react";

const STUDENT = [
  { href: "/matches", label: "Matches", Icon: Sparkles },
  { href: "/opportunities", label: "Find", Icon: Search },
  { href: "/hero", label: "ServiceHero AI", Icon: Bot },
  { href: "/my-shifts", label: "Shifts", Icon: CalendarDays },
  { href: "/hours", label: "Hours", Icon: Clock },
  { href: "/profile", label: "Profile", Icon: User },
];
const ORG = [
  { href: "/org-dashboard", label: "Home", Icon: LayoutDashboard },
  { href: "/org-dashboard/applicants", label: "Applicants", Icon: Users },
  { href: "/org-dashboard/checkin", label: "Check-in", Icon: QrCode },
  { href: "/org-dashboard/impact", label: "Impact", Icon: BarChart3 },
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
        {tabs.map(({ href, label, Icon }) => {
          const on = path === href || (href !== "/org-dashboard" && path.startsWith(href + "/"));
          return (
            <li key={href}>
              <Link href={href} className={`relative flex min-w-[52px] flex-col items-center gap-0.5 px-2 py-2 text-[11px] font-medium transition-colors ${on ? "tab-active text-brand-700" : "text-slate-500"}`} aria-current={on ? "page" : undefined}>
                <span className={`absolute inset-x-3 top-0 h-0.5 rounded-full bg-brand-600 transition-transform duration-300 ${on ? "scale-x-100" : "scale-x-0"}`} aria-hidden="true" />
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
