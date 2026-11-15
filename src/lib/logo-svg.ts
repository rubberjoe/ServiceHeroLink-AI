// Same drawing as src/app/icon.svg and src/components/Logo.tsx, as a string for generated images.
export const LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">
  <defs>
    <linearGradient id="s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#22c55e"/><stop offset="1" stop-color="#15803d"/></linearGradient>
    <linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbbf24"/><stop offset="1" stop-color="#f59e0b"/></linearGradient>
  </defs>
  <path d="M24 2.5 41.5 8.5V22c0 11.2-7.6 19.6-17.5 23.5C14.1 41.6 6.5 33.2 6.5 22V8.5Z" fill="url(#s)"/>
  <path d="M24 6.2 38 11v11c0 9-5.9 15.9-14 19.4C15.9 37.9 10 31 10 22V11Z" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="1.2"/>
  <path transform="translate(11.5 9.5) scale(1.04)" d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" fill="#fff"/>
  <circle cx="37" cy="37" r="9.5" fill="url(#b)" stroke="#fff" stroke-width="2"/>
  <g transform="translate(30.4 30.4) scale(0.55)" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
    <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
  </g>
</svg>
`;

export const LOGO_DATA_URI = "data:image/svg+xml;base64," + btoa(LOGO_SVG);
