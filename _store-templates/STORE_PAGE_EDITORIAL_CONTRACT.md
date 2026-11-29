# StorePage editorial contract

Store pages are stored **only** in the existing `editorial_contents` PostgreSQL table. There are no JSON document files in the repository and no filesystem fallback: the editor/API-backed row is the sole runtime source of truth.

## Editorial record

- `content_type = "store_page"`
- `slug = "store-${storeSlug}"` (e.g. `store-asus`)
- `title` = `StorePage.hero.title` (the page H1)
- `summary` = `StorePage.seo.description`
- `seo_title` = `StorePage.seo.title`
- `meta_description` = `StorePage.seo.description`
- `canonical_url` = `StorePage.seo.canonical` (`/stores/${storeSlug}`)
- `status` = `StorePage.status` (`in_review` is accepted by the API but not used for pilot rows)
- `needs_review` = `StorePage.needsReview`
- `faqs` = `StorePage.faqs`, ordered by `sort_order`
- `structured_data` = provenance only: `{ storePageImport: { checksum, source: "editorial-api", originalSlug, originalStatus, originalNeedsReview } }`
- `content_blocks` = exactly one `storeTemplate` block (defined below)
- `entity_links` = optional primary link to the store resolved from `brand.apiSlug`

## `storeTemplate` content block

```ts
{
  type: "storeTemplate",
  schemaVersion: 1,
  template: "luxury" | "guide" | "showcase",
  brand: StorePage.brand,
  hero: Omit<StorePage.hero, "title">,
  highlights: StorePage.highlights,
  blocks: StorePage.blocks,
  faqEyebrow?: string,
  faqNote?: string,
  disclosure?: string,
  mobileCta?: Cta,
  exploreCta?: StorePage.exploreCta,
  links: StorePage.links,
  linksHeading?: string,
  linksEyebrow?: string,
  live: StorePage.live,
  design: StorePage.design,
  legacy?: StorePage.legacy
}
```

`hero.title`, `seo`, `faqs`, `status` and `needsReview` are deliberately **not** duplicated in the block. Test fixtures in `lib/store-pages/__tests__/fixtures.ts` are in-memory `StorePage` objects only; they are not runtime content.

## Runtime adapter

`editorialRecordToStorePage(record)` reconstructs a validated `StorePage`:

- strips the `store-` prefix from the editorial slug;
- requires `canonical_url === /stores/${storeSlug}`;
- injects `hero.title` from editorial `title`;
- injects `seo` from `seo_title` / `meta_description` / `canonical_url`;
- injects `faqs` from the editorial FAQ table;
- injects `status` and `needsReview` from the editorial row;
- validates the result with `storePageSchema`.

## API-only data (never stored in editorial content)

Live offers, coupon codes, stats, verification data, campaign records, forced Admitad URLs, resolved affiliate destinations and logo images remain in the store/offer APIs. CTA objects store only the mechanism (`via`, `src`, `brand`, `program`, `sub`, `liveOffer`), resolved at render time by `ctaHref()`.

Amazon product links use `https://link.amazon/{ASIN}` as a **render-time mechanism token**, not a destination. `ctaHref()` and `LinkList` resolve that token (or a legacy hard-coded `amazon.in` URL carrying `tag`/`linkId`) through `getAmazonProductLink(asin, subId)`, so every rendered link is an Amazon.in product URL with the current `tag=durza02-21` and a `ascsubtag` placement from `cta.sub` (default `store_page`). No resolved Amazon Associates URL — anything with `tag=`, `linkId=`, `linkCode=` or `ascsubtag=` — may be stored in editorial content.

## Routing / pilot flag

- `EDITORIAL_STORE_PAGES_ENABLED=true`
- `EDITORIAL_STORE_PAGE_SLUGS=firstcry,amazon-in,asus,salty,myntra,milton`
- `app/stores/[slug]` uses the editorial loader only when both conditions hold; otherwise the legacy custom-page/ledger path is unchanged.
- When the pilot flag is off, `publishedStorePageSlugs()` returns an empty set; no filesystem registry exists.
- Preview route remains `noindex`, `force-dynamic`, and prod-gated by `STORE_TEMPLATE_PREVIEW=1`.
