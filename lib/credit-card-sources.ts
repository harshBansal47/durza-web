import { formattedDate, humanisedFactLabel, orderedFacts, type CreditCard } from "@/lib/credit-cards";

export interface SourceEntry {
  key: string;
  label: string;
  href: string | null;
  sourceType: string | null;
  verifiedAt: string | null;
}

export interface SourceSummary {
  count: number;
  date: string | null;
}

export function sourceEntries(card: CreditCard): SourceEntry[] {
  const seen = new Set<string>();
  return orderedFacts(card).flatMap((fact, index) => {
    const key = `${fact.source_url}-${fact.fact_type}-${index}`;
    if (seen.has(key)) return [];
    seen.add(key);
    return [
      {
        key,
        label: humanisedFactLabel(fact.fact_type),
        href: fact.source_url ?? null,
        sourceType: fact.source_type,
        verifiedAt: formattedDate(fact.verified_at),
      },
    ];
  });
}

export function sourceSummary(card: CreditCard): SourceSummary {
  const entries = sourceEntries(card);
  const dates = entries
    .map((entry) => (entry.verifiedAt ? new Date(entry.verifiedAt).getTime() : Number.NaN))
    .filter((value) => Number.isFinite(value));
  const latest = dates.length ? new Date(Math.max(...dates)) : null;
  return {
    count: new Set(entries.map((entry) => entry.href).filter(Boolean)).size,
    date: latest
      ? new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(latest)
      : null,
  };
}
