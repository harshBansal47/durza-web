import Link from "next/link";
import { ArrowRight } from "lucide-react";
import CreditCardImage from "@/components/credit-cards/CreditCardImage";
import { orderedFacts, FACT_LABELS, type CreditCard } from "@/lib/credit-cards";

/** Compact discovery card shared by the hub, issuer pages and bank-offers block. */
export default function CreditCardCard({
  card,
  compact = false,
}: {
  card: CreditCard;
  compact?: boolean;
}) {
  const highlights = orderedFacts(card).slice(0, compact ? 2 : 3);
  return (
    <article
      className={`flex h-full flex-col rounded-2xl border border-ledger-line bg-paper-raised transition-colors hover:border-inkblue/40 ${
        compact ? "p-4" : "p-5"
      }`}
    >
      <div className="flex items-start gap-4">
        <CreditCardImage card={card} variant="320" className="h-16 w-24 shrink-0 rounded-lg border border-ledger-line" />
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-inkblue">
            {card.issuer.name}
          </p>
          <h2 className="mt-1 font-serif text-lg font-medium leading-snug text-ink">
            <Link href={`/credit-cards/${card.slug}`} className="hover:underline">
              {card.name}
            </Link>
          </h2>
        </div>
      </div>
      <dl className="mt-4 space-y-1.5 text-sm">
        {highlights.map((fact) => (
          <div key={fact.fact_type} className="flex justify-between gap-3">
            <dt className="text-ink-soft">{FACT_LABELS[fact.fact_type] ?? fact.fact_type}</dt>
            <dd className="text-right font-medium text-ink">{fact.value}</dd>
          </div>
        ))}
      </dl>
      {card.publication.stale && (
        <p className="mt-3 rounded-lg bg-rust-soft px-2.5 py-1.5 text-[11px] leading-4 text-rust">
          Re-verification due — check the detail page before applying.
        </p>
      )}
      <Link
        href={`/credit-cards/${card.slug}`}
        className="mt-auto inline-flex items-center gap-1.5 pt-5 text-sm font-semibold text-inkblue hover:underline"
      >
        View verified details
        <ArrowRight aria-hidden="true" className="h-4 w-4" />
      </Link>
    </article>
  );
}
