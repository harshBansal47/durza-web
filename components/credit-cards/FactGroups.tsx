import type { ReactNode } from "react";
import {
  CORE_FACT_TYPES,
  FACT_GROUPS,
  FACT_LABELS,
  factsByGroup,
  formattedDate,
  humanisedFactLabel,
  orderedFacts,
  type CreditCard,
  type CreditCardFact,
  type FactGroupId,
} from "@/lib/credit-cards";
import { safeHttpUrl } from "@/lib/credit-card-urls";

const CORE_GROUP: Record<string, "costs" | "eligibility"> = {
  joining_fee: "costs",
  annual_fee: "costs",
  interest_rate: "costs",
  minimum_income: "eligibility",
  network: "eligibility",
};

export function FactRow({
  label,
  value,
  href = null,
  verifiedAt = null,
}: {
  label: string;
  value: string;
  href?: string | null;
  verifiedAt?: string | null;
}) {
  const safeHref = safeHttpUrl(href);
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-ledger-line py-3 last:border-b-0">
      <div className="min-w-0">
        <dt className="text-xs font-semibold uppercase tracking-wide text-ink-soft">{label}</dt>
        <dd className="mt-1 break-words text-sm text-ink">{value}</dd>
      </div>
      {safeHref && (
        <dd className="flex shrink-0 items-baseline gap-2 text-xs text-ink-soft">
          <a href={safeHref} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-medium text-inkblue hover:underline">
            Source
          </a>
          <span>{verifiedAt ? `Verified ${verifiedAt}` : "Verified date unavailable"}</span>
        </dd>
      )}
    </div>
  );
}

function factRow(fact: CreditCardFact, key: string) {
  return (
    <FactRow
      key={key}
      label={FACT_LABELS[fact.fact_type] ?? humanisedFactLabel(fact.fact_type)}
      value={fact.value}
      href={fact.source_url}
      verifiedAt={formattedDate(fact.verified_at)}
    />
  );
}

/** Grouped list, never a grid with holes. Empty groups are omitted. */
export default function FactGroups({ card }: { card: CreditCard }) {
  const grouped = factsByGroup(card);
  const present = new Set(orderedFacts(card).map((fact) => fact.fact_type));
  const labels = new Map<FactGroupId, string>([
    ...FACT_GROUPS.map((group) => [group.id as FactGroupId, group.label] as const),
    ["other", "Other verified details"],
  ]);
  const rows = new Map<FactGroupId, ReactNode[]>();

  for (const group of grouped) {
    rows.set(
      group.id,
      group.facts.map((fact, index) => factRow(fact, `${group.id}-${fact.fact_type}-${index}`)),
    );
  }

  for (const type of CORE_FACT_TYPES) {
    if (present.has(type)) continue;
    const groupId: FactGroupId = CORE_GROUP[type];
    rows.set(groupId, [
      ...(rows.get(groupId) ?? []),
      <FactRow key={`missing-${type}`} label={FACT_LABELS[type]} value="Not verified yet" />,
    ]);
  }

  const visibleGroups = [...rows.entries()].filter(([, items]) => items.length > 0);
  return (
    <section className="border-t border-ledger-line pt-8" aria-labelledby="verified-facts-heading">
      <h2 id="verified-facts-heading" className="font-serif text-2xl font-medium text-ink">
        Verified facts
      </h2>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-ink-soft">
        Each value has a source and a verification date. Nothing here is a promise of approval or a final offer.
      </p>
      <div className="mt-5 space-y-6">
        {visibleGroups.map(([id, items]) => (
          <div key={id}>
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-inkblue">{labels.get(id)}</h3>
            <dl className="mt-1">{items}</dl>
          </div>
        ))}
      </div>
    </section>
  );
}
