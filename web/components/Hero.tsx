import { LINKS } from "@/config/site";

export default function Hero() {
  return (
    <section className="hero">
      <h1 className="hero-headline">
        DeFi&rsquo;s <span className="accent">circuit breaker.</span>
      </h1>
      <p className="hero-subtitle">
        DeFi protocols hold billions with no automatic stop button. When an
        exploit hits, teams scramble to pause manually — by then, the funds
        are gone. SENTINEL rate-limits withdrawals and auto-pauses before
        the damage spreads.
      </p>
      <div className="hero-actions">
        <a
          href={LINKS.explorer}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-primary"
        >
          View on Explorer
        </a>
        <a
          href={LINKS.github}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-secondary"
        >
          GitHub
        </a>
      </div>
    </section>
  );
}
