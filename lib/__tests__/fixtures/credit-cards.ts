import type { CreditCard, CreditCardFact } from "@/lib/credit-cards";

/** Synthetic fixtures only. Never import from a production route or page. */
function fact(factType: string, value: string): CreditCardFact {
  return { fact_type: factType, value, source_url: "https://issuer.example/sample-document", source_type: "issuer-official", verified_at: "2026-11-29T00:00:00Z" };
}

const issuer = { id: "00000000-0000-4000-8000-000000000002", name: "Sample Bank", slug: "sample-bank", description: null, eligible_count: 12, is_indexable: true };

export function fixtureCard(overrides: Partial<CreditCard> = {}): CreditCard {
  return {
    id: "00000000-0000-4000-8000-000000000001",
    name: "Sample Bank Example Card",
    slug: "sample-bank-example-card",
    issuer,
    link_status: "active",
    publication_status: "published",
    review_reason: null,
    image: { status: "ready", asset_640_path: "/media/credit-cards/airtel-axis-bank-credit-card-640.webp", asset_320_path: "/media/credit-cards/airtel-axis-bank-credit-card-320.webp", width: 500, height: 316 },
    facts: [fact("joining_fee", "₹499"), fact("annual_fee", "₹999"), fact("interest_rate", "Sample rate from source"), fact("minimum_income", "₹6,00,000"), fact("network", "Sample Network"), fact("reward_rate", "Sample reward rate"), fact("lounge_access", "Sample lounge terms"), fact("fee_waiver", "Sample waiver condition"), fact("custom_sample_fact", "Sample editorial note")],
    editorial: {
      summary: null,
      who_it_may_suit: "Sample applicant profile from editorial review.",
      who_should_skip: "Sample second applicant profile from editorial review.",
      reviewer_name: "Sample Reviewer",
      reviewer_role: "Editorial researcher",
      review_date: "2026-11-29",
      faqs: [{ question: "What is verified on this page?", answer: "Fees, eligibility and network facts carry a source and verification date.", sort_order: 1 }],
      verdict: "Sample verdict grounded in the sourced facts above.",
      best_for: [{ slug: "sample-need", label: "Sample need", criterion: "Sample criterion stated in words by an editor" }],
    },
    publication: { checks: {}, reasons: [], freshness_days: 1, stale: false, passed: true, is_indexable: true },
    ...overrides,
  };
}

export const landscapeCard = fixtureCard();

export const portraitCard = fixtureCard({
  id: "00000000-0000-4000-8000-000000000011",
  name: "Sample Bank Portrait Card",
  slug: "au-ananta-credit-card",
  image: { status: "ready", asset_640_path: "/media/credit-cards/au-ananta-credit-card-640.webp", asset_320_path: "/media/credit-cards/au-ananta-credit-card-320.webp", width: 640, height: 1015 },
});

export const noImageCard = fixtureCard({
  id: "00000000-0000-4000-8000-000000000012",
  name: "Sample Bank No Image Card",
  slug: "sample-bank-no-image-card",
  image: null,
});

export const longNameCard = fixtureCard({
  id: "00000000-0000-4000-8000-000000000013",
  name: "Sample Bank Very Long Example Card Name For Layout Review",
  slug: "sample-bank-very-long-example-card-name-for-layout-review",
  image: null,
});

export const coreOnlyCard = fixtureCard({
  id: "00000000-0000-4000-8000-000000000014",
  name: "Sample Bank Core Facts Card",
  slug: "sample-bank-core-facts-card",
  image: null,
  facts: [fact("joining_fee", "Nil"), fact("annual_fee", "₹500"), fact("interest_rate", "Sample interest rate"), fact("minimum_income", "₹5,00,000"), fact("network", "Sample Network")],
  editorial: { summary: null, who_it_may_suit: null, who_should_skip: null, reviewer_name: null, reviewer_role: null, review_date: null, faqs: [] },
});

const rawOldShapeCard = {
  ...fixtureCard({ id: "00000000-0000-4000-8000-000000000015", name: "Sample Bank Old Shape Card", slug: "sample-bank-old-shape-card" }),
  editorial: undefined,
};

export const oldShapeCard = rawOldShapeCard as unknown as CreditCard;

export const fixtureCards = [landscapeCard, portraitCard, noImageCard, longNameCard, coreOnlyCard, oldShapeCard];

export const sampleNeed = { slug: "sample-need", label: "Sample need", count: fixtureCards.filter((card) => card.editorial?.best_for?.some((need) => need.slug === "sample-need")).length };
