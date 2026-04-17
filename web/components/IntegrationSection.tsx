import {
  TrendingDown,
  Users,
  BarChart3,
  Clock,
  AlertTriangle,
  Radio,
} from "lucide-react";

const SIGNALS = [
  {
    icon: TrendingDown,
    title: "TVL Drop Rate",
    desc: "Monitors total value locked in real-time. If TVL drops faster than the configured threshold, the breaker trips automatically.",
  },
  {
    icon: Users,
    title: "Per-Wallet Volume",
    desc: "Tracks withdrawal amounts per wallet within a sliding time window. Caps individual drain speed without blocking normal users.",
  },
  {
    icon: BarChart3,
    title: "Oracle Price Deviation",
    desc: "Watches price feeds for sudden moves. Price manipulation attacks trigger the breaker before damage is done.",
  },
  {
    icon: Clock,
    title: "Time-Window Snapshots",
    desc: "Watchers push TVL readings into an on-chain ring buffer every 30 seconds. The breaker always has a fresh baseline to compare against.",
  },
  {
    icon: AlertTriangle,
    title: "Coordinated Drain Patterns",
    desc: "Detects when multiple wallets attempt large withdrawals simultaneously — a signature pattern of bot-driven exploits.",
  },
  {
    icon: Radio,
    title: "Watcher Consensus",
    desc: "Permissionless watchers compete to detect threats first. More watchers = faster detection = better protection for everyone.",
  },
];

export default function IntegrationSection() {
  return (
    <section id="integration" className="section">
      <div className="section-label">Signals</div>
      <h2 className="section-title">What SENTINEL watches</h2>
      <p className="section-desc">
        Every signal is checked on-chain, in real-time, with no off-chain
        dependencies. The protocol reacts in the same block the threat appears.
      </p>
      <div className="signals-grid">
        {SIGNALS.map((s) => (
          <div key={s.title} className="signal-card">
            <div className="signal-icon">
              <s.icon size={24} strokeWidth={1.5} color="var(--amber)" />
            </div>
            <h3 className="signal-title">{s.title}</h3>
            <p className="signal-text">{s.desc}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
