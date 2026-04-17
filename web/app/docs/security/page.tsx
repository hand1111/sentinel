import DocsContent from "@/components/docs/DocsContent";
import CodeBlock from "@/components/docs/CodeBlock";

export default function SecurityPage() {
  return (
    <>
      <DocsContent
        breadcrumbs={[
          { label: "Docs", href: "/docs" },
          { label: "Security" },
        ]}
      >
        <h1>Security Considerations</h1>
        <p className="docs-lead">
          SENTINEL is designed to reduce exploit damage, not eliminate all
          risk. Understanding its limitations and design decisions is critical
          for protocols relying on it.
        </p>

        <h2 id="edge-cases">Edge Cases</h2>

        <h3>Multi-Wallet Drain</h3>
        <p>
          An attacker who controls many wallets can bypass per-wallet rate
          limits by spreading withdrawals across addresses. SENTINEL mitigates
          this through the circuit breaker — even if individual rate limits
          don&apos;t stop the drain, the aggregate TVL drop will trigger the
          breaker.
        </p>
        <p>
          For this to work, watchers must be pushing snapshots frequently
          enough to detect the drop before the protocol is fully drained. The
          recommended polling interval for high-TVL protocols is 10 seconds.
        </p>

        <h3>Flash Loan Attacks</h3>
        <p>
          A flash loan could temporarily inflate TVL to manipulate the breaker
          threshold. SENTINEL&apos;s snapshot-based approach mitigates this because:
        </p>
        <ul>
          <li>Snapshots are taken at regular intervals, not on-demand</li>
          <li>The breaker compares against historical snapshots, not a single reading</li>
          <li><code>min_snapshots</code> prevents tripping on insufficient data</li>
        </ul>
        <p>
          However, a sustained attack that inflates TVL across multiple snapshot
          intervals could raise the baseline, making a subsequent drain harder
          to detect. Protocols should set conservative thresholds if this vector
          is a concern.
        </p>

        <h3>Oracle Manipulation</h3>
        <p>
          SENTINEL uses raw vault balances, not oracle prices, for TVL
          calculations. This means it&apos;s not vulnerable to oracle manipulation
          attacks. However, it also means the breaker only detects token
          quantity drops, not value drops from price manipulation.
        </p>

        <h3>Watcher Liveness</h3>
        <p>
          If all watchers go offline, snapshots stop being pushed and the
          breaker cannot trip. Protocols should ensure multiple independent
          watchers are running at all times. The on-chain state will still
          show stale snapshots, and the rate limiter continues to work
          independently.
        </p>

        <h2 id="design-decisions">Design Decisions</h2>

        <h3>Why trip() returns Ok(), not Err()</h3>
        <p>
          The <code>trip</code> instruction returns <code>Ok(())</code> even
          when the breaker is already tripped. This is intentional:
        </p>
        <ul>
          <li>
            <strong>Idempotency</strong> — Multiple watchers can call trip
            simultaneously without one failing because another got there first.
          </li>
          <li>
            <strong>No wasted transactions</strong> — In a race condition during
            an exploit, you don&apos;t want watchers paying for failed transactions.
          </li>
          <li>
            <strong>Simplicity</strong> — Watchers don&apos;t need to check breaker
            status before calling trip.
          </li>
        </ul>

        <h3>Why permissionless trip but authority-only resume</h3>
        <p>
          Tripping is an emergency action — speed matters more than permission
          control. Anyone noticing an anomaly should be able to pause the
          protocol immediately.
        </p>
        <p>
          Resuming requires judgment — is the exploit over? Has the root cause
          been fixed? This decision should only be made by the protocol
          authority after investigation.
        </p>

        <h3>Why a ring buffer for snapshots</h3>
        <p>
          A fixed-size ring buffer (16 slots) keeps the account size constant
          and predictable. This avoids the need for reallocations and keeps
          rent costs fixed. 16 snapshots at 30-second intervals gives 8 minutes
          of history — enough to detect anomalous drops without excessive
          storage costs.
        </p>

        <h2 id="limitations">Limitations</h2>
        <ul>
          <li>
            <strong>Does not prevent all exploits</strong> — SENTINEL limits
            damage but cannot prevent smart contract bugs, logic errors, or
            admin key compromises.
          </li>
          <li>
            <strong>Rate limits apply per-wallet</strong> — Sybil attacks with
            many wallets can bypass rate limits (mitigated by the breaker).
          </li>
          <li>
            <strong>Requires active watchers</strong> — The circuit breaker
            depends on external watchers pushing snapshots and calling trip.
          </li>
          <li>
            <strong>Cooldown delay on resume</strong> — Legitimate protocols
            experiencing a bank run cannot instantly resume after a false
            positive trip. The cooldown is a trade-off for security.
          </li>
          <li>
            <strong>Single authority</strong> — The resume function is gated by
            a single authority key. If this key is compromised, the attacker
            can resume a tripped breaker. Use a multisig for the authority in
            production.
          </li>
          <li>
            <strong>No cross-program TVL aggregation</strong> — SENTINEL
            monitors a single vault per config. If your protocol has multiple
            vaults, each needs its own SENTINEL config.
          </li>
        </ul>

        <h2 id="recommendations">Recommendations</h2>
        <div className="docs-callout">
          <strong>Security Best Practices</strong>
          <ul>
            <li>Use a multisig wallet as the SENTINEL authority</li>
            <li>Run at least 3 geographically distributed watchers</li>
            <li>Set conservative thresholds initially, loosen as you gather data</li>
            <li>Monitor watcher uptime — if snapshots stop, investigate immediately</li>
            <li>Test trip and resume flows on devnet regularly</li>
            <li>SENTINEL is a layer of defense, not a replacement for audits</li>
          </ul>
        </div>
      </DocsContent>

      <aside className="docs-code-panel">
        <div className="docs-code-panel-inner">
          <CodeBlock filename="Status values" language="rust">{`// SentinelConfig.status
pub const STATUS_ACTIVE: u8  = 0;  // Normal operation
pub const STATUS_TRIPPED: u8 = 1;  // Breaker tripped
pub const STATUS_PAUSED: u8  = 2;  // Manually paused

// check_breaker rejects when status != 0
// trip sets status to 1
// resume sets status back to 0`}</CodeBlock>

          <CodeBlock filename="trip() idempotency" language="rust">{`pub fn trip(
    ctx: Context<Trip>,
    current_tvl: u64,
    reason: String,
) -> Result<()> {
    let config = &mut ctx.accounts.config;

    // Already tripped? That's fine — return Ok
    if config.status == STATUS_TRIPPED {
        return Ok(());
    }

    // Validate the drop is real
    let avg = calculate_snapshot_average(
        &config.tvl_snapshots,
        config.snapshot_head,
        config.breaker.min_snapshots,
    )?;

    let drop_bps = ((avg - current_tvl) * 10_000) / avg;

    require!(
        drop_bps >= config.breaker.drop_threshold_bps as u64,
        SentinelError::DropBelowThreshold
    );

    config.status = STATUS_TRIPPED;
    config.trip_count += 1;
    config.last_trip_slot = Clock::get()?.slot;

    emit!(BreakerTripped {
        config: config.key(),
        tvl_before: avg,
        tvl_after: current_tvl,
        drop_bps,
        reason,
        watcher: ctx.accounts.watcher.key(),
    });

    Ok(())
}`}</CodeBlock>

          <CodeBlock filename="Multisig authority" language="rust">{`// Use a Squads multisig as authority
// for production deployments
let multisig = Pubkey::from_str(
    "SQuaD...your_multisig_address"
)?;

sentinel::cpi::initialize(
    ctx,
    rate_limit,
    breaker,
)?;

// Later, update_config and resume
// require the multisig to sign`}</CodeBlock>
        </div>
      </aside>
    </>
  );
}
