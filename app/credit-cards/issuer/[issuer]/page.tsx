import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Breadcrumbs from "@/components/Breadcrumbs";
import CardDisclosure from "@/components/credit-cards/CardDisclosure";
import { IssuerChips, issuerChipItems } from "@/components/credit-cards/ChipLinks";
import CreditCardTile from "@/components/credit-cards/CreditCardTile";
import PageTitle from "@/components/ui/PageTitle";
import { api } from "@/lib/api";
import { listAllCreditCards } from "@/lib/credit-card-catalog";
import { creditCardOrNotFound, requireCreditCardsFlag } from "@/lib/credit-card-pages";
import { sortCards } from "@/lib/credit-cards";
import { absoluteUrl } from "@/lib/seo";

export const revalidate = 300;

type Props = { params: Promise<{ issuer: string }> };

async function loadIssuer(slug: string) {
  const issuers = await creditCardOrNotFound(() => api.listCreditCardIssuers());
  return issuers.items.find((issuer) => issuer.slug === slug) ?? null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  requireCreditCardsFlag();
  const { issuer: slug } = await params;
  const [config, issuer] = await Promise.all([
    creditCardOrNotFound(() => api.getCreditCardConfig()),
    loadIssuer(slug),
  ]);
  if (!issuer) return { title: "Issuer not found", robots: { index: false, follow: false } };
  const title = `${issuer.name} Credit Cards: Verified Details | Durza`;
  const description = `Sourced fee, eligibility and network details for ${issuer.name} credit cards on Durza.`;
  return {
    title,
    description,
    alternates: { canonical: `/credit-cards/issuer/${issuer.slug}` },
    robots:
      issuer.eligible_count >= config.issuer_min_cards ? undefined : { index: false, follow: true },
    openGraph: {
      title,
      description,
      url: absoluteUrl(`/credit-cards/issuer/${issuer.slug}`),
      type: "website",
    },
  };
}

export default async function CreditCardIssuerPage({ params }: Props) {
  requireCreditCardsFlag();
  const { issuer: slug } = await params;
  const [config, issuer, allCards] = await Promise.all([
    creditCardOrNotFound(() => api.getCreditCardConfig()),
    loadIssuer(slug),
    listAllCreditCards(),
  ]);
  if (!issuer) notFound();
  const cards = sortCards(allCards.items.filter((card) => card.issuer.slug === issuer.slug));
  const indexable = issuer.eligible_count >= config.issuer_min_cards && cards.length >= config.issuer_min_cards;
  const issuerCounts = new Map<string, number>();
  for (const card of allCards.items) {
    issuerCounts.set(card.issuer.slug, (issuerCounts.get(card.issuer.slug) ?? 0) + 1);
  }
  const otherIssuers = issuerChipItems(
    allCards.items.map((card) => card.issuer).filter((item) => item.slug !== issuer.slug),
    issuerCounts,
  );

  return (
    <div className="hx-portal lx mx-auto max-w-6xl px-4 py-8 md:px-6 md:py-12">
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: "Credit cards", path: "/credit-cards" },
          { name: issuer.name, path: `/credit-cards/issuer/${issuer.slug}` },
        ]}
        className="mb-6"
      />

      <header className="rounded-[2rem] border border-ledger-line bg-[#faf7f2] p-6 sm:p-10">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-inkblue">Issuer</p>
        <PageTitle className="mt-3 text-4xl sm:text-5xl">{issuer.name} credit cards</PageTitle>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-ink-soft sm:text-base">
          {issuer.description ??
            "Facts sourced from the issuer's official material and MITC documents. All fees and eligibility details remain subject to the issuer's terms."}
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link href="/credit-cards/methodology" className="inline-flex min-h-11 items-center rounded-full border border-ledger-line bg-paper-raised px-5 text-sm font-semibold text-ink hover:border-ink/40">
            How we verify
          </Link>
          <span className="text-xs text-ink-soft">{cards.length} verified cards</span>
        </div>
      </header>

      {!indexable && (
        <p className="mt-8 rounded-xl border border-ledger-line bg-paper-raised p-4 text-sm leading-6 text-ink-soft">
          This issuer page is still being prepared and is hidden from search engines until at least{" "}
          {config.issuer_min_cards} cards have complete, verified facts.
        </p>
      )}

      {otherIssuers.length > 0 && (
        <section className="mt-10" aria-labelledby="other-issuers-heading">
          <h2 id="other-issuers-heading" className="font-serif text-2xl font-medium text-ink">Other issuers</h2>
          <div className="mt-4"><IssuerChips issuers={otherIssuers} /></div>
        </section>
      )}

      <section className="mt-12" aria-labelledby="issuer-cards-heading">
        <h2 id="issuer-cards-heading" className="font-serif text-2xl font-medium text-ink">
          Verified cards from {issuer.name}
        </h2>
        {cards.length ? (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {cards.map((card, index) => (
              <CreditCardTile key={card.id} card={card} src="issuer-hub" priority={index === 0} />
            ))}
          </div>
        ) : (
          <p className="mt-5 rounded-2xl border border-dashed border-ledger-line bg-paper-raised p-8 text-sm text-ink-soft">
            No verified cards are available for this issuer yet.
          </p>
        )}
      </section>

      <div className="mt-12 max-w-3xl">
        <CardDisclosure />
      </div>
    </div>
  );
}
