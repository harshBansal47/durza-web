import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Breadcrumbs from "@/components/Breadcrumbs";
import CardDisclosure from "@/components/credit-cards/CardDisclosure";
import { NeedChips } from "@/components/credit-cards/ChipLinks";
import CreditCardTile from "@/components/credit-cards/CreditCardTile";
import PageTitle from "@/components/ui/PageTitle";
import { api } from "@/lib/api";
import { listAllCreditCards } from "@/lib/credit-card-catalog";
import { creditCardOrNotFound, requireCreditCardsFlag } from "@/lib/credit-card-pages";
import { cardsForNeed, needsIndex, needFor } from "@/lib/credit-cards";
import { absoluteUrl } from "@/lib/seo";

export const revalidate = 300;

type Props = { params: Promise<{ need: string }> };

async function load(slug: string) {
  const [config, list] = await Promise.all([
    creditCardOrNotFound(() => api.getCreditCardConfig()),
    listAllCreditCards(),
  ]);
  const need = needFor(list.items, slug);
  if (!need) return { config, list, need: null, cards: [] };
  return { config, list, need, cards: cardsForNeed(list.items, slug) };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  requireCreditCardsFlag();
  const { need: slug } = await params;
  const { config, need, cards } = await load(slug);
  if (!need || !cards.length) return { title: "Need not found", robots: { index: false, follow: false } };
  const title = `Credit cards for ${need.label} | Durza`;
  const description = `Editorial selection criterion: ${need.criterion}. Fees and eligibility come from verified facts.`;
  const indexable = cards.length >= (config.issuer_min_cards || 3);
  return {
    title,
    description,
    alternates: { canonical: `/credit-cards/need/${need.slug}` },
    robots: indexable ? undefined : { index: false, follow: true },
    openGraph: { title, description, url: absoluteUrl(`/credit-cards/need/${need.slug}`), type: "website" },
  };
}

export default async function CreditCardNeedPage({ params }: Props) {
  requireCreditCardsFlag();
  const { need: slug } = await params;
  const { config, list, need, cards } = await load(slug);
  if (!need || !cards.length) notFound();
  const minCards = config.issuer_min_cards || 3;
  const indexable = cards.length >= minCards;
  const otherNeeds = needsIndex(list.items).filter((item) => item.slug !== need.slug);

  return (
    <div className="hx-portal lx mx-auto max-w-6xl px-4 py-8 md:px-6 md:py-12">
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: "Credit cards", path: "/credit-cards" },
          { name: need.label, path: `/credit-cards/need/${need.slug}` },
        ]}
        className="mb-6"
      />

      <header className="rounded-[2rem] border border-ledger-line bg-[#faf7f2] p-6 sm:p-10">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-inkblue">Shop by need</p>
        <PageTitle className="mt-3 text-4xl sm:text-5xl">Credit cards for {need.label}</PageTitle>
        <section className="mt-6 max-w-3xl rounded-xl border border-ledger-line bg-paper-raised p-4" aria-labelledby="need-criterion-heading">
          <h2 id="need-criterion-heading" className="text-xs font-semibold uppercase tracking-wide text-inkblue">
            How we chose
          </h2>
          <p className="mt-2 text-sm leading-6 text-ink">{need.criterion}</p>
        </section>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link href="/credit-cards/methodology" className="inline-flex min-h-11 items-center rounded-full border border-ledger-line bg-paper-raised px-5 text-sm font-semibold text-ink hover:border-ink/40">
            How we verify
          </Link>
          <span className="text-xs text-ink-soft">{cards.length} verified cards</span>
        </div>
      </header>

      {!indexable && (
        <p className="mt-8 rounded-xl border border-ledger-line bg-paper-raised p-4 text-sm leading-6 text-ink-soft">
          This page is hidden from search engines until at least {minCards} cards meet the editorial criterion.
        </p>
      )}

      {otherNeeds.length > 0 && (
        <section className="mt-10" aria-labelledby="other-needs-heading">
          <h2 id="other-needs-heading" className="font-serif text-2xl font-medium text-ink">Other needs</h2>
          <div className="mt-4"><NeedChips needs={otherNeeds} /></div>
        </section>
      )}

      <section className="mt-12" aria-labelledby="need-cards-heading">
        <h2 id="need-cards-heading" className="font-serif text-2xl font-medium text-ink">
          Cards for {need.label}
        </h2>
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((card, index) => (
            <CreditCardTile key={card.id} card={card} src="need-hub" priority={index === 0} />
          ))}
        </div>
      </section>

      <div className="mt-12 max-w-3xl">
        <CardDisclosure />
      </div>
    </div>
  );
}
