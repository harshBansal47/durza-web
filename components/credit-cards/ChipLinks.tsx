import Link from "next/link";
import type { CreditCardIssuer, NeedEntry } from "@/lib/credit-cards";

export interface ChipItem {
  slug: string;
  label: string;
  count: number;
}

function ChipLinks({ items, basePath, ariaLabel }: { items: ChipItem[]; basePath: string; ariaLabel: string }) {
  if (!items.length) return null;
  return (
    <nav aria-label={ariaLabel} className="flex flex-wrap gap-2">
      {items.map((item) => (
        <Link
          key={item.slug}
          href={`${basePath}/${item.slug}`}
          className="inline-flex min-h-11 items-center gap-2 rounded-full border border-ledger-line bg-paper-raised px-4 text-xs font-semibold text-ink transition-colors hover:border-ink/40"
        >
          <span>{item.label}</span>
          <span className="rounded-full bg-paper-alt px-2 py-0.5 text-[11px] font-normal text-ink-soft">{item.count}</span>
        </Link>
      ))}
    </nav>
  );
}

export function NeedChips({ needs }: { needs: NeedEntry[] }) {
  return <ChipLinks items={needs} basePath="/credit-cards/need" ariaLabel="Shop by need" />;
}

export function IssuerChips({ issuers }: { issuers: ChipItem[] }) {
  return <ChipLinks items={issuers} basePath="/credit-cards/issuer" ariaLabel="Shop by issuer" />;
}

export function issuerChipItems(issuers: CreditCardIssuer[], counts: Map<string, number>): ChipItem[] {
  const bySlug = new Map<string, ChipItem>();
  for (const issuer of issuers) {
    const count = counts.get(issuer.slug) ?? 0;
    if (count > 0 && !bySlug.has(issuer.slug)) {
      bySlug.set(issuer.slug, { slug: issuer.slug, label: issuer.name, count });
    }
  }
  return [...bySlug.values()].sort((a, b) => a.label.localeCompare(b.label, "en", { sensitivity: "base" }));
}
