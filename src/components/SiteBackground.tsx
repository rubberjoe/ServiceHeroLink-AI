import { HeroSlideshow } from "@/components/HeroSlideshow";

/** Fixed, blurred volunteer-photo backdrop shown behind every page. */
export function SiteBackground() {
  return (
    <div data-site-bg aria-hidden="true" className="fixed inset-0 -z-10 print:hidden">
      <HeroSlideshow />
      <div className="absolute inset-0 bg-white/80" />
    </div>
  );
}
