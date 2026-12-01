import type { CreditCard, CreditCardFact } from "@/lib/credit-cards";

function fact(factType: string, value: string): CreditCardFact {
  return { fact_type: factType, value, source_url: "https://issuer.example/sample-document", source_type: "issuer-official", verified_at: "2026-11-29T00:00:00Z" };
}

const issuer = { id: "00000000-0000-4000-8000-000000000002", name: "Sample Bank", slug: "sample-bank", description: null, eligible_count: 12 };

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
    facts: [fact("annual_fee", "₹999"), fact("reward_rate", "Sample reward rate"), fact("lounge_access", "Sample lounge terms"), fact("fuel_benefits", "Sample fuel benefits"), fact("welcome_benefit", "Sample welcome benefit")],
    ...overrides,
  };
}

export const landscapeCard = fixtureCard();
export const portraitCard = fixtureCard({ id: "00000000-0000-4000-8000-000000000011", name: "Sample Bank Portrait Card", slug: "au-ananta-credit-card", image: { status: "ready", asset_640_path: "/media/credit-cards/au-ananta-credit-card-640.webp", asset_320_path: "/media/credit-cards/au-ananta-credit-card-320.webp", width: 640, height: 1015 } });
export const noImageCard = fixtureCard({ id: "00000000-0000-4000-8000-000000000012", name: "Sample Bank No Image Card", slug: "sample-bank-no-image-card", image: null });
export const longNameCard = fixtureCard({ id: "00000000-0000-4000-8000-000000000013", name: "Sample Bank Very Long Example Card Name For Layout Review", slug: "sample-bank-very-long-example-card-name-for-layout-review", image: null });
export const coreOnlyCard = fixtureCard({ id: "00000000-0000-4000-8000-000000000014", name: "Sample Bank Core Facts Card", slug: "sample-bank-core-facts-card", image: null, facts: [fact("annual_fee", "₹500"), fact("reward_rate", "Sample reward rate")] });
export const oldShapeCard = fixtureCard({ id: "00000000-0000-4000-8000-000000000015", name: "Sample Bank Old Shape Card", slug: "sample-bank-old-shape-card" });
export const fixtureCards = [landscapeCard, portraitCard, noImageCard, longNameCard, coreOnlyCard, oldShapeCard];
