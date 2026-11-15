"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Download, Check, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n";

// Chrome/Edge/Samsung's install event. The layout's inline script stashes it on window.__installPrompt
// because it can fire before React hydrates.
type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};
declare global {
  interface Window {
    __installPrompt?: InstallPromptEvent | null;
  }
}

type Device = "windows" | "mac" | "android" | "ios";
type Browser = "safari" | "chrome" | "edge" | "firefox" | "samsung" | "other";

const isStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

function detect(): { device: Device; browser: Browser } {
  const ua = navigator.userAgent;
  // iPads ask for the desktop site, so they look like a Mac with a touch screen
  const ipad = /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const device: Device = /iPhone|iPod/.test(ua) || ipad ? "ios" : /Android/.test(ua) ? "android" : /Mac OS X|Macintosh/.test(ua) ? "mac" : "windows";
  const browser: Browser = /SamsungBrowser/.test(ua) ? "samsung"
    : /Edg(A|iOS)?\//.test(ua) ? "edge"
    : /Firefox|FxiOS/.test(ua) ? "firefox"
    : /CriOS|Chrome|Chromium/.test(ua) ? "chrome"
    : /Safari/.test(ua) ? "safari" : "other";
  return { device, browser };
}

// Steps for each device. **text** is shown in bold.
type Steps = string[];
const STEPS: Record<"en" | "es", Record<string, Steps>> = {
  en: {
    "ios": [
      "Open this page in **Safari** (Chrome and Edge work too on iOS 16.4 or newer).",
      "Tap the **Share** button (the square with an arrow ⬆️). On iPhone it's at the bottom; on iPad it's at the top right. In Chrome it's next to the address bar.",
      "Scroll down and tap **Add to Home Screen**, then tap **Add**.",
      "Open ServiceHeroLink from its new icon on your Home Screen.",
    ],
    "android": [
      "Open this page in **Chrome** (or Edge or Samsung Internet).",
      "Tap the **⋮** menu at the top right (Samsung Internet: **☰** at the bottom).",
      "Tap **Install app** or **Add to Home screen** (Samsung: **Add page to → Home screen**), then **Install**.",
      "ServiceHeroLink shows up in your app drawer and on your Home screen.",
    ],
    "windows": [
      "Open this page in **Microsoft Edge** or **Google Chrome**.",
      "Click the **install icon** (a screen with a down arrow) at the right end of the address bar.",
      "No icon? Edge: **… → Apps → Install this site as an app**. Chrome: **⋮ → Cast, save, and share → Install page as app**.",
      "It opens in its own window and is added to your Start menu.",
    ],
    "mac": [
      "**Safari** (macOS Sonoma or newer): click **File → Add to Dock**, then **Add**.",
      "**Chrome** or **Edge**: click the **install icon** at the right end of the address bar, or **⋮ → Cast, save, and share → Install page as app** (Edge: **… → Apps → Install this site as an app**).",
      "ServiceHeroLink appears in your Dock and Launchpad and opens in its own window.",
    ],
    "firefox-desktop": [
      "Firefox can't install websites as apps on a computer.",
      "Open this page in **Microsoft Edge** or **Google Chrome** (or **Safari** on a Mac) and click **Install app** again.",
    ],
  },
  es: {
    "ios": [
      "Abre esta página en **Safari** (Chrome y Edge también funcionan en iOS 16.4 o posterior).",
      "Toca el botón **Compartir** (el cuadrado con una flecha ⬆️). En iPhone está abajo; en iPad, arriba a la derecha. En Chrome está junto a la barra de direcciones.",
      "Desliza hacia abajo y toca **Agregar a pantalla de inicio**, luego toca **Agregar**.",
      "Abre ServiceHeroLink desde su nuevo icono en tu pantalla de inicio.",
    ],
    "android": [
      "Abre esta página en **Chrome** (o Edge o Samsung Internet).",
      "Toca el menú **⋮** arriba a la derecha (Samsung Internet: **☰** abajo).",
      "Toca **Instalar aplicación** o **Agregar a la pantalla principal** (Samsung: **Añadir página a → Pantalla de inicio**) y luego **Instalar**.",
      "ServiceHeroLink aparece en tus aplicaciones y en tu pantalla principal.",
    ],
    "windows": [
      "Abre esta página en **Microsoft Edge** o **Google Chrome**.",
      "Haz clic en el **icono de instalar** (una pantalla con una flecha hacia abajo) al final de la barra de direcciones.",
      "¿No ves el icono? Edge: **… → Aplicaciones → Instalar este sitio como aplicación**. Chrome: **⋮ → Transmitir, guardar y compartir → Instalar página como aplicación**.",
      "Se abre en su propia ventana y se agrega a tu menú Inicio.",
    ],
    "mac": [
      "**Safari** (macOS Sonoma o posterior): haz clic en **Archivo → Agregar al Dock** y luego en **Agregar**.",
      "**Chrome** o **Edge**: haz clic en el **icono de instalar** al final de la barra de direcciones, o en **⋮ → Transmitir, guardar y compartir → Instalar página como aplicación** (Edge: **… → Aplicaciones → Instalar este sitio como aplicación**).",
      "ServiceHeroLink aparece en tu Dock y Launchpad y se abre en su propia ventana.",
    ],
    "firefox-desktop": [
      "Firefox no puede instalar sitios web como aplicaciones en una computadora.",
      "Abre esta página en **Microsoft Edge** o **Google Chrome** (o **Safari** en una Mac) y vuelve a hacer clic en **Instalar app**.",
    ],
  },
};

