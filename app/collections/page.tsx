import type { Metadata } from "next";
import CollectionsHub, { type CollectionHubItem } from "@/components/collections/CollectionsHub";
import JsonLd from "@/components/JsonLd";
import { listAllPages } from "@/lib/content";
import { toCollectionExperience } from "@/lib/collection-experience";
import { absoluteUrl, breadcrumbJsonLd } from "@/lib/seo";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Shop Curated Storefronts and Products | Durza",
  description:
    "Discover curated product storefronts. Browse useful picks by category, compare supplied prices, and shop directly with merchants.",
  alternates: { canonical: "/collections" },
  openGraph: {
    title: "Shop Curated Storefronts and Products | Durza",
    description:
      "Discover curated product storefronts. Browse useful picks by category, compare supplied prices, and shop directly with merchants.",
    url: absoluteUrl("/collections"),
    type: "website",
  },
};

export default async function CollectionsPage() {
  const pages = await listAllPages("collection");
  const items: CollectionHubItem[] = pages.map((page) => {
    const data = toCollectionExperience(page);
    return {
      slug: page.slug,
      category: data.eyebrow,
      title: data.title,
      summary: data.description,
      heroImage: data.heroImage || "",
      products: data.allProducts.slice(0, 3).map((product) => ({
        id: product.id,
        name: product.name,
        image: product.image,
        priceLabel: product.priceLabel,
      })),
      productCount: data.allProducts.length,
    };
  });
  return (
    <main className="min-h-screen bg-paper text-ink">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Storefronts", path: "/collections" },
        ])}
      />
      <div className="mx-auto max-w-7xl px-4 pb-14 pt-8 sm:px-6 sm:pt-12 lg:px-8">
        <header className="mb-7 max-w-3xl sm:mb-9">
          <p className="eyebrow text-accent">Durza storefronts</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink sm:text-4xl">Find something worth bringing home.</h1>
          <p className="mt-2 text-sm leading-6 text-ink-soft sm:text-base">
            Browse real product picks, grouped around the things you want to shop.
          </p>
        </header>
        <CollectionsHub items={items} />
      </div>
    </main>
  );
}
