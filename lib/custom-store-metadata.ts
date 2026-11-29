import type { Metadata } from "next";
import { api } from "@/lib/api";

/**
 * Phase 1 T10 — shared noindex guard for custom store pages.
 *
 * Custom pages bypass the generic template's thin-page rule. A page with no
 * live offers and no documented standalone tool gets `noindex,follow` while
 * staying fully accessible. API failures keep the base metadata (never confuse
 * "could not check" with "thin"). Substantive tool pages keep their index rule.
 *
 * `storeIndexability` is the single verdict: the page's metadata and the
 * sitemap both call it, so a noindex page can never be submitted to crawlers.
 */
const SUBSTANTIVE_TOOL_SLUGS = new Set(["firstcry", "havells"]);

export async function storeIndexability(
  slug: string,
  options: { storeId?: string; storeLookupSlug?: string } = {},
): Promise<boolean> {
  if (SUBSTANTIVE_TOOL_SLUGS.has(slug)) return true;
  try {
    // A sitemap row already carries the store id, so it can skip the lookup;
    // a page's generateMetadata only has the slug. An editorial page can carry
    // a public slug different from its backend slug (e.g. milton/milton-in),
    // so it supplies the canonical lookup slug explicitly.
    const lookupSlug = options.storeLookupSlug ?? slug;
    const storeId = options.storeId ?? (await api.getStoreBySlug(lookupSlug))?.id;
    if (!storeId) return false;
    const offers = await api.listCoupons({ store_id: storeId, active_only: true, limit: 1 });
    return offers.total > 0;
  } catch {
    // Keep the page indexable — an API outage must not silently deindex it.
    return true;
  }
}

export async function customStoreMetadata(
  slug: string,
  base: Metadata,
  options: { storeLookupSlug?: string } = {},
): Promise<Metadata> {
  // Without options the verdict uses `slug` exactly as before; callers with an
  // alias URL may pass the canonical backend slug for the indexability lookup.
  if (await storeIndexability(slug, options)) return base;
  return { ...base, robots: { index: false, follow: true } };
}
