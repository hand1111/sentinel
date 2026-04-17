/**
 * Protocol integration demo.
 *
 * Shows how a DeFi protocol would integrate SENTINEL to protect
 * its withdrawal flow with rate limits and circuit breaker checks.
 */

import { Connection, Keypair, PublicKey, LAMPORTS_PER_SOL } from "@solana/web3.js";
import BN from "bn.js";

import {
  SentinelClient,
  SentinelErrorCode,
  parseSentinelError,
  findConfigPda,
  maxPerTx,
  maxPerWallet,
  lamportsToSol,
} from "../sdk/src";

// Simulated protocol state
class MockProtocol {
  private tvl: BN;
  private sentinelClient: SentinelClient;
  private protectedProgram: PublicKey;
  private authority: Keypair;

  constructor(
    connection: Connection,
    protectedProgram: PublicKey,
    authority: Keypair,
    initialTvl: BN
  ) {
    this.sentinelClient = new SentinelClient({ connection });
    this.protectedProgram = protectedProgram;
    this.authority = authority;
    this.tvl = initialTvl;
  }

  async setupSentinel(): Promise<void> {
    console.log("Setting up SENTINEL protection...");

    await this.sentinelClient.initialize(
      {
        protectedProgram: this.protectedProgram,
        rateLimit: {
          windowSeconds: 600,
          maxPctPerWalletBps: 200,
          maxPctPerTxBps: 1000,
        },
        breaker: {
          tvlDropBps: 1500,
          tvlWindowSeconds: 600,
          priceDeviationBps: 2000,
          concurrentLargeWithdrawals: 3,
        },
      },
      this.authority
    );

    // Push initial TVL snapshot
    await this.sentinelClient.updateSnapshot(
      { currentTvl: this.tvl },
      this.protectedProgram,
      this.authority
    );

    console.log("SENTINEL protection active.");
    console.log("  TVL:", lamportsToSol(this.tvl), "SOL");

    const config = await this.sentinelClient.fetchConfig(this.protectedProgram);
    if (config) {
      console.log(
        "  Max per tx:",
        lamportsToSol(maxPerTx(this.tvl, config.rateLimit.maxPctPerTxBps)),
        "SOL"
      );
      console.log(
        "  Max per wallet/window:",
        lamportsToSol(maxPerWallet(this.tvl, config.rateLimit.maxPctPerWalletBps)),
        "SOL"
      );
    }
  }

  async processWithdrawal(user: Keypair, amount: BN): Promise<boolean> {
    console.log(
      `\nProcessing withdrawal: ${lamportsToSol(amount)} SOL for ${user.publicKey.toBase58().slice(0, 8)}...`
    );

    // Step 1: Check circuit breaker
    try {
      await this.sentinelClient.checkBreaker(
        { currentTvl: this.tvl },
        this.protectedProgram,
        user
      );
    } catch (err) {
      const parsed = parseSentinelError(err);
      if (parsed?.code === SentinelErrorCode.CircuitTripped) {
        console.log("  BLOCKED: Circuit breaker is tripped. All withdrawals paused.");
        return false;
      }
      throw err;
    }

    // Step 2: Check rate limit
    try {
      await this.sentinelClient.checkRate(
        { amount, currentTvl: this.tvl },
        this.protectedProgram,
        user
      );
    } catch (err) {
      const parsed = parseSentinelError(err);
      if (parsed?.code === SentinelErrorCode.RateLimited) {
        console.log("  BLOCKED: Per-wallet rate limit exceeded.");
        return false;
      }
      if (parsed?.code === SentinelErrorCode.TxTooLarge) {
        console.log("  BLOCKED: Single transaction exceeds maximum allowed.");
        return false;
      }
      throw err;
    }

    // Step 3: Execute the actual withdrawal (protocol-specific logic)
    this.tvl = this.tvl.sub(amount);
    console.log("  SUCCESS: Withdrawal processed.");
    console.log("  Remaining TVL:", lamportsToSol(this.tvl), "SOL");

    // Step 4: Push updated TVL snapshot
    await this.sentinelClient.updateSnapshot(
      { currentTvl: this.tvl },
      this.protectedProgram,
      this.authority
    );

    return true;
  }

  async emergencyTrip(reason: string): Promise<void> {
    console.log("\nTripping circuit breaker:", reason);
    await this.sentinelClient.trip(
      { currentTvl: this.tvl, reason },
      this.protectedProgram,
      this.authority
    );

    const config = await this.sentinelClient.fetchConfig(this.protectedProgram);
    console.log("  Status:", config?.status === 1 ? "TRIPPED" : "ACTIVE");
    console.log("  Trip count:", config?.tripCount);
  }

  async emergencyResume(): Promise<void> {
    console.log("\nResuming circuit breaker...");
    await this.sentinelClient.resume(this.protectedProgram, this.authority);

    const config = await this.sentinelClient.fetchConfig(this.protectedProgram);
    console.log("  Status:", config?.status === 0 ? "ACTIVE" : "TRIPPED");
  }
}

async function main() {
  const connection = new Connection("https://api.devnet.solana.com", "confirmed");
  const authority = Keypair.generate();
  const protectedProgram = Keypair.generate().publicKey;

  // Airdrop for fees
  const sig = await connection.requestAirdrop(
    authority.publicKey,
    5 * LAMPORTS_PER_SOL
  );
  await connection.confirmTransaction(sig);

  const initialTvl = new BN(1000 * LAMPORTS_PER_SOL); // 1000 SOL

  const protocol = new MockProtocol(
    connection,
    protectedProgram,
    authority,
    initialTvl
  );

  // Step 1: Setup SENTINEL
  await protocol.setupSentinel();

  // Step 2: Process a normal withdrawal (should succeed)
  const user = authority; // using authority as user for simplicity
  const normalAmount = new BN(5 * LAMPORTS_PER_SOL); // 0.5% of TVL
  await protocol.processWithdrawal(user, normalAmount);

  // Step 3: Simulate exploit detection
  await protocol.emergencyTrip("Anomalous withdrawal pattern detected");

  // Step 4: Attempt withdrawal while tripped (should fail)
  await protocol.processWithdrawal(user, normalAmount);

  // Step 5: Resume after investigation
  await protocol.emergencyResume();

  // Step 6: Normal operations continue
  await protocol.processWithdrawal(user, normalAmount);
}

main().catch(console.error);
