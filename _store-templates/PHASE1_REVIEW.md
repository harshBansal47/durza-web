# Phase 1 Review — Store Templates

> **Historical / superseded:** this review describes the original Phase 1 JSON-era audit. The JSON documents and filesystem loader it references have been permanently removed; the runtime is DB-only (`editorial_contents`) with in-memory TS test fixtures. See `PHASE2_STATUS.md` and `STORE_PAGE_EDITORIAL_CONTRACT.md` for the current state.

**Scope:** read-only review in `/tmp/opencode/store-templates-phase1`. No production routes/pages modified, no route patch applied, no commit.

## Resolution status (after Phase 1 fixes)

This document records the original audit. The following items have since been applied in the isolated worktree:

- All unevaluated `href` expressions were replaced with concrete tracked links; FirstCry's `baby-gear-finder` and all three tools are present.
- Luxury images for Bath & Body Works and Palmonas were corrected; Palmonas cards without a dedicated asset now use the typographic placeholder instead of a mismatched image.
- ASUS promo copy no longer hard-codes an expiry date; `windowState()` and `formatIstDate()` use Asia/Kolkata boundaries.
- Canonical paths were normalised for all 72 documents, and `_reference/classification.csv` now includes the missing `igp` borderline row.
- Sitemap logic treats template-backed documents as curated for **priority only** (0.8); inclusion still uses the pre-existing noindex-safe predicate so no thin page is newly submitted.
- `topOffer`-style CTAs are preserved as `liveOffer` metadata: the first live API offer is deep-linked at render time, with a tracked `/go` fallback. Milton/IGP/NordPass vCommission links are generated from campaign config instead of frozen URLs.
- New contract tests cover canonical/href/image integrity, FirstCry tools, all link mechanisms, live-offer fallback, promo windows, registry completeness and sitemap priority.

Items still requiring a human decision before pilot are listed in sections 1, 2 and 6 below.

## 1) 24 `needsReview: true` documents

Source: `_store-templates/_reference/classification.csv` (`needs_human_review=yes`, 24 rows). JSON docs in `data/store-pages/*.json`.

