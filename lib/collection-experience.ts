import { getAmazonAffiliateLink, getAmazonProductLink } from "@/lib/affiliate";
import type { ContentPage } from "@/lib/content/schema";

/**
 * Reusable, DB-backed collection renderer contract.
 *
 * Editorial content (products, grouping, prices, images, links) lives in
 * `editorial_contents`; this module only normalises the validated ContentPage
 * into the shape the collection experience component needs. No content is
 * imported from `data/` at runtime.
 */

export const COLLECTION_PLACEHOLDER_IMAGE =
  "/collections/amazon-beauty-toolkit/product-placeholder.svg";

export interface CollectionExperienceFaq {
  question: string;
  answer: string;
}

export interface CollectionExperienceLink {
  href: string;
  label: string;
  external?: boolean;
}

export interface CollectionExperienceProduct {
  id: string;
  name: string;
  brand: string;
  merchant?: string;
  subcategory?: string;
  description: string;
  image: string;
  tag: string;
  priceLabel: string;
  mrpLabel?: string;
  amazonUrl: string;
  shadeTip?: string;
  skipIf?: string;
}

export interface CollectionExperienceCategory {
  slug: string;
  title: string;
  stepLabel: string;
  shortIntro: string;
  products: CollectionExperienceProduct[];
}

export interface CollectionExperienceInfoItem {
  label: string;
  note?: string;
  href: string;
  priceLabel?: string;
}

export interface CollectionExperienceInfoSection {
  slug: string;
  title: string;
  description: string;
  items: CollectionExperienceInfoItem[];
}

export interface CollectionExperienceOccasion {
  id: string;
  label: string;
}

export interface CollectionExperienceKitTier {
  name: string;
  buyer: string;
  steps: number;
  total: number;
}

export interface CollectionExperienceVerdict {
  heading: string;
  body: string;
  ctas: CollectionExperienceLink[];
}

export interface CollectionExperienceData {
  slug: string;
  canonical: string;
  title: string;
  description: string;
  eyebrow: string;
  heroLead: string;
  heroAccent: string;
  heroDescription: string;
  heroImage?: string;
  authorName?: string;
  publishedAt?: string;
  updatedAt?: string;
  factsCheckedAt?: string;
  forWho: string[];
  skipIf: string[];
  verdict: CollectionExperienceVerdict;
  kitTiers: CollectionExperienceKitTier[];
  priceNote: string;
  occasionsIntro: string;
  kitTip: string;
  occasions: CollectionExperienceOccasion[];
  occasionSets: Record<string, string[]>;
  infoSections: CollectionExperienceInfoSection[];
  method: string[];
  faqs: CollectionExperienceFaq[];
  relatedLinks: CollectionExperienceLink[];
  categories: CollectionExperienceCategory[];
  allProducts: CollectionExperienceProduct[];
  shareText: string;
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string" && item.trim().length > 0)
    : [];
}

