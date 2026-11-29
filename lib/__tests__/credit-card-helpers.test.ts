import { describe, expect, it } from "vitest";
import { accentFor, DEFAULT_CARD_ACCENT } from "@/lib/credit-card-accent";
import {
  CARD_SRC_RE,
  cardGoHref,
  cardsForNeed,
  factsByGroup,
  keyNumbers,
  needFor,
  needsIndex,
  parseInrAmount,
  sortCards,
  summarySentence,
  type CreditCard,
  type CreditCardFact,
  type CreditCardNeed,
} from "@/lib/credit-cards";

function fact(factType: string, value: string): CreditCardFact {
  return {
    fact_type: factType,
    value,
    source_url: "https://issuer.example/sample",
    source_type: "issuer-official",
    verified_at: "2026-11-01T00:00:00Z",
  };
}

function card(
  name: string,
  issuer: string,
  facts: CreditCardFact[] = [],
  bestFor: CreditCardNeed[] = [],
): CreditCard {
  return {
    id: `sample-${name}`,
    name,
    slug: name.toLowerCase().replaceAll(" ", "-"),
    issuer: {
      id: `issuer-${issuer}`,
      name: issuer,
      slug: issuer.toLowerCase().replaceAll(" ", "-"),
      description: null,
      eligible_count: 1,
      is_indexable: true,
    },
    link_status: "active",
    publication_status: "published",
    review_reason: null,
    image: null,
    facts,
    editorial: {
      summary: null,
      who_it_may_suit: null,
      who_should_skip: null,
      reviewer_name: null,
      reviewer_role: null,
      review_date: null,
      faqs: [],
      ...(bestFor.length ? { best_for: bestFor } : {}),
    },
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

describe("parseInrAmount", () => {
  it("parses common unambiguous INR values", () => {
    expect(parseInrAmount("₹1,499")).toEqual({ min: 1499, max: 1499 });
    expect(parseInrAmount("Nil")).toEqual({ min: 0, max: 0 });
    expect(parseInrAmount("Rs. 500 + GST")).toEqual({ min: 500, max: 500 });
    expect(parseInrAmount("₹500 – ₹1,000")).toEqual({ min: 500, max: 1000 });
  });

  it("returns null when unsure", () => {
    expect(parseInrAmount("Not verified yet")).toBeNull();
    expect(parseInrAmount("₹500 and ₹700")).toBeNull();
    expect(parseInrAmount(null)).toBeNull();
    expect(parseInrAmount("")).toBeNull();
  });
});

describe("keyNumbers", () => {
  it("keeps only existing joining, annual and income facts, in that order", () => {
    const subject = card(
      "Test Bank Sample Card",
      "Test Bank",
      [
        fact("minimum_income", "₹6,00,000"),
        fact("network", "Sample Network"),
        fact("annual_fee", "₹500"),
        fact("joining_fee", "Nil"),
      ],
    );
    expect(keyNumbers(subject).map((item) => [item.label, item.value])).toEqual([
      ["Joining fee", "Nil"],
      ["Annual fee", "₹500"],
      ["Min. income", "₹6,00,000"],
    ]);
  });
});

describe("factsByGroup", () => {
  it("groups known facts and humanises unknown fact types", () => {
    const subject = card("Test Bank Group Card", "Test Bank", [
      fact("annual_fee", "₹500"),
      fact("minimum_age", "21 years"),
      fact("reward_rate", "Sample points"),
      fact("custom_sample_fact", "Sample"),
    ]);
    const groups = factsByGroup(subject);
    expect(groups.map((group) => group.id)).toEqual(["costs", "eligibility", "benefits", "other"]);
    expect(groups[3].label).toBe("Other verified details");
    expect(groups[3].facts[0].fact_type).toBe("custom_sample_fact");
  });

  it("omits empty groups", () => {
    expect(factsByGroup(card("Test Bank Empty Card", "Test Bank", [fact("network", "Sample")])).map((group) => group.id)).toEqual([
      "eligibility",
    ]);
  });
});

describe("sortCards", () => {
  const alpha = card("Test Bank A Card", "Alpha Bank", [fact("annual_fee", "₹1,000"), fact("joining_fee", "₹500")]);
  const beta = card("Test Bank B Card", "Beta Bank", [fact("annual_fee", "₹500"), fact("joining_fee", "Nil")]);
  const gamma = card("Test Bank C Card", "Gamma Bank", [fact("annual_fee", "₹500"), fact("joining_fee", "₹500")]);
  const unknown = card("Test Bank D Card", "Delta Bank", []);

  it("defaults to issuer then name", () => {
    expect(sortCards([gamma, beta, alpha]).map((item) => item.name)).toEqual([alpha.name, beta.name, gamma.name]);
  });

  it("sorts verified fees ascending with unknown values last", () => {
    expect(sortCards([unknown, alpha, gamma, beta], "annual-fee-asc").map((item) => item.name)).toEqual([
      gamma.name,
      beta.name,
      alpha.name,
      unknown.name,
    ]);
    expect(sortCards([alpha, unknown, gamma], "joining-fee-asc").map((item) => item.name)).toEqual([
      alpha.name,
      gamma.name,
      unknown.name,
    ]);
  });

  it("preserves input order for equal numeric values", () => {
    expect(sortCards([gamma, beta], "annual-fee-asc").map((item) => item.name)).toEqual([gamma.name, beta.name]);
  });
});

describe("needs", () => {
  const need: CreditCardNeed = { slug: "sample-need", label: "Sample need", criterion: "Sample criterion" };
  const tagged = card("Test Bank Tagged Card", "Test Bank", [], [need]);
  const untagged = card("Test Bank Untagged Card", "Test Bank", [fact("fuel_surcharge", "Sample")]);

  it("builds the need index only from authored best_for data", () => {
    expect(needsIndex([untagged])).toEqual([]);
    expect(needsIndex([tagged, untagged])).toEqual([
      { slug: need.slug, label: need.label, criterion: need.criterion, count: 1 },
    ]);
    expect(needFor([tagged], need.slug)).toEqual({
      slug: need.slug,
      label: need.label,
      criterion: need.criterion,
      count: 1,
    });
    expect(cardsForNeed([tagged, untagged], need.slug).map((item) => item.name)).toEqual([tagged.name]);
  });
});

describe("summarySentence", () => {
  it("names only fields with a present fact", () => {
    const subject = card("Test Bank Summary Card", "Test Bank", [fact("annual_fee", "₹500")]);
    const sentence = summarySentence(subject);
    expect(sentence).toBe("Annual fee ₹500.");
    expect(sentence).not.toContain("Joining fee");
    expect(sentence).not.toContain("Network");
    expect(summarySentence(card("Test Bank Bare Card", "Test Bank"))).toBe("Not verified yet.");
  });
});

describe("source tags and accents", () => {
  it("accepts every new internal placement tag", () => {
    for (const src of ["card-page-hero", "card-page-sticky", "hub-grid", "issuer-hub", "need-hub", "compare", "bank-offers"] as const) {
      expect(CARD_SRC_RE.test(src)).toBe(true);
      expect(cardGoHref("test-bank-example-card", src)).toBe(`/go/card/test-bank-example-card?src=${src}`);
    }
  });

  it("falls back safely for unknown or malformed accents", () => {
    expect(accentFor("not-a-real-slug")).toEqual(DEFAULT_CARD_ACCENT);
    expect(accentFor(null)).toEqual(DEFAULT_CARD_ACCENT);
    expect(accentFor("au-altura-credit-card").hex).toMatch(/^#[0-9a-f]{6}$/i);
  });
});
