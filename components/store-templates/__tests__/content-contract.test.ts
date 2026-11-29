import { describe, expect, it } from "vitest";
import { editorialRecordToStorePage, storePageToEditorialInput } from "@/lib/store-pages/adapter";
import type { StorePage } from "@/lib/store-pages/schema";
import type { EditorialContent } from "@/lib/types";
import {
  amazonPage,
  firstcryPage,
  fixturePages,
  guidePage,
  luxuryPage,
  miltonPage,
  showcasePage,
} from "@/lib/store-pages/__tests__/fixtures";

const FORBIDDEN_KEYS = new Set([
  "coupons",
  "deals",
  "stats",
  "success_rate",
  "clicks_count",
  "destination_url",
  "destinationUrl",
  "affiliate_payouts",
  "affiliatePayouts",
  "forcedStoreHref",
  "forced_store_href",
  "resolvedUrl",
  "resolved_url",
]);

/** Live offers are API data; `live.offers` (the string "ledger"/"none") is config. */
function operationalKeys(node: unknown, found: string[]): string[] {
  if (Array.isArray(node)) {
    for (const item of node) operationalKeys(item, found);
    return found;
  }
  if (!node || typeof node !== "object") return found;
  for (const [key, value] of Object.entries(node as Record<string, unknown>)) {
    if (FORBIDDEN_KEYS.has(key) || (key === "offers" && Array.isArray(value))) found.push(key);
    if (typeof value === "string" && /(track\.vcommission\.com\/click|\/out\?program=|tjzuh\.com)/.test(value)) {
      found.push(`${key}:${value.slice(0, 40)}`);
    }
    // A resolved Associates URL is operational data. link.amazon/{ASIN} tokens
    // are mechanism-only and intentionally allowed.
    if (
      typeof value === "string" &&
      /^https?:\/\/(?:www\.)?amazon\.in\/.+[?&](?:tag|linkId|linkCode|ascsubtag)=/i.test(value)
    ) {
      found.push(`${key}:${value.slice(0, 40)}`);
    }
    operationalKeys(value, found);
  }
  return found;
}

