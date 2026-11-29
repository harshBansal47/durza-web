import Link from "next/link";
import CardArt from "@/components/credit-cards/CardArt";
import CreditCardCta from "@/components/credit-cards/CreditCardCta";
import NeedTags from "@/components/credit-cards/NeedTags";
import { keyNumbers, type CardSrc, type CreditCard } from "@/lib/credit-cards";

/** Art-first discovery tile. Both actions are always visible and clearly separate. */
export default function CreditCardTile({
  card,
  compact = false,
  src = "hub-grid",
  priority = false,
}: {
  card: CreditCard;
  compact?: boolean;
  src?: CardSrc;
  priority?: boolean;
}) {
  const numbers = keyNumbers(card);
  return (
    <article
      className={`group relative isolate flex h-full flex-col overflow-hidden rounded-[1.5rem] border border-ledger-line bg-paper-raised shadow-[var(--shadow-hairline)] transition-shadow hover:shadow-md ${
        compact ? "p-4" : "p-4 sm:p-5"
      }`}
    >
      <div className="pointer-events-none relative z-0 flex flex-1 flex-col">
        <CardArt
          card={card}
          variant={compact ? "compact" : "tile"}
          priority={priority}
          className="transition-transform duration-200 group-hover:-translate-y-0.5 motion-reduce:transform-none motion-reduce:transition-none"
        />
        <div className="mt-4 min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft">{card.issuer.name}</p>
          <h3 className="mt-1 break-words font-serif text-xl leading-tight text-ink">{card.name}</h3>
          <NeedTags card={card} compact={compact} asLinks={false} />
          {numbers.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-2">
              {numbers.map((item) => (
                <li
                  key={item.fact_type}
                  className="max-w-full break-words rounded-full border border-ledger-line bg-paper-alt px-3 py-1 text-xs text-ink"
                >
                  <span className="font-medium text-ink-soft">{item.label}</span> {item.value}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <Link
        href={`/credit-cards/${card.slug}`}
        aria-label={`See costs and eligibility for ${card.name}`}
        className="absolute inset-0 z-10 flex items-end p-4 sm:p-5"
      >
        <span className="mr-auto inline-flex min-h-11 items-center text-xs font-semibold text-inkblue underline-offset-4 group-hover:underline">
          See costs and eligibility
        </span>
      </Link>
      <div className="relative z-20 mt-3 flex justify-end">
        <CreditCardCta card={card} placement={src} className="px-4 text-xs" />
      </div>
    </article>
  );
}
