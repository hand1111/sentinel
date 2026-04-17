"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_SECTIONS = [
  {
    title: "Getting Started",
    items: [{ label: "Overview", href: "/docs" }],
  },
  {
    title: "Architecture",
    items: [{ label: "Account Structure", href: "/docs/architecture" }],
  },
  {
    title: "Reference",
    items: [
      { label: "Instructions", href: "/docs/instructions" },
      { label: "Configuration", href: "/docs/configuration" },
    ],
  },
  {
    title: "Guides",
    items: [
      { label: "Integration", href: "/docs/integration" },
      { label: "Running Watchers", href: "/docs/watchers" },
    ],
  },
  {
    title: "Security",
    items: [{ label: "Considerations", href: "/docs/security" }],
  },
];

export default function DocsSidebar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <>
      <button
        className="docs-sidebar-toggle"
        onClick={() => setMobileOpen(!mobileOpen)}
        aria-label="Toggle navigation"
      >
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
          <path d="M3 5h14M3 10h14M3 15h14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </button>
      {mobileOpen && (
        <div className="docs-sidebar-overlay" onClick={() => setMobileOpen(false)} />
      )}
      <aside className={`docs-sidebar ${mobileOpen ? "docs-sidebar--open" : ""}`}>
        <div className="docs-sidebar-header">
          <Link href="/" className="docs-sidebar-brand">SENTINEL</Link>
          <span className="docs-sidebar-badge">Docs</span>
        </div>
        <nav className="docs-sidebar-nav">
          {NAV_SECTIONS.map((section) => (
            <div key={section.title} className="docs-sidebar-section">
              <div className="docs-sidebar-section-title">{section.title}</div>
              {section.items.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`docs-sidebar-link ${pathname === item.href ? "docs-sidebar-link--active" : ""}`}
                  onClick={() => setMobileOpen(false)}
                >
                  {item.label}
                </Link>
              ))}
            </div>
          ))}
        </nav>
      </aside>
    </>
  );
}
