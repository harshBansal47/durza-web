import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { editorialRecordToStorePage, storePageToEditorialInput } from "@/lib/store-pages/adapter";
import { storePageSchema, type StorePage } from "@/lib/store-pages/schema";
import type { EditorialContent } from "@/lib/types";

const DIR = path.join(process.cwd(), "data", "store-pages");
const FILES = fs.readdirSync(DIR).filter((f) => f.endsWith(".json")).sort();
const DOCS = FILES.map((file) => ({
  file,
  raw: JSON.parse(fs.readFileSync(path.join(DIR, file), "utf8")),
  page: storePageSchema.parse(JSON.parse(fs.readFileSync(path.join(DIR, file), "utf8"))),
}));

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

/** Mimic the editorial API row the importer will create from a JSON document. */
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
  it("has the expected published document set", () => {
    expect(FILES).toHaveLength(72);
    expect(DOCS.filter(({ page }) => page.status === "published")).toHaveLength(72);
    expect(DOCS.filter(({ page }) => page.template === "luxury")).toHaveLength(10);
    expect(DOCS.filter(({ page }) => page.template === "guide")).toHaveLength(21);
    expect(DOCS.filter(({ page }) => page.template === "showcase")).toHaveLength(41);
    // The migration documents have been reviewed; unreviewed rows must never ship.
    expect(DOCS.filter(({ page }) => page.needsReview)).toHaveLength(0);
  });

  it("keeps every canonical URL on its own /stores/{slug} path", () => {
    for (const { file, page } of DOCS) {
      expect(page.seo.canonical, file).toBe(`/stores/${page.slug}`);
    }
  });

  it("contains no unevaluated JavaScript expressions in href fields", () => {
    const broken = /(?:\$\{|\blink\(|\bstoreGoHref\(|\boutHref\(|\?\?|\.(?:url|href)\b)/;
    for (const { file, page } of DOCS) {
      const hrefs: string[] = [];
      collect(page, "href", hrefs);
      expect(hrefs.filter((href) => broken.test(href)), file).toEqual([]);
    }
  });

  it("builds tracked links at render time instead of freezing campaign IDs in JSON", () => {
    const ctas: Record<string, unknown>[] = [];
    const visit = (node: unknown): void => {
      if (Array.isArray(node)) return node.forEach(visit);
      if (!node || typeof node !== "object") return;
      const obj = node as Record<string, unknown>;
      if (obj.liveOffer === true) ctas.push(obj);
      Object.values(obj).forEach(visit);
    };
    for (const { file, page } of DOCS) {
      ctas.length = 0;
      visit(page);
      for (const cta of ctas) {
        expect(cta.brand, `${file}: liveOffer CTA needs a brand`).toBeTruthy();
      }
      const hrefs: string[] = [];
      collect(page, "href", hrefs);
      expect(
        hrefs.filter((href) => href.startsWith("https://track.vcommission.com/")),
        file,
      ).toEqual([]);
    }
  });

  it("never stores a resolved affiliate URL in the JSON documents", () => {
    for (const { file, raw } of DOCS) {
      const text = JSON.stringify(raw);
      expect(text, file).not.toMatch(/track\.vcommission\.com\/click|(?:[?&])campaign_id=/);
      expect(text, file).not.toMatch(/https?:\/\/[^"\s]+\?[^"\s]*(?:tag|linkId|linkCode|ascsubtag)=/i);
    }
  });

  it("keeps Amazon links as render-time tokens, never resolved affiliate URLs", () => {
    for (const { file, page } of DOCS) {
      const hrefs: string[] = [];
      collect(page, "href", hrefs);
      for (const href of hrefs.filter((value) => /amazon/i.test(value))) {
        if (href.startsWith("https://link.amazon/")) {
          expect(href, file).toMatch(/^https:\/\/link\.amazon\/[A-Za-z0-9]{8,12}\/?$/);
        } else {
          expect(href, file).not.toMatch(/[?&](?:tag|linkId|linkCode|ascsubtag)=/i);
        }
      }
    }
  });

  it("only references local images that exist", () => {
    for (const { file, page } of DOCS) {
      const srcs: string[] = [];
      collect(page, "src", srcs);
      for (const src of srcs.filter((value) => value.startsWith("/"))) {
        const candidate = path.join(process.cwd(), "public", src.replace(/^\//, ""));
        expect(fs.existsSync(candidate), `${file}: ${src}`).toBe(true);
      }
    }
  });

  it("preserves FirstCry's three standalone tool links", () => {
    const firstcry: StorePage = DOCS.find(({ page }) => page.slug === "firstcry")!.page;
    const hrefs: string[] = [];
    collect(firstcry, "href", hrefs);
    expect(hrefs).toContain("/stores/firstcry/club-calculator");
    expect(hrefs).toContain("/stores/firstcry/baby-gear-finder");
    expect(hrefs).toContain("/stores/firstcry/diaper-cost-tracker");
  });

  it("round-trips every JSON document through the editorial adapter", () => {
    for (const { file, page } of DOCS) {
      const input = storePageToEditorialInput(page);
      expect(input, file).not.toBeNull();
      expect(input!.slug, file).toBe(`store-${page.slug}`);
      expect(input!.content_blocks, file).toHaveLength(1);
      expect(input!.content_blocks[0], file).toMatchObject({ type: "storeTemplate", schemaVersion: 1 });
      const record = editorialRecordFor(input!);
      const restored = editorialRecordToStorePage(record);
      expect(restored, file).not.toBeNull();
      expect(restored, file).toEqual(page);
    }
  });

  it("keeps operational data out of the JSON documents and editorial payloads", () => {
    for (const { file, raw, page } of DOCS) {
      expect(operationalKeys(raw, []), `${file}: JSON`).toEqual([]);
      const input = storePageToEditorialInput(page)!;
      expect(operationalKeys(input, []), `${file}: editorial input`).toEqual([]);
    }
  });
});
