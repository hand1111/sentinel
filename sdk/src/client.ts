import {
  PublicKey,
  SystemProgram,
  TransactionInstruction,
  TransactionMessage,
  VersionedTransaction,
} from "@solana/web3.js";
import { AnchorProvider, BN } from "@coral-xyz/anchor";
import {
  PROGRAM_ID,
  SENTINEL_SEED,
  RATE_SEED,
  MAX_TVL_SNAPSHOTS,
  ANCHOR_DISCRIMINATOR_SIZE,
} from "./constants";
import { findConfigPda, findRatePda } from "./utils";
import {
  SentinelConfig,
  UserRateState,
  RateLimitParams,
  BreakerParams,
  TvlSnapshot,
} from "./types";

/** Anchor instruction discriminators (first 8 bytes of sha256("global:<name>")). */
const DISCRIMINATORS = {
  initialize: Buffer.from([175, 175, 109, 31, 13, 152, 155, 237]),
  updateConfig: Buffer.from([29, 158, 252, 191, 10, 83, 219, 99]),
  checkRate: Buffer.from([186, 133, 50, 210, 170, 145, 161, 247]),
  checkBreaker: Buffer.from([253, 69, 25, 4, 49, 188, 253, 243]),
  trip: Buffer.from([163, 14, 68, 246, 94, 75, 45, 56]),
  resume: Buffer.from([1, 166, 51, 170, 127, 32, 141, 206]),
  updateSnapshot: Buffer.from([108, 96, 148, 177, 134, 124, 174, 241]),
};

/**
 * SentinelClient provides a high-level TypeScript interface for interacting
 * with the SENTINEL circuit breaker program on Solana via an AnchorProvider.
 */
export class SentinelClient {
  public readonly provider: AnchorProvider;
  public readonly programId: PublicKey;

  constructor(provider: AnchorProvider, programId?: PublicKey) {
    this.provider = provider;
    this.programId = programId ?? PROGRAM_ID;
  }

  // ── Instructions ──────────────────────────────────────────────────────

  /**
   * Initialize a new SentinelConfig for a protected program.
   * The provider wallet becomes the config authority.
   */
  async initialize(
    protectedProgram: PublicKey,
    rateLimit?: RateLimitParams,
    breaker?: BreakerParams
  ): Promise<string> {
    const [configPda] = findConfigPda(protectedProgram, this.programId);

    const data = this.encodeInitialize(
      protectedProgram,
      rateLimit ?? null,
      breaker ?? null
    );

    const ix = new TransactionInstruction({
      keys: [
        {
          pubkey: this.provider.wallet.publicKey,
          isSigner: true,
          isWritable: true,
        },
        { pubkey: configPda, isSigner: false, isWritable: true },
        {
          pubkey: SystemProgram.programId,
          isSigner: false,
          isWritable: false,
        },
      ],
      programId: this.programId,
      data,
    });

    return this.sendTx([ix]);
  }

  /**
   * Update rate limit and/or breaker parameters on an existing config.
   * Only the config authority (provider wallet) can call this.
   */
  async updateConfig(
    protectedProgram: PublicKey,
    rateLimit?: RateLimitParams,
    breaker?: BreakerParams
  ): Promise<string> {
    const [configPda] = findConfigPda(protectedProgram, this.programId);

    const data = this.encodeUpdateConfig(
      rateLimit ?? null,
      breaker ?? null
    );

    const ix = new TransactionInstruction({
      keys: [
        {
          pubkey: this.provider.wallet.publicKey,
          isSigner: true,
          isWritable: false,
        },
        { pubkey: configPda, isSigner: false, isWritable: true },
      ],
      programId: this.programId,
      data,
    });

    return this.sendTx([ix]);
  }

