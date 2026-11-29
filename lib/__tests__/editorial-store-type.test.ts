import { describe, expect, it } from "vitest";
import { editorialPath } from "@/lib/editorial-path";
import { BLOCK_REGISTRY, STORE_TEMPLATE_BLOCK_TYPE } from "@/components/content/registry";
import { TYPE_WEIGHT } from "@/lib/topics";

describe("store_page editorial type boundaries", () => {
  it("resolves a store_page record to its /stores URL", () => {
    expect(editorialPath({ content_type: "store_page", slug: "store-asus" })).toBe("/stores/asus");
    expect(editorialPath({ content_type: "store_page", slug: "asus" })).toBe("/stores/asus");
  });

  it("leaves ordinary editorial paths alone", () => {
    expect(editorialPath({ content_type: "comparison", slug: "a-vs-b" })).toBe("/compare/a-vs-b");
    expect(editorialPath({ content_type: "guide", slug: "a-guide" })).toBe("/guides/a-guide");
  });

  it("never registers a renderer for storeTemplate blocks", () => {
    expect(BLOCK_REGISTRY[STORE_TEMPLATE_BLOCK_TYPE]).toBeUndefined();
  });

  it("gives store pages no editorial hub weight", () => {
    expect(TYPE_WEIGHT.store_page).toBe(0);
  });
});
