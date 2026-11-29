import { afterEach, describe, expect, it, vi } from "vitest";
import {
  editorialRecordToStorePage,
  storePageToEditorialInput,
  type EditorialStorePageInput,
} from "../adapter";
import type { EditorialContent } from "@/lib/types";
import { fixturePages, guidePage as page } from "./fixtures";

function recordFor(input: EditorialStorePageInput): EditorialContent {
  return {
    id: "row-1",
    content_type: "store_page",
    status: input.status,
    title: input.title,
    slug: input.slug,
    summary: input.summary,
    content_blocks: input.content_blocks,
    structured_data: input.structured_data,
    hero_image_url: null,
    author_name: null,
    market: "IN",
    seo_title: input.seo_title,
    meta_description: input.meta_description,
    canonical_url: input.canonical_url,
    is_indexable: true,
    is_featured: false,
    published_at: null,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    relations: [],
    entity_links: [],
    faqs: input.faqs,
    adsense_eligible: false,
    needs_review: input.needs_review,
  };
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("editorial <-> store page adapter", () => {
  it("rebuilds a byte-equal StorePage from an editorial row", () => {
    const input = storePageToEditorialInput(page)!;
    const restored = editorialRecordToStorePage(recordFor(input));
    expect(restored).toEqual(page);
  });

  it("round-trips every fixture template through an editorial row", () => {
    for (const fixture of fixturePages) {
      const input = storePageToEditorialInput(fixture)!;
      expect(input.slug).toBe(`store-${fixture.slug}`);
      expect(editorialRecordToStorePage(recordFor(input))).toEqual(fixture);
    }
  });

  it("strips the store- prefix and injects editorial title, SEO, FAQs, status and review flag", () => {
    const input = storePageToEditorialInput(page)!;
    const row = recordFor(input);
    row.title = "Editorial H1";
    row.seo_title = "Editorial SEO title";
    row.meta_description = "Editorial description";
    row.status = "in_review"; // accepted by the API, mapped to an unreviewed draft
    row.needs_review = true;
    row.faqs = [
      { question: "Second?", answer: "B", sort_order: 2 },
      { question: "First?", answer: "A", sort_order: 1 },
    ];

    const restored = editorialRecordToStorePage(row)!;
    expect(restored.slug).toBe("asus");
    expect(restored.hero.title).toBe("Editorial H1");
    expect(restored.seo).toEqual({
      title: "Editorial SEO title",
      description: "Editorial description",
      canonical: "/stores/asus",
    });
    expect(restored.faqs).toEqual([
      { question: "First?", answer: "A" },
      { question: "Second?", answer: "B" },
    ]);
    expect(restored.status).toBe("draft");
    expect(restored.needsReview).toBe(true);
  });

  it("round-trips the needsReview flag as an editorial review gate", () => {
    const reviewed = { ...page, needsReview: true };
    const input = storePageToEditorialInput(reviewed)!;
    expect(input.needs_review).toBe(true);
    expect(input.structured_data.storePageImport).toMatchObject({ originalNeedsReview: true });

    const restored = editorialRecordToStorePage(recordFor(input))!;
    expect(restored.needsReview).toBe(true);
  });

  it("writes only provenance into structured_data", () => {
    const input = storePageToEditorialInput(page)!;
    expect(Object.keys(input.structured_data)).toEqual(["storePageImport"]);
    expect(input.structured_data.storePageImport).toMatchObject({
      source: "editorial-api",
      originalSlug: "asus",
      originalStatus: "published",
      originalNeedsReview: false,
    });
    expect(JSON.stringify(input)).not.toContain("clicks_count");
    expect(JSON.stringify(input)).not.toContain("track.vcommission.com/click");
  });

  it("fails softly in production/test for a bad slug, canonical or block count", () => {
    const input = storePageToEditorialInput(page)!;
    const wrongType = recordFor(input);
    (wrongType as { content_type: string }).content_type = "guide";
    expect(editorialRecordToStorePage(wrongType)).toBeNull();

    const bareSlug = recordFor(input);
    bareSlug.slug = "asus";
    expect(editorialRecordToStorePage(bareSlug)).toBeNull();

    const wrongCanonical = recordFor(input);
    wrongCanonical.canonical_url = "/stores/other";
    expect(editorialRecordToStorePage(wrongCanonical)).toBeNull();

    const twoBlocks = recordFor(input);
    twoBlocks.content_blocks = [...input.content_blocks, { ...input.content_blocks[0] }];
    expect(editorialRecordToStorePage(twoBlocks)).toBeNull();

    const missingTitle = recordFor(input);
    missingTitle.title = "";
    expect(editorialRecordToStorePage(missingTitle)).toBeNull();
  });

  it("fails loudly for invalid documents in dev/CONTENT_SEED", async () => {
    vi.stubEnv("CONTENT_SEED", "true");
    vi.resetModules();
    const strict = await import("../adapter");
    const input = storePageToEditorialInput(page)!;
    const bad = recordFor(input);
    bad.canonical_url = "/stores/nope";
    expect(() => strict.editorialRecordToStorePage(bad)).toThrow(/canonical_url/);
    expect(() => strict.storePageToEditorialInput({ ...page, seo: { ...page.seo, canonical: "/wrong" } })).toThrow(
      /canonical/,
    );
  });
});
