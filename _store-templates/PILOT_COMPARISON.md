# Store-template pilot comparison — phase 1 (current state)

**Date:** 2026-11-29
**Scope:** Read-only comparison of the current production pages in `app/stores/{slug}/` against the current template-backed pilot served from editorial content in `/tmp/opencode/store-templates-phase1`. No production route, page, tool folder or editorial row was changed. Store content is DB-only; no JSON files exist in this repository.

**Current baseline (supersedes the earlier draft):**

- All **pilot editorial rows are `status: "published"` and `needsReview: false`**; the thin pages were rewritten with store-specific content (most visibly Myntra). `needsReview: true` is no longer a pilot caveat.
- Runtime source of truth is **`editorial_contents`**: one `store_page` row per store (`slug: store-{slug}`) with **exactly one typed `storeTemplate` content block**. No JSON document files exist; `editorialRecordToStorePage()` reconstructs and validates the page. The preview route is editorial-only.
- Pilot gate: `EDITORIAL_STORE_PAGES_ENABLED=true` **and** `EDITORIAL_STORE_PAGE_SLUGS=firstcry,amazon-in,asus,salty,myntra,milton`. With either off, `/stores/{slug}` keeps the legacy custom/ledger path (`useEditorialStorePage()`).
- `app/stores/[slug]/page.tsx` gates the editorial loader on both paths; preview (`/store-template-preview/[slug]`) is `force-dynamic`, `noindex,nofollow`, prod-gated by `STORE_TEMPLATE_PREVIEW=1`.
- Store existence/active checks and live data use **`brand.apiSlug`** (`milton-in`, `salty`; canonicals stay `/stores/milton`, `/stores/salty`). `storeIndexability()` is shared by metadata and sitemap: noindex pages are excluded from the sitemap, and the noindex lookup uses the canonical API slug for aliases. `firstcry`/`havells` stay indexable via `SUBSTANTIVE_TOOL_SLUGS`.
- Amazon resolved Associates URLs are gone from editorial content; `link.amazon/{ASIN}` tokens are resolved at render time by `resolveAmazonHref()` → `getAmazonProductLink()`, preserving `tag=durza02-21` and a placement `ascsubtag` (`cta.sub`, default `store_page`).
- Verification: frontend Vitest suite, typecheck, lint and build pass; backend suite passes.

**Verdicts**

- **Ready for pilot QA** — no material regression; can enter QA as the serving page.
- **Needs fix** — content and architecture are ready, but renderer/interaction/SEO gaps must be closed first. Visual/interaction gaps count even when copy is good.
- **Hold / keep production** — current template renderer cannot represent the page; keep the hand-written page until dedicated blocks exist.

---

## Summary table

| Store | Template | Verdict | Primary reason | Cutover gate |
|---|---|---|---|---|
| FirstCry (`firstcry`) | `guide` | **Needs fix** | Content is complete and all three tool links are preserved, but the light photo hero, tabbed categories, `#categories` target and tool cards are flattened into dark-guide static cards; a sticky CTA is added. | Hero image/subtitle/tip, tab block with `id`, clickable tool cards, explicit related links, `mobileCta` policy, OG image, live limit 12, forced-link check. |
| Amazon (`amazon-in`) | `guide` | **Hold / keep production** | Still a bespoke catalogue: four spec tables, seven working jump anchors, a 100-deal API grid with `api.goUrl` + discount badges, a `topOffer` sticky CTA and curated+dynamic related guides have no equivalent block/loader. | Dedicated `productGrid`/`comparison` renderers with section IDs and image fitting; API-deal shaping; curated guides; offer-driven mobile CTA. |
| ASUS (`asus`) | `guide` | **Needs fix** (high effort) | Copy/FAQ/affiliate mechanisms are captured, but matcher a11y, comparison “Live price”, verification panels, promo data, Product JSON-LD and the mobile CTA differ; the template also renders an offers ledger production does not show. | Port Product JSON-LD (open decision), matcher keyboard/ARIA, Live price column, verification blocks, `mobileCta`, `live.offers: "none"`. |
| Salty (`salty`) | `luxury` | **Needs fix** | Content parity is strongest, but hero image/subtitle, `#collections`, icon chips, two-button final CTA, OG image and forced-aware offer fallback regress; the visual language is a deliberate redesign. | Hero image/subtitle/care overlay, block ID, chips, dual CTA, OG image, live slug/limit parity, offer link resolver. |
| Myntra (`myntra`) | `showcase` | **Needs fix** | Rewritten editorial body is now substantive, but production's conversion path is live offers: 50 shaped offers, `api.goUrl` badges and a code/title sticky CTA. Title/description and breadcrumb also differ. | `via: "api"` offer/sticky links, `limit: 50` merge/dedupe/coded-first, discount badges, metadata/breadcrumb alignment, disclosure placement. |
| Milton (`milton`) | `guide` | **Needs fix** | Collections/vCommission links are preserved, but hero photography, interactive advisor, API product matcher, conditional empty state, offer wrapping and forced-link policy differ. | Hero image/pro tip, matcher + products, offer resolver, forced-link opt-out, `mobileCta`, OG image, live limit 50. |

