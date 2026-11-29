import Link from "next/link";
import Breadcrumbs from "@/components/Breadcrumbs";
import CardDisclosure from "@/components/credit-cards/CardDisclosure";
import CreditCardCta from "@/components/credit-cards/CreditCardCta";
import CreditCardImage from "@/components/credit-cards/CreditCardImage";
import PageTitle from "@/components/ui/PageTitle";
import {
  FACT_LABELS,
  cardDescription,
  formattedDate,
  freshnessNotice,
  orderedFacts,
  type CreditCard,
} from "@/lib/credit-cards";

/**
 * One renderer for the public detail page and the protected preview so the
 * published markup and the draft markup can never drift apart.
 *
 * Fixed order: breadcrumb → identity/hero → freshness notice → artwork, CTA and
 * disclosure → verified facts → editorial notes → sources and review → FAQs →
 * sticky CTA and disclosure.
 */
export default function CreditCardDetail({
  card,
  preview = false,
}: {
  card: CreditCard;
  preview?: boolean;
}) {
  const facts = orderedFacts(card);
  const faqs = [...(card.editorial?.faqs ?? [])].sort((a, b) => a.sort_order - b.sort_order);
  const notice = freshnessNotice(card.publication);

  return (
    <div className="hx-portal lx mx-auto max-w-6xl px-4 py-8 md:px-6 md:py-12">
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: "Credit cards", path: "/credit-cards" },
          { name: card.issuer.name, path: `/credit-cards/issuer/${card.issuer.slug}` },
          { name: card.name, path: `/credit-cards/${card.slug}` },
        ]}
        className="mb-6"
      />

      <header className="border-b border-ledger-line pb-8">
        <p className="text-xs font-semibold uppercase tracking-wide text-inkblue">
          {card.issuer.name}
        </p>
        <PageTitle className="mt-2 text-3xl sm:text-4xl">{card.name}</PageTitle>
        <p className="mt-3 max-w-3xl text-base leading-7 text-ink-soft">
          {cardDescription(card)}
        </p>
        {preview && (
          <p className="mt-4 inline-flex rounded-full border border-rust/30 bg-rust-soft px-3 py-1 text-xs font-semibold text-rust">
            Draft preview — not published
          </p>
        )}
      </header>

      {notice && (
        <p className="mt-6 rounded-xl border border-rust/30 bg-rust-soft p-4 text-sm leading-6 text-rust">
          {notice}
        </p>
      )}

      <section className="mt-8 flex flex-col gap-6 sm:flex-row sm:items-center" aria-label="Card artwork and application link">
        <CreditCardImage
          card={card}
          className="h-48 w-full shrink-0 rounded-2xl border border-ledger-line sm:w-72"
          priority
        />
        <div className="flex-1">
          <CreditCardCta card={card} />
          <p className="mt-3 text-xs leading-5 text-ink-soft">
            You will leave Durza for the issuer&apos;s site. Confirm all fees and eligibility there
            before you apply.
          </p>
          <div className="mt-4 max-w-xl">
            <CardDisclosure compact />
          </div>
        </div>
      </section>

      <section className="mt-10 rounded-2xl border border-ledger-line bg-paper-raised p-5 sm:p-6" aria-labelledby="verified-facts-heading">
        <h2 id="verified-facts-heading" className="font-serif text-2xl font-medium text-ink">
          Verified facts
        </h2>
        <p className="mt-2 text-sm leading-6 text-ink-soft">
          Each value below has an HTTPS source and a verification date. Nothing here is a promise
          of approval or a final offer.
        </p>
        {facts.length > 0 ? (
          <dl className="mt-5 grid gap-px overflow-hidden rounded-xl border border-ledger-line bg-ledger-line sm:grid-cols-2">
            {facts.map((fact, index) => (
              <div key={`${fact.fact_type}-${index}`} className="bg-paper-raised p-4">
                <dt className="text-xs font-medium uppercase tracking-wide text-ink-soft">
                  {FACT_LABELS[fact.fact_type] ?? fact.fact_type.replaceAll("_", " ")}
                </dt>
                <dd className="mt-1 text-lg font-medium text-ink">{fact.value}</dd>
                <dd className="mt-1 text-xs text-ink-soft">
                  Verified {formattedDate(fact.verified_at) ?? "date unavailable"}
                </dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="mt-4 text-sm text-ink-soft">No verified facts are available yet.</p>
        )}
      </section>

      {(card.editorial?.summary ||
        card.editorial?.who_it_may_suit ||
        card.editorial?.who_should_skip) && (
        <section className="mt-10 border-t border-ledger-line pt-8" aria-labelledby="editorial-notes-heading">
          <h2 id="editorial-notes-heading" className="font-serif text-2xl font-medium text-ink">
            Editorial notes
          </h2>
          {card.editorial.summary && (
            <p className="mt-4 max-w-3xl text-base leading-7 text-ink">{card.editorial.summary}</p>
          )}
          {card.editorial.who_it_may_suit && (
            <div className="mt-5">
              <h3 className="text-sm font-semibold text-ink">Who it may suit</h3>
              <p className="mt-1 max-w-3xl text-sm leading-6 text-ink-soft">
                {card.editorial.who_it_may_suit}
              </p>
            </div>
          )}
          {card.editorial.who_should_skip && (
            <div className="mt-5">
              <h3 className="text-sm font-semibold text-ink">Who should skip it</h3>
              <p className="mt-1 max-w-3xl text-sm leading-6 text-ink-soft">
                {card.editorial.who_should_skip}
              </p>
            </div>
          )}
        </section>
      )}

      <section className="mt-10 border-t border-ledger-line pt-8" aria-labelledby="sources-heading">
        <h2 id="sources-heading" className="font-serif text-2xl font-medium text-ink">
          Sources and review
        </h2>
        {card.editorial?.reviewer_name && (
          <p className="mt-3 text-sm leading-6 text-ink-soft">
            Reviewed by {card.editorial.reviewer_name}
            {card.editorial.reviewer_role ? `, ${card.editorial.reviewer_role}` : ""}
            {card.editorial.review_date ? ` on ${formattedDate(card.editorial.review_date)}` : ""}.
          </p>
        )}
        <ul className="mt-4 space-y-2 text-sm">
          {facts.map((fact, index) => (
            <li key={`source-${fact.fact_type}-${index}`} className="flex flex-wrap items-baseline gap-x-2">
              <span className="text-ink-soft">{FACT_LABELS[fact.fact_type] ?? fact.fact_type}:</span>
              <a
                href={fact.source_url}
                target="_blank"
                rel="noopener"
                className="font-medium text-inkblue hover:underline"
              >
                {fact.source_type === "mitc" ? "MITC document" : "Issuer official page"}
              </a>
              <span className="text-xs text-ink-soft">
                ({formattedDate(fact.verified_at) ?? "date unavailable"})
              </span>
            </li>
          ))}
        </ul>
        <Link href="/credit-cards/methodology" className="mt-4 inline-block text-sm font-semibold text-inkblue hover:underline">
          Read our methodology
        </Link>
      </section>

      {faqs.length > 0 && (
        <section className="mt-10 border-t border-ledger-line pt-8" aria-labelledby="card-faq-heading">
          <h2 id="card-faq-heading" className="font-serif text-2xl font-medium text-ink">
            Frequently asked questions
          </h2>
          <dl className="mt-5 space-y-5">
            {faqs.map((faq) => (
              <div key={faq.question}>
                <dt className="font-medium text-ink">{faq.question}</dt>
                <dd className="mt-1 text-sm leading-6 text-ink-soft">{faq.answer}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <div className="sticky bottom-4 z-20 mt-10 rounded-2xl border border-ledger-line bg-paper-raised/95 p-3 shadow-[var(--shadow-hairline)] backdrop-blur sm:hidden">
        <CreditCardCta card={card} placement="card-page-sticky" className="w-full" />
      </div>
      <div className="mt-10 hidden sm:block">
        <CreditCardCta card={card} placement="card-page-sticky" />
      </div>
      <div className="mt-4 max-w-3xl sm:ml-auto sm:w-fit">
        <CardDisclosure compact />
      </div>
    </div>
  );
}
