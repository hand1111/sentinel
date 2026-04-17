import { PublicKey } from "@solana/web3.js";
import { BN } from "@coral-xyz/anchor";

/** A single TVL snapshot stored in the on-chain ring buffer. */
export interface TvlSnapshot {
  /** Slot at which the snapshot was recorded. */
  slot: BN;
  /** Unix timestamp when the snapshot was recorded. */
  unixTimestamp: BN;
  /** TVL in lamports at the time of the snapshot. */
  tvlLamports: BN;
}

/** Rate limiting parameters controlling per-wallet and per-tx withdrawal caps. */
export interface RateLimitParams {
  /** Duration of the sliding window in seconds. */
  windowSeconds: number;
  /** Maximum percentage of TVL a single wallet can withdraw per window (basis points). */
  maxPctPerWalletBps: number;
  /** Maximum percentage of TVL a single transaction can withdraw (basis points). */
  maxPctPerTxBps: number;
}

/** Circuit breaker parameters controlling automatic trip conditions. */
export interface BreakerParams {
  /** TVL drop threshold that triggers the breaker (basis points). */
  tvlDropBps: number;
  /** Time window for measuring TVL drops in seconds. */
  tvlWindowSeconds: number;
  /** Oracle price deviation threshold (basis points). */
  priceDeviationBps: number;
  /** Number of concurrent large withdrawals before alerting. */
  concurrentLargeWithdrawals: number;
}

/** On-chain SentinelConfig account data. */
export interface SentinelConfig {
  /** Authority that can update config and resume after trip. */
  authority: PublicKey;
  /** The program being protected by this sentinel config. */
  protectedProgram: PublicKey;
  /** Status code: 0=active, 1=tripped, 2=cooldown. */
  status: number;
  /** Rate limiting parameters. */
  rateLimit: RateLimitParams;
  /** Circuit breaker parameters. */
  breaker: BreakerParams;
  /** Ring buffer of TVL snapshots for breaker comparison. */
  tvlSnapshots: TvlSnapshot[];
  /** Current head index in the snapshot ring buffer. */
  snapshotHead: number;
  /** Total number of times the breaker has been tripped. */
  tripCount: number;
  /** Slot of the most recent trip event. */
  lastTripSlot: BN;
  /** Most recently recorded total protected value. */
  totalProtectedValue: BN;
  /** PDA bump seed. */
  bump: number;
}

/** On-chain UserRateState account data. */
export interface UserRateState {
  /** Wallet public key this rate state tracks. */
  wallet: PublicKey;
  /** The SentinelConfig account this state is associated with. */
  sentinelConfig: PublicKey;
  /** Unix timestamp when the current rate-limit window started. */
  windowStart: BN;
  /** Total amount withdrawn during the current window. */
  withdrawnInWindow: BN;
  /** PDA bump seed. */
  bump: number;
}