**No store is production-equivalent today.** “Needs fix” is not an approval to cut over; it means the chosen template is the right shape and QA can start once the listed fixes are verified.

---

## Cross-cutting realities

### Runtime and route

`loadEditorialStorePage()` reads `store-{slug}` fresh (React-cached across metadata + page), rejects `needs_review: true` and non-published rows unless preview explicitly asks. `publishedStorePageSlugs()` is the sitemap's source of truth and **fails closed** when the API is empty/unavailable (and returns an empty set with the flag off) — there is no filesystem fallback. Production custom folders remain intact; tool subroutes are untouched.

### Document inventory

| Store | Template | Blocks | FAQs | `hero.image` | `mobileCta` | `live.offers` |
|---|---|---:|---:|---|---|---|
| FirstCry | `guide` | 15 | 5 | empty | undefined | `ledger` |
| Amazon | `guide` | 26 | 7 | empty | undefined | `ledger` |
| ASUS | `guide` | 10 | 8 | empty | undefined | `ledger` |
| Salty | `luxury` | 11 | 5 | empty | undefined | `ledger` |
| Myntra | `showcase` | 6 | 7 | empty | undefined | `ledger` |
| Milton | `guide` | 13 | 6 | empty | undefined | `ledger` |

Every document has three hero `highlights` and no hero image, so all six render their template's default hero treatment. `brand.apiSlug` / `brand.goSlug`: `firstcry`/`firstcry`, `amazon-in`/`amazon-in`, `asus`/`asus`, `salty`/`salty-co-in-ecommerce-cps-india`, `myntra`/`myntra`, `milton-in`/`milton-in`. The `ledger` setting is why all six render a live-offers tail, even ASUS (production shows none) and Milton (the ledger is not the product/deal experience).

### SEO metadata and structured data

- `storePageMetadata()` emits title, description, canonical, OG title/description/URL/type and a `summary_large_image` Twitter card, then `customStoreMetadata(page.slug, base, { storeLookupSlug: brand.apiSlug })`.
- **No template emits OG/Twitter images.** Production FirstCry (`/stores/firstcry/hero-nursery.webp`), Salty (`/stores/salty/hero-jewellery.webp`) and Milton (`/stores/milton/hero-kitchenware.webp`) do. Amazon, ASUS and Myntra have no production image either.
- Exact title/description/canonical parity: **ASUS, Salty, Milton**. Title matches but description was reworded: **FirstCry, Amazon**. Both title and description differ: **Myntra** (production is BFF500 promo-led; template is guide-led).
- `FAQPage` JSON-LD is generated from the editorial FAQ table for all six; counts are higher than production (5/7/8/5/7/6 vs 3/5/6/3/5/4). `BreadcrumbList` JSON-LD is absent in both trees; the visual `Breadcrumbs` component is present in both.
- **ASUS `Product` JSON-LD exists only on the production page** (`ASUS_COMPARISONS`). Restoration in the template renderer remains an open product decision. Acer's banner decision is also still open but is **not a pilot store**.

### Live/offers boundary

