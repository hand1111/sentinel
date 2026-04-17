import { PublicKey } from "@solana/web3.js";
import { PROGRAM_ID, SENTINEL_SEED, RATE_SEED } from "./constants";

/**
 * Derive the SentinelConfig PDA for a given protected program.
 * Seeds: ["sentinel", protected_program.toBytes()]
 */
export function findConfigPda(
  protectedProgram: PublicKey,
  programId: PublicKey = PROGRAM_ID
): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [SENTINEL_SEED, protectedProgram.toBuffer()],
    programId
  );
}

/**
 * Derive the UserRateState PDA for a given config and wallet.
 * Seeds: ["rate", config.toBytes(), wallet.toBytes()]
 */
export function findRatePda(
  config: PublicKey,
  wallet: PublicKey,
  programId: PublicKey = PROGRAM_ID
): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [RATE_SEED, config.toBuffer(), wallet.toBuffer()],
    programId
  );
}

/**
 * Convert basis points (0-10000) to a percentage (0-100).
 */
export function bpsToPercent(bps: number): number {
  return bps / 100;
}

/**
 * Convert a percentage (0-100) to basis points (0-10000).
 */
export function percentToBps(pct: number): number {
  if (pct < 0 || pct > 100) {
    throw new Error(`Percentage must be between 0 and 100, got ${pct}`);
  }
  return Math.round(pct * 100);
}
