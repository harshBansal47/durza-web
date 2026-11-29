import AffiliateDisclosure from "@/components/store/AffiliateDisclosure";

/**
 * Card-specific layer on top of the site's existing affiliate disclosure.
 * Copy is intentionally plain and awaiting legal sign-off; it promises no
 * approval, bonus, urgency, or special treatment.
 */
export default function CardDisclosure({ compact = false }: { compact?: boolean }) {
  return (
    <aside
      className={`rounded-xl border border-ledger-line bg-paper-raised text-xs leading-5 text-ink-soft ${
        compact ? "p-3" : "p-4"
      }`}
      aria-label="How Durza makes money from card links"
    >
      <AffiliateDisclosure />
      <p className="mt-2">
        Card links pass through our tracking provider to the issuer&apos;s site. We do not collect
        your application details, and commission never changes how cards are ordered.
      </p>
    </aside>
  );
}
