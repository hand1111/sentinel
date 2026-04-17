<p align="center">
  <img src="./assets/banner.png" alt="SENTINEL" width="100%" />
</p>

<p align="center">
  <a href="https://github.com/hand1111/sentinel/blob/main/LICENSE">
    <img src="https://img.shields.io/badge/License-MIT-f59e0b?style=for-the-badge" alt="License MIT" />
  </a>
  <a href="https://github.com/hand1111/sentinel/actions">
    <img src="https://img.shields.io/badge/Build-passing-brightgreen?style=for-the-badge" alt="Build CI" />
  </a>
  <a href="https://github.com/hand1111/sentinel/releases">
    <img src="https://img.shields.io/badge/Version-0.4.1-f59e0b?style=for-the-badge" alt="Version" />
  </a>
  <a href="https://github.com/hand1111/sentinel/commits">
    <img src="https://img.shields.io/github/last-commit/hand1111/sentinel?style=for-the-badge&color=f59e0b" alt="Last Commit" />
  </a>
  <a href="https://github.com/hand1111/sentinel/stargazers">
    <img src="https://img.shields.io/github/stars/hand1111/sentinel?style=for-the-badge&color=f59e0b" alt="Stars" />
  </a>
  <a href="https://github.com/hand1111/sentinel">
    <img src="https://img.shields.io/github/repo-size/hand1111/sentinel?style=for-the-badge&color=f59e0b" alt="Repo Size" />
  </a>
  <a href="https://twitter.com/sentinel_sol">
    <img src="https://img.shields.io/badge/Twitter-@sentinel__sol-1DA1F2?style=for-the-badge&logo=twitter&logoColor=white" alt="Twitter" />
  </a>
  <a href="https://yaka-sable.vercel.app">
    <img src="https://img.shields.io/badge/Website-yaka--sable.vercel.app-f59e0b?style=for-the-badge" alt="Website" />
  </a>
  <a href="https://github.com/hand1111/sentinel/tree/main/docs">
    <img src="https://img.shields.io/badge/Docs-available-f59e0b?style=for-the-badge" alt="Docs" />
  </a>
  <a href="https://github.com/hand1111/sentinel/issues">
    <img src="https://img.shields.io/github/issues/hand1111/sentinel?style=for-the-badge&color=f59e0b" alt="Issues" />
  </a>
</p>

---

Permissionless circuit breaker protocol for Solana DeFi. Rate-limit withdrawals and auto-pause protocols before exploits drain funds.

## Features

| Feature                        | Description                                                    | Status |
| ------------------------------ | -------------------------------------------------------------- | ------ |
| Per-wallet rate limiting       | Cap withdrawals per wallet within a rolling time window        | stable |
| Per-transaction caps           | Reject single transactions exceeding a TVL percentage          | stable |
| TVL drop circuit breaker       | Auto-trip when TVL drops beyond a configurable BPS threshold   | stable |
| Permissionless trip            | Any watcher can trip the breaker by proving a TVL anomaly      | stable |
| Authority-gated resume         | Only the config authority can resume after a trip              | stable |
| TVL snapshot ring buffer       | 16-slot circular buffer for on-chain TVL history               | stable |
| Configurable thresholds        | Update rate limit and breaker parameters without redeployment  | stable |
| CLI tool                       | Full command-line interface for all protocol operations         | beta   |
| TypeScript SDK                 | Client library for browser and Node.js integration             | beta   |
| Watcher bot template           | Ready-to-deploy bot that monitors TVL and trips on anomalies   | beta   |

## Architecture

SENTINEL is a standalone Solana program that DeFi protocols call via CPI before executing withdrawals. The program maintains two on-chain account types: SentinelConfig (one per protected program) and UserRateState (one per wallet per config).

The SentinelConfig account stores the authority pubkey, the protected program pubkey, the current status (active, tripped, or cooldown), rate limit parameters (window duration, per-wallet BPS cap, per-transaction BPS cap), breaker parameters (TVL drop threshold, observation window, price deviation threshold, concurrent large withdrawal count), a 16-entry TVL snapshot ring buffer, the snapshot write head, trip count, last trip slot, total protected value, and the PDA bump seed. Each config is derived as a PDA from `["sentinel", protected_program]` and is unique per protected program.

The UserRateState account tracks per-wallet withdrawal behavior within a sliding window. It stores the wallet pubkey, the associated sentinel config pubkey, the window start timestamp, the cumulative withdrawn amount in the current window, and the PDA bump seed. Each user rate account is derived from `["rate", config_key, wallet]`.

