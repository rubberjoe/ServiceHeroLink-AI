"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Sparkles } from "lucide-react";

export type SectionTab = { href: string; label: string; ai?: boolean };

/**
 * Tabs for pages that were merged into one section (My Service, Schedule). AI tabs get the
 * AI style; everything else stays plain.
 */
export function SectionTabs({ title, tabs, width = "max-w-5xl" }: { title: string; tabs: SectionTab[]; width?: string }) {
  const path = usePathname();
  // The longest matching href wins, so "/service" isn't active on "/service/shifts"
  const active = tabs
    .filter((t) => path === t.href || path.startsWith(t.href + "/"))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
  return (
    <div className={`mx-auto ${width} px-4 pt-6 sm:px-6 print:hidden`}>
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</p>
      <nav aria-label={title} className="-mx-1 mt-2 overflow-x-auto border-b border-slate-200">
        <ul className="flex gap-1 px-1">
          {tabs.map((t) => {
            const on = active === t.href;
            return (
              <li key={t.href} className="shrink-0">
                <Link
                  href={t.href}
                  aria-current={on ? "page" : undefined}
                  className={`-mb-px inline-flex items-center gap-1.5 border-b-2 px-3 py-2 text-sm transition-colors ${
                    t.ai
                      ? `font-semibold ${on ? "border-violet-600 text-violet-700" : "border-transparent text-violet-600 hover:border-violet-200"}`
                      : `font-medium ${on ? "border-slate-700 text-slate-900" : "border-transparent text-slate-500 hover:text-slate-800"}`
                  }`}
                >
                  {t.ai && <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />}
                  {t.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
