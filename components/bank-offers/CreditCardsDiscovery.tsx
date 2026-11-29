import Link from "next/link";
import { ArrowRight } from "lucide-react";
import CreditCardTile from "@/components/credit-cards/CreditCardTile";
import CardDisclosure from "@/components/credit-cards/CardDisclosure";
import type { CreditCard } from "@/lib/credit-cards";

/**
 * Small, additive discovery block below the existing matcher. It does not
 * change the matcher, add navigation, or imply that a card is recommended.
 */
export default function CreditCardsDiscovery({ cards }: { cards: CreditCard[] }) {
  if (cards.length === 0) return null;
  return (
    <section className="section-panel mt-8 p-6 sm:p-8" aria-labelledby="card-discovery-heading">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ledger-line pb-5">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-inkblue">
            Card details
          </p>
          <h2 id="card-discovery-heading" className="mt-2 font-serif text-2xl font-extrabold text-ink">
            Explore verified card details
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-soft">
            Sourced fees, eligibility and network facts. Alphabetical, never ranked by commission.
          </p>
        </div>
        <Link href="/credit-cards" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-inkblue hover:underline">
          All credit cards <ArrowRight aria-hidden="true" className="h-4 w-4" />
        </Link>
      </div>
      <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((card) => (
          <CreditCardTile key={card.id} card={card} compact src="bank-offers" />
        ))}
      </div>
      <div className="mt-5 max-w-2xl">
        <CardDisclosure compact />
      </div>
    </section>
  );
}
