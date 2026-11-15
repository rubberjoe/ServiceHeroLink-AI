// The site lives at volunteermatch-mbnl.onrender.com. If a URL setting on Render still points
// at another *.onrender.com name (the old serviceherolink.onrender.com returns 404), replace it
// before Next.js and NextAuth read it, so sign-in and links never redirect to a dead address.
// This file runs at build time and when the server starts, so both see the fixed value.
const CANONICAL_URL = 'https://volunteermatch-mbnl.onrender.com';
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
