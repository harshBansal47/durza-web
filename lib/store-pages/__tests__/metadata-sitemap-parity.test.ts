import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getStoreBySlug: vi.fn(),
  listCoupons: vi.fn(),
  listStores: vi.fn(),
  listCategories: vi.fn(),
  listEditorial: vi.fn(),
  listEditorialFresh: vi.fn(),
}));

vi.mock("@/lib/api", () => ({
  ApiError: class ApiError extends Error {
    status: number;
    constructor(message: string, status: number) {
      super(message);
      this.status = status;
    }
  },
  api: mocks,
}));

const publishedStorePageSlugs = vi.hoisted(() => vi.fn(() => Promise.resolve(new Set<string>())));
vi.mock("@/lib/store-pages/editorial-slugs", () => ({
  publishedStorePageSlugs: () => publishedStorePageSlugs(),
}));

import { customStoreMetadata, storeIndexability } from "@/lib/custom-store-metadata";
import { shardEntries } from "@/lib/sitemap-entries";
import { SITE_URL } from "@/lib/site";
import { storePageMetadata } from "@/lib/store-pages/metadata";
import { miltonPage } from "./fixtures";

const empty = { items: [], total: 0, skip: 0, limit: 0 };
const store = (slug: string, id: string, offerCount: number) => ({
  id,
  name: slug,
  slug,
  offer_count: offerCount,
  description: "A shopper-facing description." as string | null,
  logo_url: null,
  website_url: null,
  pricing_summary: null,
  pricing_checked_at: null,
  is_active: true,
  commission_disclosure: null,
  country_code: "IN",
  currency: "INR",
  created_at: "2026-01-01T00:00:00Z",
});

beforeEach(() => {
  vi.clearAllMocks();
  mocks.listStores.mockResolvedValue({
    ...empty,
    items: [store("lavie-world", "s-lavie", 0), store("with-offers", "s-offers", 3)],
    total: 2,
  });
  mocks.getStoreBySlug.mockImplementation(async (slug: string) =>
    slug === "lavie-world" ? store("lavie-world", "s-lavie", 0) : store(slug, `s-${slug}`, 3),
  );
  mocks.listCoupons.mockImplementation(async (params: { store_id?: string } = {}) =>
    params.store_id === "s-lavie" ? empty : { ...empty, total: 1, items: [{}] },
  );
  mocks.listCategories.mockResolvedValue(empty);
  mocks.listEditorial.mockResolvedValue(empty);
  mocks.listEditorialFresh.mockResolvedValue(empty);
  publishedStorePageSlugs.mockResolvedValue(new Set());
});

