"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

/** Copy a promo code, then (optionally) open the tracked store link. Never auto-redirects without a click. */
export default function CodeButton({ code, href }: { code: string; href?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard?.writeText(code);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
        if (href) window.setTimeout(() => window.open(href, "_blank", "noopener,noreferrer"), 650);
      }}
      aria-label={copied ? `Code ${code} copied` : `Copy code ${code}${href ? " and open the store" : ""}`}
      className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-dashed border-verified-ink/40 bg-verified-soft px-3 font-mono text-sm font-bold tracking-wider text-verified-ink transition hover:bg-white"
    >
      {copied ? <Check aria-hidden="true" className="h-4 w-4" /> : <Copy aria-hidden="true" className="h-4 w-4" />}
      <span>{copied ? "Copied" : code}</span>
    </button>
  );
}
