import Link from "next/link";
import { CARD_SORT_MODES, type CardSortMode } from "@/lib/credit-cards";

/** Server-rendered links. Commission never participates in ordering. */
export default function SortBar({ active, basePath }: { active: CardSortMode; basePath: string }) {
  return (
    <nav aria-label="Sort credit cards" className="flex flex-wrap items-center gap-2">
      <span className="mr-1 text-xs font-semibold uppercase tracking-wide text-ink-soft">Sort by</span>
      {CARD_SORT_MODES.map((item) => {
        const selected = item.mode === active;
        return (
          <Link
            key={item.mode}
            href={item.query ? `${basePath}?sort=${item.query}` : basePath}
            aria-current={selected ? "page" : undefined}
            className={`inline-flex min-h-11 items-center rounded-full border px-4 text-xs font-semibold transition-colors ${
              selected
                ? "border-ink bg-ink text-paper"
                : "border-ledger-line bg-paper-raised text-ink hover:border-ink/40"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
