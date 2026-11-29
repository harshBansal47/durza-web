/**
 * Pure helpers for the publication-safe credit-card DTOs. Nothing here holds a
 * tracking URL or a second copy of the publication rules: `publication` is
 * computed once by the backend and merely interpreted on the client.
 */

export type CreditCardFactType =
  | "joining_fee"
  | "annual_fee"
  | "interest_rate"
  | "minimum_income"
  | "network";

/** Thresholds are configurable in the backend; the UI never hard-codes them. */
export interface CreditCardConfig {
  stale_after_days: number;
  unindexable_after_days: number;
  hub_min_cards: number;
  issuer_min_cards: number;
}

export const FACT_ORDER: CreditCardFactType[] = [
  "joining_fee",
  "annual_fee",
  "interest_rate",
  "minimum_income",
  "network",
];

export const FACT_LABELS: Record<string, string> = {
  joining_fee: "Joining fee",
  annual_fee: "Annual fee",
  interest_rate: "Interest rate",
  minimum_income: "Minimum income",
  network: "Network",
};

export interface CreditCardIssuer {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  eligible_count: number;
  is_indexable: boolean;
}

export interface CreditCardFact {
  fact_type: string;
  value: string;
  source_url: string;
  source_type: "issuer-official" | "mitc";
  verified_at: string;
}

export interface CreditCardImage {
  status: string;
  asset_640_path: string | null;
  asset_320_path: string | null;
  width: number | null;
  height: number | null;
}

export interface CreditCardFAQ {
  question: string;
  answer: string;
  sort_order: number;
}

export interface CreditCardEditorial {
  summary: string | null;
  who_it_may_suit: string | null;
  who_should_skip: string | null;
  reviewer_name: string | null;
  reviewer_role: string | null;
  review_date: string | null;
  faqs: CreditCardFAQ[];
}

export interface CreditCardPublication {
  checks: Record<string, boolean>;
  reasons: string[];
  freshness_days: number | null;
  stale: boolean;
  passed: boolean;
  is_indexable: boolean;
}

export interface CreditCard {
  id: string;
  name: string;
  slug: string;
  issuer: CreditCardIssuer;
  link_status: string;
  publication_status: string;
  review_reason: string | null;
  image: CreditCardImage | null;
  facts: CreditCardFact[];
  editorial: CreditCardEditorial | null;
  publication: CreditCardPublication;
}

export interface CreditCardList {
  items: CreditCard[];
  total: number;
}

export interface CreditCardIssuerList {
  items: CreditCardIssuer[];
  total: number;
}

/** Only lowercase, short tags reach analytics; anything else is `site`. */
export const CARD_SRC_RE = /^[a-z0-9_-]{1,40}$/;
export function cardSrc(value: string | null | undefined): string {
  return value && CARD_SRC_RE.test(value) ? value : "site";
}

export function cardGoHref(slug: string, src: "card-page-hero" | "card-page-sticky") {
  return `/go/card/${encodeURIComponent(slug)}?src=${src}`;
}

export function orderedFacts(card: CreditCard): CreditCardFact[] {
  const byType = new Map<string, CreditCardFact[]>();
  for (const fact of card.facts) {
    const bucket = byType.get(fact.fact_type) ?? [];
    bucket.push(fact);
    byType.set(fact.fact_type, bucket);
  }
  return FACT_ORDER.flatMap((type) => byType.get(type) ?? []);
}

/** A description assembled only from facts that carry an approved source. */
export function cardDescription(card: CreditCard, max = 158): string {
  const parts = orderedFacts(card).map((fact) => {
    const label = FACT_LABELS[fact.fact_type] ?? fact.fact_type.replaceAll("_", " ");
    return `${label}: ${fact.value}`;
  });
  const text = parts.join(". ");
  if (!text) return "Verified fees, eligibility and network details for this card.";
  if (text.length <= max) return `${text}.`;
  const clipped = text.slice(0, max - 1);
  const boundary = clipped.lastIndexOf(". ");
  return `${boundary > 0 ? clipped.slice(0, boundary) : clipped}.`;
}

export function formattedDate(value: string | null | undefined): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? null
    : new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(
        date,
      );
}

export function freshnessNotice(publication: CreditCardPublication): string | null {
  if (publication.is_indexable) return null;
  if (publication.stale) {
    return "This card's details were last verified more than 180 days ago. Check the issuer's site before applying.";
  }
  if (!publication.passed) {
    return "This card is shown for review only. Some required facts have not been verified yet.";
  }
  return null;
}

export function ctaLabel(issuerName: string): string {
  return `Apply on ${issuerName}'s site`;
}

export function ctaAccessibleLabel(card: CreditCard): string {
  return `Apply on ${card.issuer.name}'s site for ${card.name}`;
}
