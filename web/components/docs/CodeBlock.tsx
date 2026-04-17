"use client";

import { useState } from "react";

interface CodeBlockProps {
  filename?: string;
  language?: string;
  children: string;
}

export default function CodeBlock({ filename, language, children }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(children);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="docs-code-block">
      {(filename || language) && (
        <div className="docs-code-header">
          <span className="docs-code-filename">{filename}</span>
          <div className="docs-code-header-right">
            {language && <span className="docs-code-lang">{language}</span>}
            <button className="docs-code-copy" onClick={handleCopy}>
              {copied ? "Copied!" : "Copy"}
            </button>
          </div>
        </div>
      )}
      <div className="docs-code-body">
        <pre><code>{children}</code></pre>
      </div>
    </div>
  );
}
