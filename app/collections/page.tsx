import type { Metadata } from "next";
import CollectionsHub, { type CollectionHubItem } from "@/components/collections/CollectionsHub";
import JsonLd from "@/components/JsonLd";
import ListingHero from "@/components/listing/ListingHero";
import { listAllPages } from "@/lib/content";
import { absoluteUrl, breadcrumbJsonLd } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Collections Built Around Real Goals | Curated Buying Kits | Durza",
  description:
    "Complete multi-brand kits researched for Indian homes, wardrobes, desks, and wellness—every item vetted for real utility and linked straight to official stores.",
  alternates: { canonical: "/collections" },
  openGraph: {
    title: "Collections Built Around Real Goals | Durza",
    description:
      "Complete multi-brand kits researched for Indian homes, wardrobes, desks, and wellness—every item vetted for real utility and linked straight to official stores.",
    url: absoluteUrl("/collections"),
    type: "website",
  },
};

function text(value: unknown, fallback = ""): string {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

export default async function CollectionsPage() {
  // PostgreSQL is the only content source for the collection hub.
  const pages = await listAllPages("collection");
  const items: CollectionHubItem[] = pages.map((page) => {
    const structured = page.structured_data ?? {};
    return {
      slug: page.slug,
      category: text(structured.category, "Collections"),
      title: page.title,
      heroImage: page.hero_image_url || "/collections/amazon-beauty-toolkit/hero-vanity.webp",
      summary: text(structured.summary) || page.description,
      updatedLabel: text(structured.updatedLabel, "Updated recently"),
      itemCountLabel: text(structured.itemCountLabel, "Curated picks"),
    };
  });
  return (
    <div className="hx-portal lx mx-auto max-w-6xl px-4 py-8 md:px-6 md:py-12">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Collections", path: "/collections" },
        ])}
      />
      <ListingHero
        eyebrow="Curated Buying Kits"
        title="Collections Built Around Real Goals"
        lead="Complete multi-brand kits researched for Indian homes, wardrobes, desks, and wellness—every item vetted for real utility and linked straight to official stores."
        chips={[
          { href: "/guides", label: "Buying guides" },
          { href: "/reviews", label: "Reviews" },
          { href: "/compare", label: "Comparisons" },
          { href: "/topics", label: "Topics" },
        ]}
        stats={[{ value: items.length.toLocaleString("en-IN"), label: "Collections" }]}
        trust={false}
      />
      <CollectionsHub items={items} />
    </div>
  );
}
