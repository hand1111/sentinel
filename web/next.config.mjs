/**
 * Security + performance headers tuned for:
 *   - Spline 3D (WASM fetch, blob workers, iframe embeds)
 *   - Solana RPC (devnet + mainnet, including WSS)
 *   - Google Fonts
 *   - Vercel live preview
 * CSP starts in enforcing mode — switch to Report-Only during incremental
 * debugging if needed, per docs.
 */

const csp = [
  "default-src 'self'",
  [
    "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
    "https://prod.spline.design",
    "https://unpkg.com",
    "https://vercel.live",
  ].join(" "),
  [
    "style-src 'self' 'unsafe-inline'",
    "https://fonts.googleapis.com",
  ].join(" "),
  [
    "font-src 'self' data:",
    "https://fonts.gstatic.com",
  ].join(" "),
  [
    "img-src 'self' data: blob:",
    "https://prod.spline.design",
    "https://fonts.gstatic.com",
  ].join(" "),
  "media-src 'self' data: blob:",
  [
    "connect-src 'self'",
    "https://prod.spline.design",
    "https://unpkg.com",
    "https://fonts.gstatic.com",
    "https://api.devnet.solana.com",
    "wss://api.devnet.solana.com",
    "https://api.mainnet-beta.solana.com",
    "wss://api.mainnet-beta.solana.com",
    "https://vercel.live",
    "wss://ws-us3.pusher.com",
  ].join(" "),
  [
    "frame-src",
    "https://my.spline.design",
    "https://prod.spline.design",
    "https://vercel.live",
  ].join(" "),
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "upgrade-insecure-requests",
].join("; ");

const isProd = process.env.NODE_ENV === "production";

const securityHeaders = [
  // HSTS only in production — caching HSTS for localhost breaks every other
  // local dev port forever until the user manually clears it in chrome://net-internals.
  ...(isProd
    ? [
        {
          key: "Strict-Transport-Security",
          value: "max-age=63072000; includeSubDomains; preload",
        },
      ]
    : []),
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), interest-cohort=()",
  },
  { key: "Content-Security-Policy", value: csp },
  { key: "X-DNS-Prefetch-Control", value: "on" },
];

import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  // StrictMode double-mounts in dev, which kills WebGL/Spline canvas context
  // and produces the "appears then disappears" flash. Re-enable before
  // production if desired; most 3D scenes ship with this off regardless.
  reactStrictMode: false,
  poweredByHeader: false,
  compress: true,
  turbopack: {
    root: __dirname,
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
      {
        source: "/api/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=60, s-maxage=300" },
        ],
      },
      {
        source: "/.well-known/:path*",
        headers: [
          { key: "Content-Type", value: "application/json; charset=utf-8" },
          { key: "Cache-Control", value: "public, max-age=3600" },
        ],
      },
    ];
  },
};

export default nextConfig;
