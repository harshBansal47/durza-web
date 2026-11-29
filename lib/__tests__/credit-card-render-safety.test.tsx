import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import CardArt from "@/components/credit-cards/CardArt";
import CompareTable from "@/components/credit-cards/CompareTable";
import CreditCardDetail from "@/components/credit-cards/CreditCardDetail";
import CreditCardTile from "@/components/credit-cards/CreditCardTile";
import { findBannedClaims } from "@/lib/credit-card-claim-lint";
import { coreOnlyCard, fixtureCard, landscapeCard, noImageCard, oldShapeCard, portraitCard } from "@/lib/__tests__/fixtures/credit-cards";

function pageText(container: HTMLElement): string {
  return container.textContent ?? "";
}

describe("old API shape compatibility", () => {
  it.each([
    ["full fixture", fixtureCard()],
    ["old API shape", oldShapeCard],
    ["core facts only", coreOnlyCard],
  ])("renders one H1 and no banned claims: %s", (_label, card) => {
    const { container } = render(<CreditCardDetail card={card} />);
    expect(container.querySelectorAll("h1")).toHaveLength(1);
    expect(findBannedClaims(pageText(container))).toEqual([]);
    expect(pageText(container)).not.toContain("linkzip.in");
  });

  it("renders missing core facts as Not verified yet", () => {
    render(<CreditCardDetail card={fixtureCard({ facts: [] })} />);
    expect(screen.getAllByText("Not verified yet").length).toBeGreaterThan(0);
  });
});

describe("actions and disclosures", () => {
  it("uses only internal sponsored apply hrefs with 44px targets", () => {
    const { container } = render(<CreditCardDetail card={fixtureCard()} />);
    const ctas = screen.getAllByRole("link", { name: /Apply on/ });
    expect(ctas.length).toBeGreaterThanOrEqual(2);
    for (const cta of ctas) {
      const href = cta.getAttribute("href") ?? "";
      expect(href.startsWith("/go/card/")).toBe(true);
      expect(href).toContain("?src=");
      expect(cta.getAttribute("rel")).toBe("sponsored nofollow noopener");
      expect(cta.className).toContain("min-h-11");
    }
    const sourceLinks = Array.from(container.querySelectorAll("a")).filter((link) => link.textContent?.trim() === "Source");
    expect(sourceLinks.length).toBeGreaterThan(0);
    for (const link of sourceLinks) expect(link.className).toContain("min-h-11");
    expect(pageText(container)).not.toContain("linkzip.in");
  });

  it("renders the full disclosure once and the inline note once", () => {
    const { container } = render(<CreditCardDetail card={fixtureCard()} />);
    const text = pageText(container);
    expect(text.split("Card links pass through our tracking provider").length - 1).toBe(1);
    expect(text.split("We may earn a commission if you apply").length - 1).toBe(1);
  });

  it("emits only safe structured data", () => {
    const { container } = render(<CreditCardDetail card={fixtureCard()} />);
    const jsonLd = Array.from(container.querySelectorAll("script[type=\"application/ld+json\"]"))
      .map((node) => node.textContent ?? "")
      .join(" ");
    expect(jsonLd).toContain("BreadcrumbList");
    for (const banned of ["Review", "AggregateRating", "Offer", "Product"]) {
      expect(jsonLd).not.toContain("\"" + banned + "\"");
    }
  });
});

describe("compare table", () => {
  it("has no winner language and only internal compare CTAs", () => {
    const { container } = render(<CompareTable cards={[fixtureCard(), landscapeCard]} />);
    expect(findBannedClaims(pageText(container))).toEqual([]);
    expect(pageText(container)).not.toMatch(/winner|ranked|ranking/i);
    const ctas = screen.getAllByRole("link", { name: /Apply on/ });
    for (const cta of ctas) {
      expect(cta.getAttribute("href")).toBeTruthy();
      expect(cta.getAttribute("href")).toContain("?src=compare");
    }
  });
});

describe("card art sizing", () => {
  it("uses fixed orientation boxes and eager first art", () => {
    const landscape = render(<CardArt card={landscapeCard} priority />);
    expect(landscape.container.firstElementChild?.className).toContain("aspect-[499/316]");
    const image = landscape.container.querySelector("img");
    expect(image?.getAttribute("loading")).toBe("eager");
    expect(image?.getAttribute("sizes")).toBeTruthy();
    expect(image?.getAttribute("fetchpriority")).toBe("high");
    expect(image?.parentElement?.className).toContain("w-[82%]");
    const detail = render(<CreditCardDetail card={landscapeCard} />);
    const hero = detail.container.querySelector("img[alt='Sample Bank Example Card artwork']")?.parentElement;
    expect(hero?.className).toContain("w-[92%]");

    const portrait = render(<CardArt card={portraitCard} />);
    expect(portrait.container.firstElementChild?.className).toContain("aspect-[640/1015]");
  });

  it("never leaves an empty art cell", () => {
    render(<CardArt card={noImageCard} />);
    expect(screen.getByRole("img", { name: /artwork is not available yet/ })).toBeTruthy();
  });

  it("renders both tile actions", () => {
    const { container } = render(<CreditCardTile card={noImageCard} />);
    const detailsLink = screen.getByRole("link", { name: /See costs and eligibility/ });
    expect(detailsLink.querySelector("span")?.className).toContain("min-h-11");
    expect(screen.getByRole("link", { name: /Apply on/ })).toBeTruthy();
    expect(findBannedClaims(pageText(container))).toEqual([]);
  });
});
