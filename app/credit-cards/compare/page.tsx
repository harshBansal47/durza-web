import type { Metadata } from "next";
import Link from "next/link";
import Breadcrumbs from "@/components/Breadcrumbs";
import CardDisclosure from "@/components/credit-cards/CardDisclosure";
import CompareTable from "@/components/credit-cards/CompareTable";
import PageTitle from "@/components/ui/PageTitle";
import { listAllCreditCards } from "@/lib/credit-card-catalog";
import { requireCreditCardsFlag } from "@/lib/credit-card-pages";

const DESCRIPTION = "Compare sourced credit-card facts side by side, with no ranking or winner.";

export async function generateMetadata(): Promise<Metadata> {
  requireCreditCardsFlag();
  return {
    title: "Compare Credit Cards | Durza",
    description: DESCRIPTION,
    alternates: { canonical: "/credit-cards" },
    robots: { index: false, follow: true },
  };
}

type Props = { searchParams: Promise<{ cards?: string | string[] }> };

function requestedSlugs(value: string | string[] | undefined): string[] {
  const parts = Array.isArray(value) ? value : value ? [value] : [];
  return [...new Set(parts.flatMap((part) => part.split(",")).map((slug) => slug.trim()).filter(Boolean))];
}

export default async function CompareCreditCardsPage({ searchParams }: Props) {
  requireCreditCardsFlag();
  const slugs = requestedSlugs((await searchParams).cards);
  const list = await listAllCreditCards();
  const bySlug = new Map(list.items.map((card) => [card.slug, card]));
  const cards = slugs.map((slug) => bySlug.get(slug));
  const valid = slugs.length >= 2 && slugs.length <= 3 && cards.every(Boolean);

  return (
    <div className="hx-portal lx mx-auto max-w-6xl px-4 py-8 md:px-6 md:py-12">
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: "Credit cards", path: "/credit-cards" },
          { name: "Compare", path: "/credit-cards/compare" },
        ]}
        className="mb-6"
      />
      <header className="max-w-3xl">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-inkblue">Side by side</p>
        <PageTitle className="mt-3 text-4xl sm:text-5xl">Compare credit cards</PageTitle>
        <p className="mt-4 text-sm leading-7 text-ink-soft sm:text-base">
          Verified facts only. There is no winner column and no ranking by commission.
        </p>
      </header>

      {valid ? (
        <div className="mt-10">
          <CompareTable cards={cards.filter((card): card is NonNullable<typeof card> => Boolean(card))} />
        </div>
      ) : (
        <div className="mt-10 rounded-2xl border border-dashed border-ledger-line bg-paper-raised p-8 text-sm leading-7 text-ink-soft">
          <p>Choose 2 to 3 different credit cards to compare their verified facts.</p>
          <Link href="/credit-cards" className="mt-4 inline-flex min-h-11 items-center font-semibold text-inkblue hover:underline">
            Browse credit cards
          </Link>
        </div>
      )}

      <div className="mt-12 max-w-3xl">
        <CardDisclosure />
      </div>
    </div>
  );
}
