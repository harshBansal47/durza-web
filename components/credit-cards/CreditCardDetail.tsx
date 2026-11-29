import Link from "next/link";
import Breadcrumbs from "@/components/Breadcrumbs";
import CardDisclosure from "@/components/credit-cards/CardDisclosure";
import CardArt from "@/components/credit-cards/CardArt";
import CreditCardCta from "@/components/credit-cards/CreditCardCta";
import CreditCardTile from "@/components/credit-cards/CreditCardTile";
import DisclosureInline from "@/components/credit-cards/DisclosureInline";
import FactGroups, { FactRow } from "@/components/credit-cards/FactGroups";
import KeyNumbers from "@/components/credit-cards/KeyNumbers";
import NeedTags from "@/components/credit-cards/NeedTags";
import SourcesPanel from "@/components/credit-cards/SourcesPanel";
import StickyApplyBar from "@/components/credit-cards/StickyApplyBar";
import VerdictPanel from "@/components/credit-cards/VerdictPanel";
import PageTitle from "@/components/ui/PageTitle";
import { sourceSummary } from "@/lib/credit-card-sources";
import { formattedDate, freshnessNotice, summarySentence, type CreditCard } from "@/lib/credit-cards";

/**
 * One renderer for the public detail page and the protected preview so the
 * published markup and the draft markup can never drift apart.
 *
 * Fixed order: breadcrumb → two-column hero → verdict → verified facts →
 * benefit facts → sources → FAQs → related cards → full disclosure → CTA.
 */
export default function CreditCardDetail({
  card,
  preview = false,
  sameIssuer = [],
  sameNeed = [],
}: {
  card: CreditCard;
  preview?: boolean;
  sameIssuer?: CreditCard[];
  sameNeed?: CreditCard[];
}) {
  const faqs = [...(card.editorial?.faqs ?? [])].sort((a, b) => a.sort_order - b.sort_order);
  const notice = freshnessNotice(card.publication);
  const sources = sourceSummary(card);
  const benefits = card.facts.filter((fact) =>
    ["reward_rate", "lounge_access", "fuel_surcharge", "welcome_benefit"].includes(fact.fact_type),
  );
  const sourceLabel = sources.date
    ? `Verified ${sources.date}, ${sources.count} ${sources.count === 1 ? "source" : "sources"}`
    : "Not verified yet";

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

      {preview && (
        <p className="mb-5 inline-flex min-h-11 items-center rounded-full border border-rust/30 bg-rust-soft px-3 text-xs font-semibold text-rust">
          Draft preview — not published
        </p>
      )}
      {notice && (
        <p className="mb-6 rounded-xl border border-rust/30 bg-rust-soft p-4 text-sm leading-6 text-rust">
          {notice}
        </p>
      )}

      <header className="grid items-start gap-8 border-b border-ledger-line pb-10 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        <div className="min-w-0">
          <CardArt card={card} variant="hero" priority />
        </div>
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-inkblue">{card.issuer.name}</p>
          <PageTitle className="mt-2 text-3xl sm:text-4xl">{card.name}</PageTitle>
          <p className="mt-4 max-w-2xl text-base leading-7 text-ink-soft">{summarySentence(card)}</p>
          <NeedTags card={card} />
          <KeyNumbers card={card} />
          <div className="mt-6">
            <CreditCardCta card={card} />
            <DisclosureInline />
            <Link href="#card-sources" className="mt-3 inline-flex min-h-11 items-center text-xs font-semibold text-inkblue hover:underline">
              {sourceLabel}
            </Link>
          </div>
        </div>
      </header>

      <div className="mt-10">
        <VerdictPanel card={card} />
      </div>

      <div className="mt-10">
        <FactGroups card={card} />
      </div>

      {benefits.length > 0 && (
        <section className="mt-10 border-t border-ledger-line pt-8" aria-labelledby="save-heading">
          <h2 id="save-heading" className="font-serif text-2xl font-medium text-ink">
            Where it can save you
          </h2>
          <p className="mt-2 text-sm leading-6 text-ink-soft">Sourced benefit facts only. Check the issuer&apos;s terms for conditions.</p>
          <dl className="mt-4">
            {benefits.map((fact, index) => (
              <FactRow
                key={`${fact.fact_type}-${index}`}
                label={fact.fact_type.replaceAll("_", " ")}
                value={fact.value}
                href={fact.source_url}
                verifiedAt={formattedDate(fact.verified_at)}
              />
            ))}
          </dl>
        </section>
      )}

      <div className="mt-10">
        <SourcesPanel card={card} />
      </div>

      {faqs.length > 0 && (
        <section className="mt-10 border-t border-ledger-line pt-8" aria-labelledby="card-faq-heading">
          <h2 id="card-faq-heading" className="font-serif text-2xl font-medium text-ink">
            Frequently asked questions
          </h2>
          <div className="mt-5 divide-y divide-ledger-line rounded-2xl border border-ledger-line bg-paper-raised px-4">
            {faqs.map((faq) => (
              <details key={faq.question} className="py-3">
                <summary className="flex min-h-11 cursor-pointer items-center font-medium text-ink">{faq.question}</summary>
                <p className="pb-2 text-sm leading-6 text-ink-soft">{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>
      )}

      {sameIssuer.length > 0 && (
        <section className="mt-10 border-t border-ledger-line pt-8" aria-labelledby="same-issuer-heading">
          <h2 id="same-issuer-heading" className="font-serif text-2xl font-medium text-ink">
            More from {card.issuer.name}
          </h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {sameIssuer.slice(0, 3).map((related) => (
              <CreditCardTile key={related.id} card={related} compact src="issuer-hub" />
            ))}
          </div>
        </section>
      )}

      {sameNeed.length > 0 && (
        <section className="mt-10 border-t border-ledger-line pt-8" aria-labelledby="same-need-heading">
          <h2 id="same-need-heading" className="font-serif text-2xl font-medium text-ink">
            Other cards for the same need
          </h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {sameNeed.slice(0, 3).map((related) => (
              <CreditCardTile key={related.id} card={related} compact src="need-hub" />
            ))}
          </div>
        </section>
      )}

      <div className="mt-12 max-w-3xl">
        <CardDisclosure compact />
      </div>
      <div className="mt-8 hidden sm:block">
        <CreditCardCta card={card} placement="card-page-sticky" />
      </div>
      <StickyApplyBar card={card} />
    </div>
  );
}
