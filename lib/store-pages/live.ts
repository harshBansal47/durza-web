import { resilient } from "@/lib/api";
import { computeStoreStats } from "@/lib/store-stats";
import { admitadLogoForSlug, storeLogoUrl } from "@/lib/storeLogos";
import { toOfferCards } from "@/lib/store-offers";
import type { StoreLive } from "@/components/store-templates/util";
import type { StorePage } from "./schema";

/**
 * The live half of a store page: everything the API owns (offers, stats, logo, forced Admitad link).
 * Identical inputs to what each hand-built custom page computes today.
 */
export async function loadStoreLive(page: StorePage): Promise<{ live: StoreLive; websiteUrl: string | null }> {
  const destination = await resilient.getStoreDestination(page.brand.apiSlug, { skip: 0, limit: 10 });
  const coupons = destination?.coupons ?? [];
  const deals = destination?.deals ?? [];
  return {
    live: {
      offers: toOfferCards(coupons),
      stats: computeStoreStats(coupons, deals),
      heroImageUrl: admitadLogoForSlug(page.brand.apiSlug) ?? storeLogoUrl(destination?.store),
      offerCount: destination?.offer_total ?? (destination ? coupons.length + deals.length : null),
      forcedStoreHref: destination?.admitad_store_cps_url ?? null,
    },
    websiteUrl: destination?.store.website_url ?? page.brand.websiteUrl ?? null,
  };
}
