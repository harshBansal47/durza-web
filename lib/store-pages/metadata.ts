import type { Metadata } from "next";
import { customStoreMetadata } from "@/lib/custom-store-metadata";
import type { StorePage } from "./schema";

/**
 * Same metadata a hand-built custom store page produces: title/description/canonical, Open Graph,
 * Twitter card, plus the shared thin-page guard (a store with zero live offers is `noindex,follow`).
 */
export async function storePageMetadata(page: StorePage): Promise<Metadata> {
  const { title, description, canonical } = page.seo;
  const base: Metadata = {
    title,
    description,
    alternates: { canonical },
    openGraph: { title, description, url: canonical, type: "website" },
    twitter: { card: "summary_large_image", title, description },
  };
  // The page owns the canonical URL; apiSlug is the canonical backend store
  // slug used for the live-offer verdict (it may differ from the public slug).
  return customStoreMetadata(page.slug, base, { storeLookupSlug: page.brand.apiSlug });
}
