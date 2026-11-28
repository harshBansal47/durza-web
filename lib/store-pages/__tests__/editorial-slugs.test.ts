import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ listEditorialForSitemap: vi.fn() }));
vi.mock("@/lib/sitemap-groups", () => ({
  listEditorialForSitemap: (...args: unknown[]) => mocks.listEditorialForSitemap(...args),
}));

async function load() {
  vi.resetModules();
  return import("../editorial-slugs");
}

beforeEach(() => {
  mocks.listEditorialForSitemap.mockReset();
  mocks.listEditorialForSitemap.mockResolvedValue({ items: [], total: 0 });
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("API-backed published store-page slugs", () => {
  it("uses the filesystem registry without an API call when the flag is off", async () => {
    vi.stubEnv("EDITORIAL_STORE_PAGES_ENABLED", "");
    const { publishedStorePageSlugs, hasPublishedStorePageDoc } = await load();
    const slugs = await publishedStorePageSlugs();
    expect(slugs.has("asus")).toBe(true);
    expect(slugs.size).toBe(72);
    expect(await hasPublishedStorePageDoc("asus")).toBe(true);
    expect(mocks.listEditorialForSitemap).not.toHaveBeenCalled();
  });

  it("reads published, reviewed store_page rows and strips the editorial prefix", async () => {
    vi.stubEnv("EDITORIAL_STORE_PAGES_ENABLED", "true");
    mocks.listEditorialForSitemap.mockResolvedValue({
      items: [
        { content_type: "store_page", status: "published", slug: "store-asus" },
        { content_type: "store_page", status: "published", needs_review: true, slug: "store-milton" },
        { content_type: "store_page", status: "draft", slug: "store-nykaa" },
        { content_type: "guide", status: "published", slug: "a-guide" },
      ],
      total: 4,
    });
    const { publishedStorePageSlugs } = await load();
    const slugs = await publishedStorePageSlugs();
    expect([...slugs]).toEqual(["asus"]);
    expect(mocks.listEditorialForSitemap).toHaveBeenCalledWith({
      content_type: "store_page",
      skip: 0,
      limit: 100,
    });
  });

  it("fails closed when the API is unavailable", async () => {
    vi.stubEnv("EDITORIAL_STORE_PAGES_ENABLED", "true");
    mocks.listEditorialForSitemap.mockRejectedValue(new Error("down"));
    const { publishedStorePageSlugs, hasPublishedStorePageDoc } = await load();
    expect(await publishedStorePageSlugs()).toEqual(new Set());
    expect(await hasPublishedStorePageDoc("asus")).toBe(false);
  });

  it("fails closed on an empty API response instead of reviving JSON-only slugs", async () => {
    vi.stubEnv("EDITORIAL_STORE_PAGES_ENABLED", "true");
    mocks.listEditorialForSitemap.mockResolvedValue({ items: [], total: 0 });
    const { publishedStorePageSlugs } = await load();
    expect(await publishedStorePageSlugs()).toEqual(new Set());
  });
});
