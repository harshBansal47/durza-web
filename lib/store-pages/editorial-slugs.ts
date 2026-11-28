import { cache } from "react";
import { listEditorialForSitemap } from "@/lib/sitemap-groups";
import { EDITORIAL_STORE_PAGES_ENABLED } from "./flags";
import { STORE_PAGE_SLUGS } from "./registry";

/**
 * Published store-page slugs from the editorial API, for sitemap/backlink
 * decisions. With the pilot flag off this never calls the API and returns the
 * legacy filesystem registry. With the flag on the API is authoritative: an
 * empty or failed response fails closed rather than reviving JSON-only URLs.
 */
const EDITORIAL_STORE_SLUG = /^store-([a-z0-9][a-z0-9-]*)$/;

export const publishedStorePageSlugs = cache(async function publishedStorePageSlugs(): Promise<
  ReadonlySet<string>
> {
  if (!EDITORIAL_STORE_PAGES_ENABLED) return STORE_PAGE_SLUGS;

  try {
    const slugs = new Set<string>();
    for (let skip = 0; ; skip += 100) {
      const page = await listEditorialForSitemap({
        content_type: "store_page",
        skip,
        limit: 100,
      });
      for (const row of page.items ?? []) {
        if (row.content_type !== "store_page" || row.status !== "published") continue;
        if (row.needs_review) continue;
        const match = EDITORIAL_STORE_SLUG.exec(row.slug ?? "");
        if (match) slugs.add(match[1]!);
      }
      if ((page.items ?? []).length < 100) break;
    }
    // JSON documents are import/export data, not a runtime fallback. An empty
    // API answer means no published store pages; fail closed.
    return slugs;
  } catch {
    return new Set();
  }
});

export async function hasPublishedStorePageDoc(slug: string): Promise<boolean> {
  return (await publishedStorePageSlugs()).has(slug);
}
