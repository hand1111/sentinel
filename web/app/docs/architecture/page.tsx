import DocsContent from "@/components/docs/DocsContent";
import CodeBlock from "@/components/docs/CodeBlock";

export default function ArchitecturePage() {
  return (
    <>
      <DocsContent
        breadcrumbs={[
          { label: "Docs", href: "/docs" },
          { label: "Architecture" },
        ]}
      >
        <h1>Architecture</h1>
        <p className="docs-lead">
          SENTINEL uses three on-chain account types to manage circuit breaker
          state. All accounts are PDAs derived from deterministic seeds.
        </p>

        <h2 id="sentinel-config">SentinelConfig</h2>
        <p>
          The primary account that stores all configuration and state for a
          protected protocol. One config per protected program.
        </p>

        <table className="docs-table">
          <thead>
            <tr><th>Field</th><th>Type</th><th>Description</th></tr>
          </thead>
          <tbody>
            <tr><td><code>authority</code></td><td>Pubkey</td><td>Protocol admin who can update config and resume</td></tr>
            <tr><td><code>protected_program</code></td><td>Pubkey</td><td>The program ID being protected</td></tr>
            <tr><td><code>status</code></td><td>u8</td><td>0 = Active, 1 = Tripped, 2 = Paused</td></tr>
            <tr><td><code>rate_limit</code></td><td>RateLimitParams</td><td>Rate limiting configuration</td></tr>
            <tr><td><code>breaker</code></td><td>BreakerParams</td><td>Circuit breaker thresholds</td></tr>
            <tr><td><code>tvl_snapshots</code></td><td>[TvlSnapshot; 16]</td><td>Ring buffer of recent TVL readings</td></tr>
            <tr><td><code>snapshot_head</code></td><td>u8</td><td>Current position in ring buffer</td></tr>
            <tr><td><code>trip_count</code></td><td>u32</td><td>Total number of times breaker has tripped</td></tr>
            <tr><td><code>last_trip_slot</code></td><td>u64</td><td>Slot number of most recent trip</td></tr>
            <tr><td><code>total_protected_value</code></td><td>u64</td><td>Last known TVL in lamports</td></tr>
            <tr><td><code>bump</code></td><td>u8</td><td>PDA bump seed</td></tr>
          </tbody>
        </table>

        <h2 id="user-rate-state">UserRateState</h2>
        <p>
          Per-user account that tracks withdrawal amounts within the current rate
          limit window. Created on first withdrawal, resets when the window expires.
        </p>

        <table className="docs-table">
          <thead>
            <tr><th>Field</th><th>Type</th><th>Description</th></tr>
          </thead>
          <tbody>
            <tr><td><code>user</code></td><td>Pubkey</td><td>The wallet being rate-limited</td></tr>
            <tr><td><code>config</code></td><td>Pubkey</td><td>Associated SentinelConfig</td></tr>
            <tr><td><code>window_start</code></td><td>i64</td><td>Unix timestamp of current window start</td></tr>
            <tr><td><code>amount_withdrawn</code></td><td>u64</td><td>Total withdrawn in current window</td></tr>
            <tr><td><code>bump</code></td><td>u8</td><td>PDA bump seed</td></tr>
          </tbody>
        </table>

        <h2 id="tvl-snapshot">TvlSnapshot</h2>
        <p>
          Individual TVL reading stored in the config&apos;s ring buffer. Pushed by
          watchers via <code>update_snapshot</code>.
        </p>

        <table className="docs-table">
          <thead>
            <tr><th>Field</th><th>Type</th><th>Description</th></tr>
          </thead>
          <tbody>
            <tr><td><code>tvl_lamports</code></td><td>u64</td><td>TVL value in lamports at snapshot time</td></tr>
            <tr><td><code>slot</code></td><td>u64</td><td>Solana slot when snapshot was taken</td></tr>
            <tr><td><code>timestamp</code></td><td>i64</td><td>Unix timestamp of the snapshot</td></tr>
          </tbody>
        </table>

        <h2 id="pda-derivation">PDA Derivation</h2>
        <p>
          All SENTINEL accounts are Program Derived Addresses with deterministic seeds:
        </p>

        <table className="docs-table">
          <thead>
            <tr><th>Account</th><th>Seeds</th></tr>
          </thead>
          <tbody>
            <tr>
              <td><code>SentinelConfig</code></td>
              <td><code>[b&quot;sentinel&quot;, protected_program.key()]</code></td>
            </tr>
            <tr>
              <td><code>UserRateState</code></td>
              <td><code>[b&quot;rate&quot;, config.key(), user.key()]</code></td>
            </tr>
          </tbody>
        </table>

        <h2 id="account-sizes">Account Sizes</h2>
        <table className="docs-table">
          <thead>
            <tr><th>Account</th><th>Size (bytes)</th><th>Rent (SOL)</th></tr>
          </thead>
          <tbody>
            <tr><td>SentinelConfig</td><td>~680</td><td>~0.0054</td></tr>
            <tr><td>UserRateState</td><td>~120</td><td>~0.0016</td></tr>
          </tbody>
        </table>
      </DocsContent>

      <aside className="docs-code-panel">
        <div className="docs-code-panel-inner">
          <CodeBlock filename="state.rs" language="rust">{`#[account]
pub struct SentinelConfig {
    pub authority: Pubkey,
    pub protected_program: Pubkey,
    pub status: u8,
    pub rate_limit: RateLimitParams,
    pub breaker: BreakerParams,
    pub tvl_snapshots: [TvlSnapshot; 16],
    pub snapshot_head: u8,
    pub trip_count: u32,
    pub last_trip_slot: u64,
    pub total_protected_value: u64,
    pub bump: u8,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone)]
pub struct RateLimitParams {
    pub window_seconds: i64,
    pub max_amount: u64,
    pub max_pct_bps: u16,  // basis points
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone)]
pub struct BreakerParams {
    pub drop_threshold_bps: u16,
    pub min_snapshots: u8,
    pub cooldown_slots: u64,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone)]
pub struct TvlSnapshot {
    pub tvl_lamports: u64,
    pub slot: u64,
    pub timestamp: i64,
}`}</CodeBlock>

          <CodeBlock filename="pda.rs" language="rust">{`// SentinelConfig PDA
let (config_pda, bump) = Pubkey::find_program_address(
    &[
        b"sentinel",
        protected_program.key().as_ref(),
    ],
    &sentinel::ID,
);

// UserRateState PDA
let (rate_pda, bump) = Pubkey::find_program_address(
    &[
        b"rate",
        config.key().as_ref(),
        user.key().as_ref(),
    ],
    &sentinel::ID,
);`}</CodeBlock>

          <CodeBlock filename="UserRateState" language="rust">{`#[account]
pub struct UserRateState {
    pub user: Pubkey,
    pub config: Pubkey,
    pub window_start: i64,
    pub amount_withdrawn: u64,
    pub bump: u8,
}`}</CodeBlock>
        </div>
      </aside>
    </>
  );
}
