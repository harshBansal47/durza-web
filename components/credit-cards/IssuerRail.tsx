"use client";

import { useEffect, useState } from "react";
import { slugify } from "@/lib/credit-cards";

export default function IssuerRail({ sections }: { sections: { name: string; count: number }[] }) {
  const [active, setActive] = useState(sections[0]?.name);
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        entries
          .filter((e) => e.isIntersecting)
          .forEach((e) => setActive(e.target.id.replace("issuer-", "")));
      },
      { rootMargin: "-20% 0px -70% 0px" },
    );
    sections.forEach((s) => {
      const el = document.getElementById(`issuer-${slugify(s.name)}`);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, [sections]);
  return (
    <nav aria-label="Browse by issuer" className="sticky top-14 z-30 -mx-4 overflow-x-auto bg-paper/90 px-4 backdrop-blur">
      <ul className="flex gap-2 py-2">
        {sections.map((s) => (
          <li key={s.name} className="shrink-0">
            <a
              href={`#issuer-${slugify(s.name)}`}
              aria-current={active === s.name ? "true" : undefined}
              className={`inline-flex min-h-11 items-center rounded-full border px-4 text-xs font-semibold ${
                active === s.name ? "border-ink bg-ink text-paper" : "border-ledger-line text-ink-soft"
              }`}
            >
              {s.name} <span className="ml-1 opacity-60">{s.count}</span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
