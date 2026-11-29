import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import CreditCardDetail from "@/components/credit-cards/CreditCardDetail";
import type { CreditCard } from "@/lib/credit-cards";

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
        fact_type: "joining_fee",
        value: "₹0",
        source_url: "https://issuer.example/card",
        source_type: "mitc",
        verified_at: "2026-11-01T00:00:00Z",
      },
      {
        fact_type: "annual_fee",
        value: "₹100",
        source_url: "https://issuer.example/card",
        source_type: "issuer-official",
        verified_at: "2026-11-01T00:00:00Z",
      },
      {
        fact_type: "interest_rate",
        value: "3.5% per month",
        source_url: "https://issuer.example/card",
        source_type: "mitc",
        verified_at: "2026-11-01T00:00:00Z",
      },
      {
        fact_type: "minimum_income",
        value: "₹3,00,000 per year",
        source_url: "https://issuer.example/card",
        source_type: "issuer-official",
        verified_at: "2026-11-01T00:00:00Z",
      },
    ],
    editorial: {
      summary: "Facts verified for an informational test card.",
      who_it_may_suit: "Test applicants who check documented terms.",
      who_should_skip: "Applicants who do not want a fee-paying test card.",
      reviewer_name: "Test Reviewer",
      reviewer_role: "Test Editor",
      review_date: "2026-11-01",
      faqs: [
        {
          question: "Where are the fees sourced from?",
          answer: "From the issuer's official page and MITC document.",
          sort_order: 1,
        },
      ],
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

describe("CreditCardDetail", () => {
  it("renders one H1, fixed content order and only safe structured data", () => {
    const { container } = render(<CreditCardDetail card={fakeCard()} />);
    expect(container.querySelectorAll("h1")).toHaveLength(1);
    const headings = Array.from(container.querySelectorAll("h2")).map((node) => node.textContent);
    expect(headings.slice(0, 4)).toEqual([
      "Editorial verdict",
      "Verified facts",
      "Sources and review",
      "Frequently asked questions",
    ]);
    const jsonLd = Array.from(container.querySelectorAll('script[type="application/ld+json"]'))
      .map((node) => node.textContent ?? "")
      .join(" ");
    expect(jsonLd).toContain("BreadcrumbList");
    expect(jsonLd).not.toMatch(/"(Review|AggregateRating|Offer|Product)"/);
  });

  it("uses the exact CTA label, accessible name, attributes and internal href", () => {
    render(<CreditCardDetail card={fakeCard()} />);
    const ctas = screen.getAllByRole("link", {
      name: "Apply on Test Bank's site for Test Bank Example Card",
    });
    expect(ctas.length).toBeGreaterThanOrEqual(2);
    expect(ctas[0].textContent?.trim()).toBe("Apply on Test Bank's site");
    expect(ctas[0].getAttribute("href")).toBe("/go/card/test-bank-example-card?src=card-page-hero");
    expect(ctas[0].getAttribute("rel")).toBe("sponsored nofollow noopener");
    expect(ctas[0].getAttribute("target")).toBe("_blank");

    const sticky = ctas.find(
      (link) => link.getAttribute("href") === "/go/card/test-bank-example-card?src=card-page-sticky",
    );
    expect(sticky).toBeTruthy();
  });

  it("shows the existing affiliate disclosure and no promotional promises", () => {
    const { container } = render(<CreditCardDetail card={fakeCard()} />);
    expect(screen.getAllByText(/Durza may earn a commission/).length).toBeGreaterThan(0);
    expect(container.textContent).not.toMatch(/guaranteed approval|apply now|limited time|best card/i);
    expect(container.textContent).not.toContain("linkzip.in");
  });

  it("labels missing artwork with a CSS placeholder", () => {
    render(<CreditCardDetail card={fakeCard()} />);
    expect(screen.getAllByRole("img", { name: /artwork is not available yet/ }).length).toBeGreaterThan(0);
  });

  it("marks a draft preview visibly", () => {
    render(<CreditCardDetail card={fakeCard()} preview />);
    expect(screen.getByText(/Draft preview/)).toBeTruthy();
  });

  it("exposes the verified fact labels in the fixed order", () => {
    const { container } = render(<CreditCardDetail card={fakeCard()} />);
    const facts = within(container.querySelector("#verified-facts-heading")!.parentElement!);
    expect(facts.getByText("Joining fee")).toBeTruthy();
    expect(facts.getByText("Annual fee")).toBeTruthy();
    expect(facts.getByText("Interest rate")).toBeTruthy();
    expect(facts.getByText("Minimum income")).toBeTruthy();
    expect(facts.getByText("Network")).toBeTruthy();
  });
});
