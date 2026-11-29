import { keyNumbers, type CreditCard } from "@/lib/credit-cards";

/** Large numerals for the detail hero, from verified facts only. */
export default function KeyNumbers({ card }: { card: CreditCard }) {
  const numbers = keyNumbers(card);
  if (!numbers.length) {
    return <p className="mt-5 text-sm text-ink-soft">Not verified yet.</p>;
  }
  return (
    <dl className="mt-5 grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-ledger-line bg-ledger-line sm:grid-cols-3">
      {numbers.map((item) => (
        <div key={item.fact_type} className="min-w-0 bg-paper-raised p-3">
          <dt className="text-[11px] font-semibold uppercase tracking-wide text-ink-soft">{item.label}</dt>
          <dd className="mt-1 break-words font-serif text-xl text-ink">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
