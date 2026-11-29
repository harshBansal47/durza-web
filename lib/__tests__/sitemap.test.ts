import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { GET } from "@/app/sitemap/[...path]/route";
import { SITEMAP_CHUNK_SIZE, BACKEND_MAX_LIMIT, sitemapIds } from "@/lib/sitemap-groups";
import { sitemapCounts, STATIC_PAGES } from "@/lib/sitemap-entries";
import { ApiError, api } from "@/lib/api";
import type { CreditCard } from "@/lib/credit-cards";
import type { CouponPublic } from "@/lib/types";

/**
 * D1 regression tests: sitemap shards must contain URLs, must never
 * request above the backend's maximum page size (100), must surface
 * API failures instead of silently publishing empty shards, and the
 * shard count must be non-zero.
 */

// The sitemap path uses the raw `api` client (not `resilient`) so a
// backend failure surfaces as an HTTP 500 instead of an empty shard.
vi.mock("@/lib/api", () => ({
  ApiError: class ApiError extends Error {
    constructor(message: string, public status: number) {
      super(message);
    }
  },
  api: {
    listCoupons: vi.fn(),
    listStores: vi.fn(),
    listCategories: vi.fn(),
    listEditorial: vi.fn(() => Promise.resolve({ items: [], total: 0, skip: 0, limit: 0 })),
    listEditorialFresh: vi.fn(() => Promise.resolve({ items: [], total: 0, skip: 0, limit: 0 })),
    getCreditCardConfig: vi.fn(),
    listCreditCards: vi.fn(),
    listCreditCardIssuers: vi.fn(),
  },
}));

vi.mock("@/lib/credit-card-flags", () => ({
  CREDIT_CARDS_ENABLED: true,
  CREDIT_CARDS_PREVIEW: false,
  CREDIT_CARDS_PREVIEW_TOKEN: "",
}));

const publishedStorePageSlugs = vi.hoisted(() => vi.fn(() => Promise.resolve(new Set<string>())));
vi.mock("@/lib/store-pages/editorial-slugs", () => ({
  publishedStorePageSlugs: () => publishedStorePageSlugs(),
}));

const listCoupons = vi.mocked(api.listCoupons);
const listStores = vi.mocked(api.listStores);
const listCategories = vi.mocked(api.listCategories);
const listEditorialFresh = vi.mocked(api.listEditorialFresh);
const getCreditCardConfig = vi.mocked(api.getCreditCardConfig);
const listCreditCards = vi.mocked(api.listCreditCards);
const listCreditCardIssuers = vi.mocked(api.listCreditCardIssuers);

function makeCoupons(count: number, start = 0): CouponPublic[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `c${start + i}`,
    slug: `coupon-${start + i}`,
    title: `Coupon ${start + i}`,
    code: `CODE${start + i}`,
    description: null,
    discount_type: "percentage" as const,
    discount_value: 10,
    store_id: "s1",
    category_id: "cat1",
    expires_at: null,
    is_active: true,
    views_count: 0,
    clicks_count: 0,
    success_count: 0,
    fail_count: 0,
    last_verified_at: null,
    success_rate: null,
    verification_status: "unverified" as const,
    last_checked_at: null,
    restrictions: null,
    tested_cart_value: null,
    verified_discount_amount: null,
    auto_suppressed: false,
    verification_failures: 0,
    created_at: "2026-01-01T00:00:00Z",
  }));
}

const emptyPage = { items: [], total: 0, skip: 0, limit: 0 };

/** A backend that serves `total` coupons, `BACKEND_MAX_LIMIT` at a time. */
function paginatedBackend(total: number) {
  return listCoupons.mockImplementation(async (params = {}) => {
    const skip = params.skip ?? 0;
    const limit = Math.min(params.limit ?? 20, BACKEND_MAX_LIMIT);
    const remaining = Math.max(total - skip, 0);
    const count = Math.min(limit, remaining);
    return { items: makeCoupons(count, skip), total, skip, limit };
  });
}

function shardRequest(id: string) {
  return GET(new Request(`http://localhost:3000/sitemap/${id}.xml`), {
    params: Promise.resolve({ path: [`${id}.xml`] }),
  });
}

