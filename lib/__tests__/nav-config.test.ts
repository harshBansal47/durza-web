import { describe, expect, it } from "vitest";
import {
  CREDIT_CARDS_NAV,
  EXPLORE_TOPICS_NAV,
  PRIMARY_NAV,
  SAVED_NAV,
  SECONDARY_NAV,
  SITE_NAV,
  getSecondaryNav,
} from "@/lib/nav-config";

describe("single header nav config", () => {
  it("keeps every existing href exactly once", () => {
    const hrefs = SITE_NAV.map((item) => item.href);
    expect(hrefs).toHaveLength(new Set(hrefs).size);
    expect(hrefs).toEqual([
      "/compare",
      "/guides",
      "/reviews",
      "/coupons",
      "/deals",
      "/stores",
      "/categories",
      "/collections",
      "/bank-offers",
      "/credit-cards",
      "/black-friday",
      "/methodology",
      "/saved",
    ]);
  });

  it("splits rows without a More menu", () => {
    expect(PRIMARY_NAV.map((item) => item.label)).toEqual([
      "Comparisons",
      "Guides",
      "Reviews",
    ]);
    expect(SECONDARY_NAV.map((item) => item.label)).toEqual([
      "Coupons",
      "Deals",
      "Stores",
      "Categories",
      "Collections",
      "Bank & card offers",
      "Black Friday 2026",
      "How we research",
      "Saved",
    ]);
    expect(SITE_NAV.some((item) => item.label === "More")).toBe(false);
    expect(CREDIT_CARDS_NAV).toEqual({
      label: "Credit cards",
      href: "/credit-cards",
      tier: 3,
      requiresCreditCards: true,
    });
    expect(EXPLORE_TOPICS_NAV).toEqual({
      label: "Explore all topics",
      href: "/topics",
      icon: "compass",
    });
  });

  it("shows the credit-card nav link only when the routes are enabled", () => {
    expect(getSecondaryNav(false).map((item) => item.href)).not.toContain("/credit-cards");
    expect(getSecondaryNav(true).map((item) => item.href)).toContain("/credit-cards");
    expect(getSecondaryNav(true).map((item) => item.href)).toEqual([
      "/coupons",
      "/deals",
      "/stores",
      "/categories",
      "/collections",
      "/bank-offers",
      "/credit-cards",
      "/black-friday",
      "/methodology",
      "/saved",
    ]);
  });

  it("marks only the seasonal item and provides the saved shortcut", () => {
    expect(SITE_NAV.filter((item) => item.seasonal).map((item) => item.href)).toEqual([
      "/black-friday",
    ]);
    expect(SAVED_NAV?.href).toBe("/saved");
  });
});
