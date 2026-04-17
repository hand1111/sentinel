import { ShieldCheck, ArrowLeftRight, Lock, Landmark } from "lucide-react";

const TARGETS = [
  {
    title: "Lending Protocols",
    desc: "Rate-limit borrows and withdrawals. Auto-pause when oracle prices deviate — the #1 vector for lending exploits.",
    icon: ShieldCheck,
  },
  {
    title: "DEX / AMM Pools",
    desc: "Cap per-wallet LP removal speed. Trip the breaker when pool ratios move beyond safe bounds.",
    icon: ArrowLeftRight,
  },
  {
    title: "Yield Vaults",
    desc: "Prevent vault-drain attacks by throttling redemptions. Give strategists time to unwind before panic.",
    icon: Lock,
  },
  {
    title: "DAO Treasuries",
    desc: "Add rate limits to treasury disbursements. Even compromised governance can't drain faster than the cap.",
    icon: Landmark,
  },
];

export default function WhoSection() {
  return (
    <section id="who" className="section">
      <div className="section-label">Who integrates</div>
      <h2 className="section-title">Built for every protocol that holds funds.</h2>
      <div className="cards-grid">
        {TARGETS.map((t) => (
          <div key={t.title} className="card">
            <div className="card-icon">
              <t.icon size={28} strokeWidth={1.5} color="var(--amber)" />
            </div>
            <div className="card-title">{t.title}</div>
            <div className="card-text">{t.desc}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
