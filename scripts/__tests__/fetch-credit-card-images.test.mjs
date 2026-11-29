import { describe, expect, it } from "vitest";
import {
  imageUrl,
  permittedRows,
  slugVariants,
  uniqueAssetSlug,
} from "../fetch-credit-card-images.mjs";

describe("fetch-credit-card-images helpers", () => {
  it("selects only the three permitted fields and ignores other columns", () => {
    const csv = [
      "Card Name,Issuer,Link,Extra Field",
      "Test Bank Example Card,Test Bank,,ignored value",
      "Test Bank Plus Card,Test Bank,,also ignored",
      "",
    ].join("\n");
    expect(permittedRows(csv)).toEqual([
      { name: "Test Bank Example Card", issuer: "Test Bank", link: "" },
      { name: "Test Bank Plus Card", issuer: "Test Bank", link: "" },
    ]);
  });

  it("uses lowercase source slugs and both explicit plus variants", () => {
    expect(imageUrl("test-bank-example-card")).toBe(
      "https://clarifi.money/cards/test-bank-example-card.png",
    );
    expect(slugVariants("Test Bank A + Card")).toEqual(["test-bank-a-card", "test-bank-a-plus-card"]);
    expect(slugVariants("Test Bank Example Card")).toEqual(["test-bank-example-card"]);
  });

  it("keeps colliding asset slugs unique", () => {
    const used = new Set(["base"]);
    expect(uniqueAssetSlug("base", used)).toBe("base-2");
    expect(uniqueAssetSlug("base", used)).toBe("base-3");
    expect(uniqueAssetSlug("other", used)).toBe("other");
  });
});
