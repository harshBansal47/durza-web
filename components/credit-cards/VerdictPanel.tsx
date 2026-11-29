import { Check, Minus } from "lucide-react";
import type { CreditCard } from "@/lib/credit-cards";

/** Editor-authored guidance only; nothing here is inferred from card facts. */
export default function VerdictPanel({ card }: { card: CreditCard }) {
  const editorial = card.editorial;
  const suits = editorial?.who_it_may_suit;
  const skip = editorial?.who_should_skip;
  const verdict = editorial?.verdict;
  if (!suits && !skip && !verdict) return null;

  return (
    <section className="rounded-[1.5rem] border border-ledger-line bg-paper-raised p-5 sm:p-6" aria-labelledby="verdict-heading">
      <h2 id="verdict-heading" className="font-serif text-2xl font-medium text-ink">
        Editorial verdict
      </h2>
      {verdict && <p className="mt-3 max-w-3xl text-base leading-7 text-ink">{verdict}</p>}
      <div className="mt-5 grid gap-5 sm:grid-cols-2 sm:divide-x sm:divide-ledger-line">
        {suits && (
          <div className="sm:pr-5">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
              <Check aria-hidden="true" className="h-4 w-4 text-inkblue" />
              Suits you if
            </h3>
            <p className="mt-2 text-sm leading-6 text-ink-soft">{suits}</p>
          </div>
        )}
        {skip && (
          <div className="sm:pl-5">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
              <Minus aria-hidden="true" className="h-4 w-4 text-inkblue" />
              Skip it if
            </h3>
            <p className="mt-2 text-sm leading-6 text-ink-soft">{skip}</p>
          </div>
        )}
      </div>
    </section>
  );
}
