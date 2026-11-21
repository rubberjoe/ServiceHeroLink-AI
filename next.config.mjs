// The site's own address: Render sets RENDER_EXTERNAL_URL for each service, so a copy of the
// site on another Render service (with settings cloned from this one) uses its own address.
// If a URL setting points at a different *.onrender.com name (e.g. the old, dead
// serviceherolink.onrender.com, or the service it was cloned from), replace it before Next.js
// and NextAuth read it, so sign-in and links never redirect somewhere else.
// This file runs at build time and when the server starts, so both see the fixed value.
const CANONICAL_URL = process.env.RENDER_EXTERNAL_URL || 'https://volunteermatch-mbnl.onrender.com';
for (const key of ['NEXTAUTH_URL', 'NEXT_PUBLIC_APP_URL', 'APP_URL']) {
  const value = process.env[key]?.trim();
  if (!value) continue;
  let host = '';
  try {
    host = new URL(value).hostname;
  } catch {}
  if (!host || (host.endsWith('.onrender.com') && host !== new URL(CANONICAL_URL).hostname)) {
    process.env[key] = CANONICAL_URL;
  }
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
  },
  // Pages that were merged into others. Old links (bookmarks, emails, saved notifications)
  // still land in the right place. The query string is passed through (e.g. ?skill=Tutoring).
  async redirects() {
    return [
      ['/hours', '/service'],
      ['/applications', '/service/applications'],
      ['/my-shifts', '/service/shifts'],
      ['/certificate', '/service/certificate'],
      ['/map', '/opportunities?view=map'],
      ['/recap', '/growth#year'],
      ['/leaderboard', '/dashboard'],
      ['/about', '/how-our-ai-works'],
      ['/help', '/how-our-ai-works#help'],
      ['/org-dashboard/applicants', '/org-dashboard/applications'],
      ['/org-dashboard/checkin', '/org-dashboard/schedule/checkin'],
      ['/org-dashboard/dayof', '/org-dashboard/schedule/dayof'],
      ['/org-dashboard/repeat-shifts', '/org-dashboard/schedule/repeat'],
      ['/org-dashboard/thanks', '/org-dashboard/schedule/thanks'],
    ].map(([source, destination]) => ({ source, destination, permanent: false }));
  },
  experimental: {
    // The embedding model (feature 4) runs native code; load it from node_modules at runtime
    // instead of bundling it.
    serverComponentsExternalPackages: ['@huggingface/transformers', 'onnxruntime-node', 'sharp'],
  },
};

export default nextConfig;
