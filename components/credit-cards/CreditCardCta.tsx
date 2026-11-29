import { ArrowUpRight } from "lucide-react";
import {
  cardGoHref,
  ctaAccessibleLabel,
  ctaLabel,
  type CreditCard,
} from "@/lib/credit-cards";

/**
 * The only outbound action on a card page. The href is always the internal
 * neutral redirect; the destination is resolved server-side and never appears
 * in HTML, client data, or a bundle.
 */
export default function CreditCardCta({
  card,
  placement = "card-page-hero",
  className = "",
}: {
  card: CreditCard;
  placement?: "card-page-hero" | "card-page-sticky";
  className?: string;
}) {
  return (
    <a
      href={cardGoHref(card.slug, placement)}
      target="_blank"
      rel="sponsored nofollow noopener"
      aria-label={ctaAccessibleLabel(card)}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-paper transition-colors hover:bg-inkblue ${className}`}
    >
      {ctaLabel(card.issuer.name)}
      <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
    </a>
  );
}
