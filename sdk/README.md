# @sentinel-protocol/sdk

TypeScript client library for the SENTINEL DeFi circuit breaker protocol on Solana.
SENTINEL protects DeFi protocols from exploits by enforcing per-wallet rate limits
and automatic circuit breakers that pause withdrawals when TVL drops exceed configurable thresholds.

## Installation

```bash
git clone https://github.com/hand1111/sentinel.git
cd sentinel/sdk
npm install
npm run build
```

Requires Node.js 18+ and the following peer packages:

```bash
npm install @coral-xyz/anchor @solana/web3.js
```

## Quick Start

```typescript
import { Connection, Keypair, PublicKey } from "@solana/web3.js";
import { AnchorProvider, Wallet, BN } from "@coral-xyz/anchor";
import { SentinelClient } from "@sentinel-protocol/sdk";

// Set up the provider
const connection = new Connection("https://api.devnet.solana.com");
const wallet = new Wallet(Keypair.generate());
const provider = new AnchorProvider(connection, wallet, {});

// Create the client
const client = new SentinelClient(provider);

// The program you want to protect
const protectedProgram = new PublicKey("YOUR_PROGRAM_ID_HERE");
```

## Initialize a Sentinel Config

```typescript
const sig = await client.initialize(protectedProgram, {
  windowSeconds: 600,
  maxPctPerWalletBps: 200,  // 2% per wallet per window
  maxPctPerTxBps: 1000,     // 10% per single tx
}, {
  tvlDropBps: 1500,               // trip at 15% TVL drop
  tvlWindowSeconds: 600,
  priceDeviationBps: 2000,
  concurrentLargeWithdrawals: 3,
});
console.log("Initialized:", sig);
```

## Push TVL Snapshots

Any cranker can push the current TVL reading so the breaker has a baseline:

```typescript
const tvl = new BN(50_000_000_000); // 50 SOL in lamports
await client.updateSnapshot(protectedProgram, tvl);
```

## Check Rate Limits

Before processing a withdrawal, verify it passes rate limits:

```typescript
const amount = new BN(1_000_000_000); // 1 SOL
const currentTvl = new BN(50_000_000_000);
await client.checkRate(protectedProgram, amount, currentTvl);
```

## Check the Circuit Breaker

Verify the current TVL against historical snapshots:

```typescript
await client.checkBreaker(protectedProgram, currentTvl);
```

## Trip the Breaker

Any watcher can force-trip if they detect anomalous conditions:

```typescript
await client.trip(protectedProgram, currentTvl, "Suspicious TVL drop detected");
```

## Resume After Trip

Only the config authority can resume:

```typescript
await client.resume(protectedProgram);
```

## Read On-Chain State

```typescript
const config = await client.fetchConfig(protectedProgram);
if (config) {
  console.log("Status:", config.status);       // 0=active, 1=tripped, 2=cooldown
  console.log("Trip count:", config.tripCount);
  console.log("Rate limit window:", config.rateLimit.windowSeconds, "seconds");
}

const userRate = await client.fetchUserRate(protectedProgram, walletPubkey);
if (userRate) {
  console.log("Withdrawn this window:", userRate.withdrawnInWindow.toString());
}
```

## API Reference

### SentinelClient

| Method            | Parameters                                        | Returns            |
| ----------------- | ------------------------------------------------- | ------------------ |
| `constructor`     | `provider: AnchorProvider, programId?: PublicKey`  | `SentinelClient`   |
| `initialize`      | `protectedProgram, rateLimit?, breaker?`           | `Promise<string>`  |
| `updateConfig`    | `protectedProgram, rateLimit?, breaker?`           | `Promise<string>`  |
| `checkRate`       | `protectedProgram, amount: BN, currentTvl: BN`    | `Promise<string>`  |
| `checkBreaker`    | `protectedProgram, currentTvl: BN`                | `Promise<string>`  |
| `trip`            | `protectedProgram, currentTvl: BN, reason: string`| `Promise<string>`  |
| `resume`          | `protectedProgram`                                | `Promise<string>`  |
| `updateSnapshot`  | `protectedProgram, currentTvl: BN`                | `Promise<string>`  |
| `fetchConfig`     | `protectedProgram`                                | `Promise<SentinelConfig \| null>` |
| `fetchUserRate`   | `protectedProgram, wallet`                        | `Promise<UserRateState \| null>`  |

### Utility Functions

| Function         | Description                                    |
| ---------------- | ---------------------------------------------- |
| `findConfigPda`  | Derive SentinelConfig PDA from protected program |
| `findRatePda`    | Derive UserRateState PDA from config + wallet  |
| `bpsToPercent`   | Convert basis points to percentage             |
| `percentToBps`   | Convert percentage to basis points             |

### Error Codes

| Code | Name             | Description                                         |
| ---- | ---------------- | --------------------------------------------------- |
| 6000 | RateLimited      | Withdrawal exceeds per-wallet rate limit             |
| 6001 | TxTooLarge       | Single tx exceeds max allowed percentage of TVL      |
| 6002 | CircuitTripped   | Circuit breaker tripped, all withdrawals paused      |
| 6003 | NotTripped       | Protocol is not in tripped state                     |
| 6004 | AlreadyTripped   | Protocol is already tripped                          |
| 6005 | AlreadyActive    | Protocol is already active                           |
| 6006 | Unauthorized     | Only the authority may perform this action            |
| 6007 | TvlDropExceeded  | TVL drop exceeds breaker threshold                   |
| 6008 | InvalidParam     | Invalid parameter value                              |

### Constants

| Constant         | Value                                            |
| ---------------- | ------------------------------------------------ |
| `PROGRAM_ID`     | `7usDJL9mqBuhSJXmtZM2GoFHtWTEqccJJTXYLTxyGtkh`  |
| `STATUS_ACTIVE`  | `0`                                              |
| `STATUS_TRIPPED` | `1`                                              |
| `STATUS_COOLDOWN`| `2`                                              |
| `BPS_SCALE`      | `10000`                                          |
| `MAX_TVL_SNAPSHOTS` | `16`                                          |

## License

MIT
