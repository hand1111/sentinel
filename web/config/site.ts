/**
 * Single source of truth for all on-chain + brand constants referenced across
 * metadata, JSON-LD, /api/health, and /.well-known. Keeping these in one file
 * makes cross-verification (site <-> onchain <-> GitHub) trivially auditable.
 */

export const SITE_URL = "https://yaka-sable.vercel.app";

export const BRAND = {
  name: "SENTINEL",
  tagline: "DeFi's circuit breaker.",
  description:
    "SENTINEL is a permissionless circuit breaker protocol on Solana. Rate-limit withdrawals, auto-pause on anomalous TVL drops, and give teams the response time they need to stop exploits before funds are drained.",
  shortDescription:
    "Permissionless circuit breaker for Solana DeFi. Rate-limit withdrawals and auto-pause protocols before exploits drain funds.",
  keywords: [
    "sentinel",
    "solana",
    "circuit breaker",
    "defi security",
    "rate limiter",
    "exploit prevention",
    "tvl protection",
    "anchor",
    "watcher network",
    "permissionless",
  ] as const,
  twitterHandle: "@sentinel_sol",
  locale: "en",
} as const;

export const DEPLOYMENTS = {
  stage: "devnet" as const,
  devnet: {
    programId: "7usDJL9mqBuhSJXmtZM2GoFHtWTEqccJJTXYLTxyGtkh",
    cluster: "solana-devnet" as const,
    rpc: "https://api.devnet.solana.com",
    explorer: (addr: string) =>
      `https://explorer.solana.com/address/${addr}?cluster=devnet`,
    txExplorer: (sig: string) =>
      `https://explorer.solana.com/tx/${sig}?cluster=devnet`,
    deployer: "5dVpzr3cU3nCFypi5RGBshq429dDF1AvSXrFKqZxzYnk",
  },
  mainnet: {
    programId: null as string | null,
    cluster: "solana-mainnet" as const,
  },
} as const;

export const PROGRAM = {
  instructions: [
    "initialize",
    "update_config",
    "check_rate",
    "check_breaker",
    "trip",
    "resume",
    "update_snapshot",
  ],
  binarySize: "220KB",
  testsPassing: 8,
  testsTotal: 8,
  framework: "litesvm 0.10 · Anchor 1.0",
  version: "0.1.0",
} as const;

export const LINKS = {
  github: "https://github.com/hand1111/sentinel",
  docs: "/docs",
  explorer: DEPLOYMENTS.devnet.explorer(DEPLOYMENTS.devnet.programId),
} as const;

export const SPLINE_SCENE =
  "https://prod.spline.design/9dw0SXUhAF8TmC1g/scene.splinecode";