`loadStoreLive()` calls `getStoreDestination(page.brand.apiSlug, { skip: 0, limit: 10 })` and returns coupons→`toOfferCards`, stats from coupons+deals, logo, `offerCount`, `forcedStoreHref`, `websiteUrl`. Production limits/shaping differ:

| Store | Production | Template |
|---|---|---|
| FirstCry | `limit: 12`, coupons → `OfferCard` | `limit: 10`, coupons → `LiveOffersSection` |
| Amazon | `limit: 100`, **deals** → sectioned `OfferCard` with `formatDiscountHeading` + `api.goUrl` | `limit: 10`, coupons only |
| ASUS | `limit: 10`, no offers passed to client | `limit: 10`, coupons ledger rendered by `Tail` |
| Salty | tracked slug `salty-co-in-ecommerce-cps-india`, `limit: 12`, forced-aware `outHref` fallback | apiSlug `salty`, `limit: 10`, unforced `/go` fallback |
| Myntra | `limit: 50`, coupons+deals merged/deduped, coded first, `api.goUrl` | `limit: 10`, coupons only |
| Milton | `limit: 50`, coupons→offers, deals→`toProductCards` | `limit: 10`, coupons only, no products |

Editorial copy/CTA labels belong in the document; destination URLs, live offers, stats, logo and forced Admitad href must stay API-owned.

### Affiliate and deep links

`ctaHref()` resolves: `go` → `storeGoHref(goSlug, src, forced)`, `vcommission` → `getAffiliateLink(..., forced)`, `admitad-out` → `/out?program=...&ulp=...&src=...` (**forced link intentionally ignored**), `direct` → raw href (Amazon tokens resolved first). Forced Admitad therefore overrides `/go` and vCommission but not `/out`.

- **No pilot document defines `mobileCta`.** Every template renders the generic sticky bar (`Shop {brand}`, `src=mobile-sticky`); production has no sticky bar on FirstCry/Salty, a `topOffer` bar on Amazon/Milton, `asus-india-mobile` on ASUS and a coded `api.goUrl` bar on Myntra.
- `LiveOffersSection` uses `offer.targetUrl || storeGoHref(goSlug, "offer-card")`; it is **not** forced-aware and does not wrap offers in the store's vCommission resolver.
- Amazon: 35 unique `link.amazon/{ASIN}` tokens (70 strings) and 36 `via: "direct"` CTAs now resolve at render time; zero resolved Associates URLs remain in editorial content. `cta.sub` supplies `ascsubtag`, with `store_page` as default for plain `LinkList` chips.

### Navigation / interaction

Block IDs emitted by renderers are only `#deals` (`dealCards`), `#edit` (luxury) and the matcher section ID. Editorial content contains dead anchors: `#categories` (FirstCry), `#collections` (Salty), `#featured` (Milton) and seven Amazon section anchors. Tool cards, advisor selection, product tabs, comparison “Live price” columns and spec tables are not represented by the shared `Lineup`/`Comparison` blocks.

---

## 1. FirstCry — `guide` — **Needs fix**

**Content parity.** The rewritten document has 15 blocks and 5 FAQs (production has 3). Category copy, tips, related-guide copy, closing CTA and all three tool links are present: `club-calculator`, `diaper-cost-tracker` **and `baby-gear-finder`**. Keep the third tool; it was deliberately restored and its folder must not be touched. Production's gradient `for Every Stage` and the hero “Smart shopping tip” overlay are plain editorial prose; the five tabbed category panels (image/detail/points/tracked CTA) are flattened into static `lineup` cards with no `id="categories"`; tool cards become text links; the production related-link set (`StoreGuideLink`, official store link) is replaced by generic `RelatedGuides`.

**Visual / mobile.** Production is a light pink/rose hero with a 4:3 nursery photo and frosted tip; `GuideTemplate` is a dark hero with three highlight cards and **no hero image** (`hero.image` empty, `highlights` non-empty). Category images render as 16:10 static cards. No mobile sticky CTA exists in production; the template adds a generic dark bar.

