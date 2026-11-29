# Credit Cards Redesign Report

## Scope

Frontend-only redesign of the existing credit-card route family on `feat/credit-cards-redesign`. No backend repository, database, production configuration, deployment, push or tracking-destination change was made. Feature flags were removed from the frontend; cards always render and optional details appear only when present.

All displayed facts still come from API `card.facts` with `source_url` and `verified_at`, or from editor-authored `card.editorial`. Missing data renders as nothing or `Not verified yet`. No fee, reward, lounge, interest or eligibility value is inferred.

## Phase summary

- P1 — generated quiet card accents from committed local artwork.
- P2 — added editorial grouping, need hubs and stable sort helpers.
- P3 — built shared editorial card components and the compare renderer.
- P4 — redesigned hub, need, issuer, detail and compare pages; kept the existing disclosure text.
- P6 — refreshed the bank-offers discovery block without adding issuer claims.
- P7 — aligned metadata/sitemap rules and documented the optional backend contract.
- P8 — added test-facing claim lint, safe URL/source helpers and synthetic fixtures.
- P9 — added page-level rendering, flag, source, compare and sitemap coverage; deduplicated issuer chips.
- P10 — added a reproducible static visual harness, hardened hero/target sizing and captured before/after screenshots.
- Post-merge — added a `Credit cards` secondary-nav link to `/credit-cards`, gated by the existing server-side `CREDIT_CARDS_ENABLED` flag.

Decisions and rejected alternatives are recorded in `docs/credit-cards/DECISIONS.md`. The optional API additions are in `docs/credit-cards/BACKEND_CONTRACT.md`.

## Visual QA

Screenshots were generated from the real component markup and compiled global CSS. "Before" uses the parent commit `751bf8c`; "after" uses this branch. All card records are invented `Sample Bank` fixtures with invented `issuer.example` sources and real committed local WebP art. No production data, destination URL or tracking host is present in the harness source or screenshots.

Browser note: headless Chromium/Playwright launch timed out in this environment. Headless Firefox CLI succeeded, so screenshots were captured there at 1280 px and 390 px. A full production-route screenshot run was not possible because the local API was unavailable and the feature is default-off; these are component-harness screenshots, not production captures.

### Hub

| | Desktop | Mobile |
|---|---|---|
| Before | ![Before desktop hub](design/before-desktop-hub.png) | ![Before mobile hub](design/before-mobile-hub.png) |
| After | ![After desktop hub](design/after-desktop-hub.png) | ![After mobile hub](design/after-mobile-hub.png) |

### Detail

| | Desktop | Mobile |
|---|---|---|
| Before | ![Before desktop detail](design/before-desktop-detail.png) | ![Before mobile detail](design/before-mobile-detail.png) |
| After | ![After desktop detail](design/after-desktop-detail.png) | ![After mobile detail](design/after-mobile-detail.png) |

### Additional after states

| Portrait hero | Compare |
|---|---|
| ![After desktop portrait detail](design/after-desktop-detail-portrait.png) | ![After desktop compare](design/after-desktop-compare.png) |
| ![After mobile portrait detail](design/after-mobile-detail-portrait.png) | ![After mobile compare](design/after-mobile-compare.png) |

## Measurable bar

| Requirement | Result | Evidence / note |
|---|---|---|
| Desktop tile art ≥160 px landscape / ≥120 px portrait | Pass | Fixed `aspect` boxes. In the 1280 px harness the three-column tile panel is about 354 px; the landscape image is about 290 × 183 px and the portrait image about 291 × 461 px. |
| Detail hero art ≥320 px landscape / ≥360 px portrait | Pass | Hero uses 92% of its panel. At 390 px the panel is about 358 px, giving about 329 × 208 px landscape and 291 × 523 px portrait. Desktop is larger. |
| Tap targets ≥44 px | Pass | Apply CTAs, chips, compare controls, disclosures links and source links use `min-h-11` (44 px); asserted in `credit-card-render-safety.test.tsx`. |
| Body copy ≥14 px | Pass | Body copy uses `text-sm`/`text-base`; micro-labels and disclosures are intentionally 12 px. |
| Disclosure ≥12 px and ≥4.5:1 contrast | Pass | `text-xs` (12 px) in `ink-soft` on paper/white is about 7.2–7.6:1. Existing disclosure text is unchanged. |
| Visible focus | Pass | Global `:focus-visible` token remains in `app/globals.css`; redesigned components do not remove outlines. |
| Reduced motion | Pass | Global `prefers-reduced-motion` rules remain; card hover transforms add `motion-reduce` overrides. Harness CSS also disables animation for stable captures. |
| No layout shift | Partial / structural pass | Fixed aspect ratios, no client-side sorting and no post-hydration art loading; dynamic CLS was not measured because a full app browser session was unavailable. |
| Mobile 390 px single column, sticky Apply bar, no horizontal scroll | Pass | Grid has no base columns; `StickyApplyBar` is `fixed bottom-0 md:hidden`. No overflow is visible in the 390 px captures. |
| No empty grid cells | Pass | `FactGroups` omits empty groups and tiles are rendered from the filtered list only. |
| No duplicate disclosure | Pass | Page tests assert one full statement and one inline note. |
| Default alphabetical, stable sort | Pass | `sortCards` sorts issuer then name; helper tests cover nulls and stability. |
| No urgency, ratings, approval promises or payout ranking | Pass | Claim-lint and page/compare tests reject banned phrases and review structured data. |
| Apply links only `/go/card/{slug}?src=...`, no destination leak | Pass | Render-safety and page tests assert internal hrefs and absence of the tracking host. |

## Verification performed

- `npx tsc --noEmit` — passed.
- `npm run lint` — passed with no errors or warnings.
- `npx vitest run` — 118 files, 762 tests passed.
- `npm run build` — compiled successfully and TypeScript passed, but static export failed because the local API at `127.0.0.1:8000` was unavailable during page-data collection/prerendering. This is an environment dependency, not a TypeScript or compile failure.
- Visual harness generation test — passed; Firefox headless screenshots captured at 1280 px and 390 px.

## Editor checklist before publication

1. Confirm every displayed fact has `source_url`, `source_type` and `verified_at`; remove anything unverified rather than estimating it.
2. Author `editorial.summary`, `who_it_may_suit`, `who_should_skip` and `best_for` only from reviewed evidence; keep the stated criterion with each need.
3. Check that each card name, issuer and image asset is the approved production value. Fixtures must never enter production data.
4. Confirm `CREDIT_CARDS_ENABLED=1` is set deliberately in the intended environment only.
5. Verify one full disclosure and one inline disclosure on each detail page; do not edit the disclosure wording without legal review.
6. Confirm Apply links still resolve through `/go/card/{slug}?src=...` and that no destination is exposed in page source.
7. Review 390 px and 1280 px rendering after real content is loaded, especially long names and portrait artwork.

## Unverifiable here

- Production rendering and real API completeness: no production access or backend changes were allowed, and the local API was unavailable.
- Full-build static export: blocked by the missing local API despite successful compile and typecheck.
- Dynamic CLS: not measured without a full browser session against the running app.
- SEO evidence: `docs/seo/README.md` is absent, so no keyword or query-ownership claim was invented.
