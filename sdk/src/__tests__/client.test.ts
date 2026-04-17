import { Connection, PublicKey, Keypair } from "@solana/web3.js";
import { AnchorProvider, Wallet, BN } from "@coral-xyz/anchor";
import { SentinelClient } from "../client";
import { findConfigPda, findRatePda, bpsToPercent, percentToBps } from "../utils";
import {
  PROGRAM_ID,
  STATUS_ACTIVE,
  DEFAULT_RATE_LIMIT,
  DEFAULT_BREAKER,
  MAX_TVL_SNAPSHOTS,
  SENTINEL_CONFIG_SIZE,
  USER_RATE_STATE_SIZE,
} from "../constants";
import {
  SentinelError,
  SENTINEL_ERROR_MESSAGES,
  parseSentinelError,
} from "../errors";

// ── Mock setup ──────────────────────────────────────────────────────────────

const mockConnection = {
  getAccountInfo: jest.fn(),
  getLatestBlockhash: jest.fn(),
  sendRawTransaction: jest.fn(),
  confirmTransaction: jest.fn(),
} as unknown as Connection;

const TEST_KEYPAIR = Keypair.generate();

const mockWallet = {
  publicKey: TEST_KEYPAIR.publicKey,
  signTransaction: jest.fn().mockImplementation((tx: unknown) => tx),
  signAllTransactions: jest
    .fn()
    .mockImplementation((txs: unknown[]) => txs),
};

const mockProvider = {
  connection: mockConnection,
  wallet: mockWallet,
} as unknown as AnchorProvider;

const TEST_PROGRAM = new PublicKey("11111111111111111111111111111111");

// ── PDA derivation tests ────────────────────────────────────────────────────

describe("findConfigPda", () => {
  it("returns a valid PublicKey and bump for a given protected program", () => {
    const [pda, bump] = findConfigPda(TEST_PROGRAM);
    expect(pda).toBeInstanceOf(PublicKey);
    expect(bump).toBeGreaterThanOrEqual(0);
    expect(bump).toBeLessThanOrEqual(255);
  });

  it("returns deterministic results for the same input", () => {
    const [pda1] = findConfigPda(TEST_PROGRAM);
    const [pda2] = findConfigPda(TEST_PROGRAM);
    expect(pda1.equals(pda2)).toBe(true);
  });

  it("returns different PDAs for different protected programs", () => {
    const other = Keypair.generate().publicKey;
    const [pda1] = findConfigPda(TEST_PROGRAM);
    const [pda2] = findConfigPda(other);
    expect(pda1.equals(pda2)).toBe(false);
  });
});

describe("findRatePda", () => {
  it("returns a valid PublicKey and bump", () => {
    const [configPda] = findConfigPda(TEST_PROGRAM);
    const wallet = Keypair.generate().publicKey;
    const [pda, bump] = findRatePda(configPda, wallet);
    expect(pda).toBeInstanceOf(PublicKey);
    expect(bump).toBeGreaterThanOrEqual(0);
    expect(bump).toBeLessThanOrEqual(255);
  });

  it("returns different PDAs for different wallets", () => {
    const [configPda] = findConfigPda(TEST_PROGRAM);
    const wallet1 = Keypair.generate().publicKey;
    const wallet2 = Keypair.generate().publicKey;
    const [pda1] = findRatePda(configPda, wallet1);
    const [pda2] = findRatePda(configPda, wallet2);
    expect(pda1.equals(pda2)).toBe(false);
  });
});

// ── BPS conversion tests ────────────────────────────────────────────────────

describe("bpsToPercent", () => {
  it("converts 200 bps to 2%", () => {
    expect(bpsToPercent(200)).toBe(2);
  });

  it("converts 10000 bps to 100%", () => {
    expect(bpsToPercent(10000)).toBe(100);
  });

  it("converts 0 bps to 0%", () => {
    expect(bpsToPercent(0)).toBe(0);
  });

  it("converts 50 bps to 0.5%", () => {
    expect(bpsToPercent(50)).toBe(0.5);
  });
});

describe("percentToBps", () => {
  it("converts 1% to 100 bps", () => {
    expect(percentToBps(1)).toBe(100);
  });

  it("converts 100% to 10000 bps", () => {
    expect(percentToBps(100)).toBe(10000);
  });

  it("throws on negative percentage", () => {
    expect(() => percentToBps(-1)).toThrow();
  });

  it("throws on percentage above 100", () => {
    expect(() => percentToBps(101)).toThrow();
  });
});

// ── SentinelClient constructor tests ────────────────────────────────────────