**SEO / structured data.** Title and canonical match; description now says “verify pricing and eligibility” instead of “check live offers”. Production OG/Twitter `hero-nursery.webp` is dropped by the shared metadata helper. `FAQPage` covers all 5 FAQs; `BreadcrumbList` absent in both; no other graphs. FirstCry remains exempt from the thin-page noindex in both paths.

**Live / affiliate.** `limit: 10` vs production 12; coupons→`toOfferCards` and `LiveOffersSection` fallback `/go/firstcry?src=offer-card` matches production's fallback shape. Hero/category/bottom CTAs use `/go/firstcry` with matching `src` values; forced Admitad would apply where production passes none — confirm the API returns no CPS URL for `firstcry` before cutover.

**Exact gaps → fixes.**
1. Add `hero.image` (`hero-nursery.webp`, alt) plus a styled suffix/subtitle field and tip overlay.
2. Add a `tabs`/`matcher`-style category block with `id: "categories"`, per-tab image, points, tracked CTA and `role="tab"`/keyboard behavior.
3. Render the three tool links as clickable cards; preserve all three tool folders and do not delete the third link.
4. Add explicit related links (store guide + official store) or extend `RelatedGuides` to accept a curated set.
5. Set `mobileCta` explicitly or suppress the sticky bar for this slug; restore OG/Twitter images; override live limit to 12; add a per-document forced-link opt-out if the API supplies a CPS URL.

---

## 2. Amazon (`amazon-in`) — `guide` — **Hold / keep production**

**Content parity.** The rewritten document is much closer editorially: 26 blocks, 7 FAQs (production 5), 35 curated products with images, section prose and disclosure copy. Still missing: four hand-built side-by-side spec tables (health, personal-care devices, components, audio), working jump targets for the seven nav chips, the API-deal grid with `formatDiscountHeading` badges and `api.goUrl`, and curated (5) + dynamic (up to 6) related guides — the template wrapper only renders generic `RelatedGuides`.

**Visual / mobile.** Production uses `StoreHero` with API logo/domain/offer count and varied card grids (3/4/5/8 columns, compact mobile cards, mixed aspect ratios, fallback plates). `GuideTemplate` gives a dark hero and uniform 3-column 16:10 `object-cover` lineup cards, which crop pack shots; jump chips go nowhere; the sticky CTA is generic instead of `topOffer` → `/coupons/{slug}` labelled “Amazon best deal”.

**SEO / structured data.** Title and canonical match; description reworded to “Verify live availability on Amazon”. No OG/Twitter image in either version. `FAQPage` covers 7 FAQs; no `Product` JSON-LD in either; `BreadcrumbList` absent in both.

**Live / affiliate.** Production reads `destination.deals` at `limit: 100` and routes each via `api.goUrl(o.id, "store-page")` with `badge={formatDiscountHeading(o, "INR")}`; the template reads 10 coupons and cannot express `via: "api"`. Both sides use raw `link.amazon` tokens, but production emits them unchanged while the template resolves them to tagged Amazon.in product URLs at render time — the template is safer here, not the gap.

**Exact gaps → fixes.**
1. Keep the hand-written page for now; a cutover needs a dedicated `productGrid`/`comparison` renderer with per-card image sizing, fallback plates, section `id`s and disclosure copy.
2. Add a per-store live loader (`limit: 100`, `deals`, shaping) plus `via: "api"` → `api.goUrl`, and `discountHeading` support in `OfferCard`.
3. Make jump chips resolve to block IDs; verify at 390/768/1280px.
4. Extend `RelatedGuides` to accept curated items plus `listPages("guide")` matches.
5. Add a `mobileCta` derived from `topOffer`/`/coupons/{slug}` or suppress the sticky bar.

---

## 3. ASUS (`asus`) — `guide` — **Needs fix (high effort)**

**Content parity.** 10 blocks and 8 FAQs (production 6) preserve the hero copy, deal models, Adobe bundle note, checklist, lineup, matcher options, family map, persona/glossary copy and family comparison. The template deliberately drops price/MRP/savings claims and promo dates (no `window`, no stale “18–30 Nov” prose) — safer than production, but the savings% badges, “Live now”/“Promo ended” banner and seasonal note are gone. Matcher lacks the production tablist/roving `tabIndex`/`aria-controls`/Arrow/Home/End behavior; comparison is a 3-column `Family / Best for / What to verify` table without the `ASUS ` row prefix or `Live price` column; `VerifiedResearchPanel` and `VerifiedListingsTable` are absent.

