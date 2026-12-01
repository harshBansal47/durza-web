import Breadcrumbs from "@/components/Breadcrumbs";
import CardDisclosure from "@/components/credit-cards/CardDisclosure";
import CardArt from "@/components/credit-cards/CardArt";
import CreditCardCta from "@/components/credit-cards/CreditCardCta";
import DisclosureInline from "@/components/credit-cards/DisclosureInline";
import FactGroups from "@/components/credit-cards/FactGroups";
import KeyNumbers from "@/components/credit-cards/KeyNumbers";
import StickyApplyBar from "@/components/credit-cards/StickyApplyBar";
import PageTitle from "@/components/ui/PageTitle";
import { summarySentence, type CreditCard } from "@/lib/credit-cards";

export default function CreditCardDetail({ card }: { card: CreditCard }) {
  const sentence = summarySentence(card);
  return (
    <>
      <div className="hx-portal lx mx-auto max-w-6xl px-4 py-8 md:px-6 md:py-12">
        <Breadcrumbs
          items={[
            { name: "Home", path: "/" },
            { name: "Credit cards", path: "/credit-cards" },
            { name: card.name, path: `/credit-cards/${card.slug}` },
          ]}
          className="mb-6"
        />
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <CardArt card={card} variant="hero" priority />
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft">{card.issuer.name}</p>
            <PageTitle className="mt-2 text-3xl sm:text-4xl">{card.name}</PageTitle>
            {sentence && <p className="mt-4 text-sm leading-7 text-ink-soft sm:text-base">{sentence}</p>}
            <KeyNumbers card={card} />
            <div className="mt-6">
              <CreditCardCta card={card} placement="card-page-hero" />
              <DisclosureInline />
            </div>
          </div>
        </div>
        <div className="mt-10">
          <FactGroups card={card} />
        </div>
        <div className="mt-10 max-w-3xl">
          <CardDisclosure />
        </div>
      </div>
      <StickyApplyBar card={card} />
    </>
  );
}
