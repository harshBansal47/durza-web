import type { Metadata } from "next";
import Link from "next/link";
import ListingHero from "@/components/listing/ListingHero";
import CardDisclosure from "@/components/credit-cards/CardDisclosure";
import CreditCardsGrid, { sortCards } from "@/components/credit-cards/CreditCardsGrid";
import PageTitle from "@/components/ui/PageTitle";
import { api } from "@/lib/api";
import { requireCreditCardsFlag } from "@/lib/credit-card-pages";
import { absoluteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

const DESCRIPTION =
  "Informational credit-card details in India: sourced fees, eligibility and network facts, with no approval promises.";

export async function generateMetadata(): Promise<Metadata> {
  requireCreditCardsFlag();
  const [config, list] = await Promise.all([
    api.getCreditCardConfig(),
    api.listCreditCards({ limit: 1 }).catch(() => ({ items: [], total: 0 })),
  ]);
  const indexable = list.total >= config.hub_min_cards;
  return {
    title: "Credit Cards: Verified Fees & Eligibility | Durza",
    description: DESCRIPTION,
    alternates: { canonical: "/credit-cards" },
    robots: indexable ? undefined : { index: false, follow: true },
    openGraph: {
      title: "Credit Cards: Verified Fees & Eligibility | Durza",
      description: DESCRIPTION,
      url: absoluteUrl("/credit-cards"),
      type: "website",
    },
  };
}

export default async function CreditCardsPage() {
  requireCreditCardsFlag();
  const [config, list] = await Promise.all([
    api.getCreditCardConfig(),
    api.listCreditCards({ limit: 100 }),
  ]);
  const cards = sortCards(list.items);
  const indexable = cards.length >= config.hub_min_cards;

  const groups = new Map<string, typeof cards>();
  for (const card of cards) {
    const key = card.issuer.name;
    groups.set(key, [...(groups.get(key) ?? []), card]);
  }

  return (
    <div className="hx-portal lx mx-auto max-w-6xl px-4 py-8 md:px-6 md:py-12">
      <ListingHero
        eyebrow="Credit cards"
        title="Credit cards, verified"
        lead={
          <>
            Read sourced fees, eligibility and network details before you visit an issuer&apos;s
            site. No rankings by commission, no approval promises.
          </>
        }
        chips={[{ href: "/credit-cards/methodology", label: "How we verify" }]}
        stats={[{ value: String(cards.length), label: "cards with complete facts" }]}
        trust={false}
      />

      {!indexable && (
        <p className="mt-8 rounded-xl border border-ledger-line bg-paper-raised p-4 text-sm leading-6 text-ink-soft">
          This section is still being prepared. A small number of records are visible for review
          while research is completed.
        </p>
      )}

      {groups.size === 0 ? (
        <p className="mt-10 rounded-2xl border border-dashed border-ledger-line bg-paper-raised p-10 text-center text-ink-soft">
          No fully verified cards are available yet.
        </p>
      ) : (
        [...groups.entries()]
          .sort(([a], [b]) => a.localeCompare(b, "en", { sensitivity: "base" }))
          .map(([issuerName, issuerCards]) => (
            <section key={issuerName} className="mt-12 border-t border-ledger-line pt-8" aria-labelledby={`issuer-${issuerCards[0].issuer.slug}`}>
              <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                <PageTitle as="h2" id={`issuer-${issuerCards[0].issuer.slug}`} className="text-2xl">
                  {issuerName}
                </PageTitle>
                <Link
                  href={`/credit-cards/issuer/${issuerCards[0].issuer.slug}`}
                  className="text-sm font-semibold text-inkblue hover:underline"
                >
                  View issuer page
                </Link>
              </div>
              <CreditCardsGrid cards={issuerCards} />
            </section>
          ))
      )}

      <div className="mt-12 max-w-3xl">
        <CardDisclosure />
      </div>
    </div>
  );
}
