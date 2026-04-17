import DocsContent from "@/components/docs/DocsContent";
import CodeBlock from "@/components/docs/CodeBlock";
import Link from "next/link";

export default function DocsOverview() {
  return (
    <>
      <DocsContent breadcrumbs={[{ label: "Docs" }]}>
        <h1>SENTINEL Documentation</h1>
        <p className="docs-lead">
          SENTINEL is a permissionless circuit breaker protocol for Solana DeFi.
          It provides two complementary protection mechanisms that protocols can
          integrate via CPI to defend against exploits in real time.
        </p>

        <h2 id="what-is-sentinel">What is SENTINEL?</h2>
        <p>
          When a DeFi protocol gets exploited, the damage usually happens in
          minutes. SENTINEL gives protocols an automated kill switch — rate
          limiting individual withdrawals and auto-pausing when TVL drops
          anomalously. No multisig required, no governance vote needed.
        </p>

        <div className="docs-feature-grid">
          <div className="docs-feature-card">
            <div className="docs-feature-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            </div>
            <h3>Rate Limiter</h3>
            <p>
              Per-wallet withdrawal caps over a configurable time window.
              Prevents any single address from draining a protocol in one
              transaction. Limits reset automatically after the window expires.
            </p>
          </div>
          <div className="docs-feature-card">
            <div className="docs-feature-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>
            </div>
            <h3>Circuit Breaker</h3>
            <p>
              Monitors TVL via periodic snapshots. When TVL drops beyond a
              configured threshold, any watcher can trip the breaker, pausing
              withdrawals until the authority resumes.
            </p>
          </div>
        </div>

        <h2 id="program-id">Program ID</h2>
        <p>
          SENTINEL is deployed on <strong>Solana devnet</strong>:
        </p>
        <div className="docs-inline-code">
          7usDJL9mqBuhSJXmtZM2GoFHtWTEqccJJTXYLTxyGtkh
        </div>

        <h2 id="instructions">Instructions</h2>
        <p>The program exposes 7 instructions:</p>
        <table className="docs-table">
          <thead>
            <tr>
              <th>Instruction</th>
              <th>Purpose</th>
            </tr>
          </thead>
          <tbody>
            <tr><td><code>initialize</code></td><td>Deploy a new SENTINEL config for your protocol</td></tr>
            <tr><td><code>update_config</code></td><td>Modify rate limit or breaker parameters</td></tr>
            <tr><td><code>check_rate</code></td><td>CPI call to enforce per-wallet rate limits</td></tr>
            <tr><td><code>check_breaker</code></td><td>CPI call to verify circuit breaker is not tripped</td></tr>
            <tr><td><code>trip</code></td><td>Trip the circuit breaker (permissionless)</td></tr>
            <tr><td><code>resume</code></td><td>Resume operations after a trip (authority only)</td></tr>
            <tr><td><code>update_snapshot</code></td><td>Push a new TVL snapshot (permissionless)</td></tr>
          </tbody>
        </table>

        <h2 id="next-steps">Next Steps</h2>
        <div className="docs-link-grid">
          <Link href="/docs/architecture" className="docs-link-card">
            <strong>Architecture</strong>
            <span>Account structures, PDAs, and data model</span>
          </Link>
          <Link href="/docs/instructions" className="docs-link-card">
            <strong>Instructions Reference</strong>
            <span>Detailed reference for all 7 instructions</span>
          </Link>
          <Link href="/docs/integration" className="docs-link-card">
            <strong>Integration Guide</strong>
            <span>Step-by-step guide to add SENTINEL to your protocol</span>
          </Link>
          <Link href="/docs/watchers" className="docs-link-card">
            <strong>Running Watchers</strong>
            <span>Monitor protocols and earn rewards</span>
          </Link>
        </div>
      </DocsContent>

      <aside className="docs-code-panel">
        <div className="docs-code-panel-inner">
          <CodeBlock filename="Cargo.toml" language="toml">{`[dependencies]
sentinel = { version = "0.1.0", features = ["cpi"] }

[dev-dependencies]
litesvm = "0.10"
anchor-lang = "0.31"`}</CodeBlock>

          <CodeBlock filename="Quick Start" language="rust">{`// 1. Initialize SENTINEL for your protocol
sentinel::cpi::initialize(
    ctx,
    rate_limit_params,
    breaker_params,
)?;

// 2. Add CPI checks to your withdraw
sentinel::cpi::check_rate(ctx, amount, vault_balance)?;
sentinel::cpi::check_breaker(ctx, vault_balance)?;

// 3. Watchers monitor your TVL
// If anomalous drop detected → trip()
// Authority can resume() when safe`}</CodeBlock>
        </div>
      </aside>
    </>
  );
}
