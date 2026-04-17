import { ReactNode } from "react";

interface DocsLayoutProps {
  children: ReactNode;
}

export default function DocsLayout({ children }: DocsLayoutProps) {
  return <div className="docs-layout">{children}</div>;
}
