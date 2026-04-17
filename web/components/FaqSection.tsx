const faqs = [
  {
    q: "What happens to normal users?",
    a: "Nothing changes for 99% of withdrawals. The rate limiter only kicks in when a single wallet tries to withdraw an unusually large percentage of a pool's TVL in a short window. Normal users never hit the cap.",
  },
  {
    q: "Can the authority rug by pausing forever?",
    a: "The authority is designed to be a multisig or governance contract. Pausing is automatic and transparent on-chain. The authority can only resume, not redirect funds. The protocol itself never takes custody.",
  },
  {
    q: "What's the Watcher Network?",
    a: "Permissionless bots that monitor TVL changes and oracle deviations. When a watcher detects anomalous activity, they submit a snapshot or trip transaction. The first watcher to detect gets rewarded.",
  },
  {
    q: "How is this different from OpenZeppelin's Pausable?",
    a: "Pausable requires a human to call pause(). SENTINEL auto-pauses based on on-chain conditions. It also adds per-wallet rate limiting, which Pausable doesn't offer. And it works on Solana, not EVM.",
  },
  {
    q: "Is SENTINEL audited?",
    a: "SENTINEL is currently deployed on Solana devnet with 8/8 tests passing. A formal audit will be conducted before mainnet deployment. The codebase is open source for review.",
  },
  {
    q: "What does integration cost?",
    a: "SENTINEL is permissionless and free to integrate. Protocols pay standard Solana transaction fees for CPI calls. There are no protocol fees, no token requirements, and no governance overhead.",
  },
];

export default function FaqSection() {
  return (
    <section id="faq" className="section">
      <div className="section-label">FAQ</div>
      <h2 className="section-title">Common questions</h2>
      <div className="faq-list">
        {faqs.map((f) => (
          <div key={f.q} className="faq-item">
            <div className="faq-question">{f.q}</div>
            <div className="faq-answer">{f.a}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
