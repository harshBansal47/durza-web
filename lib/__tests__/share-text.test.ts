import { describe, expect, it } from "vitest";
import { collectionFixture } from "@/lib/__tests__/fixtures/collection-experience";
import { buildShareText, DISCLOSURE, shareUrl } from "@/lib/share-text";

describe("share text", () => {
  const entry = collectionFixture({ slug: "test-collection" });

  it("includes disclosure and share source capture", () => {
    const text = buildShareText(entry);
    expect(text).toContain(DISCLOSURE);
    expect(shareUrl(entry)).toContain("utm_source=share");
    expect(shareUrl(entry)).toContain("/collections/test-collection");
  });

  it("uses collection titles and editor-written why lines only", () => {
    const text = buildShareText(entry);
    expect(text).toContain(entry.title);
    expect(text).toContain(entry.allProducts[0].name);
    expect(text).toContain(entry.allProducts[0].description);
    expect(text).not.toMatch(/Source page seen|No source date yet|verified/i);
  });
});