function asNumber(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function numericPrice(label: string): number | null {
  const match = label.match(/₹\s*([0-9,]+)/);
  if (!match) return null;
  return Number(match[1].replace(/,/g, ""));
}

/** Resolve editorial link tokens to stable, tagged outbound URLs at render time. */
export function resolveCollectionHref(raw: unknown, slug: string): string {
  const href = asString(raw);
  if (!href) return `/collections/${slug}`;

  const amazonToken = href.match(/^https?:\/\/link\.amazon\/([^/?#]+)/i);
  if (amazonToken) {
    return getAmazonProductLink(amazonToken[1], `collection_${slug}`);
  }
  if (/^https?:\/\//i.test(href)) {
    if (/amazon\.(in|com)/i.test(href)) {
      return getAmazonAffiliateLink(href, `collection_${slug}`);
    }
    return href;
  }
  return href.startsWith("/") ? href : `/stores/${href}`;
}

function productFromBlock(
  raw: unknown,
  slug: string,
  brands: Record<string, string>,
  shadeTips: Record<string, string>,
): CollectionExperienceProduct | null {
  const item = asRecord(raw);
  const original = asRecord(item._original);
  const name = asString(item.name) || asString(original.name) || asString(item.product);
  if (!name) return null;

  const id = asString(item.id) || asString(item.product) || name;
  const href = resolveCollectionHref(item.href || original.ctaHref || item.affiliate_href, slug);
  const priceLabel = asString(item.priceLabel, "Check price");
  const mrpLabel = asString(item.mrpLabel);
  const merchant = asString(item.merchant_name)
    || asString(item.merchant)
    || asString(item.store_name)
    || asString(original.storeBadge);
  const subcategory = asString(item.subcategory)
    || asString(item.product_subcategory)
    || asString(original.subcategory);

  return {
    id,
    name,
    brand: brands[id] || asString(original.storeBadge) || asString(item.brand, "Curated pick"),
    ...(merchant ? { merchant } : {}),
    ...(subcategory ? { subcategory } : {}),
    description: asString(original.why) || asString(item.why) || asString(item.description),
    image: asString(item.image_url) || COLLECTION_PLACEHOLDER_IMAGE,
    tag: asString(item.badge, "Curated pick"),
    priceLabel,
    ...(mrpLabel ? { mrpLabel } : {}),
    amazonUrl: href,
    ...(shadeTips[id] || asString(item.shadeTip)
      ? { shadeTip: shadeTips[id] || asString(item.shadeTip) }
      : {}),
    ...(typeof original.skipIf === "string"
      ? { skipIf: original.skipIf }
      : typeof item.skip_if === "string"
        ? { skipIf: item.skip_if }
        : {}),
  };
}

function linkFromRaw(raw: unknown, slug: string): CollectionExperienceLink | null {
  const item = asRecord(raw);
  const label = asString(item.label) || asString(item.name);
  const href = asString(item.href) || asString(item.url);
  if (!label || !href) return null;
  return {
    label,
    href: resolveCollectionHref(href, slug),
    ...(item.external === true ? { external: true } : {}),
  };
}

function formatDate(value?: string | null): string | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-IN", { month: "short", year: "numeric", timeZone: "UTC" });
}

export function toCollectionExperience(page: ContentPage): CollectionExperienceData {
  const structured = asRecord(page.structured_data);
  const config = asRecord(structured.collectionConfig);
  const kit = asRecord(structured.kit);
  const brands = asRecord(config.brandsByItemId) as Record<string, string>;
  const shadeTips = asRecord(config.shadeTipsByItemId) as Record<string, string>;
  const metadata = asRecord(config.metadata);
  const byline = asRecord(config.byline);
  const audience = asRecord(config.audience);
  const verdictConfig = asRecord(config.verdict);

  const categories: CollectionExperienceCategory[] = [];
  for (const block of page.content_blocks) {
    if (block.type !== "collectionGroup") continue;
    const products = (block.items ?? [])
      .map((item) => productFromBlock(item, page.slug, brands, shadeTips))
      .filter((item): item is CollectionExperienceProduct => item !== null);
    if (products.length === 0) continue;
    categories.push({
      slug: block.id,
      title: block.heading,
      stepLabel: asString(block.step, `Step ${categories.length + 1}`),
      shortIntro: asString(block.dek),
      products,
    });
  }

  const allProducts = categories.flatMap((category) => category.products);
  const byCategory = new Map(categories.map((category) => [category.slug, category.products]));
  const cheapestTotal = (steps: string[]) =>
    steps.reduce((total, step) => {
      const prices = (byCategory.get(step) ?? [])
        .map((product) => numericPrice(product.priceLabel))
        .filter((value): value is number => value !== null);
      return total + (prices.length ? Math.min(...prices) : 0);
    }, 0);

  const rawKitTiers = Array.isArray(config.kitTiers) ? config.kitTiers : [];
  const kitTiers: CollectionExperienceKitTier[] = rawKitTiers.length
    ? rawKitTiers.map((raw) => {
        const tier = asRecord(raw);
        const steps = asStringArray(tier.steps);
        return {
          name: asString(tier.name, "Curated kit"),
          buyer: asString(tier.buyer),
          steps: asNumber(tier.stepsCount, steps.length),
          total: asNumber(tier.total, cheapestTotal(steps)),
        };
      })
    : (Array.isArray(structured.picks) ? structured.picks : []).slice(0, 5).map((raw) => {
        const pick = asRecord(raw);
        return {
          name: asString(pick.tier) || asString(pick.name, "Curated pick"),
          buyer: asString(pick.name),
          steps: 1,
          total: numericPrice(asString(pick.priceLabel)) ?? 0,
        };
      });

  const rawInfoSections = Array.isArray(config.infoSections)
    ? config.infoSections
    : [];
  const infoSections: CollectionExperienceInfoSection[] = rawInfoSections.length
    ? rawInfoSections.map((raw) => {
        const section = asRecord(raw);
        return {
          slug: asString(section.slug, "quick-guides"),
          title: asString(section.title, "Quick guides"),
          description: asString(section.description),
          items: (Array.isArray(section.items) ? section.items : [])
            .map((rawItem) => {
              const item = asRecord(rawItem);
              return {
                label: asString(item.label),
                ...(asString(item.note) ? { note: asString(item.note) } : {}),
                href: resolveCollectionHref(item.href, page.slug),
                ...(asString(item.priceLabel) ? { priceLabel: asString(item.priceLabel) } : {}),
              };
            })
            .filter((item) => item.label && item.href),
        };
      })
    : [
        {
          slug: "quick-picks",
          title: "Quick picks",
          description: asString(structured.kitSummary) || page.description,
          items: (Array.isArray(structured.picks) ? structured.picks : [])
            .map((raw) => {
              const pick = asRecord(raw);
              return {
                label: asString(pick.name),
                ...(asString(pick.why) ? { note: asString(pick.why) } : {}),
                href: resolveCollectionHref(pick.ctaHref, page.slug),
                ...(asString(pick.tier) ? { priceLabel: asString(pick.tier) } : {}),
              };
            })
            .filter((item) => item.label && item.href),
        },
      ].filter((section) => section.items.length > 0);

  const occasions = (Array.isArray(config.occasions) ? config.occasions : []).map((raw) => {
    const occasion = asRecord(raw);
    return { id: asString(occasion.id), label: asString(occasion.label) };
  }).filter((occasion) => occasion.id && occasion.label);
  const occasionSets: Record<string, string[]> = {};
  for (const [key, value] of Object.entries(asRecord(config.occasionSets))) {
    occasionSets[key] = asStringArray(value);
  }

  const relatedFromConfig = (Array.isArray(config.relatedLinks) ? config.relatedLinks : [])
    .map((raw) => linkFromRaw(raw, page.slug))
    .filter((link): link is CollectionExperienceLink => link !== null);
  const relatedLinks = relatedFromConfig.length
    ? relatedFromConfig
    : asStringArray(structured.relatedCollections).map((slug) => ({
        label: slug.replace(/-/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase()),
        href: `/collections/${slug}`,
      }));

  const ctas = (Array.isArray(verdictConfig.ctas) ? verdictConfig.ctas : [])
    .map((raw) => linkFromRaw(raw, page.slug))
    .filter((link): link is CollectionExperienceLink => link !== null);

  const method = Array.isArray(config.method)
    ? asStringArray(config.method)
    : page.content_blocks
        .filter((block) => block.type === "prose" || block.type === "paragraph")
        .map((block) => asString((block as { text?: unknown }).text))
        .filter(Boolean);

  const authorName = asString(metadata.authorName) || page.author_name || undefined;
  const canonical = page.canonical_url || `/collections/${page.slug}`;

  return {
    slug: page.slug,
    canonical,
    title: page.title,
    description: page.description,
    eyebrow: asString(config.eyebrow) || asString(kit.eyebrow) || asString(structured.category, "Curated collection"),
    heroLead: asString(config.heroLead) || asString(kit.headline) || page.title,
    heroAccent: asString(config.heroAccent) || asString(kit.subline),
    heroDescription: asString(config.heroDescription) || page.description,
    ...(page.hero_image_url ? { heroImage: page.hero_image_url } : {}),
    ...(authorName ? { authorName } : {}),
    ...(page.published_at ? { publishedAt: formatDate(page.published_at) } : {}),
    updatedAt: formatDate(asString(byline.updatedAt) || page.updated_at),
    ...(page.facts_checked_at ? { factsCheckedAt: formatDate(page.facts_checked_at) } : {}),
    forWho: audience.forWho ? asStringArray(audience.forWho) : asStringArray(config.forWho),
    skipIf: audience.skipIf ? asStringArray(audience.skipIf) : asStringArray(config.skipIf),
    verdict: {
      heading: asString(verdictConfig.heading, "How to use this collection"),
      body: asString(verdictConfig.body) || asString(structured.kitSummary) || page.description,
      ctas,
    },
    kitTiers,
    priceNote:
      asString(config.priceNote) ||
      "Prices shown are catalogue snapshots, not live retailer quotes. Check the listing for current price, shade and seller before buying. Durza may earn a commission on qualifying purchases at no extra cost to you.",
    occasionsIntro:
      asString(config.occasionsIntro) ||
      "Curated shortcuts for common shopping needs. Tap an occasion chip above to filter the full product grid.",
    kitTip:
      asString(config.kitTip) ||
      "Tip: open each item to check current price, size and seller. Kit links open the individual product pages.",
    occasions,
    occasionSets,
    infoSections,
    method,
    faqs: (page.faqs ?? []).map((faq) => ({ question: faq.question, answer: faq.answer })),
    relatedLinks,
    categories,
    allProducts,
    shareText: asString(config.shareText) || `My ${page.title} checklist`,
  };
}
