import type { Metadata } from "next";
import Link from "next/link";
import CardDisclosure from "@/components/credit-cards/CardDisclosure";
import CardFan from "@/components/credit-cards/CardFan";
import ComparePicker from "@/components/credit-cards/ComparePicker";
import CreditCardTile from "@/components/credit-cards/CreditCardTile";
import { IssuerChips, NeedChips, issuerChipItems } from "@/components/credit-cards/ChipLinks";
import SortBar from "@/components/credit-cards/SortBar";
import PageTitle from "@/components/ui/PageTitle";
import { api } from "@/lib/api";
import { listAllCreditCards } from "@/lib/credit-card-catalog";
import { requireCreditCardsFlag } from "@/lib/credit-card-pages";
import {
  formattedDate,
  needsIndex,
  parseCardSort,
  sortCards,
} from "@/lib/credit-cards";
import { absoluteUrl } from "@/lib/seo";

export const revalidate = 300;

const DESCRIPTION =
  "Informational credit-card details in India: sourced fees, eligibility and network facts, with no approval promises.";

type Props = {
  searchParams: Promise<{ sort?: string | string[] }>;
};

function latestVerification(cards: Awaited<ReturnType<typeof listAllCreditCards>>["items"]): string | null {
  const dates = cards.flatMap((card) => card.facts.map((fact) => Date.parse(fact.verified_at)))
    .filter((value) => Number.isFinite(value));
  return dates.length ? formattedDate(new Date(Math.max(...dates)).toISOString()) : null;
}

export async function generateMetadata(): Promise<Metadata> {
  requireCreditCardsFlag();
  const [config, list] = await Promise.all([
    api.getCreditCardConfig(),
    listAllCreditCards().catch(() => ({ items: [], total: 0 })),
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

export default async function CreditCardsPage({ searchParams }: Props) {
  requireCreditCardsFlag();
  const [config, list] = await Promise.all([api.getCreditCardConfig(), listAllCreditCards()]);
  const cards = list.items;
  const mode = parseCardSort((await searchParams).sort);
  const ordered = sortCards(cards, mode);
  const needs = needsIndex(cards);
  const issuerCounts = new Map<string, number>();
  for (const card of cards) {
    issuerCounts.set(card.issuer.slug, (issuerCounts.get(card.issuer.slug) ?? 0) + 1);
  }
  const issuers = issuerChipItems(
    cards.map((card) => card.issuer),
    issuerCounts,
  );
  const stats = [
    { value: String(cards.length), label: "verified cards" },
    { value: String(issuerCounts.size), label: "issuers" },
  ];
  const verified = latestVerification(cards);
  if (verified) stats.push({ value: verified, label: "last verified" });
  const indexable = cards.length >= config.hub_min_cards;

  return (
    <div className="hx-portal lx mx-auto max-w-6xl px-4 py-8 md:px-6 md:py-12">
      <section className="relative overflow-hidden rounded-[2rem] border border-ledger-line bg-[#faf7f2] px-5 py-8 sm:px-10 sm:py-12">
        <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="min-w-0 text-center lg:text-left">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-inkblue">Credit cards · India</p>
            <PageTitle className="mt-3 text-4xl sm:text-5xl">Credit cards, clearly explained.</PageTitle>
            <p className="mx-auto mt-5 max-w-2xl text-sm leading-7 text-ink-soft lg:mx-0 sm:text-base">
              Sourced fees, eligibility and network facts, with no approval promises. The default order
              is alphabetical unless you choose a labelled sort.
            </p>
            <Link
              href="/credit-cards/methodology"
              className="mt-6 inline-flex min-h-11 items-center rounded-full border border-ledger-line bg-paper-raised px-5 text-sm font-semibold text-ink hover:border-ink/40"
            >
              How we verify
            </Link>
          </div>
          <CardFan cards={cards.filter((card) => card.image?.status === "ready" && card.image.asset_640_path)} />
        </div>
        <dl className="mt-10 grid gap-px overflow-hidden rounded-xl border border-ledger-line bg-ledger-line sm:grid-cols-3">
          {stats.map((stat) => (
            <div key={stat.label} className="bg-paper-raised px-4 py-3 text-center">
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-ink-soft">{stat.label}</dt>
              <dd className="mt-1 font-serif text-xl text-ink">{stat.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {!indexable && (
        <p className="mt-8 rounded-xl border border-ledger-line bg-paper-raised p-4 text-sm leading-6 text-ink-soft">
          This section is still being prepared. A small number of records are visible for review while research is completed.
        </p>
      )}

      {cards.length === 0 ? (
        <p className="mt-10 rounded-2xl border border-dashed border-ledger-line bg-paper-raised p-10 text-center text-sm leading-7 text-ink-soft">
          No verified cards are available yet.
        </p>
      ) : (
        <>
          {needs.length > 0 && (
            <section className="mt-12" aria-labelledby="shop-need-heading">
              <h2 id="shop-need-heading" className="font-serif text-2xl font-medium text-ink">Shop by need</h2>
              <div className="mt-4"><NeedChips needs={needs} /></div>
            </section>
          )}
          <section className="mt-10" aria-labelledby="shop-issuer-heading">
            <h2 id="shop-issuer-heading" className="font-serif text-2xl font-medium text-ink">Shop by issuer</h2>
            <div className="mt-4"><IssuerChips issuers={issuers} /></div>
          </section>
          <section className="mt-12" aria-labelledby="all-cards-heading">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 id="all-cards-heading" className="font-serif text-2xl font-medium text-ink">All credit cards</h2>
              <SortBar active={mode} basePath="/credit-cards" />
            </div>
            <div className="mt-6">
              <ComparePicker cards={ordered.map((card) => ({ slug: card.slug, name: card.name }))}>
                {ordered.map((card, index) => (
                  <CreditCardTile key={card.id} card={card} src="hub-grid" priority={index === 0} />
                ))}
              </ComparePicker>
            </div>
          </section>
        </>
      )}

      <div className="mt-12 max-w-3xl">
        <CardDisclosure />
      </div>
    </div>
  );
}
