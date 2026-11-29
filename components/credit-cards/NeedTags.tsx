import Link from "next/link";
import { bestForTags, type CreditCard } from "@/lib/credit-cards";

/** Editor-authored needs only; the criterion is always rendered as visible text. */
export default function NeedTags({
  card,
  compact = false,
  asLinks = true,
}: {
  card: CreditCard;
  compact?: boolean;
  asLinks?: boolean;
}) {
  const tags = bestForTags(card);
  if (!tags.length) return null;
  const content = (need: (typeof tags)[number]) => (
    <>
      <span>Good for {need.label}</span>
      <span className="max-w-full truncate text-[11px] font-normal text-ink-soft" title={need.criterion}>
        {need.criterion}
      </span>
    </>
  );
  const classes = "inline-flex min-h-11 max-w-full flex-col justify-center rounded-full border border-ledger-line bg-paper-alt px-3 py-1 text-left text-xs font-semibold text-ink";

  return (
    <ul className={`flex flex-wrap gap-2 ${compact ? "mt-2" : "mt-4"}`} aria-label="Good for">
      {tags.map((need) => (
        <li key={need.slug} className="min-w-0">
          {asLinks ? (
            <Link href={`/credit-cards/need/${need.slug}`} className={`${classes} transition-colors hover:border-ink/40`}>
              {content(need)}
            </Link>
          ) : (
            <span className={classes}>{content(need)}</span>
          )}
        </li>
      ))}
    </ul>
  );
}