| Store | Template / family | Blocks / FAQs / images | Concrete issues | Priority |
|---|---|---:|---|---|
| `ajio-com-ecommerce-cps-india` | showcase / offer-card | 2 / 5 / 0 | Headingless `tips[0]`, `linkList[1]`; very thin commerce shell (no lineup/deals, no images). | **Manual-rewrite** |
| `amazon-in` | guide / bespoke-amazon-in | 26 / 5 / 37 | Many headingless blocks (lineup/prose/linkList/tips pattern repeats across sections); structure is dense but editorially machine-shaped; image refs are mostly `/stores/amazon-in/...` plus hero token. Needs human pass for section headings/grouping and link curation. | **Fix** (high effort editorial cleanup) |
| `asus` | guide / bespoke-asus | 9 / 6 / 25 | Date-like promo copy in `dealCards.intro`, `cta.text`, prose, matcher/lineup intro (e.g. "18–30 November", "valid through 30 Nov 2026", "Last checked..."). Promo windows/deal freshness must be data-driven, not stale prose. | **Fix** |
| `digihaat` | showcase / hero-only | 1 / 3 / 0 | Minimal page: single lineup block, no images, thin content. | **Manual-rewrite** |
| `firstcry` | guide / bespoke-firstcry | 14 / 3 / 11 | Multiple headingless blocks (`lineup[0,1]`, `prose[2,5,8]`, `linkList[3,9,13]`); content needs grouping/headings pass. Has images and substantive structure. | **Fix** |
| `hokmakeup` | guide / matcher+generic | 10 / 2 / 13 | Headingless `lineup[1]`, `prose[2]`, `tips[5]`, `linkList[6,9]`; only 2 FAQs; matcher+generic fallback indicates incomplete mapping. Borderline luxury/makeup visual page. | **Manual-rewrite** |
| `iba-cosmetics` | showcase / offer-card | 4 / 3 / 0 | Headingless `linkList[2]`; no images; short offer-card page. | **Fix** |
| `igp` | showcase / offer-card | 5 / 4 / 0 | Headingless `linkList[1,3]`; no images; gifting page may need richer visual/grouping treatment. Also borderline in build.js (see §2). | **Fix** |
| `invideo` | showcase / offer-card | 6 / 3 / 0 | Headingless `lineup[0]`, `linkList[2,5]`; no images. | **Fix** |
| `lavie-world` | showcase / offer-card | 4 / 3 / 0 | Headingless `linkList[2]`; no images; handbags are image-led - borderline luxury candidate. vCommission CTAs present. | **Fix** (revisit template after visual assets) |
| `lenovo` | guide / bespoke-lenovo | 12 / 4 / 12 | Headingless `lineup[0]`, `prose[1,4,7]`; date-like heading "Explore the 2026 Lenovo India Lineup" and "Which Lenovo should you build in 2026?" - year-stamped copy will stale. | **Fix** |
| `lenskart` | showcase / offer-card | 5 / 5 / 0 | Headingless `prose[2]`, `linkList[3]`; no images. | **Fix** |
| `milton` | guide / bespoke-milton | 12 / 4 / 5 | Headingless `lineup[0]`, `prose[1,4]`, `linkList[2,7]`; needs section heading/grouping cleanup. vCommission deep links present. | **Fix** |
| `myntra` | showcase / offer-card | 2 / 5 / 0 | Very thin: only `tips` + `stack`, no lineup/linkList/images; 5 FAQs but little editorial body. | **Manual-rewrite** |
| `nordpass` | showcase / offer-card | 3 / 3 / 0 | Headingless `linkList[1]`; thin/no images. | **Fix** |
| `nykaa` | showcase / offer-card | 2 / 7 / 0 | Very thin: `tips` + `stack`, no images/lineup; many FAQs but weak page body. | **Manual-rewrite** |
| `perfora-care` | showcase / hero-only | 2 / 3 / 0 | Thin hero-only page; no images. | **Manual-rewrite** |
| `purevpn` | guide / hero-only | 4 / 4 / 0 | Headingless `prose[2]`; thin for a "guide" template; no images. | **Fix / consider manual-rewrite** |
| `r-for-rabbit` | showcase / hero-only | 2 / 3 / 0 | Thin hero-only page; no images. | **Manual-rewrite** |
| `salty` | luxury / bespoke-salty | 10 / 3 / 9 | Headingless `lineup[0]`, `prose[1,4]`, `linkList[2,6]`; has images but sparse FAQs (3) and needs editorial grouping pass. | **Fix** |
| `sanskruti-homes` | showcase / hero-only | 2 / 3 / 0 | Thin hero-only page; no images. | **Manual-rewrite** |
| `shop-tupperware` | showcase / hero-only | 2 / 3 / 0 | Thin hero-only page; no images. | **Manual-rewrite** |
| `tatacliq-com-ecommerce-cps-india` | showcase / offer-card | 2 / 5 / 0 | Very thin: `tips` + `stack`, no images/lineup. | **Manual-rewrite** |
| `wearyourwords` | guide / matcher+generic | 10 / 2 / 13 | Same structural pattern as `hokmakeup`: headingless `lineup[1]`, `prose[2]`, `tips[5]`, `linkList[6,9]`; only 2 FAQs; matcher+generic fallback. Borderline luxury/editorial. | **Manual-rewrite** |

**Issue definitions used:** headingless = block type that normally carries heading/title has none; generic heading = low-information heading (`Offers/Deals/FAQ/Details/Overview/...`); literal href = raw `http(s)` URL in prose/tips text; images = presence/absence of image srcs in JSON; dates = year/month/date-like promo copy that can stale.

**Priority summary:** Manual-rewrite (10): ajio, digihaat, hokmakeup, myntra, nykaa, perfora-care, r-for-rabbit, sanskruti-homes, shop-tupperware, tatacliq, wearyourwords. Fix (13): amazon-in, asus, firstcry, iba-cosmetics, igp, invideo, lavie-world, lenovo, lenskart, milton, nordpass, purevpn, salty. Keep-as-is: none of the 24; all need at least review.

## 2) 11/12 borderline classification discrepancy

**Sources:** `_store-templates/_tooling/build.js` (`BORDERLINE`, 12 entries, comment: "flagged so you can flip them: slug -> [current template alt, why]") and `_store-templates/_reference/classification.csv` (`could_also_be`/`why_borderline`).

