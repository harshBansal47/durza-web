# Phase 2 status — editorial integration and six-store pilot preparation

**Date:** 2026-11-29  
**Frontend worktree:** `/tmp/opencode/store-templates-phase1` on branch `store-templates-phase1`  
**Backend worktree:** `/tmp/opencode/store-editorial-backend` on branch `store-editorial-integration`  
**Main trees:** `/home/harsh-bansal/Downloads/Couponza/couponza-web` and `/home/harsh-bansal/Downloads/Couponza/couponza` were not modified.  
**Commits/push:** none for this phase. All changes are local and uncommitted in the two worktrees.

## Objective achieved

Store-page editorial content now lives in the existing `editorial_contents` PostgreSQL table, through the existing importer, API and typed block infrastructure. JSON files in `data/store-pages/` are import/export artefacts only; they are not a runtime content source. No `store_pages` table was created. Operational data (live offers, stats, campaign records, affiliate destinations, forced Admitad links) remains in the store/offer APIs.

## Architecture implemented

- New editorial type `store_page`; editorial slug `store-{storeSlug}`.
- One typed `storeTemplate` block per row via `lib/content/schema.ts` and backend `app/schemas/store_pages.py`.
- `hero.title`, `seo`, `faqs`, `status` and `needsReview` are promoted to editorial columns; the block contains only template-rendering data and CTA mechanisms.
- `editorialRecordToStorePage()` reconstructs and Zod-validates a `StorePage`; `storePageToEditorialInput()` produces the import payload.
- `loadEditorialStorePage()` reads fresh editorial data, is React-cached across metadata/page, rejects `needs_review: true` unless preview explicitly requests drafts, and fails soft in production.
- Preview route is editorial-only, `force-dynamic`, `noindex,nofollow`, and production-gated by `STORE_TEMPLATE_PREVIEW=1`.
- Public route integration is flag-gated:
  `EDITORIAL_STORE_PAGES_ENABLED=true` and `EDITORIAL_STORE_PAGE_SLUGS=firstcry,amazon-in,asus,salty,myntra,milton`.
  With either off, `/stores/{slug}` uses the original filesystem/ledger path and makes no editorial API call.
- Store existence/active checks use `brand.apiSlug`; public canonicals remain `/stores/{slug}`.
- `storeIndexability()` is the shared verdict for metadata and sitemap. Static and dynamic sitemap shards both omit `noindex` store pages. Tool subroutes remain.
- `publishedStorePageSlugs()` fails closed when the pilot flag is on but the editorial API is empty/unavailable; JSON registry is no longer a runtime fallback.

## Data and content work

- All 24 previously flagged `needsReview` docs were manually rewritten with store-specific content and are now `needsReview: false`. The five thin borderline pages were also enriched. No generic heading/FAQ padding was used.
- Myntra was rewritten as a substantive showcase page.
- All 72 JSON docs remain at `status: "published"` with noindex-safe canonicals.
- Amazon resolved Associates URLs were removed. `link.amazon/{ASIN}` tokens are resolved at render time through `getAmazonProductLink()`, preserving `tag=durza02-21` and `ascsubtag`. Zero resolved affiliate URLs remain in editorial JSON.
- Pilot API slug mappings corrected: `milton → milton-in`, `salty → salty-co-in-ecommerce-cps-india → salty`, `hokmakeup → hok-makeup`. Public URLs/canonicals are unchanged. Salty keeps its tracked legacy `goSlug`; Milton's hero CTA now uses vCommission `store_hub`.
- ASUS deal-card React keys are unique by model.
- Acer banner remains dropped. FirstCry's three tool links and Havells' BLDC tool folder remain intact.

## Backend work

- New migration `s1t2o3r4e5u6_add_store_page_editorial_type.py`, model CHECK and `EditorialType` updated.
- `store_page_service.py` validates the typed block, slug/canonical parity, one-block rule, and rejects operational data keys.
- Editorial service/router/cache updated: store pages excluded from editorial homepage, flagged rows hidden publicly, store-destination relations filter `needs_review`, ISR tags use `editorial_tags("store_page")` and store tags without duplicate revalidation.
- `upsert_content.py` supports `--store-pages-dir`, manifest checksums, strict filename/slug checks, `--clear-needs-review`, and dry-run with no writes/cache invalidation.
- `export_content.py` exports canonical `StorePage` JSON plus manifest for `--kind store_page`; full exports no longer leak store pages through the legacy path.
- Fixed the pre-existing model-registration gap (`content_revision` missing from `alembic/env.py`) and rewrote `test_content_export.py` to generate its fixtures against the throwaway test DB instead of relying on deleted checked-in JSON.

## Verification

| Check | Result |
|---|---|
| Frontend `npx vitest run` | 109 files, 758 tests passed |
| Frontend `npx tsc --noEmit` | passed |
| Frontend `npm run lint` | passed |
| Frontend production build (`NEXT_PUBLIC_SITE_URL=https://durza.in BUILD_CPUS=2 npm run build`) | passed |
| Backend `.venv/bin/pytest -q` | 1148 passed, 3 skipped |
| Backend importer dry-run, all 72 docs, non-strict | would create=72, update=0, skipped=0 |
| Backend importer dry-run, strict slugs + store links | 71/72 pass; only `wearyourwords` fails because no matching store row exists in `durza` |

The build still logs the pre-existing fail-soft warning `Store API unavailable: Store API HTTP 500`; it keeps the existing logo/report map and does not affect the build.

## Pilot verdicts

See `_store-templates/PILOT_COMPARISON.md` for the full per-store comparison.

- **Amazon** — Hold / keep production. Bespoke catalogue tables, section anchors, 100-deal grid and offer-driven sticky CTA are not representable by current blocks.
- **FirstCry, ASUS, Salty, Myntra, Milton** — Needs fix before cutover. Content and architecture are ready; renderer/interaction/metadata gaps remain.
- No pilot store is production-equivalent today. The pilot should be used for QA of the editorial pipeline and gated route, not as an automatic replacement of hand-written pages.

## Remaining decisions / gaps

1. Seed the six `store_page` rows before enabling the public pilot flag; no rows were written to `durza` in this phase.
2. Resolve the ASUS `Product` JSON-LD product decision.
3. Acer banner remains dropped unless explicitly requested (not a pilot store).
4. `wearyourwords` has no matching store row; strict-slug import for the full 72-doc batch needs that store mapping or an explicit exclusion.
5. Complete the renderer gaps in `PILOT_COMPARISON.md` before deleting any hand-written page or tool folder.

## Key documents

- `_store-templates/STORE_PAGE_EDITORIAL_CONTRACT.md` — runtime/import contract.
- `_store-templates/PILOT_COMPARISON.md` — current six-store comparison and go/no-go checklist.
- `_store-templates/DB_MIGRATION_PLAN.md` — superseded dedicated-table proposal; kept for history.
- `docs/store_page_editorial_contract.md` in the backend worktree — backend-side contract and importer usage.