  /**
   * Check whether a withdrawal amount passes the per-wallet and per-tx
   * rate limits. Creates or updates the UserRateState account.
   */
  async checkRate(
    protectedProgram: PublicKey,
    amount: BN,
    currentTvl: BN
  ): Promise<string> {
    const [configPda] = findConfigPda(protectedProgram, this.programId);
    const [userRatePda] = findRatePda(
      configPda,
      this.provider.wallet.publicKey,
      this.programId
    );

    const data = this.encodeCheckRate(amount, currentTvl);

    const ix = new TransactionInstruction({
      keys: [
        {
          pubkey: this.provider.wallet.publicKey,
          isSigner: true,
          isWritable: true,
        },
        { pubkey: configPda, isSigner: false, isWritable: false },
        { pubkey: userRatePda, isSigner: false, isWritable: true },
        {
          pubkey: SystemProgram.programId,
          isSigner: false,
          isWritable: false,
        },
      ],
      programId: this.programId,
      data,
    });

    return this.sendTx([ix]);
  }

  /**
   * Check the circuit breaker against current TVL.
   * Automatically trips if TVL drop exceeds the configured threshold.
   */
  async checkBreaker(
    protectedProgram: PublicKey,
    currentTvl: BN
  ): Promise<string> {
    const [configPda] = findConfigPda(protectedProgram, this.programId);

    const data = this.encodeCheckBreaker(currentTvl);

    const ix = new TransactionInstruction({
      keys: [
        { pubkey: configPda, isSigner: false, isWritable: true },
      ],
      programId: this.programId,
      data,
    });

    return this.sendTx([ix]);
  }

  /**
   * Permissionless trip -- any watcher can force trip the breaker
   * if they can demonstrate a TVL drop exceeding the threshold.
   */
  async trip(
    protectedProgram: PublicKey,
    currentTvl: BN,
    reason: string
  ): Promise<string> {
    const [configPda] = findConfigPda(protectedProgram, this.programId);

    const data = this.encodeTrip(currentTvl, reason);

    const ix = new TransactionInstruction({
      keys: [
        {
          pubkey: this.provider.wallet.publicKey,
          isSigner: true,
          isWritable: false,
        },
        { pubkey: configPda, isSigner: false, isWritable: true },
      ],
      programId: this.programId,
      data,
    });

    return this.sendTx([ix]);
  }

  /**
   * Resume a tripped breaker. Only the config authority can call this.
   */
  async resume(protectedProgram: PublicKey): Promise<string> {
    const [configPda] = findConfigPda(protectedProgram, this.programId);

    const data = Buffer.from(DISCRIMINATORS.resume);

    const ix = new TransactionInstruction({
      keys: [
        {
          pubkey: this.provider.wallet.publicKey,
          isSigner: true,
          isWritable: false,
        },
        { pubkey: configPda, isSigner: false, isWritable: true },
      ],
      programId: this.programId,
      data,
    });

    return this.sendTx([ix]);
  }

  /**
   * Push a TVL snapshot into the ring buffer.
   * Permissionless -- any cranker or watcher can call this.
   */
  async updateSnapshot(
    protectedProgram: PublicKey,
    currentTvl: BN
  ): Promise<string> {
    const [configPda] = findConfigPda(protectedProgram, this.programId);

    const data = this.encodeUpdateSnapshot(currentTvl);

    const ix = new TransactionInstruction({
      keys: [
        {
          pubkey: this.provider.wallet.publicKey,
          isSigner: true,
          isWritable: false,
        },
        { pubkey: configPda, isSigner: false, isWritable: true },
      ],
      programId: this.programId,
      data,
    });

    return this.sendTx([ix]);
  }

  // ── Account fetchers ──────────────────────────────────────────────────

  /**
   * Fetch and deserialize a SentinelConfig account.
   * Returns null if the account does not exist.
   */
  async fetchConfig(
    protectedProgram: PublicKey
  ): Promise<SentinelConfig | null> {
    const [configPda] = findConfigPda(protectedProgram, this.programId);
    const accountInfo =
      await this.provider.connection.getAccountInfo(configPda);
    if (!accountInfo) return null;
    return this.deserializeConfig(accountInfo.data);
  }

