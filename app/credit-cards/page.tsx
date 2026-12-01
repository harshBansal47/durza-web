import type { Metadata } from "next";
import Link from "next/link";
import CreditCardTile from "@/components/credit-cards/CreditCardTile";
import PageTitle from "@/components/ui/PageTitle";
import { listAllCreditCards } from "@/lib/credit-card-catalog";
import { sortCards } from "@/lib/credit-cards";
import { absoluteUrl } from "@/lib/seo";

export const revalidate = 300;

const DESCRIPTION = "Informational credit-card details in India.";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Credit Cards | Durza",
    description: DESCRIPTION,
    alternates: { canonical: "/credit-cards" },
    openGraph: { title: "Credit Cards | Durza", description: DESCRIPTION, url: absoluteUrl("/credit-cards"), type: "website" },
  };
}

export default async function CreditCardsPage() {
  const cards = (await listAllCreditCards().catch(() => ({ items: [], total: 0 }))).items;
  const ordered = sortCards(cards);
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
        <section className="mt-12">
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {ordered.map((card, index) => (
              <CreditCardTile key={card.id} card={card} src="hub-grid" priority={index === 0} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