| Slug | build.js alt | CSV template | CSV could_also_be | Status |
|---|---|---|---|---|
| lavie-world | luxury | showcase | luxury | Match |
| the-bear-house | luxury | showcase | luxury | Match |
| levis | luxury | showcase | luxury | Match |
| blissclub | luxury | showcase | luxury | Match |
| hacoo | luxury | showcase | luxury | Match |
| dot-and-key | guide | showcase | guide | Match |
| mymuse | luxury | showcase | luxury | Match |
| croma | guide | showcase | guide | Match |
| reliance-digital | guide | showcase | guide | Match |
| hokmakeup | luxury | guide | luxury | Match |
| wearyourwords | luxury | guide | luxury | Match |
| igp | showcase | showcase | *(empty)* | **Discrepancy** |

**Discrepancy:** `build.js` contains 12 borderline entries; `classification.csv` has only 11 rows with `could_also_be/why_borderline`. `igp` is flagged in `build.js` as `['showcase','gifting; stacking maths']` but CSV row has empty `could_also_be` and `why_borderline` (`igp,showcase,medium,...,offer-card,,,yes,5,4,`).

**Recommendation:** Correct `classification.csv` to include `igp` borderline metadata. Since build.js alt is `showcase` (same as current template), either record it explicitly as `showcase` with the rationale, or replace the borderline entry with a clearer "keep showcase, but review visual/gifting layout" note. Preferred: set `could_also_be=showcase` (or `guide` only if gifting guide is intended) and `why_borderline="gifting; stacking maths - review for richer visual/occasion layout"`. Also add a build-time assertion that every `BORDERLINE` key emits non-empty `could_also_be/why_borderline`.

**Final borderline decisions (recommended):**

| Slug | Current | Recommended | Rationale |
|---|---|---|---|
| lavie-world | showcase | **showcase now, luxury after image assets** | Handbags are image-led; current JSON has no images. |
| the-bear-house | showcase | **showcase now, luxury candidate** | Premium menswear can be editorial, but needs strong imagery/copy. |
| levis | showcase | **showcase** | Mass-market denim; commerce-first layout fits. |
| blissclub | showcase | **showcase** | Activewear; commerce-first, unless brand campaign assets justify luxury. |
| hacoo | showcase | **showcase** | Marketplace/streetwear; avoid luxury unless curated editorial direction exists. |
| dot-and-key | showcase | **guide candidate** | Skincare matcher/routine content can support guide; needs richer content pass. |
| mymuse | showcase | **showcase/manual-review** | Sensitive category; keep factual commerce layout unless brand-approved editorial exists. |
| croma | showcase | **guide/showcase hybrid review** | Electronics retailer; short page now, but category navigation could be guide-like. |
| reliance-digital | showcase | **guide/showcase hybrid review** | Same as Croma. |
| hokmakeup | guide | **manual-rewrite; luxury or guide only after content** | matcher+generic fallback, thin FAQs, visual makeup category. |
| wearyourwords | guide | **manual-rewrite; luxury or guide only after content** | matcher+generic fallback, thin FAQs, editorial denim visuals needed. |
| igp | showcase | **showcase; review visual occasion layout** | Gifting/stacking maths fits showcase; add visual occasion blocks before pilot. |

## 3) Affiliate link verification

**Code inspected:** `components/store-templates/util.ts`, `lib/go.ts`, `lib/affiliate.ts`, `lib/store-pages/live.ts`, `components/store-templates/StoreTemplatePage.tsx`, `components/store-templates/shared.tsx`, `components/store-templates/Blocks.tsx`.

### Mechanisms

