import "server-only";

import { api } from "@/lib/api";

/** Cross-links from store pages to curated collections come from editorial rows. */
export interface StoreCollectionLink {
  slug: string;
  title: string;
}

export async function collectionLinkForStore(storeSlug: string): Promise<StoreCollectionLink | null> {
  try {
    const { items } = await api.listEditorial({ content_type: "collection", limit: 100 });
    const match = items.find((item) => {
      const picks = JSON.stringify(item.structured_data?.picks ?? []);
      return picks.includes(`/stores/${storeSlug}`) || picks.includes(`/go/${storeSlug}?`);
    });
    return match ? { slug: match.slug, title: match.title } : null;
  } catch {
    return null;
  }
}