**Visual / mobile.** `GuideTemplate` shows highlight cards in the hero rather than the featured Vivobook image plus disclaimer; `design.accent` is empty so accent is orange `#ea580c`, not production cyan `#22d3ee`. Deal cards are 3-column without price blocks; comparison is a horizontally scrolling table rather than production's mobile cards + desktop table; sticky CTA is generic instead of `asus-india-mobile` / “Check Live Price & Offers”.

**SEO / structured data.** Title, description and canonical match exactly; no OG/Twitter image in either. `FAQPage` covers 8 FAQs; **`Product` JSON-LD is production-only** and must be ported or explicitly accepted as a loss (open decision). `BreadcrumbList` absent in both.

**Live / affiliate.** Production passes stats/logo/offerCount/`forcedStoreHref` but **no offers** to `AsusClient`; the template's `live.offers: "ledger"` makes `Tail` render a coupons section. `/go/asus` src values (`asus-india-hero`, `-lineup-*`, `-matcher`, `-compare-*`) match; `/out?program=36176&ulp=...&src=...` is emitted correctly and is correctly excluded from the forced override; only the mobile `src` is wrong.

**Exact gaps → fixes.**
1. Port `productJsonLd` from `ASUS_COMPARISONS` via a typed `structuredData` field or ASUS metadata adapter (product decision still open).
2. Add promo-window data if the “Live now” state is wanted; keep the no-stale-date behavior either way.
3. Extend `MatcherBlock` with production keyboard/ARIA semantics; add `Live price` column and `ASUS ` prefixes to the comparison block.
4. Add generic verification-panel/listing blocks so the verified-research UI survives.
5. Add `mobileCta` (`src: asus-india-mobile`) and set `live.offers: "none"` for this document.

---

## 4. Salty — `luxury` — **Needs fix**

**Content parity.** 11 blocks and 5 FAQs (production 3) preserve the collection copy, images, care tips and the tracked `/go/salty-co-in-ecommerce-cps-india?src=collection-*` URLs. Missing/changed: the gradient subtitle `Made to Wear on Repeat` is prose because `splitTitle()` only splits on em/en dash; `#collections` has no target (luxury emits `#edit`); production icon chips become three numbered prose highlights; the two final CTA buttons become one CTA band; the hero care-tip overlay is gone.

**Visual / mobile.** Production is bright ivory/amber/rose with a 4:3 `hero-jewellery.webp`; `LuxuryTemplate` is darker ivory/serif editorial and falls back to the first collection image (`necklaces-chains.webp`) because `hero.image` is empty. Cards are 4:5 rather than production's wide cards, and a generic sticky CTA is added.

**SEO / structured data.** Title, description and canonical match; production OG/Twitter `hero-jewellery.webp` is dropped. `FAQPage` covers 5 FAQs; `BreadcrumbList` absent in both; breadcrumb name “Salty” matches.

**Live / affiliate.** Production calls the **tracked** slug `salty-co-in-ecommerce-cps-india` at `limit: 12` and falls back through forced-aware `outHref`; the template uses the corrected apiSlug **`salty`** at `limit: 10` and `LiveOffersSection` falls back to an unforced `/go/{goSlug}`. Hero/collection CTAs keep their production `src` values and the forced Admitad override applies to those `/go` links.

**Exact gaps → fixes.**
1. Add `hero.image` (`hero-jewellery.webp`, alt) and a subtitle field/overlay plus the care tip.
2. Give the collection block `id: "collections"` and resolve `LinkList` anchors to block IDs.
3. Populate icon chips (or a chip block) and add both final CTA buttons.
4. Add OG/Twitter images for `salty`; decide `mobileCta` or suppress the sticky bar.
5. Confirm `salty` and the tracked slug return the same live rows; set the live limit to 12 and pass a forced-aware resolver into `LiveOffersSection`.

---

## 5. Myntra (`myntra`) — `showcase` — **Needs fix**

