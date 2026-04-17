import type { Metadata } from "next";
import DocsSidebar from "@/components/docs/DocsSidebar";
import DocsLayout from "@/components/docs/DocsLayout";

export const metadata: Metadata = {
  title: "Documentation",
  description: "SENTINEL protocol documentation — architecture, instructions, integration guides, and security considerations.",
};

export default function DocsRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <DocsLayout>
      <DocsSidebar />
      {children}
    </DocsLayout>
  );
}
