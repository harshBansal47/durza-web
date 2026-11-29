import { describe, expect, it } from "vitest";
import { toCollectionExperience } from "@/lib/collection-experience";
import { contentPageSchema } from "@/lib/content/schema";

function page() {
  return contentPageSchema.parse({
    kind: "collection",
    slug: "makeup-test",
    title: "Makeup test",
    description: "Editorial summary.",
    status: "published",
    seo_title: "Makeup test | Durza",
    meta_description: "Editorial SEO description.",
    canonical_url: "/collections/makeup-test",
    hero_image_url: "/collections/hero.webp",
    author_name: "Harsh Bansal",
    content_blocks: [
      {
        type: "collectionGroup",
        id: "cleanser",
        step: "Step 1: Cleanse",
        heading: "Step 1: Cleanse: Cleanser",
        dek: "Start fresh.",
        items: [
          {
            id: "cleanser-one",
            product: "cetaphil",
            name: "Gentle Cleanser",
            badge: "Budget Pick",
            href: "https://link.amazon/B0CLEAN",
            image_url: "/collections/product.webp",
            priceLabel: "₹399",
            mrpLabel: "₹499",
            _original: {
              storeBadge: "Amazon India",
              why: "Soap-free daily wash.",
              skipIf: "You already have a gentle cleanser.",
            },
          },
        ],
      },
    ],
    structured_data: {
      category: "Beauty & Grooming",
      collectionConfig: {
        heroLead: "Complete Makeup Toolkit",
        heroAccent: "18 steps, budget to luxury.",
        brandsByItemId: { "cleanser-one": "Cetaphil" },
        shadeTipsByItemId: { "cleanser-one": "Choose your skin type." },
        occasionsIntro: "Curated shortcuts for common makeup moments.",
        kitTip: "Tip: open each item on Amazon to check shade, size, and live price.",
        occasionSets: { starter: ["cleanser-one"] },
        occasions: [{ id: "starter", label: "Starter" }],
        kitTiers: [{ name: "Starter", buyer: "Beginners", steps: ["cleanser"] }],
      },
    },
    faqs: [{ question: "Is this live pricing?", answer: "No, these are catalogue snapshots." }],
  });
}

describe("collection experience DTO", () => {
  it("normalises DB blocks without losing product, grouping or SEO data", () => {
    const data = toCollectionExperience(page());
    expect(data.heroLead).toBe("Complete Makeup Toolkit");
    expect(data.canonical).toBe("/collections/makeup-test");
    expect(data.description).toBe("Editorial summary.");
    expect(data.categories).toHaveLength(1);
    expect(data.categories[0].slug).toBe("cleanser");
    expect(data.allProducts).toHaveLength(1);
    expect(data.faqs[0].question).toContain("live pricing");
  });

  it("preserves enriched brands and shade tips from the DB row", () => {
    const product = toCollectionExperience(page()).allProducts[0];
    expect(product.brand).toBe("Cetaphil");
    expect(product.shadeTip).toBe("Choose your skin type.");
    expect(product.description).toBe("Soap-free daily wash.");
    expect(product.skipIf).toBe("You already have a gentle cleanser.");
    expect(product.priceLabel).toBe("₹399");
    expect(product.mrpLabel).toBe("₹499");
  });

  it("resolves legacy Amazon tokens to tagged product links at render time", () => {
    const href = toCollectionExperience(page()).allProducts[0].amazonUrl;
    expect(href).toContain("https://www.amazon.in/dp/B0CLEAN");
    expect(href).toContain("tag=durza02-21");
    expect(href).toContain("ascsubtag=collection_makeup-test");
  });

  it("keeps interactive config and kit totals in the DB-backed document", () => {
    const data = toCollectionExperience(page());
    expect(data.occasions).toEqual([{ id: "starter", label: "Starter" }]);
    expect(data.occasionsIntro).toContain("makeup moments");
    expect(data.kitTip).toContain("open each item on Amazon");
    expect(data.occasionSets.starter).toEqual(["cleanser-one"]);
    expect(data.kitTiers[0]).toMatchObject({ name: "Starter", steps: 1, total: 399 });
  });
});
