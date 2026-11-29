import CreditCardCard from "@/components/credit-cards/CreditCardCard";
import type { CreditCard } from "@/lib/credit-cards";

export function sortCards(cards: CreditCard[]): CreditCard[] {
  return [...cards].sort(
    (a, b) =>
      a.issuer.name.localeCompare(b.issuer.name, "en", { sensitivity: "base" }) ||
      a.name.localeCompare(b.name, "en", { sensitivity: "base" }),
  );
}

/** Flat grid used for the small bank-offers discovery block. */
export default function CreditCardsGrid({
  cards,
  compact = false,
}: {
  cards: CreditCard[];
  compact?: boolean;
}) {
  return (
    <div
      className={`grid gap-4 ${
        compact ? "sm:grid-cols-2 xl:grid-cols-3" : "sm:grid-cols-2 lg:grid-cols-3"
      }`}
    >
      {sortCards(cards).map((card) => (
        <CreditCardCard key={card.id} card={card} compact={compact} />
      ))}
    </div>
  );
}
