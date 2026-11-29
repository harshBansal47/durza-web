import CreditCardTile from "@/components/credit-cards/CreditCardTile";
import type { CreditCard } from "@/lib/credit-cards";

/** Backward-compatible wrapper: old callers now render the redesigned tile. */
export default function CreditCardCard({
  card,
  compact = false,
}: {
  card: CreditCard;
  compact?: boolean;
}) {
  return <CreditCardTile card={card} compact={compact} src="bank-offers" />;
}
