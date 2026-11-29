import Link from "next/link";

/** One-line disclosure beside Apply; the full statement appears once below. */
export default function DisclosureInline() {
  return (
    <p className="mt-3 text-xs leading-5 text-ink-soft">
      We may earn a commission if you apply. It never changes how cards are ordered.{" "}
      <Link href="/credit-cards/methodology" className="font-semibold text-inkblue underline underline-offset-2">
        How we earn
      </Link>
    </p>
  );
}