  /**
   * Fetch and deserialize a UserRateState account.
   * Returns null if the account does not exist.
   */
  async fetchUserRate(
    protectedProgram: PublicKey,
    wallet: PublicKey
  ): Promise<UserRateState | null> {
    const [configPda] = findConfigPda(protectedProgram, this.programId);
    const [userRatePda] = findRatePda(configPda, wallet, this.programId);
    const accountInfo =
      await this.provider.connection.getAccountInfo(userRatePda);
    if (!accountInfo) return null;
    return this.deserializeUserRate(accountInfo.data);
  }

  // ── Serialization helpers ─────────────────────────────────────────────

  private encodeInitialize(
    protectedProgram: PublicKey,
    rateLimit: RateLimitParams | null,
    breaker: BreakerParams | null
  ): Buffer {
    const parts: Buffer[] = [Buffer.from(DISCRIMINATORS.initialize)];
    parts.push(protectedProgram.toBuffer());
    parts.push(this.encodeOptionRateLimit(rateLimit));
    parts.push(this.encodeOptionBreaker(breaker));
    return Buffer.concat(parts);
  }

  private encodeUpdateConfig(
    rateLimit: RateLimitParams | null,
    breaker: BreakerParams | null
  ): Buffer {
    const parts: Buffer[] = [Buffer.from(DISCRIMINATORS.updateConfig)];
    parts.push(this.encodeOptionRateLimit(rateLimit));
    parts.push(this.encodeOptionBreaker(breaker));
    return Buffer.concat(parts);
  }

  private encodeCheckRate(amount: BN, currentTvl: BN): Buffer {
    const buf = Buffer.alloc(8 + 8 + 8);
    Buffer.from(DISCRIMINATORS.checkRate).copy(buf, 0);
    buf.writeBigUInt64LE(BigInt(amount.toString()), 8);
    buf.writeBigUInt64LE(BigInt(currentTvl.toString()), 16);
    return buf;
  }

  private encodeCheckBreaker(currentTvl: BN): Buffer {
    const buf = Buffer.alloc(8 + 8);
    Buffer.from(DISCRIMINATORS.checkBreaker).copy(buf, 0);
    buf.writeBigUInt64LE(BigInt(currentTvl.toString()), 8);
    return buf;
  }

  private encodeTrip(currentTvl: BN, reason: string): Buffer {
    const reasonBytes = Buffer.from(reason, "utf-8");
    const buf = Buffer.alloc(8 + 8 + 4 + reasonBytes.length);
    Buffer.from(DISCRIMINATORS.trip).copy(buf, 0);
    buf.writeBigUInt64LE(BigInt(currentTvl.toString()), 8);
    buf.writeUInt32LE(reasonBytes.length, 16);
    reasonBytes.copy(buf, 20);
    return buf;
  }

  private encodeUpdateSnapshot(currentTvl: BN): Buffer {
    const buf = Buffer.alloc(8 + 8);
    Buffer.from(DISCRIMINATORS.updateSnapshot).copy(buf, 0);
    buf.writeBigUInt64LE(BigInt(currentTvl.toString()), 8);
    return buf;
  }

  private encodeOptionRateLimit(params: RateLimitParams | null): Buffer {
    if (!params) {
      return Buffer.from([0]); // None
    }
    const buf = Buffer.alloc(1 + 4 + 2 + 2);
    buf[0] = 1; // Some
    buf.writeUInt32LE(params.windowSeconds, 1);
    buf.writeUInt16LE(params.maxPctPerWalletBps, 5);
    buf.writeUInt16LE(params.maxPctPerTxBps, 7);
    return buf;
  }

  private encodeOptionBreaker(params: BreakerParams | null): Buffer {
    if (!params) {
      return Buffer.from([0]); // None
    }
    const buf = Buffer.alloc(1 + 2 + 4 + 2 + 1);
    buf[0] = 1; // Some
    buf.writeUInt16LE(params.tvlDropBps, 1);
    buf.writeUInt32LE(params.tvlWindowSeconds, 3);
    buf.writeUInt16LE(params.priceDeviationBps, 7);
    buf[9] = params.concurrentLargeWithdrawals;
    return buf;
  }

