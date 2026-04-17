import WalletButton from "./WalletButton";

export default function TopBar() {
  return (
    <header className="topbar">
      <div className="topbar-logo">SENTINEL</div>
      <nav className="topbar-nav">
        <a href="#how-it-works" className="topbar-link">
          How it works
        </a>
        <a href="#integration" className="topbar-link">
          Integration
        </a>
        <a href="#faq" className="topbar-link">
          FAQ
        </a>
        <a href="/docs" className="topbar-link">
          Docs
        </a>
        <WalletButton />
      </nav>
    </header>
  );
}
