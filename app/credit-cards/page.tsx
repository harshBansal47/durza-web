import type { Metadata } from "next";
import IssuerRail from "@/components/credit-cards/IssuerRail";
import SectionGrid from "@/components/credit-cards/SectionGrid";
import PageTitle from "@/components/ui/PageTitle";
import { listAllCreditCards } from "@/lib/credit-card-catalog";
import { groupByIssuer, slugify, sortCards } from "@/lib/credit-cards";
import { absoluteUrl } from "@/lib/seo";

export const revalidate = 300;

type Props = { searchParams: Promise<{ issuer?: string }> };

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Credit Cards | Durza",
    description: "Informational credit-card details in India.",
    alternates: { canonical: "/credit-cards" },
    openGraph: { title: "Credit Cards | Durza", description: "Informational credit-card details in India.", url: absoluteUrl("/credit-cards"), type: "website" },
  };
}

export default async function CreditCardsPage({ searchParams }: Props) {
  const q = await searchParams;
  let cards = (await listAllCreditCards().catch(() => ({ items: [], total: 0 }))).items;
  if (q.issuer) cards = cards.filter((c) => slugify(c.issuer.name) === q.issuer);
  const sections = groupByIssuer(cards);
  return (
    <div className="hx-portal lx mx-auto max-w-6xl px-4 py-8 md:px-6 md:py-12">
      <section className="rounded-[2rem] border border-ledger-line bg-[#faf7f2] px-5 py-8 sm:px-10 sm:py-12">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-inkblue">Credit cards · India</p>
        <PageTitle className="mt-3 text-4xl sm:text-5xl">Credit cards, clearly explained.</PageTitle>
        <p className="mt-5 max-w-2xl text-sm leading-7 text-ink-soft sm:text-base">
          Sourced fees and benefits. No approval promises.
        </p>
      </section>
      {cards.length === 0 ? (
        <p className="mt-10 rounded-2xl border border-dashed border-ledger-line bg-paper-raised p-10 text-center text-sm leading-7 text-ink-soft">
          No cards are available yet.
        </p>
      ) : (
        <>
          <IssuerRail sections={sections.map(([name, cs]) => ({ name, count: cs.length }))} />
          {sections.map(([issuer, cs]) => (
            <section key={issuer} id={`issuer-${slugify(issuer)}`} className="mt-12 scroll-mt-32">
              <h2 className="font-serif text-2xl text-ink">
                {issuer} <span className="ml-2 text-sm text-ink-soft">{cs.length} cards</span>
              </h2>
              <SectionGrid cards={cs} initial={6} />
            </section>
          ))}
        </>
      )}
    </div>
  );
}
