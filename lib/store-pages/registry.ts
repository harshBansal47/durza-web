import { listStorePageSlugs } from "./load";

/**
 * Slugs that have a store-template document.
 *
 * These pages are as curated as the hand-written `app/stores/<slug>` pages, so
 * the sitemap must treat them as custom pages even after their old filesystem
 * route is removed. This registry is intentionally separate from
 * `CUSTOM_STORE_SLUGS`, which still means "has a hand-written page" and is used
 * by the old route guard.
 */
export const STORE_PAGE_SLUGS = new Set(listStorePageSlugs());

export function hasStorePageDoc(slug: string): boolean {
  return STORE_PAGE_SLUGS.has(slug);
}
