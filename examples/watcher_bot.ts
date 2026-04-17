/**
 * SENTINEL watcher bot example.
 *
 * Monitors TVL changes for a protected program and automatically
 * pushes snapshots. Trips the breaker if anomalous drops are detected.
 */

import { Connection, Keypair, PublicKey, LAMPORTS_PER_SOL } from "@solana/web3.js";
import BN from "bn.js";

import {
  SentinelClient,
  tvlDropBps,
  wouldTrip,
  lamportsToSol,
  STATUS_LABELS,
} from "../sdk/src";

// Configuration
const RPC_URL = process.env.SENTINEL_RPC_URL ?? "https://api.devnet.solana.com";
const POLL_INTERVAL_MS = 30_000; // 30 seconds
const PROTECTED_PROGRAM = new PublicKey(
  process.env.SENTINEL_PROTECTED_PROGRAM ?? "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
);

async function getCurrentTvl(connection: Connection): Promise<BN> {
  // In production, this would query your protocol's actual TVL.
  // For example, summing token account balances in your program's vaults.
  const balance = await connection.getBalance(PROTECTED_PROGRAM);
  return new BN(balance);
}

async function runWatcher() {
  const connection = new Connection(RPC_URL, "confirmed");
  const client = new SentinelClient({ connection });

  // Load watcher keypair from environment or file
  const keypairJson = process.env.SENTINEL_KEYPAIR;
  let watcher: Keypair;
  if (keypairJson) {
    const bytes = JSON.parse(keypairJson);
    watcher = Keypair.fromSecretKey(Uint8Array.from(bytes));
  } else {
    watcher = Keypair.generate();
    console.log("Generated ephemeral watcher keypair:", watcher.publicKey.toBase58());
    console.log("Fund this address with SOL for transaction fees.");
  }

  console.log("SENTINEL Watcher Bot");
  console.log("  RPC:", RPC_URL);
  console.log("  Protected program:", PROTECTED_PROGRAM.toBase58());
  console.log("  Watcher:", watcher.publicKey.toBase58());
  console.log("  Poll interval:", POLL_INTERVAL_MS / 1000, "seconds");
  console.log("");

  let lastTvl: BN | null = null;

  const poll = async () => {
    try {
      // Fetch current config
      const config = await client.fetchConfig(PROTECTED_PROGRAM);
      if (!config) {
        console.log("[WARN] No SENTINEL config found for protected program");
        return;
      }

      const status = STATUS_LABELS[config.status] ?? "unknown";

      // Skip polling if already tripped
      if (config.status === 1) {
        console.log(`[INFO] Breaker is ${status}. Waiting for authority to resume.`);
        return;
      }

      // Get current TVL
      const currentTvl = await getCurrentTvl(connection);
      const tvlStr = lamportsToSol(currentTvl);

      // Push snapshot
      try {
        await client.updateSnapshot({ currentTvl }, PROTECTED_PROGRAM, watcher);
        console.log(`[SNAP] TVL snapshot pushed: ${tvlStr} SOL`);
      } catch (err: any) {
        console.log(`[WARN] Failed to push snapshot: ${err.message}`);
      }

      // Check for anomalous drop
      if (lastTvl !== null && !lastTvl.isZero()) {
        const drop = tvlDropBps(lastTvl, currentTvl);
        if (drop > 0) {
          console.log(`[ALERT] TVL dropped ${drop}bps since last check`);
        }

        if (wouldTrip(lastTvl, currentTvl, config.breaker.tvlDropBps)) {
          console.log(`[TRIP] TVL drop ${drop}bps exceeds threshold ${config.breaker.tvlDropBps}bps`);
          try {
            const tripResult = await client.trip(
              {
                currentTvl,
                reason: `Watcher detected ${drop}bps TVL drop in ${POLL_INTERVAL_MS / 1000}s`,
              },
              PROTECTED_PROGRAM,
              watcher
            );
            console.log(`[TRIP] Breaker tripped. Signature: ${tripResult.signature}`);
          } catch (err: any) {
            console.log(`[WARN] Trip failed: ${err.message}`);
          }
        }
      }

      lastTvl = currentTvl;
      console.log(
        `[OK] Status: ${status} | TVL: ${tvlStr} SOL | Trips: ${config.tripCount}`
      );
    } catch (err: any) {
      console.error(`[ERROR] ${err.message}`);
    }
  };

  // Initial poll
  await poll();

  // Continuous polling
  setInterval(poll, POLL_INTERVAL_MS);
}

runWatcher().catch(console.error);