| Mechanism | `ctaHref` behavior (`util.ts`) | Target/rel | Verdict |
|---|---|---|---|
| `go` | If `cta.src` exists and `href` starts `/go/`, returns `storeGoHref(page.brand.goSlug, cta.src, forced ?? undefined)`; else returns `cta.href` as-is. | `outbound()` gives `target="_blank" rel="sponsored nofollow noopener noreferrer"` for `/go/` paths. `GO_REL` defined in `lib/go.ts`. | **Correct**. Forced Admitad override is applied by `storeGoHref`/`getAffiliateLink` path. Edge case: a `go` CTA without `src` or non-`/go/` href bypasses `storeGoHref` normalization - should be rare/validated. |
| `vcommission` | `getAffiliateLink((cta.brand ?? page.brand.goSlug) as AffiliateBrand, cta.href, cta.sub ?? "store_page", forced)`. | `getAffiliateLink` returns `forcedHref` when provided; otherwise builds `https://track.vcommission.com/click?campaign_id=...&pub_id=133499&url=<encoded>&p1=<encoded>`. Outbound http(s) gets `target="_blank" rel=GO_REL`. | **Correct**. Forced Admitad override applies. |
| `admitad-out` | Returns `/out?program=<encoded>&ulp=<encoded merchant href>&src=<encoded sub|store-page>`. No forced override. | `/out?` is treated as outbound by `outbound()` - `target="_blank" rel=GO_REL`. | **Correct by design**. Comment in `util.ts` matches: "Admitad `/out` deep links, matching the existing store pages". |
| `direct` | Returns `cta.href` unchanged. | http(s) gets `target="_blank" rel=GO_REL`; internal/anchor gets no target/rel. | **Correct**. |

### Specific checks

- **Asus `/out?program=36176`**: `data/store-pages/asus.json` has admitad-out CTAs for deal cards and Adobe bundle with `program: "36176"`, merchant `href` on `asus.com/in/...`, and specific `sub` values (e.g. `asus-deal-vivobook-x1607aa-mb038ws`, `asus-adobe-creative-cloud`). `ctaHref` will emit `/out?program=36176&ulp=...&src=...`. Verified by code path; no forced override applied to admitad-out.
- **Forced Admitad override**: `lib/store-pages/live.ts` sets `forcedStoreHref: destination?.admitad_store_cps_url ?? null`. `StoreTemplatePage` passes `live` into `StoreTemplate`; `shared.tsx`, `Blocks.tsx`, and `GuideTemplate.tsx` pass `live.forcedStoreHref` into `ctaHref`. For `go` and `vcommission`, forced wins. For `admitad-out`, forced does not win - this is intentional and should remain so unless product changes the rule.
- **Milton vCommission deep links**: `data/store-pages/milton.json` uses `via:"vcommission", brand:"milton", sub:"featured-*"/`need_*`, href merchant collection URL. These resolve through `getAffiliateLink` to vCommission click tracking, with `p1=sub`. Forced Admitad store CPS would override them when present.
- **Lavie vCommission deep links**: `data/store-pages/lavie-world.json` uses `via:"vcommission", brand:"lavie-world", sub:"capacity_*"`. Same correct mechanism.

**Caveats/gaps:** `util.ts` does not validate that `admitad-out` has `program`; missing program produces `/out?program=&ulp=...`. `go` CTA without `src`/nonstandard href returns raw href. Consider schema/runtime guards before pilot.

## 4) Amazon `link.amazon` verification

**Source:** `data/store-pages/amazon-in.json` - 35 unique `https://link.amazon/<id>` URLs. Checked read-only with `curl -sS -L -o /dev/null -w '%{http_code}\n%{url_effective}' -A Mozilla/5.0 --max-time 20`.

**Result:** 35/35 returned HTTP 200; 35/35 final URLs contain `tag=durza02-21`. All resolved to `amazon.in` product pages (`/dp/ASIN` or equivalent product URLs) with existing affiliate params (`linkCode=sl2`, `tag`, `linkId`, `ascsubtag`, `btn_ref` etc.).

