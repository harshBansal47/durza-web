import { describe, expect, it } from "vitest";
import {
  cardDescription,
  cardGoHref,
  cardSrc,
  ctaAccessibleLabel,
  ctaLabel,
  freshnessNotice,
  orderedFacts,
  type CreditCard,
} from "@/lib/credit-cards";

function fakeCard(): CreditCard {
  return {
    id: "00000000-0000-4000-8000-000000000001",
    name: "Test Bank Example Card",
    slug: "test-bank-example-card",
    issuer: {
      id: "00000000-0000-4000-8000-000000000002",
      name: "Test Bank",
      slug: "test-bank",
      description: null,
      eligible_count: 1,
      is_indexable: false,
    },
    link_status: "active",
    publication_status: "published",
    review_reason: null,
    image: null,
    facts: [
      {
        fact_type: "network",
        value: "Test Network",
        source_url: "https://issuer.example/card",
        source_type: "issuer-official",
        verified_at: "2026-11-01T00:00:00Z",
      },
      {
        fact_type: "annual_fee",
        value: "₹0",
        source_url: "https://issuer.example/card",
        source_type: "mitc",
        verified_at: "2026-11-01T00:00:00Z",
      },
    ],
    editorial: null,
    publication: {
      checks: {},
      reasons: [],
      freshness_days: 2,
      stale: false,
      passed: true,
      is_indexable: true,
    },
  };
}

describe("credit-card display helpers", () => {
  it("orders facts by the fixed schema order, not feed order", () => {
    expect(orderedFacts(fakeCard()).map((fact) => fact.fact_type)).toEqual([
      "annual_fee",
      "network",
    ]);
  });

  it("builds a description from verified facts only", () => {
    expect(cardDescription(fakeCard())).toBe("Annual fee: ₹0. Network: Test Network.");
  });

  it("keeps the exact CTA label and internal redirect", () => {
    const card = fakeCard();
    expect(ctaLabel(card.issuer.name)).toBe("Apply on Test Bank's site");
    expect(ctaAccessibleLabel(card)).toBe("Apply on Test Bank's site for Test Bank Example Card");
    expect(cardGoHref(card.slug, "card-page-hero")).toBe(
      "/go/card/test-bank-example-card?src=card-page-hero",
    );
    expect(cardGoHref(card.slug, "card-page-sticky")).toBe(
      "/go/card/test-bank-example-card?src=card-page-sticky",
    );
  });

  it("accepts only short lowercase source tags", () => {
    expect(cardSrc("card-page-hero")).toBe("card-page-hero");
    expect(cardSrc("Bad SRC!")).toBe("site");
    expect(cardSrc(null)).toBe("site");
    expect(cardSrc("x".repeat(41))).toBe("site");
  });

  it("shows a visible warning once the card stops being indexable", () => {
    const card = fakeCard();
    expect(freshnessNotice(card.publication)).toBeNull();
    expect(
      freshnessNotice({ ...card.publication, stale: true, is_indexable: false }),
    ).toMatch(/180 days/);
    expect(
      freshnessNotice({ ...card.publication, passed: false, is_indexable: false }),
    ).toMatch(/review only/);
  });
});
