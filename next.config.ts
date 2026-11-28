import type { NextConfig } from 'next';

/**
 * Static export: every route is pre-rendered HTML, deployable to any CDN.
 * The live app (editor, sign-in, payments, RSVP API) stays on its existing
 * origin — see src/lib/site.ts.
 */
const nextConfig: NextConfig = {
  output: 'export',
  trailingSlash: true,
  reactStrictMode: true,
  poweredByHeader: false,
  images: { unoptimized: true }, // responsive variants are pre-built by scripts/build-media.mjs
  compiler: { removeConsole: { exclude: ['error', 'warn'] } },
};

export default nextConfig;
