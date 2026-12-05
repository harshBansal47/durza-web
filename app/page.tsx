import type { Metadata } from "next";
import { Flame } from "lucide-react";
import SectionTitle from "@/components/SectionTitle";
import HomeHero from "@/components/home/hero/HomeHero";
import OfferRail from "@/components/home/OfferRail";
import RedesignedSections from "@/components/home/RedesignedSections";
import JsonLd from "@/components/JsonLd";
import { api } from "@/lib/api";
import { dedupeCoupons, sanitizeCouponForDisplay } from "@/lib/feed-sanitize";
import { formatStoreDisplayName } from "@/lib/store-display";
import { categoryNameMap, popularStores as pickPopularStores, toHeroDeal, toHeroStore } from "@/lib/home-hero";
import { absoluteUrl, itemListJsonLd } from "@/lib/seo";
import { isHomepageIndiaRelevant } from "@/lib/homepage-curation";
import { SITE_TITLE, SITE_DESCRIPTION } from "@/lib/site";
import { BRAND } from "@/lib/brand";
import { discoverableContent } from "@/lib/topic-content";
import type { DiscoverableContent } from "@/lib/topics";
import type {
  EditorialContent,
  EditorialHomepage,
  Paginated,
  CouponPublic,
} from "@/lib/types";

export const revalidate = 21600;

export async function generateMetadata(): Promise<Metadata> {
  const canonical = absoluteUrl("/");
  // Nested metadata is shallow-merged over the layout's, so repeat the shared
  // fields here instead of silently dropping og:site_name and fo-verify.
  // The homepage title is absolute: using the "%s | Durza" template here would
  // append the brand to a title that already contains it.
  const other: Record<string, string> = {
    "google-adsense-account": BRAND.adsensePublisherId,
    "fo-verify": BRAND.verification.foVerify,
  };
  if (process.env.MITGO_VERIFICATION) {
    other["mitgo-verification"] = process.env.MITGO_VERIFICATION;
  }
  return {
    title: { absolute: SITE_TITLE },
    description: SITE_DESCRIPTION,
    alternates: { canonical },
    openGraph: {
      type: "website",
      siteName: "Durza Coupons India",
      title: SITE_TITLE,
      description: SITE_DESCRIPTION,
      url: canonical,
    },
    twitter: { card: "summary_large_image", title: SITE_TITLE, description: SITE_DESCRIPTION },
    other,
  };
}

const EMPTY_DISCOVERABLE: DiscoverableContent[] = [];