**Content parity.** The thin page was rewritten: 6 blocks and 7 FAQs (production 5) now include four shopping aisles, seven editorial tips, a “five checks” section, a cart comparison table and three related storefronts. The stack now has `total: "Final amount · shown on Myntra checkout"` and no standing price claims. What remains production-led is the offer layer: 50 merged/deduped, coded-first offers with `formatDiscountHeading` badges and `api.goUrl` per card, plus a code/title sticky CTA. The template keeps 10 coupons rendered by generic `LiveOffersSection`; its empty state is now close to production (“Offers refresh weekly… Go to {domain}”).

**Visual / mobile.** Both put offers directly under the hero, but production uses `StoreHero` (logo, domain, offer count, CTA “Go”) while the showcase hero uses a compact logo plate and “Shop Myntra”. Offer cards lose discount badges; the sticky bar drops the top coded offer's `Code {code}` + title; the stack uses “Worked example” framing; disclosure moves from just after `TrustStats` to after the FAQ.

**SEO / structured data.** Canonical matches. Title and description differ: production `Myntra Coupons & Offers – BFF500 New User Deals` / “Live Myntra coupons…”; template `Myntra Coupons & Offers — Fashion, Beauty & Footwear Buying Guide` / “Myntra fashion, footwear, beauty and home buying guide…”. Breadcrumb label is `Myntra` in the template vs `Myntra.com` in production. Neither has OG/Twitter images; `FAQPage` covers 7 FAQs; `BreadcrumbList` absent in both.

**Live / affiliate.** Production merges coupons+deals at `limit: 50`, dedupes by ID, sorts coded first and routes every offer (and the sticky CTA) through `api.goUrl(o.id, "store-page")`. `ctaHref()` has no `via: "api"`, so that attribution is lost; the hero `/go/myntra?src=store-page` still matches.

**Exact gaps → fixes.**
1. Align title/description and add a `breadcrumbName: "Myntra.com"` field (or approve the new copy as a deliberate change).
2. Add `via: "api"` → `api.goUrl` for offer cards and sticky CTA; add `discountHeading` support.
3. Per-store live loader: `limit: 50`, merge coupons+deals, dedupe by ID, coded first.
4. Move disclosure to after stats (or add a placement flag).
5. Add an explicit `mobileCta` that selects the top coded offer at render time; QA with live offers on and off.

---

## 6. Milton (`milton`) — `guide` — **Needs fix**

**Content parity.** 13 blocks and 6 FAQs (production 4) preserve the four featured collections with images/descriptions/points and vCommission deep links, use-case copy, savings note and closing CTA. The gradient `Built for Daily India` and “Pro tip” overlay are plain prose with no hero image; the four chips are non-clickable lineup labels; the interactive use-case advisor (`Recommended:` result panel + tracked CTA) is three static cards; `ProductDealRouter` / API `products` are absent; the “Live offers & deals” and “Explore the official Milton range” prose blocks always render rather than switching to production's explicit no-offers section + store CTA; the sticky bar drops the top offer code/title.

**Visual / mobile.** Production is a bright orange/amber gradient hero with a 16:10 kitchenware photo, icon-bulleted collection cards and pill CTAs; `GuideTemplate` is a dark generic guide hero with no photography, whole-card links and static advisor pills.

**SEO / structured data.** Title, description and canonical match; OG/Twitter `hero-kitchenware.webp` is dropped. `FAQPage` covers 6 FAQs; `BreadcrumbList` absent in both; breadcrumb name “Milton” matches. The alias parity test confirms metadata uses `milton-in` for the indexability lookup while keeping `/stores/milton` canonical.

**Live / affiliate.** Production calls `milton` at `limit: 50`, builds offers from coupons and **product cards from deals**, wraps every offer with `getAffiliateLink("milton", targetUrl, subId)` and derives `storeHref` from `websiteUrl`; it never passes `forcedStoreHref`, so the collection deep links (`featured-*`, `need_*`) stay intact. The template uses `milton-in` at `limit: 10`, has no products, emits raw `offer.targetUrl`, and `ctaHref()` would let an API `admitad_store_cps_url` override both `/go` and vCommission collection links.

