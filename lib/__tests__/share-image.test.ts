import { describe, expect, it } from "vitest";
import { collectionFixture } from "@/lib/__tests__/fixtures/collection-experience";
import { assetEligibility, shareImageText } from "@/lib/share-image";
import { DISCLOSURE } from "@/lib/share-text";

describe("share image eligibility", () => {
  it("refuses missing collection", () => expect(assetEligibility(undefined)).toContain("Collection not found"));

  it("refuses a collection with fewer than 3 items", () => {
    const entry = collectionFixture({ allProducts: collectionFixture().allProducts.slice(0, 2) });
    expect(assetEligibility(entry).join(" ")).toMatch(/3 items/);
  });

  it("includes disclosure and only evidence-backed text", () => {
    const text = shareImageText(collectionFixture());
    expect(text).toContain(DISCLOSURE);
    expect(text).not.toMatch(/verified|%|\boff\b|₹/i);
  });
});
