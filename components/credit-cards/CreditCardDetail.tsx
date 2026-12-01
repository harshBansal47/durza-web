import Breadcrumbs from "@/components/Breadcrumbs";
import CardDisclosure from "@/components/credit-cards/CardDisclosure";
import CardArt from "@/components/credit-cards/CardArt";
import CreditCardCta from "@/components/credit-cards/CreditCardCta";
import CreditCardTile from "@/components/credit-cards/CreditCardTile";
import FactGroups from "@/components/credit-cards/FactGroups";
import KeyNumbers from "@/components/credit-cards/KeyNumbers";
import StickyApplyBar from "@/components/credit-cards/StickyApplyBar";
import PageTitle from "@/components/ui/PageTitle";
import { summarySentence, type CreditCard } from "@/lib/credit-cards";

export default function CreditCardDetail({ card, related = [] }: { card: CreditCard; related?: CreditCard[] }) {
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
            </div>
          </div>
        </div>
        <div className="mt-10">
          <FactGroups card={card} />
        </div>
        {related.length > 0 && (
          <section className="mt-12">
            <h2 className="font-serif text-2xl font-medium text-ink">Other {card.issuer.name} cards</h2>
            <p className="mt-2 text-xs text-ink-soft">Listed by name, not a recommendation.</p>
            <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((item) => (
                <CreditCardTile key={item.id} card={item} src="card-page-hero" />
              ))}
            </div>
          </section>
        )}
        <div className="mt-10 max-w-3xl">
          <CardDisclosure />
        </div>
      </div>
      <StickyApplyBar card={card} />
    </>
  );
}