**Exact gaps → fixes.**
1. Add `hero.image`, styled suffix and pro-tip overlay; render chips/icon bullets and real lists.
2. Replace the use-case `lineup` with a `matcher` block (three options, results, vCommission CTAs) and extend `StoreLive` with `toProductCards(destination.deals)` for this slug.
3. Make live-offer prose conditional and restore the no-offers store CTA.
4. Add `mobileCta` with `liveOffer: true`, `via: "vcommission"`, `brand: "milton"` and code/title labels.
5. Add `live.forcedStoreHrefPolicy: "ignore"` (or pass no forced link) and a store link resolver so offer CTAs use `getAffiliateLink("milton", ...)`; restore OG images and `limit: 50`.

---

## Pilot go/no-go checklist

**1. Environment flags (public route)**

```bash
EDITORIAL_STORE_PAGES_ENABLED=true
EDITORIAL_STORE_PAGE_SLUGS=firstcry,amazon-in,asus,salty,myntra,milton
# Preview only, never indexable; gate production explicitly:
STORE_TEMPLATE_PREVIEW=1
```

With the flags off, confirm `/stores/{pilot}` still renders the existing custom page and that no editorial API request is made (`flags.test.ts`).

**2. Seed the six editorial rows**

- `content_type: "store_page"`, `slug: "store-{slug}"`, `status: "published"`, `needs_review: false`.
- `title = hero.title`, `summary = seo.description`, `seo_title`, `meta_description`, `canonical_url = /stores/{slug}`; FAQs with `sort_order`.
- `content_blocks`: exactly one `storeTemplate` block (`schemaVersion: 1`) generated from `storePageToEditorialInput()`; hero title, SEO and FAQs live only in editorial columns.
- Verify each row round-trips through `editorialRecordToStorePage()` and that no resolved affiliate URL, campaign ID or live offer data was seeded. Keep the API payload/checksum as the reference; no JSON files are used.
- Confirm `brand.apiSlug` values (`firstcry`, `amazon-in`, `asus`, `salty`, `myntra`, `milton-in`) resolve to active store rows and `isHomepageIndiaRelevant` is true; confirm `goSlug` for Salty remains the tracked `salty-co-in-ecommerce-cps-india`.
- **Do not delete** `app/stores/firstcry/{club-calculator,baby-gear-finder,diaper-cost-tracker}`, `app/stores/havells/bldc-calculator`, or their parent tool folders.

**3. Automated verification**

```bash
npx vitest run components/store-templates lib/store-pages/__tests__ lib/__tests__/sitemap.test.ts
npm run typecheck
npm run lint
npm run build
# Backend suite in the backend worktree (not modified here)
```

**4. Manual QA (per pilot slug, `/store-template-preview/{slug}` vs `/stores/{slug}`)**

- 390 / 768 / 1280 px: hero and images load, alt text present, sticky CTA label/src correct (or absent where production has none).
- Every in-page anchor resolves (`#categories`, `#collections`, `#featured`, Amazon section IDs, `#deals`).
- Metadata/robots: title, description, canonical, OG/Twitter; noindex pages absent from `/sitemap` and matching `storeIndexability()`; alias slugs use the canonical API lookup.
- Structured data: `FAQPage` present once; ASUS `Product` JSON-LD decision resolved.
- Live data: offers/stats/logo/forced link come from `getStoreDestination`; test API-empty and forced-CPS-present cases.
- Affiliates: sample `/go` (`src`), vCommission (deep link + sub), ASUS `/out?program=36176`, Amazon `link.amazon` → `amazon.in/...tag=durza02-21&ascsubtag=...`; Milton deep links not overridden.
- Rollback drill: flip `EDITORIAL_STORE_PAGES_ENABLED=false` and confirm the legacy page returns without data loss.

**5. Go criteria**

No-go until each store's “Cutover gate” row above is verified. Amazon stays **Hold / keep production**; ASUS `Product` JSON-LD and Acer's banner remain product decisions outside this pilot. FirstCry's three tools and Havells' BLDC tool folders stay untouched in every scenario.
