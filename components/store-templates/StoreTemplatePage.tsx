import Link from "next/link";
import Breadcrumbs from "@/components/Breadcrumbs";
import JsonLd from "@/components/JsonLd";
import RelatedGuides from "@/components/stores/RelatedGuides";
import { collectionLinkForStore } from "@/lib/collection-links";
import { faqPageJsonLd } from "@/lib/seo";
import { loadStoreLive } from "@/lib/store-pages/live";
import type { StorePage } from "@/lib/store-pages/schema";
import StoreTemplate from "./StoreTemplate";

/** Server wrapper: live data + breadcrumbs + FAQ structured data + related guides around a template. */
export default async function StoreTemplatePage({ page }: { page: StorePage }) {
  const [{ live }, inCollection] = await Promise.all([
    loadStoreLive(page),
    collectionLinkForStore(page.brand.apiSlug),
  ]);
  return (
    <>
      <Breadcrumbs items={[{ name: "Home", path: "/" }, { name: "Stores", path: "/stores" }, { name: page.brand.name, path: page.seo.canonical }]} />
      {page.faqs.length > 0 && <JsonLd data={faqPageJsonLd(page.faqs)} />}
      <StoreTemplate page={page} live={live} />
      {inCollection ? (
        <p className="mx-auto mt-8 max-w-6xl px-4 text-sm text-ink-soft sm:px-6">
          Part of a curated collection:{" "}
          <Link href={`/collections/${inCollection.slug}`} className="text-inkblue underline">
            {inCollection.title}
          </Link>
        </p>
      ) : null}
      <RelatedGuides slug={page.brand.apiSlug} />
    </>
  );
}
