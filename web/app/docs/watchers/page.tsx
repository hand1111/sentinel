import DocsContent from "@/components/docs/DocsContent";
import CodeBlock from "@/components/docs/CodeBlock";

export default function WatchersPage() {
  return (
    <>
      <DocsContent
        breadcrumbs={[
          { label: "Docs", href: "/docs" },
          { label: "Watchers" },
        ]}
      >
        <h1>Running Watchers</h1>
        <p className="docs-lead">
          Watchers are the decentralized monitoring layer of SENTINEL. Anyone
          can run a watcher bot that monitors protocol TVL and trips the circuit
          breaker when anomalous drops are detected.
        </p>

        <h2 id="what-watchers-do">What Watchers Do</h2>
        <p>Watchers perform two critical functions:</p>
        <ol>
          <li>
            <strong>Push TVL snapshots</strong> — Periodically call{" "}
            <code>update_snapshot</code> to keep the on-chain TVL history
            current. The ring buffer holds 16 snapshots, so watchers should push
            at regular intervals.
          </li>
          <li>
            <strong>Trip the breaker</strong> — Compare the latest snapshot
            against current TVL. If the drop exceeds the configured threshold,
            call <code>trip</code> to pause the protocol.
          </li>
        </ol>

        <h2 id="permissionless">Permissionless Design</h2>
        <p>
          Both <code>update_snapshot</code> and <code>trip</code> are
          permissionless — any wallet can call them. This means:
        </p>
        <ul>
          <li>No whitelist or registration required</li>
          <li>Multiple watchers can monitor the same protocol</li>
          <li>Redundancy increases security — if one watcher goes down, others continue</li>
          <li>The <code>trip</code> instruction validates the TVL drop on-chain, so a malicious watcher cannot trip without a real anomaly</li>
        </ul>

        <h2 id="how-to-run">How to Run a Watcher</h2>
        <h3>Prerequisites</h3>
        <ul>
          <li>Node.js 18+ or Bun</li>
          <li>A funded Solana wallet (for transaction fees, ~0.001 SOL per snapshot)</li>
          <li>The config PDA of the protocol you want to watch</li>
          <li>RPC endpoint (devnet or mainnet)</li>
        </ul>

        <h3>Polling Interval</h3>
        <p>
          The recommended polling interval depends on the protocol&apos;s risk profile:
        </p>
        <table className="docs-table">
          <thead><tr><th>Risk Level</th><th>Interval</th><th>Cost (~)</th></tr></thead>
          <tbody>
            <tr><td>High TVL (&gt;$10M)</td><td>10 seconds</td><td>~0.26 SOL/day</td></tr>
            <tr><td>Medium TVL ($1-10M)</td><td>30 seconds</td><td>~0.09 SOL/day</td></tr>
            <tr><td>Low TVL (&lt;$1M)</td><td>60 seconds</td><td>~0.04 SOL/day</td></tr>
          </tbody>
        </table>

        <h2 id="incentives">Incentive Model</h2>
        <p>
          Watchers are incentivized through two mechanisms:
        </p>
        <ul>
          <li>
            <strong>Protocol bounties</strong> — Protected protocols can offer
            SOL bounties for successful trips that prevent exploits. This is
            configured off-chain and paid separately.
          </li>
          <li>
            <strong>Reputation</strong> — Watchers who successfully trip
            breakers before major losses build on-chain reputation. Trip events
            are logged and verifiable.
          </li>
        </ul>

        <h2 id="monitoring-multiple">Monitoring Multiple Protocols</h2>
        <p>
          A single watcher bot can monitor multiple SENTINEL-protected
          protocols. Simply add multiple config PDAs to the watch list. The bot
          example on the right demonstrates single-protocol monitoring — extend
          it with an array of configs for multi-protocol watching.
        </p>

        <div className="docs-callout">
          <strong>Best Practices</strong>
          <ul>
            <li>Run watchers on dedicated infrastructure (VPS, not your laptop)</li>
            <li>Use a private RPC endpoint for reliability</li>
            <li>Monitor your watcher&apos;s health — set up alerts for failures</li>
            <li>Keep at least 0.1 SOL in the watcher wallet for fees</li>
            <li>Use multiple geographically distributed watchers for redundancy</li>
          </ul>
        </div>
      </DocsContent>

      <aside className="docs-code-panel">
        <div className="docs-code-panel-inner">
          <CodeBlock filename="watcher.ts" language="typescript">{`import { Connection, PublicKey, Keypair } from "@solana/web3.js";
import * as anchor from "@coral-xyz/anchor";
import fs from "fs";

// Configuration
const RPC_URL = "https://api.devnet.solana.com";
const POLL_INTERVAL = 30_000; // 30 seconds
const SENTINEL_PROGRAM_ID = new PublicKey(
  "7usDJL9mqBuhSJXmtZM2GoFHtWTEqccJJTXYLTxyGtkh"
);

// Load wallet
const keypair = Keypair.fromSecretKey(
  Uint8Array.from(
    JSON.parse(fs.readFileSync("./watcher-wallet.json", "utf-8"))
  )
);

const connection = new Connection(RPC_URL, "confirmed");
const wallet = new anchor.Wallet(keypair);
const provider = new anchor.AnchorProvider(connection, wallet, {
  commitment: "confirmed",
});

// Load IDL and create program
const idl = JSON.parse(fs.readFileSync("./sentinel.json", "utf-8"));
const program = new anchor.Program(idl, provider);

async function watchProtocol(configPda: PublicKey) {
  try {
    // Fetch current config state
    const config = await program.account.sentinelConfig.fetch(
      configPda
    );

    // Get current vault balance
    const vaultBalance = await connection.getBalance(
      config.protectedProgram
    );

    // Push snapshot
    await program.methods
      .updateSnapshot(new anchor.BN(vaultBalance))
      .accounts({
        cranker: wallet.publicKey,
        config: configPda,
      })
      .rpc();

    console.log(
      \`Snapshot pushed: \${vaultBalance / 1e9} SOL\`
    );

    // Check for anomalous drop
    const head = config.snapshotHead;
    const latest = config.tvlSnapshots[head];

    if (latest.tvlLamports.toNumber() > 0) {
      const prev = latest.tvlLamports.toNumber();
      const dropPct = (prev - vaultBalance) / prev;

      if (dropPct > 0.15) {
        console.log(
          \`WARNING: TVL dropped \${(dropPct * 100).toFixed(1)}%\`
        );

        await program.methods
          .trip(
            new anchor.BN(vaultBalance),
            "TVL drop detected by watcher"
          )
          .accounts({
            watcher: wallet.publicKey,
            config: configPda,
          })
          .rpc();

        console.log("TRIPPED circuit breaker");
      }
    }
  } catch (err) {
    console.error("Watcher error:", err);
  }
}

// Start watching
const CONFIG_PDA = new PublicKey("YOUR_CONFIG_PDA_HERE");
console.log("Watcher started...");
console.log(\`Monitoring: \${CONFIG_PDA.toBase58()}\`);
console.log(\`Interval: \${POLL_INTERVAL / 1000}s\`);

setInterval(
  () => watchProtocol(CONFIG_PDA),
  POLL_INTERVAL
);`}</CodeBlock>

          <CodeBlock filename="package.json" language="json">{`{
  "name": "sentinel-watcher",
  "type": "module",
  "dependencies": {
    "@coral-xyz/anchor": "^0.31.0",
    "@solana/web3.js": "^1.98.0"
  },
  "scripts": {
    "watch": "node watcher.ts"
  }
}`}</CodeBlock>
        </div>
      </aside>
    </>
  );
}
