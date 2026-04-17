export default function BeforeAfterSection() {
  return (
    <section id="before-after" className="section">
      <div className="section-label">The problem</div>
      <h2 className="section-title">30 minutes. Everything gone.</h2>
      <p className="section-desc">
        An attacker finds a vulnerability and begins draining funds. The
        team doesn&rsquo;t notice for 12 minutes. By the time they assemble
        a multisig to pause the program, nearly everything is gone. This
        isn&rsquo;t hypothetical — it keeps happening.
      </p>

      <div className="ba-grid">
        <div className="ba-card ba-without">
          <div className="ba-badge ba-badge-red">Without SENTINEL</div>
          <ol className="ba-timeline">
            <li><span className="ba-time">00:00</span> Exploit begins</li>
            <li><span className="ba-time">00:01</span> $2M drained</li>
            <li><span className="ba-time">00:05</span> $80M drained</li>
            <li><span className="ba-time">00:12</span> Team notices on Twitter</li>
            <li><span className="ba-time">00:18</span> Team starts multisig process</li>
            <li><span className="ba-time">00:31</span> Program finally paused</li>
            <li className="ba-result ba-result-red">$285M lost</li>
          </ol>
        </div>

        <div className="ba-card ba-with">
          <div className="ba-badge ba-badge-green">With SENTINEL</div>
          <ol className="ba-timeline">
            <li><span className="ba-time">00:00</span> Exploit begins</li>
            <li><span className="ba-time">00:01</span> $2M drained (under rate limit)</li>
            <li>
              <span className="ba-time">00:03</span> Second drain attempt —
              rate limit hit, slowed to 2% per 10 min
            </li>
            <li>
              <span className="ba-time">00:03</span> TVL drop exceeds 15% threshold
              — circuit breaker trips automatically
            </li>
            <li><span className="ba-time">00:03</span> All withdrawals paused</li>
            <li><span className="ba-time">00:04</span> Watcher bot posts alert to X</li>
            <li className="ba-result ba-result-green">$2M lost. $283M saved.</li>
          </ol>
        </div>
      </div>
    </section>
  );
}
