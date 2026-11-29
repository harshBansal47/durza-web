import type { Metadata } from "next";
import Breadcrumbs from "@/components/Breadcrumbs";
import CardDisclosure from "@/components/credit-cards/CardDisclosure";
import PageTitle from "@/components/ui/PageTitle";
import { absoluteUrl } from "@/lib/seo";

const DESCRIPTION = "How Durza presents credit-card information and affiliate links.";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Credit Card Methodology | Durza",
    description: DESCRIPTION,
    alternates: { canonical: "/credit-cards/methodology" },
    openGraph: {
      title: "Credit Card Methodology | Durza",
      description: DESCRIPTION,
      url: absoluteUrl("/credit-cards/methodology"),
      type: "website",
    },
  };
}

export default function CreditCardMethodologyPage() {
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
      <PageTitle className="text-3xl sm:text-4xl">How we present card details</PageTitle>
      <p className="mt-4 text-base leading-7 text-ink-soft">
        Cards are listed with sourced details when available. Extra facts, editorial notes, and
        issuer descriptions are optional. Card order is alphabetical by issuer and card name, never
        based on commission.
      </p>

      <section className="mt-10 border-t border-ledger-line pt-8" aria-labelledby="what-we-do-not-claim">
        <h2 id="what-we-do-not-claim" className="font-serif text-2xl font-medium text-ink">
          What we do not claim
        </h2>
        <p className="mt-3 text-sm leading-7 text-ink-soft">
          We do not promise approval, speed, bonus rewards or special treatment. We do not collect
          application details. Missing values are simply left out.
        </p>
      </section>

      <div className="mt-10">
        <CardDisclosure />
      </div>
    </div>
  );
}