| link.amazon token | HTTP | Final destination (shortened) | tag=durza02-21 | Recommendation |
|---|---:|---|:---:|---|
| B02k8S0KF | 200 | /Bigmuscles-Nutrition-Premium-Chocolate-Concentrate/dp/B08HHCY41Z | Yes | Keep token |
| B05uwpEeL | 200 | /Yogabar-High-Protein-Oats-Chocolate/dp/B0FY6Y8T9F | Yes | Keep token |
| B0iU3vLmN | 200 | /MuscleBlaze-Creatine-Monohydrate-Powder-100/dp/B00LLZ82O4 | Yes | Keep token |
| B0fA1dltP | 200 | /Automatic-Electric-Clipper-Grinder-Settings/dp/B0HCZWT7YG | Yes | Keep token |
| B0ceYJazW | 200 | /Dr-Trust-Signature-FingerTip-resistant/dp/B072X7K4K4 | Yes | Keep token |
| B08Sl3rmX | 200 | /Dr-Morepen-Automatic-Pressure-Monitor/dp/B01N14XN87 | Yes | Keep token |
| B012CLFpv | 200 | /Amazon-Brand-Presto-Oxo-Biodegradable-Garbage/dp/B0821PN8L4 | Yes | Keep token |
| B00kmawoo | 200 | /Homestrap-Non-Woven-Organizer-Transparent-Featured/dp/B08LQRXXNB | Yes | Keep token |
| B09AR7wfc | 200 | /BLACK-DECKER-KX1800-1800-Watt-Temperature/dp/B00ICIIXRE | Yes | Keep token |
| B09hu4GMq | 200 | /50-piece-TiN-Coated-Screwdriver-Countersink-Nutsetters/dp/B000P4IQF2 | Yes | Keep token |
| B04HvT3G7 | 200 | /NutriPro-Juicer-Mixer-Grinder-Smoothie/dp/B0BM4GR6TN | Yes | Keep token |
| B08tyKqCH | 200 | /Portable-Electric-Individual-Pancakes-Breakfast/dp/B0HL3QNM8G | Yes | Keep token |
| B0gPMbSmL | 200 | /Aliston-Weighing-accuracy-Precision-Function/dp/B083C6XMKQ | Yes | Keep token |
| B0b5B8P4l | 200 | /Pigeon-Instamami-Automatic-Cordless-Idiyappam/dp/B0GL1VW19T | Yes | Keep token |
| B09AEQ7RS | 200 | /Amazer-Sealing-Machine-Packets-Packing/dp/B0HNS7ZYLW | Yes | Keep token |
| B0aLjz4py | 200 | /Happi-Planet-Multi-Surface-Cleaning-Bathroom/dp/B0GPN9R146 | Yes | Keep token |
| B05dkGhsf | 200 | /Scotch-everyday-utensil-cleaning-Scrubber/dp/B0BZ3Z5D56 | Yes | Keep token |
| B061JtXXr | 200 | /Zulaxy-Drilling-Adhesive-Transparent-Stainless/dp/B0CCM8L54V | Yes | Keep token |
| B04uEUk26 | 200 | /WaterScience-Replacement-Cartridge-Hardness-Borewell/dp/B07Y24YFSP | Yes | Keep token |
| B09kXLwZk | 200 | /SE7EN-Reusable-Absorbent-Kitchen-Cleaning/dp/B00M6P68NU | Yes | Keep token |
| B0iLjOpdt | 200 | /GM-Modular-3060-Book-Multicolour/dp/B008XT42JU | Yes | Keep token |
| B0evjuTT8 | 200 | /Scotch-Brite-Bucket-Spin-Green-Refills/dp/B07LDKFM2Y | Yes | Keep token |
| B07JIGYtz | 200 | /Logitech-C920-Pro-Webcam-Microphones/dp/B006JH8T3S | Yes | Keep token |
| B0aBYLzMb | 200 | /HyperX-Microphone-Streaming-Podcasting-USB-C-Black/dp/B0D9MCK4R8 | Yes | Keep token |
| B0b3cEHEY | 200 | /UGREEN-Keyboard-Scanner-Printer-Compatible/dp/B01MXXQKGM | Yes | Keep token |
| B02Wdjg8G | 200 | /Dell-KB216-Wired-Multimedia-Keyboard/dp/B00ZYLMQH0 | Yes | Keep token |
| B05KtbpPp | 200 | /amazon-basics-Monitor-Height-Adjustable/dp/B07DHK5DHN | Yes | Keep token |
| B07beeAUB | 200 | /Green-Soul-Vienna-Premium-Executive/dp/B071CMY25X | Yes | Keep token |
| B0irTZ1MT | 200 | /Crucial-BX500-500GB-2-5-inch-Internal/dp/B0B9BL9T4H | Yes | Keep token |
| B012OBaCe | 200 | /Kingston-SSDNow-Internal-SA400S37-240GIN/dp/B079TH8YZQ | Yes | Keep token |
| B01jCjHAv | 200 | /Crucial-Basics-8GB-DDR4-3200-SODIMM/dp/B0CWLSP9FG | Yes | Keep token |
| B04dUuPIr | 200 | /Samsung-Adaptor-Expanded-Storage-MB-MC128/dp/B0HQV1H919 | Yes | Keep token |
| B0fLYREmW | 200 | /Sony-Bluetooth-Headphones-Multipoint-Connectivity/dp/B0BS1PRC4L | Yes | Keep token |
| B0ctYdr5p | 200 | /JBL-Wireless-Headphones-Bluetooth-Assistant/dp/B08QTYYNDN | Yes | Keep token |
| B0fzS7cZX | 200 | /Sennheiser-Headphones-Lightweight-Isolation-One-Button/dp/B0GFXQ9SSZ | Yes | Keep token |

