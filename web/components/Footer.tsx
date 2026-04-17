import { LINKS } from "@/config/site";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div className="footer-brand">SENTINEL</div>
        <div className="footer-links">
          <a
            href={LINKS.github}
            target="_blank"
            rel="noopener noreferrer"
            className="footer-link"
          >
            GitHub
          </a>
          <a
            href={LINKS.explorer}
            target="_blank"
            rel="noopener noreferrer"
            className="footer-link"
          >
            Explorer
          </a>
        </div>
        <div className="footer-text">
          Permissionless circuit breaker for Solana DeFi.
        </div>
      </div>
    </footer>
  );
}
