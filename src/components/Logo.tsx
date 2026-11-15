/**
 * ServiceHeroLink logo: a hero's shield (Hero) holding a heart (Service),
 * with a gold chain-link badge (Link). Plain SVG so it works in server and
 * client components; the same drawing lives in src/app/icon.svg and public/favicon.svg.
 */
export function LogoMark({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="shl-shield" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#22c55e" />
          <stop offset="1" stopColor="#15803d" />
        </linearGradient>
        <linearGradient id="shl-badge" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fbbf24" />
          <stop offset="1" stopColor="#f59e0b" />
        </linearGradient>
      </defs>
      {/* Shield */}
      <path d="M24 2.5 41.5 8.5V22c0 11.2-7.6 19.6-17.5 23.5C14.1 41.6 6.5 33.2 6.5 22V8.5Z" fill="url(#shl-shield)" />
      <path d="M24 6.2 38 11v11c0 9-5.9 15.9-14 19.4C15.9 37.9 10 31 10 22V11Z" fill="none" stroke="#fff" strokeOpacity=".25" strokeWidth="1.2" />
      {/* Heart */}
      <path
        transform="translate(11.5 9.5) scale(1.04)"
        d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"
        fill="#fff"
      />
      {/* Chain-link badge */}
      <circle cx="37" cy="37" r="9.5" fill="url(#shl-badge)" stroke="#fff" strokeWidth="2" />
      <g transform="translate(30.4 30.4) scale(0.55)" fill="none" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
        <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
      </g>
    </svg>
  );
}

/** Logo mark + "ServiceHeroLink" wordmark */
export function Logo({ className }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className ?? ""}`}>
      <LogoMark className="logo-mark h-9 w-9 shrink-0 drop-shadow-md" />
      <span data-no-translate className="whitespace-nowrap text-lg font-bold tracking-tight text-slate-900">
        Service<span className="text-brand-600">Hero</span><span className="text-amber-500">Link</span>
      </span>
    </span>
  );
}