**Recommendation:** **Keep `link.amazon` tokens for now**. All links resolve, preserve `tag=durza02-21`, and retain Amazon shortlink tracking params. Replacing with resolved `/dp/ASIN` URLs would improve transparency but risks dropping Amazon-side attribution params and makes future token rotation harder; if replaced, use canonical `https://www.amazon.in/dp/<ASIN>?tag=durza02-21&ascsubtag=<existing>` only after confirming attribution parity. Add a periodic read-only link check in CI/tooling.

## 5) Canonical URLs, metadata slugs, sitemap priorities

**Sources:** `data/store-pages/*`, `lib/store-pages/metadata.ts`, `lib/custom-store-metadata.ts`, `lib/sitemap-entries.ts`, `lib/store-pages/load.ts`, `lib/store-pages/live.ts`, `lib/custom-store-pages.ts`, `_store-templates/route-integration.patch`.

### Canonical / slug / apiSlug comparison

- `seo.canonical` is consistently `/stores/{slug}` for all 72 store-page JSON docs; no canonical slug mismatch found.
- `brand.apiSlug` differs from URL slug for 12 stores (expected backend aliasing): `aldo-shoes→aldo-new`, `bath-and-body-works→bath-body-works`, `blissclub→bliss-club`, `charles-and-keith→charles-keith`, `lenovo→lenovo-india`, `perfora-care→perforacare-com-ecommerce-cps-india`, `purevpn→purevpn-com-utility-cpa-worldwide`, `r-for-rabbit→rforrabbit-com-ecommerce-cps-india`, `salty→salty-co-in-ecommerce-cps-india`, `sanskruti-homes→sanskrutihomes-in-ecommerce-cps-india`, `shop-tupperware→shoptupperware-in-ecommerce-cps-india`, `vero-moda→veromoda`.
- `storePageMetadata()` correctly passes `page.brand.apiSlug` to `customStoreMetadata`, so thin-page/noindex checks query the backend store by API slug while canonical remains URL slug.

### Metadata / noindex behaviour

- `lib/store-pages/metadata.ts` returns base metadata + `customStoreMetadata(page.brand.apiSlug, base)`.
- `lib/custom-store-metadata.ts` marks `noindex,follow` when store has no live active offers (`listCoupons({store_id, active_only:true, limit:1}) total===0`) unless slug is in `SUBSTANTIVE_TOOL_SLUGS` (`firstcry`, `havells`). API failures keep base metadata (no accidental deindex).
- **Gap:** JSON-backed templated stores are not "custom store pages" in `app/stores/<slug>` filesystem sense, but they need the same noindex/priority behavior as custom pages. Metadata path is fine once route patch uses `storePageMetadata`. Sitemap/indexing parity is incomplete.

### Sitemap priorities / inclusion

- `lib/sitemap-entries.ts` currently treats custom filesystem pages (`CUSTOM_STORE_SLUGS`) specially: custom store entries get `priority: 0.8`, others get `0.6` and are included only if `isIndexableStore(offer_count, cleanStoreDescription(description))`.
- It does **not** know about JSON-backed store pages in `data/store-pages`. After route integration, many JSON-backed stores will be templated but not in `CUSTOM_STORE_SLUGS`, causing priority downgrade to 0.6 or exclusion mismatch.
- `STATIC_PAGES` hardcodes 20 store URLs with manual priorities; 49 JSON-backed stores are not present in static entries. Dynamic store sitemap generation depends on API store listing and `CUSTOM_STORE_SLUGS`.
- Noindex parity gap: page metadata uses live active-offer count via `customStoreMetadata`; sitemap uses `isIndexableStore` (offer_count or description). These can diverge (description but no live offers -> sitemap may include, page may noindex; API outage handling differs).

### Recommended exact changes

