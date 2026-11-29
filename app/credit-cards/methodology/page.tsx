import type { Metadata } from "next";
import Breadcrumbs from "@/components/Breadcrumbs";
import CardDisclosure from "@/components/credit-cards/CardDisclosure";
import PageTitle from "@/components/ui/PageTitle";
import { api } from "@/lib/api";
import { creditCardOrNotFound, requireCreditCardsFlag } from "@/lib/credit-card-pages";
import { absoluteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

const DESCRIPTION =
  "How Durza verifies credit-card facts, handles affiliate links and labels stale information.";

export async function generateMetadata(): Promise<Metadata> {
  requireCreditCardsFlag();
  return {
    title: "Credit Card Methodology | Durza",
    description: DESCRIPTION,
    alternates: { canonical: "/credit-cards/methodology" },
    // Draft copy is awaiting owner and legal sign-off.
    robots: { index: false, follow: true },
    openGraph: {
      title: "Credit Card Methodology | Durza",
      description: DESCRIPTION,
      url: absoluteUrl("/credit-cards/methodology"),
      type: "website",
    },
  };
}

export default async function CreditCardMethodologyPage() {
  requireCreditCardsFlag();
  const config = await creditCardOrNotFound(() => api.getCreditCardConfig());
  return (
    <div className="hx-portal lx mx-auto max-w-3xl px-4 py-8 md:px-6 md:py-12">
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: "Credit cards", path: "/credit-cards" },
          { name: "Methodology", path: "/credit-cards/methodology" },
        ]}
        className="mb-6"
      />
      <PageTitle className="text-3xl sm:text-4xl">How we verify card details</PageTitle>
      <p className="mt-4 text-base leading-7 text-ink-soft">
        This page is draft methodology copy. It is hidden from search engines until the owner, legal
        and regulatory reviewers approve the final wording.
      </p>

      <section className="mt-10 border-t border-ledger-line pt-8" aria-labelledby="what-we-check">
        <h2 id="what-we-check" className="font-serif text-2xl font-medium text-ink">
          What we check
        </h2>
        <p className="mt-3 text-sm leading-7 text-ink-soft">
          A card is shown only after a reviewer records joining fee, annual fee, interest rate,
          minimum income and network from an issuer official page or an MITC document. At least one
          fact must come from an MITC document. Every value needs an HTTPS source and a verification
          date. Aggregator-only sources are not accepted.
        </p>
      </section>

      <section className="mt-8 border-t border-ledger-line pt-8" aria-labelledby="what-we-do-not-claim">
        <h2 id="what-we-do-not-claim" className="font-serif text-2xl font-medium text-ink">
          What we do not claim
        </h2>
        <p className="mt-3 text-sm leading-7 text-ink-soft">
          We do not promise approval, speed, bonus rewards or special treatment. We do not collect
          application details. Card order is alphabetical by issuer and card name, never based on
          commission. Missing values stay unpublished rather than guessed.
        </p>
      </section>

      <section className="mt-8 border-t border-ledger-line pt-8" aria-labelledby="freshness">
        <h2 id="freshness" className="font-serif text-2xl font-medium text-ink">
          Freshness
        </h2>
        <p className="mt-3 text-sm leading-7 text-ink-soft">
          After {config.stale_after_days} days without re-verification, a card carries an internal
          warning. After {config.unindexable_after_days} days it becomes non-indexable and displays a
          visible notice.
        </p>
      </section>

      <section className="mt-8 border-t border-ledger-line pt-8" aria-labelledby="corrections">
        <h2 id="corrections" className="font-serif text-2xl font-medium text-ink">
          Corrections
        </h2>
        <p className="mt-3 text-sm leading-7 text-ink-soft">
          If a term has changed, contact Durza with the issuer or MITC source. We re-check the
          source, update the dated fact, and re-run the publication gate before the card returns to
          the verified list.
        </p>
      </section>

      <div className="mt-10">
        <CardDisclosure />
      </div>
    </div>
  );
}
