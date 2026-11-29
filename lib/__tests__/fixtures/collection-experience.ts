import type {
  CollectionExperienceData,
  CollectionExperienceProduct,
} from "@/lib/collection-experience";

export function collectionProduct(
  id: string,
  overrides: Partial<CollectionExperienceProduct> = {},
): CollectionExperienceProduct {
  return {
    id,
    name: `Product ${id}`,
    brand: "Test Brand",
    description: "Editor-written reason for this pick.",
    image: `/collections/${id}.webp`,
    tag: "Curated pick",
    priceLabel: "₹499",
    amazonUrl: `https://www.amazon.in/dp/${id}?tag=durza02-21`,
    skipIf: "",
    ...overrides,
  };
}

export function collectionFixture(
  overrides: Partial<CollectionExperienceData> = {},
): CollectionExperienceData {
  const products = [
    collectionProduct("B0ONE"),
    collectionProduct("B0TWO"),
    collectionProduct("B0THREE"),
  ];
  return {
    slug: "test-collection",
    canonical: "/collections/test-collection",
    title: "Test collection",
    description: "A short collection summary.",
    eyebrow: "Curated collection",
    heroLead: "Test collection",
    heroAccent: "Three useful picks.",
    heroDescription: "A short collection summary.",
    forWho: [],
    skipIf: [],
    verdict: { heading: "How to use it", body: "Start with the basics.", ctas: [] },
    kitTiers: [],
    priceNote: "Prices are catalogue snapshots, not live quotes.",
    occasionsIntro: "Curated shortcuts for common shopping needs.",
    kitTip: "Open each item to check current price, size and seller.",
    occasions: [],
    occasionSets: {},
    infoSections: [],
    method: [],
    faqs: [],
    relatedLinks: [],
    categories: [
      {
        slug: "essentials",
        title: "Essentials",
        stepLabel: "Step 1",
        shortIntro: "Start here.",
        products,
      },
    ],
    allProducts: products,
    shareText: "My test kit",
    ...overrides,
  };
}
