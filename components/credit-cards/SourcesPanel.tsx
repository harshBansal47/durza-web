import Link from "next/link";
import { sourceEntries, sourceSummary } from "@/lib/credit-card-sources";
import { safeHttpUrl } from "@/lib/credit-card-urls";
import type { CreditCard } from "@/lib/credit-cards";

export default function SourcesPanel({ card }: { card: CreditCard }) {
  const summary = sourceSummary(card);
  const entries = sourceEntries(card);
  const editorial = card.editorial;
  const reviewer = [editorial?.reviewer_name, editorial?.reviewer_role].filter(Boolean).join(", ");
  const summaryText = [
    summary.count ? `${summary.count} ${summary.count === 1 ? "source" : "sources"}` : null,
    summary.date ? `verified ${summary.date}` : null,
    reviewer ? `reviewed by ${reviewer}` : null,
  ]
    .filter(Boolean)
    .join(", ");

  if (!summaryText && !entries.length && !editorial?.review_date) return null;

  return (
    <section className="border-t border-ledger-line pt-8" aria-labelledby="sources-heading">
      <h2 id="sources-heading" className="font-serif text-2xl font-medium text-ink">
        Sources and review
      </h2>
      <details id="card-sources" className="mt-4 rounded-2xl border border-ledger-line bg-paper-raised">
        <summary className="flex min-h-11 cursor-pointer flex-wrap items-center gap-x-2 px-4 py-3 text-sm font-semibold text-ink">
          {summaryText && <span>{summaryText}</span>}
        </summary>
        <div className="border-t border-ledger-line px-4 py-3">
          {entries.length ? (
            <ul className="divide-y divide-ledger-line text-sm">
              {entries.map((entry) => {
                const href = safeHttpUrl(entry.href);
                return (
                  <li key={entry.key} className="flex flex-wrap items-baseline justify-between gap-2 py-2">
                    <span className="text-ink-soft">{entry.label}</span>
                    {href ? (
                      <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-medium text-inkblue hover:underline">
                        {entry.sourceType === "mitc" ? "MITC document" : "Official source"}
                      </a>
                    ) : (
                      <span className="text-ink-soft">Source unavailable</span>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="py-2 text-sm text-ink-soft">Not verified yet.</p>
          )}
          {editorial?.review_date && (
            <p className="mt-3 text-xs text-ink-soft">Review date {editorial.review_date}.</p>
          )}
          <Link href="/credit-cards/methodology" className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-inkblue hover:underline">
            How we earn
          </Link>
        </div>
      </details>
    </section>
  );
}
