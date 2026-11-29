import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import CreditCardDetail from "@/components/credit-cards/CreditCardDetail";
import CreditCardTile from "@/components/credit-cards/CreditCardTile";
import { APPROVED_CARD_COPY, findBannedClaims } from "@/lib/credit-card-claim-lint";
import { coreOnlyCard, fixtureCard, oldShapeCard } from "@/lib/__tests__/fixtures/credit-cards";

describe("findBannedClaims", () => {
  it("flags the original and expanded banned phrases", () => {
    const text = ["Instant approval", "Guaranteed", "Pre-approved", "Free for life", "Limited time", "Hurry", "Only 2 left", "Best card", "Risk free", "Trending", "Popular", "Top pick", "Hot"].join(" | ");
    const names = findBannedClaims(text).map((violation) => violation.name);
    expect(new Set(names).size).toBe(13);
    for (const name of ["instant approval", "guaranteed", "pre-approved", "free for life", "limited time", "hurry", "only N left", "best without criterion", "risk free", "trending", "popular", "top pick", "hot"]) {
      expect(names).toContain(name);
    }
  });

  it("does not flag approved copy or criterion-qualified best", () => {
    const text = [...APPROVED_CARD_COPY, "Best for everyday spends", "Good for Sample need"].join(" | ");
    expect(findBannedClaims(text)).toEqual([]);
  });

  it("ignores missing text", () => {
    expect(findBannedClaims(null)).toEqual([]);
    expect(findBannedClaims(undefined)).toEqual([]);
    expect(findBannedClaims("")).toEqual([]);
  });
});

describe("rendered card copy", () => {
  it.each([
    ["full fixture", fixtureCard()],
    ["old API shape", oldShapeCard],
    ["core facts only", coreOnlyCard],
  ])("has no banned claims in the detail view: %s", (_label, card) => {
    const { container } = render(<CreditCardDetail card={card} />);
    expect(findBannedClaims(container.textContent)).toEqual([]);
  });

  it("has no banned claims in a discovery tile", () => {
    const { container } = render(<CreditCardTile card={fixtureCard()} />);
    expect(findBannedClaims(container.textContent)).toEqual([]);
  });
});