describe("SentinelClient", () => {
  let client: SentinelClient;

  beforeEach(() => {
    jest.clearAllMocks();
    client = new SentinelClient(mockProvider);
  });

  it("uses default program ID when none provided", () => {
    expect(client.programId.equals(PROGRAM_ID)).toBe(true);
  });

  it("accepts a custom program ID", () => {
    const customId = Keypair.generate().publicKey;
    const customClient = new SentinelClient(mockProvider, customId);
    expect(customClient.programId.equals(customId)).toBe(true);
  });

  it("stores the provider reference", () => {
    expect(client.provider).toBe(mockProvider);
  });

  it("fetchConfig returns null when account does not exist", async () => {
    (mockConnection.getAccountInfo as jest.Mock).mockResolvedValue(null);
    const result = await client.fetchConfig(TEST_PROGRAM);
    expect(result).toBeNull();
  });

  it("fetchConfig deserializes a valid config account", async () => {
    const data = buildMockConfigData();
    (mockConnection.getAccountInfo as jest.Mock).mockResolvedValue({
      data,
      owner: PROGRAM_ID,
      lamports: 1_000_000,
      executable: false,
    });
    const config = await client.fetchConfig(TEST_PROGRAM);
    expect(config).not.toBeNull();
    expect(config!.status).toBe(STATUS_ACTIVE);
    expect(config!.rateLimit.windowSeconds).toBe(
      DEFAULT_RATE_LIMIT.windowSeconds
    );
    expect(config!.breaker.tvlDropBps).toBe(DEFAULT_BREAKER.tvlDropBps);
    expect(config!.tvlSnapshots.length).toBe(MAX_TVL_SNAPSHOTS);
    expect(config!.tripCount).toBe(0);
  });

  it("fetchUserRate returns null when account does not exist", async () => {
    (mockConnection.getAccountInfo as jest.Mock).mockResolvedValue(null);
    const wallet = Keypair.generate().publicKey;
    const result = await client.fetchUserRate(TEST_PROGRAM, wallet);
    expect(result).toBeNull();
  });

  it("fetchUserRate deserializes a valid user rate account", async () => {
    const wallet = Keypair.generate().publicKey;
    const data = buildMockUserRateData(wallet);
    (mockConnection.getAccountInfo as jest.Mock).mockResolvedValue({
      data,
      owner: PROGRAM_ID,
      lamports: 1_000_000,
      executable: false,
    });
    const rate = await client.fetchUserRate(TEST_PROGRAM, wallet);
    expect(rate).not.toBeNull();
    expect(rate!.wallet.equals(wallet)).toBe(true);
    expect(rate!.withdrawnInWindow.toNumber()).toBe(0);
  });
});

// ── Error handling tests ────────────────────────────────────────────────────

describe("Error handling", () => {
  it("parseSentinelError extracts error from errorCode format", () => {
    const err = { error: { errorCode: { number: 6000 } } };
    const parsed = parseSentinelError(err);
    expect(parsed).not.toBeNull();
    expect(parsed!.code).toBe(SentinelError.RateLimited);
  });

  it("parseSentinelError extracts error from logs", () => {
    const err = {
      logs: ["Program log: custom program error: 0x1771"],
    };
    const parsed = parseSentinelError(err);
    expect(parsed).not.toBeNull();
    expect(parsed!.code).toBe(SentinelError.TxTooLarge);
  });

  it("parseSentinelError returns null for unknown error", () => {
    expect(parseSentinelError(null)).toBeNull();
    expect(parseSentinelError({ code: 9999 })).toBeNull();
    expect(parseSentinelError("string")).toBeNull();
  });

  it("all error codes have messages", () => {
    for (const code of Object.values(SentinelError)) {
      if (typeof code === "number") {
        expect(SENTINEL_ERROR_MESSAGES[code]).toBeDefined();
      }
    }
  });
});

// ── Test data builders ──────────────────────────────────────────────────────

function buildMockConfigData(): Buffer {
  const buf = Buffer.alloc(SENTINEL_CONFIG_SIZE);
  let offset = 8; // discriminator

  Keypair.generate().publicKey.toBuffer().copy(buf, offset);
  offset += 32;

  TEST_PROGRAM.toBuffer().copy(buf, offset);
  offset += 32;

  buf[offset] = STATUS_ACTIVE;
  offset += 1;

  buf.writeUInt32LE(DEFAULT_RATE_LIMIT.windowSeconds, offset);
  buf.writeUInt16LE(DEFAULT_RATE_LIMIT.maxPctPerWalletBps, offset + 4);
  buf.writeUInt16LE(DEFAULT_RATE_LIMIT.maxPctPerTxBps, offset + 6);
  offset += 8;

  buf.writeUInt16LE(DEFAULT_BREAKER.tvlDropBps, offset);
  buf.writeUInt32LE(DEFAULT_BREAKER.tvlWindowSeconds, offset + 2);
  buf.writeUInt16LE(DEFAULT_BREAKER.priceDeviationBps, offset + 6);
  buf[offset + 8] = DEFAULT_BREAKER.concurrentLargeWithdrawals;
  offset += 9;

  offset += MAX_TVL_SNAPSHOTS * 24;

  buf[offset] = 0;
  offset += 1;

  buf.writeUInt32LE(0, offset);
  offset += 4;

  buf.writeBigUInt64LE(BigInt(0), offset);
  offset += 8;

  buf.writeBigUInt64LE(BigInt(0), offset);
  offset += 8;

  buf[offset] = 255;

  return buf;
}

function buildMockUserRateData(wallet: PublicKey): Buffer {
  const buf = Buffer.alloc(USER_RATE_STATE_SIZE);
  let offset = 8;

  wallet.toBuffer().copy(buf, offset);
  offset += 32;

  Keypair.generate().publicKey.toBuffer().copy(buf, offset);
  offset += 32;

  buf.writeBigInt64LE(BigInt(0), offset);
  offset += 8;

  buf.writeBigUInt64LE(BigInt(0), offset);
  offset += 8;

  buf[offset] = 254;

  return buf;
}
