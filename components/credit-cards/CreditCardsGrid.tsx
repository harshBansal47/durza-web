import CreditCardTile from "@/components/credit-cards/CreditCardTile";
import { sortCards as sortCardsInMemory, type CreditCard } from "@/lib/credit-cards";

/** Retained export for existing callers; ordering now lives in one helper. */
export function sortCards(cards: CreditCard[]): CreditCard[] {
  return sortCardsInMemory(cards);
}

export default function CreditCardsGrid({
  cards,
  compact = false,
}: {
  cards: CreditCard[];
  compact?: boolean;
}) {
  return (
    <div className={`grid gap-5 ${compact ? "sm:grid-cols-2 xl:grid-cols-3" : "sm:grid-cols-2 lg:grid-cols-3"}`}>
      {sortCards(cards).map((card) => (
        <CreditCardTile key={card.id} card={card} compact={compact} src="bank-offers" />
      ))}
    </div>
  );
}