/** Mimic the editorial API row the adapter produces from a validated StorePage. */
function editorialRecordFor(input: NonNullable<ReturnType<typeof storePageToEditorialInput>>): EditorialContent {
  return {
    id: `mock-${input.slug}`,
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

function collect(node: unknown, key: string, found: string[]): void {
  if (Array.isArray(node)) {
    for (const item of node) collect(item, key, found);
    return;
  }
  if (!node || typeof node !== "object") return;
  for (const [k, value] of Object.entries(node as Record<string, unknown>)) {
    if (k === key && typeof value === "string") found.push(value);
    collect(value, key, found);
  }
}

describe("store page content contract", () => {
  it("covers all three templates plus the alias and tool fixtures", () => {
    expect(fixturePages.map((page) => page.slug)).toEqual([
      "asus",
      "aldo-shoes",
      "adidas",
      "milton",
      "firstcry",
      "amazon-in",
    ]);
    expect(fixturePages.map((page) => page.template)).toEqual([
      "guide",
      "luxury",
      "showcase",
      "guide",
      "guide",
      "showcase",
    ]);
    for (const page of fixturePages) {
      expect(page.status).toBe("published");
      expect(page.needsReview).toBe(false);
    }
    expect(miltonPage.brand.apiSlug).toBe("milton-in");
  });

  it("keeps every canonical URL on its own /stores/{slug} path", () => {
    for (const page of fixturePages) {
      expect(page.seo.canonical).toBe(`/stores/${page.slug}`);
    }
  });

  it("contains no unevaluated JavaScript expressions in href fields", () => {
    const broken = /(?:\$\{|\blink\(|\bstoreGoHref\(|\boutHref\(|\?\?|\.(?:url|href)\b)/;
    for (const page of fixturePages) {
      const hrefs: string[] = [];
      collect(page, "href", hrefs);
      expect(hrefs.filter((href) => broken.test(href))).toEqual([]);
    }
  });

  it("builds tracked links at render time instead of freezing campaign IDs in content", () => {
    const ctas: Record<string, unknown>[] = [];
    const visit = (node: unknown): void => {
      if (Array.isArray(node)) return node.forEach(visit);
      if (!node || typeof node !== "object") return;
      const obj = node as Record<string, unknown>;
      if (obj.liveOffer === true) ctas.push(obj);
      Object.values(obj).forEach(visit);
    };
    for (const page of fixturePages) {
      ctas.length = 0;
      visit(page);
      for (const cta of ctas) {
        expect(cta.brand, "liveOffer CTA needs a brand").toBeTruthy();
      }
      const hrefs: string[] = [];
      collect(page, "href", hrefs);
      expect(hrefs.filter((href) => href.startsWith("https://track.vcommission.com/"))).toEqual([]);
    }
  });

  it("keeps Amazon links as render-time tokens, never resolved affiliate URLs", () => {
    for (const page of fixturePages) {
      const hrefs: string[] = [];
      collect(page, "href", hrefs);
      for (const href of hrefs.filter((value) => /amazon/i.test(value))) {
        if (href.startsWith("https://link.amazon/")) {
          expect(href).toMatch(/^https:\/\/link\.amazon\/[A-Za-z0-9]{8,12}\/?$/);
        } else {
          expect(href).not.toMatch(/[?&](?:tag|linkId|linkCode|ascsubtag)=/i);
        }
      }
    }
    const tokens: string[] = [];
    collect(amazonPage, "href", tokens);
    expect(tokens.filter((href) => href.startsWith("https://link.amazon/"))).toEqual([
      "https://link.amazon/B0FS1VB862",
      "https://link.amazon/B0FS1VB863",
      "https://link.amazon/B0FS1VB864",
    ]);
  });

  it("preserves FirstCry's three standalone tool links", () => {
    const hrefs: string[] = [];
    collect(firstcryPage as StorePage, "href", hrefs);
    expect(hrefs).toContain("/stores/firstcry/club-calculator");
    expect(hrefs).toContain("/stores/firstcry/baby-gear-finder");
    expect(hrefs).toContain("/stores/firstcry/diaper-cost-tracker");
  });

  it("round-trips every fixture through the editorial adapter", () => {
    for (const page of fixturePages) {
      const input = storePageToEditorialInput(page);
      expect(input).not.toBeNull();
      expect(input!.slug).toBe(`store-${page.slug}`);
      expect(input!.content_blocks).toHaveLength(1);
      expect(input!.content_blocks[0]).toMatchObject({ type: "storeTemplate", schemaVersion: 1 });
      const restored = editorialRecordToStorePage(editorialRecordFor(input!));
      expect(restored).not.toBeNull();
      expect(restored).toEqual(page);
    }
    expect(storePageToEditorialInput(guidePage)!.structured_data.storePageImport).toMatchObject({
      source: "editorial-api",
    });
  });

  it("keeps operational data out of editorial payloads", () => {
    for (const page of fixturePages) {
      const input = storePageToEditorialInput(page)!;
      expect(operationalKeys(input, [])).toEqual([]);
    }
  });

  it("keeps the Admitad /out mechanism unresolved until render time", () => {
    const hrefs: string[] = [];
    collect(guidePage, "href", hrefs);
    expect(hrefs.some((href) => href.startsWith("https://track.vcommission.com/"))).toBe(false);
    const block = storePageToEditorialInput(guidePage)!.content_blocks[0] as Record<string, unknown>;
    expect(JSON.stringify(block)).not.toContain("/out?program=");
    expect(JSON.stringify(block)).not.toContain("track.vcommission.com/click");
  });

  it("keeps the luxury and showcase fixtures renderable", () => {
    expect(luxuryPage.template).toBe("luxury");
    expect(showcasePage.template).toBe("showcase");
    expect(luxuryPage.hero.cta?.href).toBe("/go/aldo-new?src=store-page");
    expect(showcasePage.hero.cta?.href).toBe("/go/adidas?src=store-page");
  });
});