When a protocol calls check_rate, SENTINEL verifies the withdrawal against per-transaction and per-wallet limits using the current TVL as the denominator. The per-transaction check rejects any single withdrawal exceeding max_pct_per_tx_bps of TVL. The per-wallet check enforces a cumulative cap of max_pct_per_wallet_bps within the configured window. If the current window has expired, the counter resets.

When check_breaker is called, the program compares the provided TVL against the highest historical snapshot within the breaker observation window. If the drop from that reference point exceeds tvl_drop_bps, the breaker trips automatically and emits a BreakerTripped event. The trip persists on-chain (the instruction returns Ok so state is not rolled back), and all subsequent check_rate and check_breaker calls fail with CircuitTripped until the authority calls resume.

The trip instruction is permissionless: any external watcher can force-trip the breaker by submitting the current TVL and a reason string, provided the TVL drop exceeds the threshold relative to stored snapshots. If no snapshots exist yet (bootstrap phase), the trip is allowed based on the watcher's assertion.

The update_snapshot instruction is also permissionless, allowing any cranker to push TVL readings into the ring buffer. The ring buffer uses a circular write head that wraps at 16 entries.

PDA derivation uses two seed patterns: config accounts use `["sentinel", protected_program]` and user rate accounts use `["rate", config_key, wallet]`. All parameters are denominated in basis points (1 BPS = 0.01%, 10000 BPS = 100%) against the total value locked.

The protocol exposes seven instructions: initialize, update_config, check_rate, check_breaker, trip, resume, and update_snapshot. Rate checks and breaker checks are designed to be called by the protected protocol's withdraw handler before processing outflows. Trip and snapshot updates are permissionless, enabling independent watchers to monitor and protect any integrated protocol without coordination.

## Default Parameters

| Parameter                      | Default  | Description                                      |
| ------------------------------ | -------- | ------------------------------------------------ |
| window_seconds                 | 600      | Rate limit sliding window duration (10 minutes)  |
| max_pct_per_wallet_bps         | 200      | 2% of TVL per wallet per window                  |
| max_pct_per_tx_bps             | 1000     | 10% of TVL maximum per single transaction        |
| tvl_drop_bps                   | 1500     | 15% TVL drop triggers the circuit breaker        |
| tvl_window_seconds             | 600      | Breaker observation window (10 minutes)          |
| price_deviation_bps            | 2000     | 20% price deviation threshold                   |
| concurrent_large_withdrawals   | 3        | Large withdrawal concurrency alert threshold     |

## Error Codes

| Code | Name             | Description                                                  |
| ---- | ---------------- | ------------------------------------------------------------ |
| 6000 | RateLimited      | Withdrawal exceeds per-wallet rate limit for the current window |
| 6001 | TxTooLarge       | Single transaction exceeds maximum allowed percentage of TVL |
| 6002 | CircuitTripped   | Circuit breaker has been tripped, all withdrawals paused     |
| 6003 | NotTripped       | Protocol is not in tripped state                             |
| 6004 | AlreadyTripped   | Protocol is already tripped                                  |
| 6005 | AlreadyActive    | Protocol is already active                                   |
| 6006 | Unauthorized     | Only the authority may perform this action                   |
| 6007 | TvlDropExceeded  | TVL drop exceeds breaker threshold                           |
| 6008 | InvalidParam     | Invalid parameter value                                      |

## Build

```bash
git clone https://github.com/hand1111/sentinel.git
cd sentinel
cargo build --release
```

Build the CLI:

```bash
cargo build --release -p sentinel-cli
```

## Quick Start

Initialize a SENTINEL config for your program:

```typescript
import { Connection, Keypair, PublicKey } from "@solana/web3.js";
import BN from "bn.js";
import { SentinelClient, findConfigPda } from "./sdk/src";

const connection = new Connection("https://api.devnet.solana.com", "confirmed");
const authority = Keypair.generate();
const client = new SentinelClient({ connection });

const protectedProgram = new PublicKey("YOUR_PROGRAM_ID");

const result = await client.initialize(
  {
    protectedProgram,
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
  authority
);
// { signature: "5Xt9..." }
```

Push a TVL snapshot and check a withdrawal:

```typescript
const tvl = new BN(1000 * 1e9); // 1000 SOL

await client.updateSnapshot({ currentTvl: tvl }, protectedProgram, authority);
// { signature: "3Kp7..." }

const amount = new BN(5 * 1e9); // 5 SOL = 0.5% of TVL
await client.checkRate(
  { amount, currentTvl: tvl },
  protectedProgram,
  authority
);
// { signature: "4Wm2..." }

const config = await client.fetchConfig(protectedProgram);
// { status: 0, tripCount: 0, totalProtectedValue: 1000000000000, ... }
```

Using the CLI:

