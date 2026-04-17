import DocsContent from "@/components/docs/DocsContent";
import CodeBlock from "@/components/docs/CodeBlock";

export default function ConfigurationPage() {
  return (
    <>
      <DocsContent
        breadcrumbs={[
          { label: "Docs", href: "/docs" },
          { label: "Configuration" },
        ]}
      >
        <h1>Configuration</h1>
        <p className="docs-lead">
          SENTINEL is configured through two parameter structs passed during
          initialization. These control the rate limiter and circuit breaker
          behavior. All parameters can be updated post-deployment by the
          authority.
        </p>

        <h2 id="rate-limit-params">RateLimitParams</h2>
        <table className="docs-table">
          <thead>
            <tr><th>Parameter</th><th>Type</th><th>Description</th><th>Recommended</th></tr>
          </thead>
          <tbody>
            <tr>
              <td><code>window_seconds</code></td>
              <td>i64</td>
              <td>Duration of the rate limit window in seconds. After this period, the per-user counter resets.</td>
              <td>3600 (1 hour)</td>
            </tr>
            <tr>
              <td><code>max_amount</code></td>
              <td>u64</td>
              <td>Maximum withdrawal amount per wallet per window, in lamports.</td>
              <td>Protocol-dependent</td>
            </tr>
            <tr>
              <td><code>max_pct_bps</code></td>
              <td>u16</td>
              <td>Maximum withdrawal as a percentage of TVL, in basis points (100 bps = 1%).</td>
              <td>500 (5%)</td>
            </tr>
          </tbody>
        </table>

        <h3 id="rate-limit-behavior">Behavior</h3>
        <p>
          The rate limiter enforces <strong>both</strong> the absolute amount
          and percentage limits. A withdrawal fails if it would exceed either
          threshold. The stricter limit wins.
        </p>
        <p>
          Windows are per-user. User A and User B each get their own independent
          window and counter. When a window expires, the counter resets to zero
          on the next withdrawal — no explicit reset transaction needed.
        </p>

        <h2 id="breaker-params">BreakerParams</h2>
        <table className="docs-table">
          <thead>
            <tr><th>Parameter</th><th>Type</th><th>Description</th><th>Recommended</th></tr>
          </thead>
          <tbody>
            <tr>
              <td><code>drop_threshold_bps</code></td>
              <td>u16</td>
              <td>TVL drop percentage that triggers the breaker, in basis points.</td>
              <td>1500 (15%)</td>
            </tr>
            <tr>
              <td><code>min_snapshots</code></td>
              <td>u8</td>
              <td>Minimum number of snapshots required before the breaker can trip. Prevents false positives on fresh deployments.</td>
              <td>3</td>
            </tr>
            <tr>
              <td><code>cooldown_slots</code></td>
              <td>u64</td>
              <td>Number of Solana slots that must elapse after a trip before the authority can resume.</td>
              <td>100 (~40 seconds)</td>
            </tr>
          </tbody>
        </table>

        <h3 id="breaker-behavior">Behavior</h3>
        <p>
          The circuit breaker compares the current TVL against the average of
          recent snapshots. If the drop exceeds <code>drop_threshold_bps</code>,
          the breaker can be tripped by any watcher.
        </p>
        <p>
          After a trip, the authority must wait <code>cooldown_slots</code>{" "}
          before calling <code>resume</code>. This prevents premature resumption
          during an ongoing exploit.
        </p>

        <h2 id="tuning">Tuning Guide</h2>

        <h3>Conservative (High-TVL protocols)</h3>
        <table className="docs-table">
          <thead><tr><th>Parameter</th><th>Value</th><th>Rationale</th></tr></thead>
          <tbody>
            <tr><td>window_seconds</td><td>7200</td><td>2-hour windows reduce burst risk</td></tr>
            <tr><td>max_pct_bps</td><td>200</td><td>2% per wallet per window</td></tr>
            <tr><td>drop_threshold_bps</td><td>1000</td><td>10% drop triggers breaker</td></tr>
            <tr><td>cooldown_slots</td><td>500</td><td>~3 minutes mandatory pause</td></tr>
          </tbody>
        </table>

        <h3>Moderate (Standard protocols)</h3>
        <table className="docs-table">
          <thead><tr><th>Parameter</th><th>Value</th><th>Rationale</th></tr></thead>
          <tbody>
            <tr><td>window_seconds</td><td>3600</td><td>1-hour standard window</td></tr>
            <tr><td>max_pct_bps</td><td>500</td><td>5% per wallet per window</td></tr>
            <tr><td>drop_threshold_bps</td><td>1500</td><td>15% drop triggers breaker</td></tr>
            <tr><td>cooldown_slots</td><td>100</td><td>~40 seconds mandatory pause</td></tr>
          </tbody>
        </table>

        <h3>Permissive (Low-TVL or testing)</h3>
        <table className="docs-table">
          <thead><tr><th>Parameter</th><th>Value</th><th>Rationale</th></tr></thead>
          <tbody>
            <tr><td>window_seconds</td><td>900</td><td>15-minute windows for flexibility</td></tr>
            <tr><td>max_pct_bps</td><td>1000</td><td>10% per wallet per window</td></tr>
            <tr><td>drop_threshold_bps</td><td>2500</td><td>25% drop triggers breaker</td></tr>
            <tr><td>cooldown_slots</td><td>50</td><td>~20 seconds mandatory pause</td></tr>
          </tbody>
        </table>

        <div className="docs-callout">
          <strong>Important</strong>
          <p>
            Setting <code>max_pct_bps</code> too low can interfere with
            legitimate large withdrawals. Setting <code>drop_threshold_bps</code>{" "}
            too low causes false positives from normal market activity. Monitor
            your protocol&apos;s withdrawal patterns before tightening parameters.
          </p>
        </div>
      </DocsContent>

      <aside className="docs-code-panel">
        <div className="docs-code-panel-inner">
          <CodeBlock filename="Conservative config" language="rust">{`sentinel::cpi::initialize(
    ctx,
    RateLimitParams {
        window_seconds: 7200,          // 2 hours
        max_amount: 50_000_000_000,    // 50 SOL
        max_pct_bps: 200,              // 2% of TVL
    },
    BreakerParams {
        drop_threshold_bps: 1000,      // 10% drop
        min_snapshots: 5,
        cooldown_slots: 500,           // ~3 min
    },
)?;`}</CodeBlock>

          <CodeBlock filename="Standard config" language="rust">{`sentinel::cpi::initialize(
    ctx,
    RateLimitParams {
        window_seconds: 3600,          // 1 hour
        max_amount: 100_000_000_000,   // 100 SOL
        max_pct_bps: 500,              // 5% of TVL
    },
    BreakerParams {
        drop_threshold_bps: 1500,      // 15% drop
        min_snapshots: 3,
        cooldown_slots: 100,           // ~40 sec
    },
)?;`}</CodeBlock>

          <CodeBlock filename="update_config" language="rust">{`// Update parameters after deployment
sentinel::cpi::update_config(
    CpiContext::new(
        sentinel_program.to_account_info(),
        UpdateConfig {
            authority: authority.to_account_info(),
            config: sentinel_config.to_account_info(),
        },
    ),
    Some(RateLimitParams {
        window_seconds: 1800,
        max_amount: 200_000_000_000,
        max_pct_bps: 800,
    }),
    Some(BreakerParams {
        drop_threshold_bps: 2000,
        min_snapshots: 4,
        cooldown_slots: 200,
    }),
)?;`}</CodeBlock>

          <CodeBlock filename="Basis points reference" language="text">{`Basis Points (bps) to Percentage:
  100 bps  =  1%
  200 bps  =  2%
  500 bps  =  5%
 1000 bps  = 10%
 1500 bps  = 15%
 2500 bps  = 25%
 5000 bps  = 50%
10000 bps  = 100%`}</CodeBlock>
        </div>
      </aside>
    </>
  );
}
