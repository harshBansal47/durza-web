import Breadcrumbs from "@/components/Breadcrumbs";
import JsonLd from "@/components/JsonLd";
import RelatedGuides from "@/components/stores/RelatedGuides";
import { faqPageJsonLd } from "@/lib/seo";
import { loadStoreLive } from "@/lib/store-pages/live";
import type { StorePage } from "@/lib/store-pages/schema";
import StoreTemplate from "./StoreTemplate";

/** Server wrapper: live data + breadcrumbs + FAQ structured data + related guides around a template. */
export default async function StoreTemplatePage({ page }: { page: StorePage }) {
  const { live } = await loadStoreLive(page);
  return (
    <>
      <Breadcrumbs items={[{ name: "Home", path: "/" }, { name: "Stores", path: "/stores" }, { name: page.brand.name, path: page.seo.canonical }]} />
      {page.faqs.length > 0 && <JsonLd data={faqPageJsonLd(page.faqs)} />}
      <StoreTemplate page={page} live={live} />
      <RelatedGuides slug={page.brand.apiSlug} />
    </>
  );
}
