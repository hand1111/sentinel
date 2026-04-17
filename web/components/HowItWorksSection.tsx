import { Gauge, OctagonX } from "lucide-react";

export default function HowItWorksSection() {
  return (
    <section id="how-it-works" className="section">
      <div className="section-label">How it works</div>
      <h2 className="section-title">Two layers of protection</h2>
      <div className="cards-grid">
        <div className="card">
          <div className="card-icon">
            <Gauge size={28} strokeWidth={1.5} color="var(--amber)" />
          </div>
          <h3 className="card-title">Rate Limiter</h3>
          <p className="card-text">
            Each wallet is capped at withdrawing X% of a pool&rsquo;s TVL within
            a sliding window (e.g., 2% per 10 minutes). Normal users withdraw
            without issues &mdash; just slower for unusually large amounts.
            Hackers can&rsquo;t drain fast enough, giving teams critical response
            time.
          </p>
        </div>
        <div className="card">
          <div className="card-icon">
            <OctagonX size={28} strokeWidth={1.5} color="var(--red)" />
          </div>
          <h3 className="card-title">Circuit Breaker</h3>
          <p className="card-text">
            If total TVL drops beyond a threshold (e.g., 15% in 10 minutes), or
            oracle prices deviate more than 20%, the protocol auto-pauses. Only
            the authority (multisig) can resume after review. No human needed to
            pull the trigger.
          </p>
        </div>
      </div>
    </section>
  );
}
