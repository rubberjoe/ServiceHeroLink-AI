"use client";

import { useEffect, useState } from "react";
import { useT } from "@/lib/i18n";

type Prefs = { large: boolean; contrast: boolean; motion: boolean };
const KEY = "vm_a11y";

/** Skip link for keyboard users, plus a small panel for larger text, higher contrast, and less motion. */
export function AccessibilityMenu() {
  const [open, setOpen] = useState(false);
  const { t, lang, setLang } = useT();
  const [p, setP] = useState<Prefs>({ large: false, contrast: false, motion: false });

  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved) setP({ large: false, contrast: false, motion: false, ...JSON.parse(saved) });
    } catch {}
  }, []);

  useEffect(() => {
    const c = document.documentElement.classList;
    c.toggle("a11y-large", p.large);
    c.toggle("a11y-contrast", p.contrast);
    c.toggle("a11y-motion", p.motion);
    try { localStorage.setItem(KEY, JSON.stringify(p)); } catch {}
  }, [p]);

  const row = (k: keyof Prefs, label: string) => (
    <label key={k} className="flex items-center gap-2 py-1">
      <input type="checkbox" checked={p[k]} onChange={(e) => setP({ ...p, [k]: e.target.checked })} />
      {label}
    </label>
  );

  return (
    <>
      <a
        href="#main-content"
        onClick={(e) => {
          e.preventDefault();
          const m = document.querySelector("main") as HTMLElement | null;
          if (m) { m.setAttribute("tabindex", "-1"); m.focus(); }
        }}
        className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-[70] focus:rounded focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:shadow"
      >
        Skip to main content
      </a>
      <div className="fixed bottom-20 left-4 z-50 md:bottom-4 print:hidden">
        {open && (
          <div role="dialog" aria-label="Accessibility options" className="pop-in mb-2 w-60 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-800 shadow-lg">
            <p className="mb-1 font-semibold">{t("a_title")}</p>
            <div className="mb-2 flex items-center gap-2" role="group" aria-label={t("a_lang")}>
              {(["en", "es"] as const).map((l) => (
                <button key={l} onClick={() => setLang(l)} aria-pressed={lang === l}
                  className={`rounded-full border px-3 py-1 text-xs font-medium ${lang === l ? "border-brand-600 bg-brand-600 text-white" : "border-slate-300"}`}>
                  {l === "en" ? "English" : "Español"}
                </button>
              ))}
            </div>
            {row("large", t("a_large"))}
            {row("contrast", t("a_contrast"))}
            {row("motion", t("a_motion"))}
          </div>
        )}
        <button
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-label="Accessibility options"
          className="block rounded-full bg-slate-800 px-3 py-2 text-sm font-semibold text-white shadow-lg hover:bg-slate-700"
        >
          Aa
        </button>
      </div>
    </>
  );
}
