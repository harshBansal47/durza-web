"use client";

import Link from "next/link";
import { Children, useState, type ReactNode } from "react";

/**
 * The only comparative interaction on the site. It never ranks cards; it just
 * collects up to three slugs for an explicitly noindexed comparison page.
 */
export default function ComparePicker({
  cards,
  children,
}: {
  cards: { slug: string; name: string }[];
  children: ReactNode;
}) {
  const [selected, setSelected] = useState<string[]>([]);
  const tiles = Children.toArray(children);
  const chosen = cards.filter((card) => selected.includes(card.slug));
  const href = `/credit-cards/compare?cards=${chosen.map((card) => card.slug).join(",")}`;

  function toggle(slug: string) {
    setSelected((current) => {
      if (current.includes(slug)) return current.filter((item) => item !== slug);
      if (current.length >= 3) return current;
      return [...current, slug];
    });
  }

  return (
    <div>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card, index) => {
          const checked = selected.includes(card.slug);
          const disabled = !checked && selected.length >= 3;
          return (
            <div key={card.slug} className="relative">
              <label
                className={`absolute right-3 top-3 z-20 inline-flex min-h-11 items-center gap-2 rounded-full border border-ledger-line bg-paper-raised/95 px-3 text-xs font-semibold text-ink shadow-[var(--shadow-hairline)] backdrop-blur ${
                  disabled ? "opacity-60" : "cursor-pointer"
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={disabled}
                  onChange={() => toggle(card.slug)}
                  aria-label={`Compare ${card.name}`}
                  className="h-4 w-4 accent-ink"
                />
                Compare
              </label>
              {tiles[index]}
            </div>
          );
        })}
      </div>

      {selected.length > 0 && (
        <div
          className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-3 border-t border-ledger-line bg-paper-raised/95 px-4 pb-[max(env(safe-area-inset-bottom),0.5rem)] pt-3 shadow-[0_-8px_24px_rgba(0,0,0,0.06)] backdrop-blur"
          aria-live="polite"
        >
          <div className="min-w-0">
            <p className="text-sm font-semibold text-ink">
              {selected.length === 1 ? "Compare 1 card" : `Compare ${selected.length} cards`}
            </p>
            <p className="truncate text-xs text-ink-soft">Select 2 to 3 cards to see verified facts side by side.</p>
          </div>
          {chosen.length >= 2 ? (
            <Link
              href={href}
              className="inline-flex min-h-11 shrink-0 items-center rounded-full bg-ink px-5 text-sm font-semibold text-paper"
            >
              Compare {chosen.length} cards
            </Link>
          ) : (
            <span className="inline-flex min-h-11 shrink-0 items-center rounded-full border border-ledger-line px-5 text-sm font-semibold text-ink-soft">
              Compare {chosen.length} card
            </span>
          )}
        </div>
      )}
    </div>
  );
}