describe("sitemap shards (D1)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    listCoupons.mockResolvedValue(emptyPage);
    listStores.mockResolvedValue(emptyPage);
    listCategories.mockResolvedValue(emptyPage);
    listEditorialFresh.mockResolvedValue(emptyPage);
    getCreditCardConfig.mockResolvedValue({
      stale_after_days: 90,
      unindexable_after_days: 180,
      hub_min_cards: 2,
      issuer_min_cards: 3,
    });
    listCreditCards.mockResolvedValue(emptyPage);
    listCreditCardIssuers.mockResolvedValue(emptyPage);
    publishedStorePageSlugs.mockResolvedValue(new Set());
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("chunk size requires batching against the backend maximum", () => {
    // The core invariant: shards cover SITEMAP_CHUNK_SIZE URLs, but no
    // single request may exceed the backend's hard limit of 100.
    expect(BACKEND_MAX_LIMIT).toBe(100);
    expect(SITEMAP_CHUNK_SIZE).toBeGreaterThan(BACKEND_MAX_LIMIT);
  });

  it("coupon shard contains URLs and never requests above the backend limit", async () => {
    paginatedBackend(250);
    // The coupon shard now fetches the store list first to build the set of
    // India-relevant store IDs. Supply a store whose id matches the coupons
    // (store_id: "s1") and whose slug passes isHomepageIndiaRelevant().
    listStores.mockResolvedValue({
      items: [{
        id: "s1",
        name: "Example Store",
        slug: "example-store",          // not in HOMEPAGE_EXCLUDED_STORE_SLUGS → passes
        offer_count: 10,
        description: null,
        logo_url: null,
        website_url: null,
        pricing_summary: null,
        pricing_checked_at: null,
        is_active: true,
        commission_disclosure: null,
        country_code: "IN",
        currency: "INR",
        created_at: "2026-01-01T00:00:00Z",
      }],
      total: 1,
      skip: 0,
      limit: 500,
    });
    listCategories.mockResolvedValue(emptyPage);

    const response = await shardRequest("coupons-0");

    expect(response.status).toBe(200);
    const xml = await response.text();
    expect(xml).toContain("<loc>http://localhost:3000/coupons/coupon-0</loc>");
    expect(xml).toContain("<loc>http://localhost:3000/coupons/coupon-249</loc>");
    // The whole shard is published: 250 URLs.
    expect((xml.match(/<loc>/g) ?? []).length).toBe(250);

    // Every individual request to listCoupons stays within the backend limit.
    // The first call is sitemapIds()'s probe (limit: 1); the three after it
    // are fetchBatch's pages of BACKEND_MAX_LIMIT.
    const couponLimits = listCoupons.mock.calls.map((call) => call[0]?.limit ?? 0);
    for (const limit of couponLimits) {
      expect(limit).toBeLessThanOrEqual(BACKEND_MAX_LIMIT);
    }
    expect(couponLimits.filter((limit) => limit === BACKEND_MAX_LIMIT).length).toBe(3);
  });

  it("excludes coupons from non-India / HOMEPAGE_EXCLUDED stores", async () => {
    // Two stores: one India-relevant, one excluded (invideo is in HOMEPAGE_EXCLUDED_STORE_SLUGS).
    // All coupons have store_id matching one or the other.
    listStores.mockResolvedValue({
      items: [
        {
          id: "india-store",
          name: "India Store",
          slug: "healthkart",             // passes isHomepageIndiaRelevant
          offer_count: 5,
          description: null,
          logo_url: null,
          website_url: null,
          pricing_summary: null,
          pricing_checked_at: null,
          is_active: true,
          commission_disclosure: null,
          country_code: "IN",
          currency: "INR",
          created_at: "2026-01-01T00:00:00Z",
        },
        {
          id: "off-target-store",
          name: "InVideo",
          slug: "invideo",               // in HOMEPAGE_EXCLUDED_STORE_SLUGS → excluded
          offer_count: 3,
          description: null,
          logo_url: null,
          website_url: null,
          pricing_summary: null,
          pricing_checked_at: null,
          is_active: true,
          commission_disclosure: null,
          country_code: null,
          currency: "USD",
          created_at: "2026-01-01T00:00:00Z",
        },
      ],
      total: 2,
      skip: 0,
      limit: 500,
    });
    listCoupons.mockImplementation(async (params = {}) => {
      const skip = params.skip ?? 0;
      if (skip > 0) return emptyPage;
      return {
        items: [
          { ...makeCoupons(1, 0)[0], id: "india-c1",   slug: "india-coupon-1",   store_id: "india-store",    is_indexable: true },
          { ...makeCoupons(1, 1)[0], id: "india-c2",   slug: "india-coupon-2",   store_id: "india-store",    is_indexable: true },
          { ...makeCoupons(1, 2)[0], id: "off-c1",     slug: "invideo-coupon-1", store_id: "off-target-store", is_indexable: true },
          { ...makeCoupons(1, 3)[0], id: "off-c2",     slug: "invideo-coupon-2", store_id: "off-target-store", is_indexable: true },
        ],
        total: 4,
        skip,
        limit: params.limit ?? 100,
      };
    });
    listCategories.mockResolvedValue(emptyPage);

    const response = await shardRequest("coupons-0");
    expect(response.status).toBe(200);
    const xml = await response.text();

    // India store coupons appear
    expect(xml).toContain("/coupons/india-coupon-1");
    expect(xml).toContain("/coupons/india-coupon-2");
    // Off-target store coupons are excluded even though is_indexable is true
    expect(xml).not.toContain("/coupons/invideo-coupon-1");
    expect(xml).not.toContain("/coupons/invideo-coupon-2");
  });

  it("leaves out a store with no offers and nothing written about it", async () => {
    listCoupons.mockResolvedValue(emptyPage);
    const store = (slug: string, offer_count: number | null, description: string | null) => ({
      id: slug,
      name: slug,
      slug,
      offer_count,
      description,
      logo_url: null,
      website_url: null,
      pricing_summary: null,
      pricing_checked_at: null,
      is_active: true,
    });
    listStores.mockResolvedValue({
      items: [
        store("has-offers", 3, null),
        store("has-description", 0, "Acer makes laptops."),
        store("blank-description", 0, "   "),
        store("nothing", 0, null),
        store("unknown-count", null, null),
      ] as never,
      total: 5,
      skip: 0,
      limit: 100,
    });

    const body = await (await shardRequest("stores-0")).text();

    expect(body).toContain("/stores/has-offers");
    expect(body).toContain("/stores/has-description");
    // the page marks these noindex, so submitting them would be a Search Console error
    expect(body).not.toContain("/stores/blank-description");
    expect(body).not.toContain("/stores/nothing");
    expect(body).not.toContain("/stores/unknown-count");
  });

  it("keeps curated priority for editorial-backed store pages", async () => {
    // Parity with the page's metadata: a curated page only belongs in the
    // sitemap when its store has live offers.
    publishedStorePageSlugs.mockResolvedValue(new Set(["lavie-world"]));
    listCoupons.mockResolvedValue({ ...emptyPage, total: 1, items: [makeCoupons(1)[0]] });
    listStores.mockResolvedValue({
      items: [{
        id: "lavie-world",
        name: "Lavie",
        slug: "lavie-world",
        offer_count: 2,
        description: null,
        logo_url: null,
        website_url: null,
        pricing_summary: null,
        pricing_checked_at: null,
        is_active: true,
      }] as never,
      total: 1,
      skip: 0,
      limit: 100,
    });

    const body = await (await shardRequest("stores-0")).text();
    const entry = body.split("<url>").find((chunk) => chunk.includes("/stores/lavie-world"));
    expect(entry).toContain("<priority>0.8</priority>");
  });

  it("store and category shards contain URLs", async () => {
    listCoupons.mockResolvedValue(emptyPage);
    listStores.mockResolvedValue({
      items: [
        {
          id: "s1",
          name: "Example Store",
          slug: "example-store",
          offer_count: 2,
          logo_url: null,
          website_url: null,
          description: null,
          pricing_summary: null,
          pricing_checked_at: null,
          is_active: true,
          commission_disclosure: null,
          country_code: null,
          currency: null,
          created_at: "2026-01-01T00:00:00Z",
        },
      ],
      total: 1,
      skip: 0,
      limit: 100,
    });
    listCategories.mockResolvedValue({
      items: [
        {
          id: "cat1",
          name: "Fashion",
          slug: "fashion",
          icon: null,
          parent_id: null,
          created_at: "2026-01-01T00:00:00Z",
        },
      ],
      total: 1,
      skip: 0,
      limit: 100,
    });
    // A category is only sitemapped when it has a live offer from an
    // India-relevant store (same verdict as the category page's metadata).
    listStores.mockResolvedValue({
      ...emptyPage,
      items: [{
        id: "s1",
        name: "Example Store",
        slug: "example-store",
        offer_count: 2,
        description: null,
      }] as never,
      total: 1,
    });
    listCoupons.mockImplementation(async (params = {}) => {
      if (params.category_id === "cat1") {
        return { ...emptyPage, items: [makeCoupons(1)[0]], total: 1 };
      }
      return emptyPage;
    });

    const storeResponse = await shardRequest("stores-0");
    expect(storeResponse.status).toBe(200);
    expect(await storeResponse.text()).toContain("http://localhost:3000/stores/example-store");

    const categoryResponse = await shardRequest("categories-0");
    expect(categoryResponse.status).toBe(200);
    expect(await categoryResponse.text()).toContain("http://localhost:3000/categories/fashion");
  });

  it("publishes indexable editorial URLs in their content-type sitemap", async () => {
    listEditorialFresh.mockResolvedValue({
      items: [{
        id: "guide-1",
        content_type: "guide",
        status: "published",
        title: "Best Hosting Under ₹200",
        slug: "best-hosting-under-200",
        summary: "Compare affordable hosting options.",
        content_blocks: [],
        structured_data: {},
        hero_image_url: null,
        author_name: null,
        market: "IN",
        seo_title: null,
        meta_description: null,
        // Production-origin canonical must not suppress this deployment's URL.
        canonical_url: "https://durza.in/guides/best-hosting-under-200",
        is_indexable: true,
        is_featured: false,
        published_at: "2026-01-01T00:00:00Z",
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-02T00:00:00Z",
        relations: [],
        entity_links: [],
        faqs: [],
        adsense_eligible: true,
      }],
      total: 1,
      skip: 0,
      limit: 1,
    });

    const response = await shardRequest("guides-0");

    expect(response.status).toBe(200);
    const body = await response.text();
    expect(body).toContain("http://localhost:3000/guides/best-hosting-under-200");
    expect(body).not.toContain("https://durza.in/guides/best-hosting-under-200");
    expect(listEditorialFresh).toHaveBeenCalledWith({
      content_type: "guide",
      skip: 0,
      limit: BACKEND_MAX_LIMIT,
    });
  });

  it("does not publish hardcoded guide URLs when the editorial API is unavailable", async () => {
    // Guides are database-driven like every other editorial kind. The shard
    // still returns 200 ("never 404, never a stale placeholder"), but it must
    // not fall back to a static catalogue that no longer exists in the app.
    listEditorialFresh.mockRejectedValue(new ApiError("Not found", 404));

    const response = await shardRequest("guides-0");

    expect(response.status).toBe(200);
    const body = await response.text();
    expect(body).not.toContain("/guides/");
    expect(body).not.toContain("<priority>0.85</priority>");
  });

  it("surfaces API failures instead of publishing an empty shard", async () => {
    // With `resilient`, a backend failure was swallowed into an empty
    // shard that crawlers read as "nothing exists". The raw client
    // propagates the error so the route fails loudly.
    listCoupons.mockRejectedValue(new Error("500 Internal Server Error"));

    await expect(shardRequest("coupons-0")).rejects.toThrow("500 Internal Server Error");
  });

  it("shard count is non-zero and scales with the catalogue", async () => {
    listCoupons.mockResolvedValue({ items: [], total: 2500, skip: 0, limit: 1 });
    listStores.mockResolvedValue({ items: [], total: 0, skip: 0, limit: 1 });
    listCategories.mockResolvedValue({ items: [], total: 0, skip: 0, limit: 1 });

    const ids = await sitemapIds();

    // static + coupons + stores + categories, each at least one shard
    expect(ids.length).toBeGreaterThanOrEqual(4);
    const couponShards = ids.filter((id) => id.kind === "coupons");
    expect(couponShards.length).toBe(3); // 2500 / 1000
    expect(couponShards.map((id) => id.id)).toEqual(["coupons-0", "coupons-1", "coupons-2"]);
  });

  it("unknown shard id returns 404", async () => {
    const response = await shardRequest("nope-9");
    expect(response.status).toBe(404);
  });

  it("does not duplicate a URL the static shard already owns", async () => {
    // `firstcry` is a curated static page and may also appear in the store
    // catalogue, so the store shard must yield to the static shard. Editorial
    // guides are DB-owned: even a formerly static URL like `best-acer-...`
    // must now be submitted from the guides shard exactly once.
    listStores.mockResolvedValue({
      items: [{
        id: "firstcry-id",
        name: "FirstCry",
        slug: "firstcry",
        offer_count: 3,
        description: "A real shopper-facing description.",
      }] as never,
      total: 1,
      skip: 0,
      limit: 100,
    });
    listEditorialFresh.mockResolvedValue({
      items: [{
        id: "g1",
        content_type: "guide",
        status: "published",
        title: "Acer deals",
        slug: "best-acer-laptop-deals-promo-codes",
        summary: null,
        content_blocks: [],
        structured_data: {},
        hero_image_url: null,
        author_name: null,
        market: "IN",
        seo_title: null,
        meta_description: null,
        canonical_url: "http://localhost:3000/guides/best-acer-laptop-deals-promo-codes",
        is_indexable: true,
        is_featured: false,
        published_at: "2026-01-01T00:00:00Z",
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-02T00:00:00Z",
        relations: [],
        entity_links: [],
        faqs: [],
        adsense_eligible: true,
      }] as never,
      total: 1,
      skip: 0,
      limit: 100,
    });

    const staticBody = await (await shardRequest("static")).text();
    const storesBody = await (await shardRequest("stores-0")).text();
    const guidesBody = await (await shardRequest("guides-0")).text();

    expect(staticBody).toContain("/stores/firstcry");
    expect(staticBody).not.toContain("/guides/best-acer-laptop-deals-promo-codes");
    expect(storesBody).not.toContain("/stores/firstcry");
    expect(guidesBody).toContain("/guides/best-acer-laptop-deals-promo-codes");
  });

  it("excludes a store whose description is only Admitad boilerplate and has no live offers", async () => {
    // The store page marks this `noindex` (thin + cleaned description is empty),
    // so the sitemap must not submit it. This is the bewakoof/bewakoof-class case.
    listStores.mockResolvedValue({
      items: [{
        id: "bewakoof-id",
        name: "Bewakoof",
        slug: "bewakoof",
        offer_count: 0,
        description: "Company Description - A fashion brand. (Program description from Admitad.)",
      }] as never,
      total: 1,
      skip: 0,
      limit: 100,
    });

    const body = await (await shardRequest("stores-0")).text();
    expect(body).not.toContain("/stores/bewakoof");
  });

  it("reports a URL count that matches the URLs it actually publishes", async () => {
    listStores.mockResolvedValue(emptyPage);
    listCategories.mockResolvedValue(emptyPage);
    const ids = await sitemapIds();
    const counts = await sitemapCounts(ids);

    // With an empty backend the only URLs are the curated static pages.
    // Guides and reviews are DB-only, so their shards are empty too.
    expect(counts.byShard.static).toBe(STATIC_PAGES.length);
    expect(counts.total).toBe(
      counts.byShard.static + counts.byShard["guides-0"],
    );
    expect(counts.duplicatesRemoved).toBe(0);
  });

  it("publishes indexable need hubs only, and never compare or sorted URLs", async () => {
    const issuer = {
      id: "issuer-test",
      name: "Test Bank",
      slug: "test-bank",
      description: null,
      eligible_count: 3,
      is_indexable: true,
    };
    const syntheticCard = (slug: string, needs: string[]): CreditCard => ({
      id: `card-${slug}`,
      name: `Test Bank ${slug} Card`,
      slug,
      issuer,
      link_status: "active",
      publication_status: "published",
      review_reason: null,
      image: null,
      facts: [],
      editorial: {
        summary: null,
        who_it_may_suit: null,
        who_should_skip: null,
        reviewer_name: null,
        reviewer_role: null,
        review_date: null,
        faqs: [],
        best_for: needs.map((need) => ({
          slug: need,
          label: need.replaceAll("-", " "),
          criterion: `Sample criterion for ${need}`,
        })),
      },
      publication: {
        checks: {},
        reasons: [],
        freshness_days: 1,
        stale: false,
        passed: true,
        is_indexable: true,
      },
    });
    const cards = [
      syntheticCard("test-bank-alpha-card", ["sample-need", "thin-need"]),
      syntheticCard("test-bank-beta-card", ["sample-need", "thin-need"]),
      syntheticCard("test-bank-gamma-card", ["sample-need"]),
    ];
    listCreditCards.mockResolvedValue({ items: cards, total: cards.length });
    listCreditCardIssuers.mockResolvedValue({ items: [issuer], total: 1 });

    const response = await shardRequest("credit-cards-0");
    const body = await response.text();

    expect(response.status).toBe(200);
    expect(body).toContain("http://localhost:3000/credit-cards");
    expect(body).toContain("http://localhost:3000/credit-cards/issuer/test-bank");
    expect(body).toContain("http://localhost:3000/credit-cards/need/sample-need");
    expect(body).toContain("http://localhost:3000/credit-cards/test-bank-alpha-card");
    expect(body).not.toContain("http://localhost:3000/credit-cards/need/thin-need");
    expect(body).not.toContain("/credit-cards/compare");
    expect(body).not.toContain("?sort=");
  });
});
