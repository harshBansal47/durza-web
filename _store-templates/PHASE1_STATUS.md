# Phase 0 / Phase 1 status

> **Historical / superseded:** this is the Phase 1 record, kept only for history. Current architecture and pilot state are in `PHASE2_STATUS.md`. The editorial integration now uses `editorial_contents` (`store_page` rows), the needsReview docs are resolved, the route patch is applied behind the pilot flag in this worktree only, and all JSON content files plus the filesystem loader/registry described below have since been permanently removed. No JSON files exist in the repository.

**Branch/worktree:** `store-templates-phase1` at `/tmp/opencode/store-templates-phase1`  
**Main working tree:** untouched; current uncommitted catalogue fixes were carried onto this branch in commit `8a4fb3f`.  
**Production routes:** untouched. `_store-templates/route-integration.patch` is imported as a reference but **not applied**. No `app/stores/**` page or tool folder was deleted.

## What was imported

- `data/store-pages/` — 72 store documents.
- `lib/store-pages/` — schema, filesystem loader, live-data adapter, metadata, and registry.
- `components/store-templates/` — luxury/guide/showcase renderers, blocks, preview-safe CTA resolution, and tests.
- `app/store-template-preview/[slug]/page.tsx` — hidden preview route (`noindex`, prod-gated).
- `_store-templates/` — package README, unapplied route patch, classification reference, original tooling, DB migration plan, and review notes.

Legacy tooling is excluded from ESLint because it is non-portable (hard-coded `/home/claude/...` paths).

## Phase 1 fixes applied

| Requirement | Result |
|---|---|
| Fix 23 broken dynamic `href` expressions | Fixed across 14 JSON docs; contract test now rejects `${`, `link(`, `storeGoHref(`, `outHref(`, `??`, `.url`, `.href` in any `href`. |
| Restore FirstCry tools | All three tool links present; parent/tool folders untouched. |
| Fix Luxury images | Bath & Body Works and Palmonas images corrected; missing Palmonas assets now use typographic placeholders. |
| Canonical / metadata / sitemap | All 72 canonicals normalised to `/stores/{slug}`; `hasStorePageDoc()` preserves 0.8 priority for template-backed pages without changing the noindex-safe inclusion rule. |
| 11/12 borderline discrepancy | `_reference/classification.csv` now includes the missing `igp` row; registry test asserts all 12 entries. |
| 24 flagged documents | Reviewed and prioritised in `PHASE1_REVIEW.md`; no flagged document was silently rewritten beyond the minimal link/image/date fixes. |
| ASUS promo expiry/timezone | Static validity text removed; `windowState()` and `formatIstDate()` use Asia/Kolkata day boundaries. |
| Affiliate links / Amazon | All four mechanisms unit-tested. 35/35 Amazon tokens were read-only checked and resolve to Amazon.in with `tag=durza02-21`. Live offer CTAs preserve `topOffer` deep-link semantics via `liveOffer`. |
| Structured data / tools audit | Preserve-list documented in `DB_MIGRATION_PLAN.md`; includes FirstCry tools, Havells BLDC, ProductDealRouter, StackingExample, ASUS Product JSON-LD, Acer banner policy. |

## New tests

- `components/store-templates/__tests__/content-contract.test.ts` — document counts, canonicals, no literal JS hrefs, no frozen campaign URLs, live-offer CTA config, local images, FirstCry tools.
- `components/store-templates/__tests__/cta-mechanisms.test.ts` — `go`, `vcommission`, `admitad-out`, `direct`, forced Admitad override, live-offer fallback.
- `components/store-templates/__tests__/window-state.test.ts` — IST boundary handling.
- `lib/store-pages/__tests__/registry.test.ts` — registry coverage and borderline CSV integrity.
- `lib/__tests__/sitemap.test.ts` — template-backed store priority regression.

## Remaining human decisions (before pilot)

1. Approve or rewrite the 10 `manual-rewrite` flagged documents listed in `PHASE1_REVIEW.md`.
2. Confirm borderline classifications (Levi's, Lavie, Croma, Dot & Key, IGP, HOK Makeup, WearYourWords, etc.).
3. Decide whether to restore the Acer banner; current default remains **dropped**.
4. Decide whether to restore ASUS Product JSON-LD in the template renderer or keep the custom page for that store.
5. Approve the DB schema/import/route plan in `DB_MIGRATION_PLAN.md`.
6. Approve the six-store pilot separately: Asus, Charles & Keith, Palmonas, Alpino, Guvi, Nykaa.

## Verification performed in the worktree

- `npx vitest run components/store-templates lib/store-pages/__tests__ lib/__tests__/sitemap.test.ts` — passed.
- `npx tsc --noEmit` — passed.
- `npm run lint` — clean after fixing the shipped mock warning.
