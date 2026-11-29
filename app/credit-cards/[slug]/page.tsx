import type { Metadata } from "next";
import JsonLd from "@/components/JsonLd";
import CreditCardDetail from "@/components/credit-cards/CreditCardDetail";
import { api } from "@/lib/api";
import { listAllCreditCards } from "@/lib/credit-card-catalog";
import { cardDescription, bestForTags, sortCards } from "@/lib/credit-cards";
import { creditCardOrNotFound, requireCreditCardsFlag } from "@/lib/credit-card-pages";
import { absoluteUrl, faqPageJsonLd } from "@/lib/seo";

export const revalidate = 300;

type Props = { params: Promise<{ slug: string }> };

function loadCard(slug: string) {
  return creditCardOrNotFound(() => api.getCreditCard(slug));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  requireCreditCardsFlag();
  const { slug } = await params;
  const card = await loadCard(slug);
  const title = `${card.name}: fees, eligibility and benefits | Durza`;
  const description = cardDescription(card);
  const path = `/credit-cards/${card.slug}`;
  const image = card.image?.status === "ready" ? card.image.asset_640_path : null;
  return {
    title,
    description,
    alternates: { canonical: path },
    robots: { index: card.publication.is_indexable, follow: true },
    openGraph: {
      title,
      description,
      url: absoluteUrl(path),
      type: "website",
      ...(image
        ? {
            images: [
              {
                url: absoluteUrl(image),
                width: card.image?.width ?? 640,
                height: card.image?.height ?? undefined,
                alt: `${card.name} card artwork`,
              },
            ],
          }
        : {}),
    },
  };
}

export default async function CreditCardPage({ params }: Props) {
  requireCreditCardsFlag();
  const { slug } = await params;
  const card = await loadCard(slug);
  const all = await listAllCreditCards().catch(() => ({ items: [], total: 0 }));
  const others = all.items.filter((item) => item.id !== card.id);
  const needSlugs = new Set(bestForTags(card).map((need) => need.slug));
  const sameIssuer = sortCards(others.filter((item) => item.issuer.slug === card.issuer.slug));
  const sameNeed = sortCards(
    others.filter(
      (item) =>
        needSlugs.size > 0 &&
        bestForTags(item).some((need) => needSlugs.has(need.slug)) &&
        !sameIssuer.some((related) => related.id === item.id),
    ),
  );
  const path = `/credit-cards/${card.slug}`;
  const description = cardDescription(card);
  const webPage = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": absoluteUrl(path),
    url: absoluteUrl(path),
    name: card.name,
    description,
    isPartOf: { "@type": "WebSite", name: "Durza", url: absoluteUrl("/") },
    ...(card.editorial?.review_date ? { dateModified: card.editorial.review_date } : {}),
  };
  const faqs = (card.editorial?.faqs ?? []).map(({ question, answer }) => ({ question, answer }));

  return (
    <>
      <JsonLd data={webPage} />
      {faqs.length > 0 && <JsonLd data={faqPageJsonLd(faqs)} />}
      <CreditCardDetail card={card} sameIssuer={sameIssuer} sameNeed={sameNeed} />
    </>
  );
}
