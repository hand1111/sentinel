export default function MathSection() {
  return (
    <section id="math" className="section">
      <div className="section-label">The math</div>
      <h2 className="section-title">How much does SENTINEL actually save?</h2>
      <p className="section-desc">
        The rate limiter caps how fast any single wallet can withdraw.
        The circuit breaker caps how much the pool can lose before freezing.
        Together, they put a hard ceiling on exploit damage.
      </p>

      <div className="math-example">
        <div className="math-header">
          Example: $100M TVL protocol
        </div>
        <div className="math-grid">
          <div className="math-row">
            <div className="math-label">Rate limit</div>
            <div className="math-value">2% per wallet per 10 min</div>
          </div>
          <div className="math-row">
            <div className="math-label">Circuit breaker threshold</div>
            <div className="math-value">15% TVL drop in 10 min</div>
          </div>
          <div className="math-row">
            <div className="math-label">Max single wallet drain (10 min)</div>
            <div className="math-value amber">$2M</div>
          </div>
          <div className="math-row">
            <div className="math-label">Max total drain before auto-pause</div>
            <div className="math-value amber">$15M</div>
          </div>
          <div className="math-row math-row-highlight">
            <div className="math-label">Without SENTINEL</div>
            <div className="math-value red">$100M in 30 min</div>
          </div>
          <div className="math-row math-row-highlight">
            <div className="math-label">With SENTINEL (worst case)</div>
            <div className="math-value green">$15M, then frozen</div>
          </div>
        </div>
        <div className="math-footer">
          Even in the worst case — multiple wallets draining simultaneously before
          the breaker trips — damage is capped at the threshold. The remaining
          85% is protected.
        </div>
      </div>
    </section>
  );
}