function text(value: unknown, fallback = ""): string {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function toCollectionCard(item: EditorialContent) {
  const structured = item.structured_data ?? {};
  const sourceProducts = (item.content_blocks ?? [])
    .filter((block) => block.type === "collectionGroup" && Array.isArray(block.items))
    .flatMap((block) => block.items as unknown[])
    .map((raw) => {
      const product = record(raw);
      return {
        name: text(product.name) || text(product.product),
        image: text(product.image_url),
        priceLabel: text(product.priceLabel),
      };
    })
    .filter((product) => product.name);
  const products = sourceProducts.filter((product) => product.image && !product.image.includes("product-placeholder"));
  const productImages = products.slice(0, 4).map((product) => product.image);
  const heroImage = item.hero_image_url || productImages[0] || "/collections/amazon-beauty-toolkit/product-placeholder.svg";

  return {
    slug: item.slug,
    title: item.title,
    summary: text(structured.summary) || item.summary,
    category: text(structured.category, "Curated picks"),
    heroImage,
    products: products.slice(0, 3),
    productCount: sourceProducts.length,
  };
}

export default async function HomePage() {
  const emptyPage = <T,>(): Paginated<T> => ({ items: [], total: 0, skip: 0, limit: 0 });
  const emptyEditorial: EditorialHomepage = { guides: [], comparisons: [], reviews: [], collections: [] };
  const failedSources = new Set<string>();

  // A failed request still falls back so one slow rail cannot blank the page.
  // The failure is recorded: if it would produce the "no deals" state, the
  // regeneration must throw so ISR keeps the last good page instead of caching
  // an outage as an empty catalogue.
  const safe = async <T,>(promise: Promise<T>, fallback: T, source: string): Promise<T> =>
    promise.catch((error: unknown) => {
      failedSources.add(source);
      console.error(`[homepage] ${source} failed:`, error);
      return fallback;
    });

  // Every ordering and count below is the backend's answer to a real query. This page
  // never ranks, filters a sample, or estimates: a number on screen is a `total`.
  const [
    coupons,
    storesPage,
    extraStoresPage,
    categories,
    editorial,
    latestDeals,
    bestCoupons,
    allEditorial,
  ] = await Promise.all([
    safe(api.listCoupons({ active_only: true, sort: "recommended", limit: 24 }), emptyPage<CouponPublic>(), "recommended coupons"),
    safe(api.listStores({ limit: 100 }), emptyPage<never>(), "stores"),
    // The store API caps a page at 100 rows. Fetch the second page so relevance
    // ordering can classify every tracked offer, not just the first 100 stores.
    safe(api.listStores({ skip: 100, limit: 100 }), emptyPage<never>(), "stores page 2"),
    safe(api.listCategories({ limit: 24, live_only: true }), emptyPage<never>(), "categories"),
    safe(api.getEditorialHomepage(), emptyEditorial, "editorial homepage"),
    safe(
      api.listCoupons({ active_only: true, discount_type: "deal", has_code: false, sort: "newest", limit: 8 }),
      emptyPage<CouponPublic>(),
      "no-code deals",
    ),
    safe(
      api.listCoupons({
        active_only: true,
        has_code: true,
        sort: "newest",
        limit: 30,
      }),
      emptyPage<CouponPublic>(),
      "coupon codes",
    ),
    safe(discoverableContent(), EMPTY_DISCOVERABLE, "topic content"),
  ]);

  // Keep the API's total while making every store available for relevance
  // lookups. Dedupe by id so a mock/test or overlapping page cannot duplicate a
  // brand in the hero or the offer rail.
  const allStores = new Map([...storesPage.items, ...extraStoresPage.items].map((s) => [s.id, s]));
  const stores = { ...storesPage, items: [...allStores.values()] };

  // Group and rank the editorial pool once; all reading sections reuse it.
  const editorialByType = new Map<DiscoverableContent["contentType"], DiscoverableContent[]>();
  for (const item of allEditorial) {
    const bucket = editorialByType.get(item.contentType) ?? [];
    bucket.push(item);
    editorialByType.set(item.contentType, bucket);
  }
  for (const bucket of editorialByType.values()) {
    bucket.sort((a, b) =>
      b.priority - a.priority
      || (b.updatedAt ?? "").localeCompare(a.updatedAt ?? "")
      || a.title.localeCompare(b.title),
    );
  }
  const rankedEditorial = (contentType: DiscoverableContent["contentType"]) => editorialByType.get(contentType) ?? [];
  const homepageGuides = rankedEditorial("guide");
  const homepageComparisons = rankedEditorial("comparison").slice(0, 3);
  const homepageReviews = rankedEditorial("review").slice(0, 3);

  // The excluded set lives in lib/homepage-curation.ts. The hero stays India-only;
  // "Worth a look" draws from every tracked offer but ranks India-relevant rows
  // first, exactly like the coupons page.
  const relevantStoreIds = new Set(
    stores.items.filter((s) => isHomepageIndiaRelevant(s.slug)).map((s) => s.id),
  );
  const isHomepageRelevant = (coupon: CouponPublic) => relevantStoreIds.has(coupon.store_id);

  // One offer id appears once in the visible page. This is a presentation filter
  // over the backend's orders, not a re-ranking.
  const shown = new Set<string>();
  const take = <T extends { id: string }>(items: T[], limit: number): T[] => {
    const picked: T[] = [];
    for (const item of items) {
      if (shown.has(item.id)) continue;
      shown.add(item.id);
      picked.push(item);
      if (picked.length >= limit) break;
    }
    return picked;
  };

  // Sanitize and dedupe each pool once. The hero uses only India-relevant rows;
  // the offer rail keeps the full tracked pool and orders it below.
  const sanitizePool = (pool: CouponPublic[]) =>
    dedupeCoupons(pool.map((coupon) => sanitizeCouponForDisplay(coupon)));
  const relevantPools = [coupons.items, bestCoupons.items, latestDeals.items].map((pool) =>
    sanitizePool(pool.filter(isHomepageRelevant)),
  );
  const trackedPools = [coupons.items, bestCoupons.items, latestDeals.items].map(sanitizePool);
  const couponById = new Map(relevantPools.flat().map((coupon) => [coupon.id, coupon]));

  // The hero's "Featured right now" panel: single spotlight card.
  const featuredCoupons = take(relevantPools[0] ?? [], 1);

  // "Worth a look": India-relevant offers first, then a real check date, then
  // curated priority. One offer per store is applied after ranking so the best
  // representative of each store wins.
  const checked = (c: CouponPublic) => (c.last_checked_at ? 1 : 0);
  const seenStores = new Set<string>();
  const worthLooking = take(
    [...new Map(trackedPools.flat().map((coupon) => [coupon.id, coupon])).values()]
      .filter((coupon) => coupon.is_active && !coupon.auto_suppressed)
      // The hero already claimed this id; drop it before assigning store slots.
      .filter((coupon) => !shown.has(coupon.id))
      .sort((a, b) =>
        Number(isHomepageRelevant(b)) - Number(isHomepageRelevant(a))
        || checked(b) - checked(a)
        || b.clicks_count - a.clicks_count
        || a.id.localeCompare(b.id),
      )
      .filter((coupon) => {
        if (seenStores.has(coupon.store_id)) return false;
        seenStores.add(coupon.store_id);
        return true;
      }),
    6,
  );

  // Only project the stores the offer rail actually renders.
  const usedStoreIds = new Set(worthLooking.map((coupon) => coupon.store_id));
  const storesById = Object.fromEntries(
    stores.items
      .filter((s) => usedStoreIds.has(s.id))
      .map((s) => [
        s.id,
        {
          name: formatStoreDisplayName({ slug: s.slug, name: s.name }),
          slug: s.slug,
          logo_url: s.logo_url,
          website_url: s.website_url,
        },
      ]),
  );

  // Collections are DB-backed; the editorial homepage feed is their only source.
  const collectionsForRail = editorial.collections.map(toCollectionCard);
  const featuredCollection = collectionsForRail.find(
    (item) => item.slug === "complete-amazon-makeup-toolkit",
  );
  const toolkitCollection = featuredCollection
    ? {
        slug: featuredCollection.slug,
        title: featuredCollection.title,
        summary: featuredCollection.summary,
        itemCountLabel: featuredCollection.productCount
          ? `${featuredCollection.productCount.toLocaleString("en-IN")} products`
          : "Curated products",
        heroImage: featuredCollection.heroImage,
      }
    : null;

  // Hero view-model. The search index is separate from the visible rails: it is
  // capped to keep the client payload small and keyed by coupon id, so the same
  // offer can be found even after a rail has claimed it.
  const REDIRECTED_HERO_STORE_SLUGS = new Set([
    "aldo-new",
    "bath-body-works",
    "bliss-club",
    "charles-keith",
    "lenovo-india",
    "milton-in",
    "pepperfry-com-cps-india",
    "perforacare-com-ecommerce-cps-india",
    "purevpn-com-utility-cpa-worldwide",
    "rforrabbit-com-ecommerce-cps-india",
    "salty-co-in-ecommerce-cps-india",
    "sanskrutihomes-in-ecommerce-cps-india",
    "shoptupperware-in-ecommerce-cps-india",
    "tata-cliq",
    "veromoda",
  ]);
  const heroStores = stores.items
    .filter((s) => isHomepageIndiaRelevant(s.slug) && !REDIRECTED_HERO_STORE_SLUGS.has(s.slug))
    .map(toHeroStore);
  const neededStoreIds = new Set([...couponById.values()].map((coupon) => coupon.store_id));
  const heroStoreById = new Map(
    stores.items
      .filter((s) => neededStoreIds.has(s.id))
      .map((s) => [s.id, toHeroStore(s)]),
  );
  const heroCategoryNames = categoryNameMap(categories.items);
  let heroPoolCount = 0;
  const heroDeals = [...couponById.values()].flatMap((coupon) => {
    if (heroPoolCount >= 40) return [];
    const store = heroStoreById.get(coupon.store_id);
    if (!store) return [];
    heroPoolCount += 1;
    return [toHeroDeal(coupon, store, heroCategoryNames)];
  });
  const heroFeaturedIds = new Set(featuredCoupons.map((coupon) => coupon.id));
  const heroFeatured = heroDeals.filter((deal) => heroFeaturedIds.has(deal.id));
  const heroPopularStores = pickPopularStores(heroStores, 10);

  const hasEditorial = Object.values(editorial).some((items) => items.length > 0);
  const isEmpty = coupons.total === 0 && stores.total === 0 && categories.total === 0 && !hasEditorial;
  const criticalFailure = ["recommended coupons", "stores", "categories", "editorial homepage"].some(
    (source) => failedSources.has(source),
  );
  // During the first build there is no cached page to keep, so let the honest
  // empty state render. On a production revalidation, fail instead: Next keeps
  // the previously generated HTML rather than caching an outage for 6 hours.
  const isBuild = process.env.NEXT_PHASE === "phase-production-build";
  if (criticalFailure && isEmpty && process.env.NODE_ENV === "production" && !isBuild) {
    throw new Error(
      `Homepage data unavailable (${[...failedSources].join(", ")}); keeping the last good render.`,
    );
  }

  const homepageCollections = collectionsForRail.slice(0, 3);

  // Structured data follows the offers actually rendered below.
  const visibleOffers = [...new Map(
    [...featuredCoupons, ...worthLooking].map((coupon) => [coupon.id, coupon]),
  ).values()];
  const offerItemListJsonLd = itemListJsonLd(
    visibleOffers.map((coupon) => ({ name: coupon.title, path: `/coupons/${coupon.slug}` })),
  );


  return (
    <div className="page-shell">
      <JsonLd data={offerItemListJsonLd} />
   

      <HomeHero
        deals={heroDeals}
        featured={heroFeatured}
        stores={heroStores}
        popularStores={heroPopularStores}
        stats={{ coupons: coupons.total, stores: stores.total, categories: categories.total }}
        toolkit={toolkitCollection ?? null}
      />

      <RedesignedSections
        offersSlot={
          worthLooking.length > 0 ? (
            <section className="hs-section hs-white" aria-labelledby="worth-looking-heading">
              <div className="hs-wrap">
                <SectionTitle hint="from offers we tracked" icon={Flame}>
                  <span id="worth-looking-heading">Worth a look</span>
                </SectionTitle>
                {/* Desktop: full offers rail, with the "View all" after the offers. */}
                <div className="hidden md:block">
                  <OfferRail
                    offers={worthLooking}
                    storesById={storesById}
                    placement="home_worth_a_look"
                    viewAll={{ href: "/deals", label: "View all" }}
                  />
                </div>
                {/* Mobile: only 5 offers in the rail, then the "View all". */}
                <div className="md:hidden">
                  <OfferRail
                    offers={worthLooking.slice(0, 5)}
                    storesById={storesById}
                    placement="home_worth_a_look"
                    viewAll={{ href: "/deals", label: "View all" }}
                  />
                </div>
              </div>
            </section>
          ) : null
        }
        guides={homepageGuides}
        comparisons={homepageComparisons}
        reviews={homepageReviews}
        collections={homepageCollections}
      />
    </div>
  );
}