```bash
sentinel-cli initialize \
  --protected-program <PUBKEY> \
  --window-seconds 600 \
  --max-per-wallet-bps 200 \
  --tvl-drop-bps 1500

sentinel-cli status --protected-program <PUBKEY>

sentinel-cli snapshot \
  --protected-program <PUBKEY> \
  --current-tvl 1000000000000

sentinel-cli trip \
  --protected-program <PUBKEY> \
  --current-tvl 500000000000 \
  --reason "50% TVL drop in 10 minutes"

sentinel-cli resume --protected-program <PUBKEY>

sentinel-cli config \
  --protected-program <PUBKEY> \
  --tvl-drop-bps 2000
```

## Project Structure

```
sentinel/
  Anchor.toml                         Anchor workspace configuration
  Cargo.toml                          Workspace root manifest
  Cargo.lock                          Dependency lockfile
  LICENSE                             MIT license
  README.md                           This file
  CHANGELOG.md                        Version history
  CONTRIBUTING.md                     Contribution guidelines
  CODE_OF_CONDUCT.md                  Code of conduct
  SECURITY.md                         Security policy
  ROADMAP.md                          Project roadmap
  Dockerfile                          Container build definition
  rust-toolchain.toml                 Rust toolchain pinning
  rustfmt.toml                        Formatting configuration
  clippy.toml                         Lint configuration
  .editorconfig                       Editor settings
  .env.example                        Environment variable template
  .gitignore                          Git ignore rules
  .gitattributes                      Git attributes
  .nvmrc                              Node version pinning
  .prettierignore                     Prettier ignore rules
  tsconfig.json                       TypeScript configuration
  package.json                        Node package manifest
  yarn.lock                           Yarn lockfile
  assets/
    banner.png                        Repository banner image
  programs/
    sentinel/
      Cargo.toml                      Program crate manifest
      src/
        lib.rs                        Program entrypoint and instruction dispatch
        state.rs                      Account structs, params, events
        constants.rs                  Seeds, defaults, status codes
        error.rs                      Error codes (9 variants)
        instructions.rs               Instruction module declarations
        instructions/
          initialize.rs               Initialize SentinelConfig PDA
          update_config.rs            Update rate limit and breaker params
          check_rate.rs               Per-wallet and per-tx rate checks
          check_breaker.rs            TVL drop detection and auto-trip
          trip.rs                     Permissionless breaker trip
          resume.rs                   Authority-gated resume
          update_snapshot.rs          Push TVL reading to ring buffer
      idl/
        sentinel.json                 Anchor IDL (7 instructions, 2 accounts, 9 errors, 4 events)
  cli/
    Cargo.toml                        CLI crate manifest
    README.md                         CLI documentation
    src/
      main.rs                         Clap entrypoint with 6 subcommands
      config.rs                       RPC URL and keypair configuration
      display.rs                      Pretty-print and color formatting
      error.rs                        CLI error types
      commands/
        mod.rs                        Command module declarations
        initialize.rs                 Initialize command handler
        status.rs                     Status fetch and display
        trip.rs                       Trip command handler
        resume.rs                     Resume command handler
        snapshot.rs                   Snapshot push command handler
        config.rs                     Config update command handler
  sdk/
    src/
      index.ts                        SDK public API exports
      client.ts                       SentinelClient class
      pda.ts                          PDA derivation helpers
      types.ts                        TypeScript type definitions
      constants.ts                    Program constants and defaults
      utils.ts                        Utility functions
  tests/
    sentinel.ts                       Anchor integration tests
  examples/
    basic_setup.ts                    Initialize, snapshot, rate check
    watcher_bot.ts                    TVL monitor with auto-trip
    integration_demo.ts               Protocol integration pattern
  docs/
    architecture.md                   Technical architecture
    integration-guide.md              Step-by-step integration
    watcher-guide.md                  Running a watcher node
    configuration.md                  Parameter tuning reference
    security.md                       Design decisions and edge cases
  app/                                Frontend application
  migrations/                         Anchor migration scripts
  .github/
    workflows/                        CI/CD pipelines
  .devcontainer/                      Dev container configuration
```

## Deployments

Program ID: `7usDJL9mqBuhSJXmtZM2GoFHtWTEqccJJTXYLTxyGtkh`

Explorer: https://explorer.solana.com/address/7usDJL9mqBuhSJXmtZM2GoFHtWTEqccJJTXYLTxyGtkh?cluster=devnet

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for development setup, testing procedures, and pull request guidelines.

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE) for the full text.

## Links

Website: https://yaka-sable.vercel.app

X: https://twitter.com/sentinel_sol

GitHub: https://github.com/hand1111/sentinel

Docs: https://github.com/hand1111/sentinel/tree/main/docs
