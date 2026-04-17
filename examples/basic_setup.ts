/**
 * Basic SENTINEL setup example.
 *
 * Demonstrates initializing a SentinelConfig for a protected program,
 * pushing an initial TVL snapshot, and checking rate limits.
 */

import { Connection, Keypair, PublicKey, LAMPORTS_PER_SOL } from "@solana/web3.js";
import BN from "bn.js";

// In a real project, import from @sentinel-protocol/sdk
import {
  SentinelClient,
  findConfigPda,
  findUserRatePda,
  DEFAULT_RATE_LIMIT,
  DEFAULT_BREAKER,
  STATUS_LABELS,
  lamportsToSol,
} from "../sdk/src";

async function main() {
  // Connect to devnet
  const connection = new Connection("https://api.devnet.solana.com", "confirmed");

  // Load authority keypair (replace with your own in production)
  const authority = Keypair.generate();

  // Airdrop SOL for transaction fees (devnet only)
  const airdropSig = await connection.requestAirdrop(
    authority.publicKey,
    2 * LAMPORTS_PER_SOL
  );
  await connection.confirmTransaction(airdropSig);

  // Create the SENTINEL client
  const client = new SentinelClient({ connection });

  // The program you want to protect
  const protectedProgram = new PublicKey(
    "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
  );

  console.log("Initializing SENTINEL config...");
  console.log("  Protected program:", protectedProgram.toBase58());
  console.log("  Authority:", authority.publicKey.toBase58());

  // Initialize with custom parameters
  const initResult = await client.initialize(
    {
      protectedProgram,
      rateLimit: {
        windowSeconds: 600,       // 10-minute rolling window
        maxPctPerWalletBps: 200,  // 2% of TVL per wallet per window
        maxPctPerTxBps: 1000,     // 10% of TVL max per single transaction
      },
      breaker: {
        tvlDropBps: 1500,                 // 15% TVL drop triggers breaker
        tvlWindowSeconds: 600,            // 10-minute observation window
        priceDeviationBps: 2000,          // 20% price deviation threshold
        concurrentLargeWithdrawals: 3,    // alert after 3 concurrent large withdrawals
      },
    },
    authority
  );

  console.log("  Signature:", initResult.signature);

  // Fetch the config to verify
  const config = await client.fetchConfig(protectedProgram);
  if (!config) {
    console.error("Failed to fetch config");
    return;
  }

  console.log("\nConfig state:");
  console.log("  Status:", STATUS_LABELS[config.status]);
  console.log("  Rate limit window:", config.rateLimit.windowSeconds, "seconds");
  console.log("  Max per wallet:", config.rateLimit.maxPctPerWalletBps, "bps");
  console.log("  Max per tx:", config.rateLimit.maxPctPerTxBps, "bps");
  console.log("  TVL drop threshold:", config.breaker.tvlDropBps, "bps");

  // Push an initial TVL snapshot
  const currentTvl = new BN(100 * LAMPORTS_PER_SOL); // 100 SOL
  console.log("\nPushing TVL snapshot:", lamportsToSol(currentTvl), "SOL");

  const snapResult = await client.updateSnapshot(
    { currentTvl },
    protectedProgram,
    authority
  );
  console.log("  Signature:", snapResult.signature);

  // Check rate limit for a withdrawal
  const withdrawAmount = new BN(1 * LAMPORTS_PER_SOL); // 1 SOL = 1% of 100 SOL TVL
  console.log("\nChecking rate limit for", lamportsToSol(withdrawAmount), "SOL withdrawal...");

  const rateResult = await client.checkRate(
    { amount: withdrawAmount, currentTvl },
    protectedProgram,
    authority
  );
  console.log("  Passed! Signature:", rateResult.signature);

  // Check the user rate state
  const userRate = await client.fetchUserRate(
    protectedProgram,
    authority.publicKey
  );
  if (userRate) {
    console.log(
      "  Withdrawn in window:",
      lamportsToSol(userRate.withdrawnInWindow),
      "SOL"
    );
  }

  // Derive and display PDA addresses
  const [configAddr] = findConfigPda(protectedProgram);
  const [userRateAddr] = findUserRatePda(configAddr, authority.publicKey);
  console.log("\nPDA addresses:");
  console.log("  Config:", configAddr.toBase58());
  console.log("  User rate:", userRateAddr.toBase58());
}

main().catch(console.error);
