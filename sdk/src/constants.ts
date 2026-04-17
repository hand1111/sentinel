import { PublicKey } from "@solana/web3.js";

/** SENTINEL program ID deployed on devnet and mainnet. */
export const PROGRAM_ID = new PublicKey(
  "7usDJL9mqBuhSJXmtZM2GoFHtWTEqccJJTXYLTxyGtkh"
);

/** PDA seed for SentinelConfig accounts. */
export const SENTINEL_SEED = Buffer.from("sentinel");

/** PDA seed for UserRateState accounts. */
export const RATE_SEED = Buffer.from("rate");

/** Basis point scale denominator (10,000 = 100%). */
export const BPS_SCALE = 10_000;

/** Maximum number of TVL snapshots in the ring buffer. */
export const MAX_TVL_SNAPSHOTS = 16;

/** Status codes for SentinelConfig.status field. */
export const STATUS_ACTIVE = 0;
export const STATUS_TRIPPED = 1;
export const STATUS_COOLDOWN = 2;

/** Default rate limiting parameters matching the Rust program defaults. */
export const DEFAULT_WINDOW_SECONDS = 600;
export const DEFAULT_MAX_PCT_PER_WALLET_BPS = 200;
export const DEFAULT_MAX_PCT_PER_TX_BPS = 1000;

/** Default breaker parameters matching the Rust program defaults. */
export const DEFAULT_TVL_DROP_BPS = 1500;
export const DEFAULT_PRICE_DEVIATION_BPS = 2000;
export const DEFAULT_CONCURRENT_LARGE = 3;

/** Default rate limit params object for convenience. */
export const DEFAULT_RATE_LIMIT = {
  windowSeconds: DEFAULT_WINDOW_SECONDS,
  maxPctPerWalletBps: DEFAULT_MAX_PCT_PER_WALLET_BPS,
  maxPctPerTxBps: DEFAULT_MAX_PCT_PER_TX_BPS,
} as const;

/** Default breaker params object for convenience. */
export const DEFAULT_BREAKER = {
  tvlDropBps: DEFAULT_TVL_DROP_BPS,
  tvlWindowSeconds: DEFAULT_WINDOW_SECONDS,
  priceDeviationBps: DEFAULT_PRICE_DEVIATION_BPS,
  concurrentLargeWithdrawals: DEFAULT_CONCURRENT_LARGE,
} as const;

/** Anchor discriminator size in bytes. */
export const ANCHOR_DISCRIMINATOR_SIZE = 8;

/** SentinelConfig account size in bytes (matches Rust SentinelConfig::SIZE). */
export const SENTINEL_CONFIG_SIZE =
  ANCHOR_DISCRIMINATOR_SIZE +
  32 + // authority
  32 + // protected_program
  1 + // status
  (4 + 2 + 2) + // rate_limit (RateLimitParams)
  (2 + 4 + 2 + 1) + // breaker (BreakerParams)
  MAX_TVL_SNAPSHOTS * 24 + // tvl_snapshots ring buffer
  1 + // snapshot_head
  4 + // trip_count
  8 + // last_trip_slot
  8 + // total_protected_value
  1; // bump

/** UserRateState account size in bytes (matches Rust UserRateState::SIZE). */
export const USER_RATE_STATE_SIZE =
  ANCHOR_DISCRIMINATOR_SIZE +
  32 + // wallet
  32 + // sentinel_config
  8 + // window_start
  8 + // withdrawn_in_window
  1; // bump
