import { ReactNode } from "react";

interface DocsContentProps {
  breadcrumbs?: { label: string; href?: string }[];
  children: ReactNode;
}

export default function DocsContent({ breadcrumbs, children }: DocsContentProps) {
  return (
    <main className="docs-content">
      {breadcrumbs && breadcrumbs.length > 0 && (
        <div className="docs-breadcrumbs">
          {breadcrumbs.map((crumb, i) => (
            <span key={i}>
              {i > 0 && <span className="docs-breadcrumb-sep">/</span>}
              {crumb.href ? (
                <a href={crumb.href} className="docs-breadcrumb-link">{crumb.label}</a>
              ) : (
                <span className="docs-breadcrumb-current">{crumb.label}</span>
              )}
            </span>
          ))}
        </div>
      )}
      <div className="docs-prose">{children}</div>
    </main>
  );
}
