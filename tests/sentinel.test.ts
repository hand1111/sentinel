import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { PublicKey, Keypair, SystemProgram } from "@solana/web3.js";
import { expect } from "chai";
import BN from "bn.js";

const SENTINEL_SEED = Buffer.from("sentinel");
const RATE_SEED = Buffer.from("rate");

describe("sentinel", () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  const program = anchor.workspace.Sentinel as Program;
  const authority = provider.wallet as anchor.Wallet;
  const protectedProgram = Keypair.generate().publicKey;

  let configPda: PublicKey;
  let configBump: number;

  before(() => {
    [configPda, configBump] = PublicKey.findProgramAddressSync(
      [SENTINEL_SEED, protectedProgram.toBuffer()],
      program.programId
    );
  });

  it("initializes a sentinel config with default params", async () => {
    const tx = await program.methods
      .initialize(protectedProgram, null, null)
      .accounts({
        authority: authority.publicKey,
        config: configPda,
        systemProgram: SystemProgram.programId,
      })
      .rpc();

    const config = await program.account.sentinelConfig.fetch(configPda);
    expect(config.authority.toString()).to.equal(
      authority.publicKey.toString()
    );
    expect(config.protectedProgram.toString()).to.equal(
      protectedProgram.toString()
    );
    expect(config.status).to.equal(0); // STATUS_ACTIVE
    expect(config.rateLimit.windowSeconds).to.equal(600);
    expect(config.rateLimit.maxPctPerWalletBps).to.equal(200);
    expect(config.rateLimit.maxPctPerTxBps).to.equal(1000);
    expect(config.breaker.tvlDropBps).to.equal(1500);
    expect(config.tripCount).to.equal(0);
  });

  it("initializes with custom params", async () => {
    const customProgram = Keypair.generate().publicKey;
    const [customPda] = PublicKey.findProgramAddressSync(
      [SENTINEL_SEED, customProgram.toBuffer()],
      program.programId
    );

    const rateLimit = {
      windowSeconds: 300,
      maxPctPerWalletBps: 500,
      maxPctPerTxBps: 2000,
    };

    const breaker = {
      tvlDropBps: 1000,
      tvlWindowSeconds: 300,
      priceDeviationBps: 1500,
      concurrentLargeWithdrawals: 5,
    };

    await program.methods
      .initialize(customProgram, rateLimit, breaker)
      .accounts({
        authority: authority.publicKey,
        config: customPda,
        systemProgram: SystemProgram.programId,
      })
      .rpc();

    const config = await program.account.sentinelConfig.fetch(customPda);
    expect(config.rateLimit.windowSeconds).to.equal(300);
    expect(config.rateLimit.maxPctPerWalletBps).to.equal(500);
    expect(config.breaker.tvlDropBps).to.equal(1000);
    expect(config.breaker.concurrentLargeWithdrawals).to.equal(5);
  });

  it("updates config rate limit params", async () => {
    const newRateLimit = {
      windowSeconds: 1200,
      maxPctPerWalletBps: 100,
      maxPctPerTxBps: 500,
    };

    await program.methods
      .updateConfig(newRateLimit, null)
      .accounts({
        authority: authority.publicKey,
        config: configPda,
      })
      .rpc();

    const config = await program.account.sentinelConfig.fetch(configPda);
    expect(config.rateLimit.windowSeconds).to.equal(1200);
    expect(config.rateLimit.maxPctPerWalletBps).to.equal(100);
    // Breaker params remain unchanged
    expect(config.breaker.tvlDropBps).to.equal(1500);
  });

  it("rejects updateConfig from non-authority", async () => {
    const imposter = Keypair.generate();

    try {
      await program.methods
        .updateConfig(null, null)
        .accounts({
          authority: imposter.publicKey,
          config: configPda,
        })
        .signers([imposter])
        .rpc();
      expect.fail("Should have thrown Unauthorized");
    } catch (err: any) {
      expect(err.toString()).to.contain("Unauthorized");
    }
  });

  it("pushes a TVL snapshot", async () => {
    const tvl = new BN(50_000_000_000); // 50 SOL

    await program.methods
      .updateSnapshot(tvl)
      .accounts({
        cranker: authority.publicKey,
        config: configPda,
      })
      .rpc();

    const config = await program.account.sentinelConfig.fetch(configPda);
    expect(config.totalProtectedValue.toNumber()).to.equal(
      tvl.toNumber()
    );
    expect(config.snapshotHead).to.equal(1);
  });

  it("checks rate limit within bounds", async () => {
    // Reset rate limit to allow 10% per tx, 2% per wallet
    await program.methods
      .updateConfig(
        {
          windowSeconds: 600,
          maxPctPerWalletBps: 200,
          maxPctPerTxBps: 1000,
        },
        null
      )
      .accounts({
        authority: authority.publicKey,
        config: configPda,
      })
      .rpc();

    const tvl = new BN(50_000_000_000);
    const amount = new BN(500_000_000); // 0.5 SOL = 1% of 50 SOL, under 10% tx cap

    const [userRatePda] = PublicKey.findProgramAddressSync(
      [RATE_SEED, configPda.toBuffer(), authority.publicKey.toBuffer()],
      program.programId
    );

    await program.methods
      .checkRate(amount, tvl)
      .accounts({
        payer: authority.publicKey,
        config: configPda,
        userRate: userRatePda,
        systemProgram: SystemProgram.programId,
      })
      .rpc();

    const userRate = await program.account.userRateState.fetch(userRatePda);
    expect(userRate.withdrawnInWindow.toNumber()).to.equal(
      amount.toNumber()
    );
  });

  it("rejects rate check when tx exceeds per-tx cap", async () => {
    const tvl = new BN(50_000_000_000);
    const amount = new BN(10_000_000_000); // 10 SOL = 20% of 50 SOL, over 10% cap

    const [userRatePda] = PublicKey.findProgramAddressSync(
      [RATE_SEED, configPda.toBuffer(), authority.publicKey.toBuffer()],
      program.programId
    );

    try {
      await program.methods
        .checkRate(amount, tvl)
        .accounts({
          payer: authority.publicKey,
          config: configPda,
          userRate: userRatePda,
          systemProgram: SystemProgram.programId,
        })
        .rpc();
      expect.fail("Should have thrown TxTooLarge");
    } catch (err: any) {
      expect(err.toString()).to.contain("TxTooLarge");
    }
  });

  it("checks breaker with stable TVL", async () => {
    const tvl = new BN(50_000_000_000);

    await program.methods
      .checkBreaker(tvl)
      .accounts({
        config: configPda,
      })
      .rpc();

    const config = await program.account.sentinelConfig.fetch(configPda);
    expect(config.status).to.equal(0); // Still active
    expect(config.totalProtectedValue.toNumber()).to.equal(
      tvl.toNumber()
    );
  });

  it("trips the breaker via permissionless trip", async () => {
    const watcher = Keypair.generate();

    // Airdrop to watcher for tx fees
    const airdropSig = await provider.connection.requestAirdrop(
      watcher.publicKey,
      1_000_000_000
    );
    await provider.connection.confirmTransaction(airdropSig);

    // Trip with a low TVL value (bootstrap case, no snapshot validation needed initially)
    const lowTvl = new BN(1_000_000_000); // 1 SOL vs 50 SOL snapshot

    await program.methods
      .trip(lowTvl, "Anomalous TVL drop detected by watcher")
      .accounts({
        watcher: watcher.publicKey,
        config: configPda,
      })
      .signers([watcher])
      .rpc();

    const config = await program.account.sentinelConfig.fetch(configPda);
    expect(config.status).to.equal(1); // STATUS_TRIPPED
    expect(config.tripCount).to.equal(1);
  });

  it("rejects operations while tripped", async () => {
    const tvl = new BN(50_000_000_000);

    try {
      await program.methods
        .checkBreaker(tvl)
        .accounts({
          config: configPda,
        })
        .rpc();
      expect.fail("Should have thrown CircuitTripped");
    } catch (err: any) {
      expect(err.toString()).to.contain("CircuitTripped");
    }
  });

  it("resumes the breaker as authority", async () => {
    await program.methods
      .resume()
      .accounts({
        authority: authority.publicKey,
        config: configPda,
      })
      .rpc();

    const config = await program.account.sentinelConfig.fetch(configPda);
    expect(config.status).to.equal(0); // STATUS_ACTIVE
    // Snapshots reset after resume
    expect(config.snapshotHead).to.equal(0);
  });

  it("rejects resume from non-authority", async () => {
    // First trip again so we can test resume rejection
    const watcher = Keypair.generate();
    const airdropSig = await provider.connection.requestAirdrop(
      watcher.publicKey,
      1_000_000_000
    );
    await provider.connection.confirmTransaction(airdropSig);

    await program.methods
      .trip(new BN(0), "Test trip for resume rejection")
      .accounts({
        watcher: watcher.publicKey,
        config: configPda,
      })
      .signers([watcher])
      .rpc();

    const imposter = Keypair.generate();
    try {
      await program.methods
        .resume()
        .accounts({
          authority: imposter.publicKey,
          config: configPda,
        })
        .signers([imposter])
        .rpc();
      expect.fail("Should have thrown Unauthorized");
    } catch (err: any) {
      expect(err.toString()).to.contain("Unauthorized");
    }

    // Clean up: resume with real authority
    await program.methods
      .resume()
      .accounts({
        authority: authority.publicKey,
        config: configPda,
      })
      .rpc();
  });
});
