import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Breadcrumbs from "@/components/Breadcrumbs";
import ListingHero from "@/components/listing/ListingHero";
import CardDisclosure from "@/components/credit-cards/CardDisclosure";
import CreditCardsGrid from "@/components/credit-cards/CreditCardsGrid";
import { api } from "@/lib/api";
import { creditCardOrNotFound, requireCreditCardsFlag } from "@/lib/credit-card-pages";
import { absoluteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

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
  const [config, issuer] = await Promise.all([
    creditCardOrNotFound(() => api.getCreditCardConfig()),
    loadIssuer(slug),
  ]);
  if (!issuer) notFound();
  const list = await creditCardOrNotFound(() => api.listIssuerCreditCards(slug, { limit: 100 }));
  const indexable = list.items.length >= config.issuer_min_cards;

  return (
    <div className="hx-portal lx mx-auto max-w-6xl px-4 py-8 md:px-6 md:py-12">
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: "Credit cards", path: "/credit-cards" },
          { name: issuer.name, path: `/credit-cards/issuer/${issuer.slug}` },
        ]}
        className="mb-4"
      />
      <ListingHero
        eyebrow="Issuer"
        title={`${issuer.name} credit cards`}
        lead={
          issuer.description ?? (
            <>
              Facts sourced from the issuer&apos;s official material and MITC documents. All fees
              and eligibility details remain subject to the issuer&apos;s terms.
            </>
          )
        }
        chips={[{ href: "/credit-cards/methodology", label: "How we verify" }]}
        stats={[{ value: String(list.items.length), label: "verified cards" }]}
        trust={false}
      />

      {!indexable && (
        <p className="mt-8 rounded-xl border border-ledger-line bg-paper-raised p-4 text-sm leading-6 text-ink-soft">
          This issuer page is still being prepared and is hidden from search engines until at least{" "}
          {config.issuer_min_cards} cards have complete, verified facts.
        </p>
      )}

      <section className="mt-10" aria-labelledby="issuer-cards-heading">
        <h2 id="issuer-cards-heading" className="sr-only">
          Verified cards from {issuer.name}
        </h2>
        <CreditCardsGrid cards={list.items} />
      </section>

      <div className="mt-12 max-w-3xl">
        <CardDisclosure />
      </div>
    </div>
  );
}
