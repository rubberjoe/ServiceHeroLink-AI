import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "@/components/Providers";
import { SiteBackground } from "@/components/SiteBackground";
import { MonthlySummary } from "@/components/MonthlySummary";
import { MobileTabBar } from "@/components/MobileTabBar";
import { LangProvider } from "@/lib/i18n";
import { AccessibilityMenu } from "@/components/AccessibilityMenu";
import { getAppUrl } from "@/lib/app-url";

const appUrl = getAppUrl();

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "ServiceHeroLink — Find Volunteer Opportunities That Fit You",
    template: "%s — ServiceHeroLink",
  },
  description:
    "Connect with volunteer opportunities that match your interests, skills, schedule, and location. Real match scores explained.",
  icons: {
    icon: "/favicon.svg",
  },
  // Lets iPhone/iPad "Add to Home Screen" open the site full-screen like an app
  appleWebApp: {
    capable: true,
    title: "ServiceHeroLink",
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#15803d",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Spanish readers: hide the page until it has been translated, so English doesn't flash first */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(localStorage.getItem("vm_lang")==="es"){var d=document.documentElement;d.classList.add("i18n-pending");setTimeout(function(){d.classList.remove("i18n-pending")},2500)}}catch(e){}`,
          }}
        />
        {/* Register the service worker and catch Chrome/Edge's install prompt before React hydrates */}
        <script
          dangerouslySetInnerHTML={{
            __html: `window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.__installPrompt=e;window.dispatchEvent(new Event("installpromptready"))});if("serviceWorker"in navigator){window.addEventListener("load",function(){navigator.serviceWorker.register("/sw.js").catch(function(){})})}`,
          }}
        />
      </head>
      <body className="min-h-screen antialiased">
        <SiteBackground />
        <Providers>
          <LangProvider>
          {children}
          <MonthlySummary />
          <MobileTabBar />
          <AccessibilityMenu />
          </LangProvider>
        </Providers>
        <footer className="py-6 pb-24 text-center text-xs text-slate-500 md:pb-6 print:hidden">
          <a href="/how-our-ai-works#help" className="underline">Help</a> · <a href="/privacy" className="underline">Privacy</a> · Not affiliated with VolunteerMatch.org
        </footer>
      </body>
    </html>
  );
}