describe("store metadata / sitemap parity", () => {
  it("omits a templated store whose metadata is noindex", async () => {
    publishedStorePageSlugs.mockResolvedValue(new Set(["lavie-world"]));
    const metadata = await customStoreMetadata("lavie-world", { title: "Lavie guide" });
    expect(metadata.robots).toEqual({ index: false, follow: true });
    expect(await storeIndexability("lavie-world")).toBe(false);

    const entries = await shardEntries({ id: "stores-0", kind: "stores", chunk: 0 });
    const urls = entries.map((entry) => entry.url);
    expect(urls).toContain(`${SITE_URL}/stores/with-offers`);
    expect(urls).not.toContain(`${SITE_URL}/stores/lavie-world`);
    // A curated templated page that IS indexable keeps its 0.8 priority.
    expect(urls).toContain(`${SITE_URL}/stores/with-offers`);
  });

  it("keeps substantive tool pages indexable even with no offers", async () => {
    expect(await storeIndexability("firstcry")).toBe(true);
    expect(mocks.getStoreBySlug).not.toHaveBeenCalled();
  });

  it("does not deindex on an API failure", async () => {
    mocks.getStoreBySlug.mockRejectedValueOnce(new Error("down"));
    expect(await storeIndexability("unreachable-store")).toBe(true);
  });

  it("preserves 0.8 priority for an indexable curated template", async () => {
    publishedStorePageSlugs.mockResolvedValue(new Set(["lavie-world"]));
    mocks.listCoupons.mockResolvedValue({ ...empty, total: 2, items: [{}, {}] });
    const entries = await shardEntries({ id: "stores-0", kind: "stores", chunk: 0 });
    const entry = entries.find((item) => item.url === `${SITE_URL}/stores/lavie-world`);
    expect(entry?.priority).toBe(0.8);
  });

  it("drops a noindex store from the static shard without gating tool subpaths", async () => {
    mocks.getStoreBySlug.mockImplementation(async (slug: string) =>
      store(slug, `s-${slug}`, slug === "asus" ? 0 : 3),
    );
    mocks.listCoupons.mockImplementation(async (params: { store_id?: string } = {}) =>
      params.store_id === "s-asus" ? empty : { ...empty, total: 1, items: [{}] },
    );

    const entries = await shardEntries({ id: "static", kind: "static", chunk: 0 });
    const urls = entries.map((entry) => entry.url);

    expect(urls).not.toContain(`${SITE_URL}/stores/asus`);
    expect(urls).toContain(`${SITE_URL}/stores/firstcry`);
    expect(urls).toContain(`${SITE_URL}/stores/firstcry/baby-gear-finder`);
    expect(urls).toContain(`${SITE_URL}/stores/firstcry/club-calculator`);
  });

  it("does not re-add a noindex static store from the dynamic stores shard", async () => {
    publishedStorePageSlugs.mockResolvedValue(new Set(["asus"]));
    mocks.listStores.mockResolvedValue({
      ...empty,
      items: [store("asus", "s-asus", 0)],
      total: 1,
    });
    mocks.getStoreBySlug.mockImplementation(async (slug: string) => store(slug, `s-${slug}`, 0));
    mocks.listCoupons.mockResolvedValue(empty);

    const entries = await shardEntries({ id: "stores-0", kind: "stores", chunk: 0 });
    expect(entries.map((entry) => entry.url)).not.toContain(`${SITE_URL}/stores/asus`);
  });

  it("uses the canonical DB apiSlug for a store-page alias and keeps its canonical URL", async () => {
    const milton = miltonPage;
    expect(milton.slug).toBe("milton");
    expect(milton.brand.apiSlug).toBe("milton-in");
    const base = { title: milton.seo.title, alternates: { canonical: milton.seo.canonical } };

    // The canonical DB slug has no live offers; the public alias slug does.
    mocks.getStoreBySlug.mockImplementation(async (slug: string) =>
      slug === "milton-in" ? store("milton-in", "s-milton-in", 0) : store(slug, `s-${slug}`, 3),
    );
    mocks.listCoupons.mockImplementation(async (params: { store_id?: string } = {}) =>
      params.store_id === "s-milton-in" ? empty : { ...empty, total: 2, items: [{}, {}] },
    );
    // Production metadata for the DB slug is the parity reference.
    const production = await customStoreMetadata("milton-in", base);
    const metadata = await storePageMetadata(milton);
    expect(metadata.robots).toEqual(production.robots);
    expect(metadata.robots).toEqual({ index: false, follow: true });
    expect(metadata.alternates?.canonical).toBe("/stores/milton");
    expect(mocks.getStoreBySlug).toHaveBeenCalledWith("milton-in");
    expect(mocks.getStoreBySlug).not.toHaveBeenCalledWith("milton");

    // Inverted: the canonical DB slug has live offers, the public alias does not.
    mocks.getStoreBySlug.mockImplementation(async (slug: string) =>
      slug === "milton-in" ? store("milton-in", "s-milton-in", 3) : store(slug, `s-${slug}`, 0),
    );
    mocks.listCoupons.mockImplementation(async (params: { store_id?: string } = {}) =>
      params.store_id === "s-milton" ? empty : { ...empty, total: 2, items: [{}, {}] },
    );
    expect((await storePageMetadata(milton)).robots).toEqual(
      (await customStoreMetadata("milton-in", base)).robots,
    );
    expect((await storePageMetadata(milton)).robots).toBeUndefined();
  });
});
