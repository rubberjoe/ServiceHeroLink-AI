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
  experimental: {
    // The embedding model (feature 4) runs native code; load it from node_modules at runtime
    // instead of bundling it.
    serverComponentsExternalPackages: ['@huggingface/transformers', 'onnxruntime-node', 'sharp'],
  },
};

export default nextConfig;
