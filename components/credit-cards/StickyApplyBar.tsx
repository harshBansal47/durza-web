import CardArt from "@/components/credit-cards/CardArt";
import CreditCardCta from "@/components/credit-cards/CreditCardCta";
import type { CreditCard } from "@/lib/credit-cards";

/** Mobile-only Apply bar; the spacer prevents the closing content being hidden. */
export default function StickyApplyBar({ card }: { card: CreditCard }) {
  return (
    <>
      <div className="h-24 md:hidden" aria-hidden="true" />
      <div className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-3 border-t border-ledger-line bg-paper-raised/95 px-4 pb-[max(env(safe-area-inset-bottom),0.5rem)] pt-2 shadow-[0_-8px_24px_rgba(0,0,0,0.06)] backdrop-blur md:hidden">
        <CardArt card={card} variant="sticky" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-semibold text-ink">{card.name}</p>
          <p className="truncate text-[11px] text-ink-soft">{card.issuer.name}</p>
        </div>
        <CreditCardCta card={card} placement="card-page-sticky" className="shrink-0 px-4 text-xs" />
      </div>
    </>
  );
}