const TABS: { id: Device; en: string; es: string }[] = [
  { id: "ios", en: "iPhone / iPad", es: "iPhone / iPad" },
  { id: "android", en: "Android", es: "Android" },
  { id: "windows", en: "Windows", es: "Windows" },
  { id: "mac", en: "Mac", es: "Mac" },
];

const bold = (s: string) => s.split("**").map((part, i) => (i % 2 ? <strong key={i} className="font-semibold text-slate-900">{part}</strong> : <Fragment key={i}>{part}</Fragment>));

export function InstallButton({ className, label = "Install app" }: { className?: string; label?: string }) {
  const { lang } = useT();
  const [canPrompt, setCanPrompt] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [env, setEnv] = useState<{ device: Device; browser: Browser }>({ device: "windows", browser: "other" });
  const [tab, setTab] = useState<Device>("windows");
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
    setInstalled(isStandalone());
    setCanPrompt(!!window.__installPrompt);
    const d = detect();
    setEnv(d);
    setTab(d.device);
    const onReady = () => setCanPrompt(!!window.__installPrompt);
    const onInstalled = () => { setInstalled(true); setCanPrompt(false); setShowHelp(false); };
    window.addEventListener("installpromptready", onReady);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("installpromptready", onReady);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  useEffect(() => {
    if (!showHelp) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setShowHelp(false); };
    document.addEventListener("keydown", onKey);
    panelRef.current?.focus();
    return () => document.removeEventListener("keydown", onKey);
  }, [showHelp]);

  // Nothing to offer when already running as the installed app (or before we know)
  if (!mounted || isStandalone()) return null;

  const install = async () => {
    const prompt = window.__installPrompt;
    // Chrome, Edge and Samsung Internet can install in one click; everyone else gets steps for their device
    if (!prompt) { setTab(env.device); setShowHelp((s) => !s); return; }
    window.__installPrompt = null; // each prompt can only be shown once
    setCanPrompt(false);
    try {
      await prompt.prompt();
      const { outcome } = await prompt.userChoice;
      if (outcome === "accepted") setInstalled(true);
    } catch {
      setShowHelp(true); // the browser refused to show its prompt, so fall back to the steps
    }
  };

  if (installed) {
    return (
      <span className={cn("inline-flex items-center gap-2", className)}>
        <Check className="h-4 w-4" aria-hidden="true" />
        Installed
      </span>
    );
  }

  const desktopFirefox = env.browser === "firefox" && (env.device === "windows" || env.device === "mac") && tab === env.device;
  const steps = STEPS[lang][desktopFirefox ? "firefox-desktop" : tab];
  const es = lang === "es";

  return (
    <>
      <button type="button" onClick={install} aria-expanded={canPrompt ? undefined : showHelp} className={cn("inline-flex items-center gap-2", className)}>
        <Download className="h-4 w-4" aria-hidden="true" />
        {label}
      </button>
      {showHelp && createPortal(
        // Rendered on <body> so the navbar's blur can't trap it. Bottom sheet on phones, centered card on bigger screens.
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-900/40 sm:items-center sm:p-4" onClick={(e) => { if (e.target === e.currentTarget) setShowHelp(false); }}>
          <div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            tabIndex={-1}
            aria-label={es ? "Cómo instalar" : "How to install"}
            data-no-translate
            className="pop-in outline-none max-h-[85dvh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-left text-sm font-normal text-slate-700 shadow-xl sm:max-w-md sm:rounded-2xl sm:pb-5"
          >
            <div className="flex items-center justify-between">
              <p className="font-semibold text-slate-900">{es ? "Instala ServiceHeroLink" : "Install ServiceHeroLink"}</p>
              <button type="button" onClick={() => setShowHelp(false)} aria-label={es ? "Cerrar" : "Close"} className="-mr-1 rounded-lg p-1 text-slate-500 hover:bg-slate-100">
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div role="tablist" aria-label={es ? "Dispositivo" : "Device"} className="mt-3 grid grid-cols-4 gap-1 rounded-lg bg-slate-100 p-1">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.id}
                  onClick={() => setTab(t.id)}
                  className={cn("rounded-md px-1 py-1.5 text-xs font-medium leading-tight", tab === t.id ? "bg-white text-brand-700 shadow-sm" : "text-slate-600 hover:text-slate-900")}
                >
                  {t[lang]}
                </button>
              ))}
            </div>
            {tab === env.device && (
              <p className="mt-3 text-xs text-slate-500">{es ? "Detectamos tu dispositivo." : "We picked your device."}</p>
            )}
            <ol className="mt-2 list-decimal space-y-2 pl-5">
              {steps.map((s, i) => <li key={i}>{bold(s)}</li>)}
            </ol>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
