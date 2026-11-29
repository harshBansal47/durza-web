import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CreditCardConfig, CreditCardIssuer } from "@/lib/credit-cards";
import {
  coreOnlyCard,
  fixtureCard,
  fixtureCards,
  landscapeCard,
  oldShapeCard,
  portraitCard,
} from "@/lib/__tests__/fixtures/credit-cards";
import { findBannedClaims } from "@/lib/credit-card-claim-lint";

const mocks = vi.hoisted(() => ({
  getCreditCardConfig: vi.fn(),
  getCreditCard: vi.fn(),
  listCreditCardIssuers: vi.fn(),
  listAllCreditCards: vi.fn(),
  notFound: vi.fn(() => { throw new Error("NEXT_NOT_FOUND"); }),
}));

vi.mock("next/navigation", () => ({
  notFound: () => mocks.notFound(),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("@/lib/api", () => ({
  api: {
    getCreditCardConfig: (...args: unknown[]) => mocks.getCreditCardConfig(...args),
    getCreditCard: (...args: unknown[]) => mocks.getCreditCard(...args),
    listCreditCardIssuers: (...args: unknown[]) => mocks.listCreditCardIssuers(...args),
  },
}));

vi.mock("@/lib/credit-card-catalog", () => ({
  listAllCreditCards: (...args: unknown[]) => mocks.listAllCreditCards(...args),
}));

vi.mock("@/lib/credit-card-pages", () => ({
  requireCreditCardsFlag: () => undefined,
  creditCardOrNotFound: (load: () => Promise<unknown>) => load(),
}));

import CreditCardsPage, { generateMetadata as hubMetadata } from "../page";
import CreditCardPage, { generateMetadata as cardMetadata } from "../[slug]/page";
import CompareCreditCardsPage, { generateMetadata as compareMetadata } from "../compare/page";
import CreditCardNeedPage, { generateMetadata as needMetadata } from "../need/[need]/page";
import CreditCardIssuerPage, { generateMetadata as issuerMetadata } from "../issuer/[issuer]/page";

const config: CreditCardConfig = {
  stale_after_days: 30,
  unindexable_after_days: 60,
  hub_min_cards: 3,
  issuer_min_cards: 3,
};

const issuer: CreditCardIssuer = fixtureCard().issuer;

function text(container: HTMLElement): string {
  return container.textContent ?? "";
}

beforeEach(() => {
  mocks.getCreditCardConfig.mockReset();
  mocks.getCreditCard.mockReset();
  mocks.listCreditCardIssuers.mockReset();
  mocks.listAllCreditCards.mockReset();
  mocks.notFound.mockClear();
  mocks.getCreditCardConfig.mockResolvedValue(config);
  mocks.listAllCreditCards.mockResolvedValue({ items: fixtureCards, total: fixtureCards.length });
  mocks.listCreditCardIssuers.mockResolvedValue({ items: [issuer], total: 1 });
});

describe("credit-card pages", () => {
  it("renders the hub alphabetically without empty cells or banned claims", async () => {
    const { container } = render(await CreditCardsPage({ searchParams: Promise.resolve({}) }));
    expect(container.querySelectorAll("h1")).toHaveLength(1);
    expect(screen.getAllByRole("article")).toHaveLength(fixtureCards.length);
    const names = screen.getAllByRole("heading", { level: 3 }).map((node) => node.textContent);
    expect(names).toEqual([
      coreOnlyCard.name,
      landscapeCard.name,
      "Sample Bank No Image Card",
      oldShapeCard.name,
      portraitCard.name,
      "Sample Bank Very Long Example Card Name For Layout Review",
    ]);
    expect(findBannedClaims(text(container))).toEqual([]);
    expect(text(container)).not.toContain("linkzip.in");
  });

  it("keeps the hub canonical plain and indexable only above the threshold", async () => {
    const meta = await hubMetadata();
    expect(meta.alternates?.canonical).toBe("/credit-cards");
    expect(meta.robots).toBeUndefined();
    mocks.listAllCreditCards.mockResolvedValue({ items: [landscapeCard], total: 1 });
    const thin = await hubMetadata();
    expect(thin.robots).toEqual({ index: false, follow: true });
  });

  it("renders an authored need with its criterion and cards", async () => {
    const needCards = fixtureCards.filter((card) =>
      card.editorial?.best_for?.some((need) => need.slug === "sample-need"),
    );
    const { container } = render(
      await CreditCardNeedPage({ params: Promise.resolve({ need: "sample-need" }) }),
    );
    expect(screen.getByRole("heading", { level: 1, name: "Credit cards for Sample need" })).toBeTruthy();
    expect(screen.getByText("How we chose")).toBeTruthy();
    expect(screen.getAllByText(/Sample criterion stated in words by an editor/).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("article")).toHaveLength(needCards.length);
    expect(findBannedClaims(text(container))).toEqual([]);
    expect((await needMetadata({ params: Promise.resolve({ need: "sample-need" }) })).alternates?.canonical)
      .toBe("/credit-cards/need/sample-need");
  });

  it("renders an issuer hub from the real issuer list", async () => {
    const { container } = render(
      await CreditCardIssuerPage({ params: Promise.resolve({ issuer: "sample-bank" }) }),
    );
    expect(screen.getByRole("heading", { level: 1, name: "Sample Bank credit cards" })).toBeTruthy();
    expect(screen.getAllByRole("article")).toHaveLength(fixtureCards.length);
    expect(findBannedClaims(text(container))).toEqual([]);
    expect((await issuerMetadata({ params: Promise.resolve({ issuer: "sample-bank" }) })).alternates?.canonical)
      .toBe("/credit-cards/issuer/sample-bank");
  });

  it("renders a card page with safe JSON-LD and no tracking destination", async () => {
    mocks.getCreditCard.mockResolvedValue(landscapeCard);
    const { container } = render(
      await CreditCardPage({ params: Promise.resolve({ slug: landscapeCard.slug }) }),
    );
    expect(container.querySelectorAll("h1")).toHaveLength(1);
    const jsonLd = Array.from(container.querySelectorAll("script[type=\"application/ld+json\"]"))
      .map((node) => node.textContent ?? "")
      .join(" ");
    expect(jsonLd).toContain("WebPage");
    expect(jsonLd).toContain("FAQPage");
    for (const banned of ["Review", "AggregateRating", "Offer", "Product"]) {
      expect(jsonLd).not.toContain("\"" + banned + "\"");
    }
    expect(text(container)).not.toContain("linkzip.in");
    const meta = await cardMetadata({ params: Promise.resolve({ slug: landscapeCard.slug }) });
    expect(meta.alternates?.canonical).toBe("/credit-cards/" + landscapeCard.slug);
    expect(meta.robots).toEqual({ index: true, follow: true });
  });

  it("validates compare selections and keeps compare unindexable", async () => {
    const pair = [landscapeCard, portraitCard];
    mocks.listAllCreditCards.mockResolvedValue({ items: pair, total: pair.length });
    const valid = render(
      await CompareCreditCardsPage({
        searchParams: Promise.resolve({ cards: landscapeCard.slug + "," + portraitCard.slug }),
      }),
    );
    expect(valid.container.querySelector("table")).toBeTruthy();
    const headings = Array.from(valid.container.querySelectorAll("th")).map((node) => node.textContent ?? "").join(" ");
    expect(headings).not.toMatch(/winner|ranked|ranking/i);
    expect(findBannedClaims(text(valid.container))).toEqual([]);

    const invalid = render(
      await CompareCreditCardsPage({ searchParams: Promise.resolve({ cards: landscapeCard.slug }) }),
    );
    expect(invalid.container.querySelector("table")).toBeNull();
    expect(screen.getByText(/Choose 2 to 3 different credit cards/)).toBeTruthy();

    const meta = await compareMetadata();
    expect(meta.alternates?.canonical).toBe("/credit-cards");
    expect(meta.robots).toEqual({ index: false, follow: true });
  });

  it("returns 404 for an unknown need", async () => {
    await expect(
      CreditCardNeedPage({ params: Promise.resolve({ need: "not-a-real-need" }) }),
    ).rejects.toThrow("NEXT_NOT_FOUND");
    expect(mocks.notFound).toHaveBeenCalled();
  });
});
