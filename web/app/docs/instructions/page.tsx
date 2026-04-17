import DocsContent from "@/components/docs/DocsContent";
import CodeBlock from "@/components/docs/CodeBlock";

export default function InstructionsPage() {
  return (
    <>
      <DocsContent
        breadcrumbs={[
          { label: "Docs", href: "/docs" },
          { label: "Instructions" },
        ]}
      >
        <h1>Instructions Reference</h1>
        <p className="docs-lead">
          Complete reference for all 7 SENTINEL program instructions. Each
          section details the parameters, required accounts, behavior, and error
          conditions.
        </p>

        <h2 id="initialize">initialize</h2>
        <p>
          Creates a new <code>SentinelConfig</code> PDA for a protocol. The
          caller becomes the authority. Can only be called once per protected
          program.
        </p>
        <h3>Accounts</h3>
        <table className="docs-table">
          <thead><tr><th>Name</th><th>Type</th><th>Description</th></tr></thead>
          <tbody>
            <tr><td><code>authority</code></td><td>Signer, Mut</td><td>Pays for account creation, becomes config authority</td></tr>
            <tr><td><code>config</code></td><td>Init, PDA</td><td>SentinelConfig account to create</td></tr>
            <tr><td><code>protected_program</code></td><td>UncheckedAccount</td><td>Program ID to protect</td></tr>
            <tr><td><code>system_program</code></td><td>Program</td><td>System program</td></tr>
          </tbody>
        </table>
        <h3>Parameters</h3>
        <table className="docs-table">
          <thead><tr><th>Name</th><th>Type</th><th>Description</th></tr></thead>
          <tbody>
            <tr><td><code>rate_limit</code></td><td>RateLimitParams</td><td>Rate limiting configuration</td></tr>
            <tr><td><code>breaker</code></td><td>BreakerParams</td><td>Circuit breaker thresholds</td></tr>
          </tbody>
        </table>

        <h2 id="update-config">update_config</h2>
        <p>
          Modifies rate limit or breaker parameters. Authority only. Cannot be
          called while the breaker is tripped.
        </p>
        <h3>Accounts</h3>
        <table className="docs-table">
          <thead><tr><th>Name</th><th>Type</th><th>Description</th></tr></thead>
          <tbody>
            <tr><td><code>authority</code></td><td>Signer</td><td>Must match config.authority</td></tr>
            <tr><td><code>config</code></td><td>Mut</td><td>SentinelConfig to update</td></tr>
          </tbody>
        </table>

        <h2 id="check-rate">check_rate</h2>
        <p>
          The primary CPI call for rate limiting. Checks whether a withdrawal
          would exceed the per-wallet limit for the current window. If the
          window has expired, it resets automatically. Creates the{" "}
          <code>UserRateState</code> account on first call.
        </p>
        <h3>Accounts</h3>
        <table className="docs-table">
          <thead><tr><th>Name</th><th>Type</th><th>Description</th></tr></thead>
          <tbody>
            <tr><td><code>payer</code></td><td>Signer, Mut</td><td>User making the withdrawal</td></tr>
            <tr><td><code>config</code></td><td>Account</td><td>SentinelConfig PDA</td></tr>
            <tr><td><code>user_rate</code></td><td>Init-if-needed, Mut</td><td>UserRateState PDA</td></tr>
            <tr><td><code>system_program</code></td><td>Program</td><td>System program (for init)</td></tr>
          </tbody>
        </table>
        <h3>Parameters</h3>
        <table className="docs-table">
          <thead><tr><th>Name</th><th>Type</th><th>Description</th></tr></thead>
          <tbody>
            <tr><td><code>amount</code></td><td>u64</td><td>Withdrawal amount in lamports</td></tr>
            <tr><td><code>vault_balance</code></td><td>u64</td><td>Current vault balance for percentage checks</td></tr>
          </tbody>
        </table>
        <h3>Errors</h3>
        <ul>
          <li><code>RateLimitExceeded</code> — Withdrawal would exceed the per-wallet cap</li>
          <li><code>PercentageLimitExceeded</code> — Withdrawal exceeds max percentage of TVL</li>
        </ul>

        <h2 id="check-breaker">check_breaker</h2>
        <p>
          CPI call to verify the circuit breaker has not been tripped. This
          should be called alongside <code>check_rate</code> in your withdraw
          instruction. Returns <code>Ok(())</code> if active, returns an error
          if tripped.
        </p>
        <h3>Accounts</h3>
        <table className="docs-table">
          <thead><tr><th>Name</th><th>Type</th><th>Description</th></tr></thead>
          <tbody>
            <tr><td><code>config</code></td><td>Account</td><td>SentinelConfig PDA</td></tr>
          </tbody>
        </table>
        <h3>Parameters</h3>
        <table className="docs-table">
          <thead><tr><th>Name</th><th>Type</th><th>Description</th></tr></thead>
          <tbody>
            <tr><td><code>vault_balance</code></td><td>u64</td><td>Current vault balance for anomaly detection</td></tr>
          </tbody>
        </table>
        <h3>Errors</h3>
        <ul>
          <li><code>BreakerTripped</code> — Circuit breaker is currently active, withdrawals blocked</li>
        </ul>

        <h2 id="trip">trip</h2>
        <p>
          Trips the circuit breaker. This is <strong>permissionless</strong> — any
          account (watcher) can call it, but it will only succeed if the TVL drop
          exceeds the configured threshold. Returns <code>Ok(())</code> even if
          the breaker is already tripped (idempotent by design).
        </p>
        <h3>Accounts</h3>
        <table className="docs-table">
          <thead><tr><th>Name</th><th>Type</th><th>Description</th></tr></thead>
          <tbody>
            <tr><td><code>watcher</code></td><td>Signer</td><td>Any account triggering the trip</td></tr>
            <tr><td><code>config</code></td><td>Mut</td><td>SentinelConfig PDA</td></tr>
          </tbody>
        </table>
        <h3>Parameters</h3>
        <table className="docs-table">
          <thead><tr><th>Name</th><th>Type</th><th>Description</th></tr></thead>
          <tbody>
            <tr><td><code>current_tvl</code></td><td>u64</td><td>Current TVL reading</td></tr>
            <tr><td><code>reason</code></td><td>String</td><td>Human-readable reason for trip (logged)</td></tr>
          </tbody>
        </table>

        <h2 id="resume">resume</h2>
        <p>
          Resumes the protocol after a trip. <strong>Authority only.</strong> Can
          only be called after a cooldown period has elapsed since the last trip.
        </p>
        <h3>Accounts</h3>
        <table className="docs-table">
          <thead><tr><th>Name</th><th>Type</th><th>Description</th></tr></thead>
          <tbody>
            <tr><td><code>authority</code></td><td>Signer</td><td>Must match config.authority</td></tr>
            <tr><td><code>config</code></td><td>Mut</td><td>SentinelConfig PDA</td></tr>
          </tbody>
        </table>
        <h3>Errors</h3>
        <ul>
          <li><code>CooldownNotElapsed</code> — Must wait for cooldown period after trip</li>
          <li><code>NotTripped</code> — Breaker is not currently tripped</li>
        </ul>

        <h2 id="update-snapshot">update_snapshot</h2>
        <p>
          Pushes a new TVL snapshot into the config&apos;s ring buffer. This is
          <strong> permissionless</strong> — watchers call this periodically to
          keep the TVL history current. The ring buffer holds 16 snapshots.
        </p>
        <h3>Accounts</h3>
        <table className="docs-table">
          <thead><tr><th>Name</th><th>Type</th><th>Description</th></tr></thead>
          <tbody>
            <tr><td><code>cranker</code></td><td>Signer</td><td>Any account pushing the snapshot</td></tr>
            <tr><td><code>config</code></td><td>Mut</td><td>SentinelConfig PDA</td></tr>
          </tbody>
        </table>
        <h3>Parameters</h3>
        <table className="docs-table">
          <thead><tr><th>Name</th><th>Type</th><th>Description</th></tr></thead>
          <tbody>
            <tr><td><code>tvl</code></td><td>u64</td><td>Current TVL in lamports</td></tr>
          </tbody>
        </table>
      </DocsContent>

      <aside className="docs-code-panel">
        <div className="docs-code-panel-inner">
          <CodeBlock filename="initialize" language="rust">{`pub fn initialize(
    ctx: Context<Initialize>,
    rate_limit: RateLimitParams,
    breaker: BreakerParams,
) -> Result<()> {
    let config = &mut ctx.accounts.config;
    config.authority = ctx.accounts.authority.key();
    config.protected_program = ctx.accounts.protected_program.key();
    config.status = 0; // Active
    config.rate_limit = rate_limit;
    config.breaker = breaker;
    config.bump = ctx.bumps.config;
    Ok(())
}`}</CodeBlock>

          <CodeBlock filename="check_rate CPI" language="rust">{`// In your protocol's withdraw handler:
sentinel::cpi::check_rate(
    CpiContext::new(
        sentinel_program.to_account_info(),
        CheckRate {
            payer: user.to_account_info(),
            config: sentinel_config.to_account_info(),
            user_rate: user_rate.to_account_info(),
            system_program: system_program.to_account_info(),
        },
    ),
    withdraw_amount,
    vault.amount,
)?;`}</CodeBlock>

          <CodeBlock filename="check_breaker CPI" language="rust">{`sentinel::cpi::check_breaker(
    CpiContext::new(
        sentinel_program.to_account_info(),
        CheckBreaker {
            config: sentinel_config.to_account_info(),
        },
    ),
    vault.amount,
)?;`}</CodeBlock>

          <CodeBlock filename="trip" language="rust">{`// Permissionless — any watcher can call
sentinel::cpi::trip(
    CpiContext::new(
        sentinel_program.to_account_info(),
        Trip {
            watcher: watcher.to_account_info(),
            config: sentinel_config.to_account_info(),
        },
    ),
    current_tvl,
    "TVL drop detected".to_string(),
)?;`}</CodeBlock>

          <CodeBlock filename="resume" language="rust">{`// Authority only
sentinel::cpi::resume(
    CpiContext::new(
        sentinel_program.to_account_info(),
        Resume {
            authority: authority.to_account_info(),
            config: sentinel_config.to_account_info(),
        },
    ),
)?;`}</CodeBlock>

          <CodeBlock filename="update_snapshot" language="rust">{`// Permissionless — watchers push snapshots
sentinel::cpi::update_snapshot(
    CpiContext::new(
        sentinel_program.to_account_info(),
        UpdateSnapshot {
            cranker: cranker.to_account_info(),
            config: sentinel_config.to_account_info(),
        },
    ),
    new anchor::BN(vault_balance),
)?;`}</CodeBlock>
        </div>
      </aside>
    </>
  );
}