1. **Add JSON store-page awareness to sitemap/custom-page detection.**
   - In `lib/custom-store-pages.ts` or a new `lib/store-pages/indexable.ts`, export `JSON_STORE_PAGE_SLUGS = new Set(listStorePageSlugs())` or a helper `hasStorePageDoc(slug)`.
   - In `lib/sitemap-entries.ts`, treat `hasCustomStorePage(slug) || hasStorePageDoc(slug)` as custom/templated store page for priority: `priority: customOrTemplated ? 0.8 : 0.6`.
2. **Align sitemap eligibility with page noindex rule for templated/custom stores.**
   - For custom/templated stores, avoid `isIndexableStore(description)` fallback causing index/noindex mismatch. Prefer the same signal as `customStoreMetadata`: active offers > 0, or substantive tool slug. Because sitemap runs in batch, add a shared helper that can evaluate from already-fetched store/coupon data or reuse a lightweight API check with caching.
   - Keep `isIndexableStore` for plain generic stores if desired, but document the rule difference.
3. **Keep custom priority in static entries where present.** Existing `STATIC_PAGES` store priorities (0.7–0.9) should be retained; for JSON-backed stores not in static pages, sitemap should emit 0.8 when templated/custom and indexable.
4. **Do not change canonical format.** Keep `seo.canonical` as `/stores/{url-slug}`; keep `brand.apiSlug` for backend lookups. Add validation in store-page schema/load tests: `canonical` path slug must equal document `slug`.
5. **Substantive tool exceptions.** Review `SUBSTANTIVE_TOOL_SLUGS` in `lib/custom-store-metadata.ts`; if any JSON-backed store has a real tool/calculator and should remain indexable with zero offers, add it explicitly and document it. Current set only has `firstcry`, `havells`.
6. **Route integration follow-up.** `_store-templates/route-integration.patch` already routes JSON-backed docs before custom/generic handling in `app/stores/[slug]/page.tsx`. Before applying, ensure sitemap and custom-page detection are updated in the same change to avoid priority/noindex regressions.

## 6) Test gaps before pilot approval

1. **Template/link mechanism tests:** unit tests for `ctaHref` covering all four `via` modes, forced Admitad override behavior, admitad-out non-override, missing `src/program/brand` edge cases, and `outbound()` target/rel. Add fixtures for Asus admitad-out and Milton/Lavie vCommission.
2. **Store-page schema/validation tests:** assert `slug` matches canonical path slug, `apiSlug` is allowed to differ, all CTA `via` variants parse, and invalid/partial CTA objects fail clearly.
3. **Metadata/sitemap parity tests:** test that JSON-backed store pages get same noindex rule as custom stores; sitemap includes/excludes same stores as page robots for templated stores; custom/templated priority is 0.8. Regression test for the `isIndexableStore` vs `customStoreMetadata` mismatch.
4. **Route integration tests:** once patch is applied, test `app/stores/[slug]` prefers JSON store-page doc, falls back appropriately, and does not serve generic template for JSON-backed or custom pages. Include metadata tests via `generateMetadata`.
5. **Content quality lint/tests for store JSON:** automated checks for headingless blocks, generic headings, literal hrefs in prose/tips, stale date-like promo copy, missing images for luxury/visual templates, and minimum FAQ/block thresholds by template.
6. **Amazon/link health checks:** read-only smoke test or scheduled script for `link.amazon` tokens resolving to `amazon.in` with `tag=durza02-21`; alert on non-200, missing tag, or unexpected domain.
7. **Borderline/classification integrity test:** assert every `BORDERLINE` entry in build tooling is represented in `_reference/classification.csv` with `could_also_be` and `why_borderline`; catches the current igp 11/12 discrepancy.
8. **Render/snapshot coverage for needsReview stores:** render tests for all 24 needsReview docs, not just schema parse; include assertions for key CTA hrefs, no raw "undefined", and visible headings/sections.
9. **Live forced-link behavior tests:** integration test with mocked `getStoreDestination` returning `admitad_store_cps_url` to confirm go/vcommission override and admitad-out/direct behavior on rendered page.
10. **Pilot monitoring checks:** before pilot, define manual QA checklist for visual templates (image quality, alt text, broken images), mobile CTA, disclosure/FAQ rendering, and analytics/src tagging.