  // ── Deserialization helpers ───────────────────────────────────────────

  private deserializeConfig(data: Buffer): SentinelConfig {
    let offset = ANCHOR_DISCRIMINATOR_SIZE;

    const authority = new PublicKey(data.subarray(offset, offset + 32));
    offset += 32;

    const protectedProgram = new PublicKey(
      data.subarray(offset, offset + 32)
    );
    offset += 32;

    const status = data[offset];
    offset += 1;

    const rateLimit: RateLimitParams = {
      windowSeconds: data.readUInt32LE(offset),
      maxPctPerWalletBps: data.readUInt16LE(offset + 4),
      maxPctPerTxBps: data.readUInt16LE(offset + 6),
    };
    offset += 8;

    const breaker: BreakerParams = {
      tvlDropBps: data.readUInt16LE(offset),
      tvlWindowSeconds: data.readUInt32LE(offset + 2),
      priceDeviationBps: data.readUInt16LE(offset + 6),
      concurrentLargeWithdrawals: data[offset + 8],
    };
    offset += 9;

    const tvlSnapshots: TvlSnapshot[] = [];
    for (let i = 0; i < MAX_TVL_SNAPSHOTS; i++) {
      const slot = new BN(data.subarray(offset, offset + 8), "le");
      offset += 8;
      const unixTimestamp = new BN(
        data.subarray(offset, offset + 8),
        "le"
      );
      offset += 8;
      const tvlLamports = new BN(
        data.subarray(offset, offset + 8),
        "le"
      );
      offset += 8;
      tvlSnapshots.push({ slot, unixTimestamp, tvlLamports });
    }

    const snapshotHead = data[offset];
    offset += 1;

    const tripCount = data.readUInt32LE(offset);
    offset += 4;

    const lastTripSlot = new BN(
      data.subarray(offset, offset + 8),
      "le"
    );
    offset += 8;

    const totalProtectedValue = new BN(
      data.subarray(offset, offset + 8),
      "le"
    );
    offset += 8;

    const bump = data[offset];

    return {
      authority,
      protectedProgram,
      status,
      rateLimit,
      breaker,
      tvlSnapshots,
      snapshotHead,
      tripCount,
      lastTripSlot,
      totalProtectedValue,
      bump,
    };
  }

  private deserializeUserRate(data: Buffer): UserRateState {
    let offset = ANCHOR_DISCRIMINATOR_SIZE;

    const wallet = new PublicKey(data.subarray(offset, offset + 32));
    offset += 32;

    const sentinelConfig = new PublicKey(
      data.subarray(offset, offset + 32)
    );
    offset += 32;

    const windowStart = new BN(
      data.subarray(offset, offset + 8),
      "le"
    );
    offset += 8;

    const withdrawnInWindow = new BN(
      data.subarray(offset, offset + 8),
      "le"
    );
    offset += 8;

    const bump = data[offset];

    return { wallet, sentinelConfig, windowStart, withdrawnInWindow, bump };
  }

  // ── Transaction helpers ───────────────────────────────────────────────

  private async sendTx(
    instructions: TransactionInstruction[]
  ): Promise<string> {
    const { blockhash, lastValidBlockHeight } =
      await this.provider.connection.getLatestBlockhash();

    const message = new TransactionMessage({
      payerKey: this.provider.wallet.publicKey,
      recentBlockhash: blockhash,
      instructions,
    }).compileToV0Message();

    const tx = new VersionedTransaction(message);
    const signedTx = await this.provider.wallet.signTransaction(tx);

    const signature = await this.provider.connection.sendRawTransaction(
      signedTx.serialize()
    );

    await this.provider.connection.confirmTransaction(
      { signature, blockhash, lastValidBlockHeight },
      "confirmed"
    );

    return signature;
  }
}
