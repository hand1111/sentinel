import { Eye, Database, Zap } from "lucide-react";

const ICONS = [Eye, Database, Zap];

export default function WatcherSection() {
  return (
    <section id="watchers" className="section">
      <div className="section-label">Infrastructure</div>
      <h2 className="section-title">The Watcher Network</h2>
      <p className="section-desc">
        Solana programs can&rsquo;t execute themselves — they need someone to
        call them. Watchers are permissionless bots that monitor protected
        protocols and keep SENTINEL&rsquo;s data fresh.
      </p>

      <div className="watcher-steps">
        <div className="watcher-step">
          <div className="watcher-icon-row">
            <Eye size={22} strokeWidth={1.5} color="var(--amber)" />
            <span className="watcher-num">01</span>
          </div>
          <h3 className="watcher-step-title">Monitor</h3>
          <p className="watcher-step-text">
            Every 30 seconds, a watcher queries the protected protocol&rsquo;s
            vault balance via RPC and compares it against on-chain snapshots.
          </p>
        </div>
        <div className="watcher-step">
          <div className="watcher-icon-row">
            <Database size={22} strokeWidth={1.5} color="var(--amber)" />
            <span className="watcher-num">02</span>
          </div>
          <h3 className="watcher-step-title">Snapshot</h3>
          <p className="watcher-step-text">
            Watchers call <code>update_snapshot</code> to push TVL readings into
            SENTINEL&rsquo;s on-chain ring buffer — building the baseline the
            circuit breaker compares against.
          </p>
        </div>
        <div className="watcher-step">
          <div className="watcher-icon-row">
            <Zap size={22} strokeWidth={1.5} color="var(--amber)" />
            <span className="watcher-num">03</span>
          </div>
          <h3 className="watcher-step-title">Trip</h3>
          <p className="watcher-step-text">
            If a watcher detects TVL dropping faster than the configured threshold,
            they call <code>trip</code>. The first watcher to trip gets rewarded.
            Everyone else benefits from the protection.
          </p>
        </div>
      </div>

      <div className="watcher-note">
        Anyone can run a watcher. The bot is a simple Node.js script — 40 lines
        of code, no special hardware. Competitive rewards mean more watchers,
        which means faster detection.
      </div>
    </section>
  );
}
