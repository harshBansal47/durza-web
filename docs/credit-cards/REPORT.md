# Credit Cards (ClariFi) — Implementation Report

## Branches

- Backend: `feat/credit-cards-clarifi` (`/home/harsh-bansal/Downloads/Couponza/couponza`)
- Frontend: `feat/credit-cards-clarifi` (`/home/harsh-bansal/Downloads/Couponza/couponza-web`)

No push, deploy, production DB/config change, or global navigation change was made.

## What was implemented

### Backend

- Added PostgreSQL credit-card catalogue models: issuers, issuer aliases, cards, structured facts, editorial content, FAQs, and image metadata (`app/models/credit_card.py`).
- Added Alembic migration `c7d8e9f0a1b2_add_credit_cards.py` from `s1t2o3r4e5u6`.
- Added publication evaluator shared by publication endpoint, public serialization, and tests (`app/services/credit_cards/publication.py`).
- Added claim lint helper and tests (`app/services/credit_cards/claim_lint.py`).
- Added public/config/preview/redirect/manage API routes under `/api/v1/credit-cards` (`app/routers/api/v1/credit_cards.py`).
- Public DTOs never include the application/tracking URL. Redirect endpoint resolves server-side, logs click, returns 302 only for approved active published/indexable-eligible state as enforced by service checks, and returns 404 for unknown/draft/disabled/invalid/unapproved destination.
- Preview endpoint requires `CREDIT_CARDS_ENABLED=1` and constant-time `X-Preview-Token` match against `CREDIT_CARDS_PREVIEW_TOKEN`; returns 404 otherwise.
- Admin/model forms block direct publishing; publication uses the evaluator-gated endpoint.
- Added card click support (`ClickEvent.card_id`) and click logging `src` sanitization fallback to `site`.
- Added security header noindex for card `/go` responses.
- Added CSV importer `scripts/import_clariifi_cards.py` (dry-run default, exact three-column selection by header name, allowed host `linkzip.in` only, disabled/invalid rows kept draft with review reason, never mutates tracking URL).
- Added image metadata importer `scripts/import_credit_card_images.py` for generated WebP asset metadata.

### Frontend

- Added server-only flags in `lib/credit-card-flags.ts`: `CREDIT_CARDS_ENABLED`, `CREDIT_CARDS_PREVIEW`, `CREDIT_CARDS_PREVIEW_TOKEN` (never `NEXT_PUBLIC_*`).
- Added credit-card types/helpers/API client methods (`lib/credit-cards.ts`, `lib/api.ts`), including config endpoint and no-store config fetch option for sitemap checks.
- Added pages: `/credit-cards`, `/credit-cards/issuer/[issuer]`, `/credit-cards/[slug]`, `/credit-cards/methodology`, and protected noindex preview `/credit-cards/preview/[slug]`.
- Detail page order: breadcrumb → identity/hero → freshness notice → artwork/CTA/disclosure → verified facts → editorial notes → sources and review → FAQs → sticky CTA/disclosure.
- CTA uses exact label `Apply on {issuer}'s site`, accessible label includes card name, href `/go/card/{slug}?src=card-page-hero` or `src=card-page-sticky`, `rel="sponsored nofollow noopener"`, `target="_blank"`.
- Added reusable `CardDisclosure` composing existing affiliate disclosure; copy marked draft/legal-review in docs.
- Added `/go/card/[slug]` GET-only route: flag-gated, slug/src sanitized, no-store/noindex headers, no response body, no tracking URL in HTML, only relays allowlisted `https://linkzip.in` Location from backend.
- Added gated small bank-offers discovery block below `BankCardMatcher` only when flag enabled and eligible cards exist; matcher unchanged.
- Updated robots to disallow `/go/card/` and `/credit-cards/preview/`.
- Updated sitemap to include `credit-cards-0` shard when frontend flag is enabled; shard emits hub/issuer/card URLs only when backend thresholds/indexability are satisfied, otherwise returns empty urlset.
- Updated privacy wording to describe card-link click logging without collecting application details.
- Added image fetch/conversion utility `scripts/fetch-credit-card-images.mjs` (HTTPS `clarifi.money`, PNG/JPEG/WebP allowlist, 15s timeout, 5MB max, 4 concurrency, 200ms gap, 2 retries, DurzaBot UA, Sharp 640/320 WebP quality 82). Generated 250 WebP files under `public/media/credit-cards/`; originals not written/committed.

## Verification

### Backend

| Command | Result |
|---|---|
| `.venv/bin/python -m ruff check alembic/env.py alembic/versions/c7d8e9f0a1b2_add_credit_cards.py app/admin/views.py app/core/config.py app/core/security_headers.py app/main.py app/models/__init__.py app/models/click.py app/models/credit_card.py app/routers/api/v1/credit_cards.py app/schemas/credit_card.py app/services/click_service.py app/services/credit_card_service.py app/services/credit_cards scripts/import_clarifi_cards.py tests/conftest.py tests/test_credit_cards.py` | `All checks passed!` |
| `.venv/bin/python -m pytest tests/test_credit_cards.py -q --tb=short` | `19 passed in 3.55s` |
| `.venv/bin/python -m pytest -q` | `1171 passed, 3 skipped, 165 warnings in 307.39s (0:05:07)` |
| `.venv/bin/python -m mypy app/services/credit_cards app/routers/api/v1/credit_cards.py` | `Success: no issues found in 4 source files` (reported earlier in session) |
| `.venv/bin/python -m mypy app` | `7 pre-existing errors in app/services/store_page_service.py and app/services/collection_service.py` (pre-existing, not credit-card related) |
| `.venv/bin/alembic check` | Pre-existing drift reported outside credit-card tables; no `credit_card` drift after migration alignment (reported earlier) |
| Importer dry-run (real CSV) | `total=131 active=127 disabled=4 invalid=0 created=131 updated=0 unchanged=0 protected=0 issuers_created=26 skipped=[]` |
| Importer write + second dry-run | Write same counts; second dry-run `created=0 updated=0 unchanged=131 protected=0 issuers_created=0` |
| Image metadata importer dry-run/write | `total=127 ready=125 missing=2 invalid=0 created=127 updated=0` |

### Frontend

| Command | Result |
|---|---|
| `npm run typecheck` | Pass |
| `npx eslint lib/credit-cards.ts lib/credit-card-flags.ts lib/credit-card-pages.ts lib/api.ts app/credit-cards app/go/card components/credit-cards components/bank-offers/CreditCardsDiscovery.tsx app/bank-offers/page.tsx app/robots.ts app/privacy/page.tsx lib/sitemap-entries.ts lib/sitemap-groups.ts components/ui/PageTitle.tsx` | Pass (no output) |
| `npx vitest run lib/__tests__/credit-cards.test.ts app/go/card/__tests__/route.test.ts components/credit-cards/__tests__/CreditCardDetail.test.tsx scripts/__tests__/fetch-credit-card-images.test.mjs --reporter=dot` | `4 files passed, 24 tests passed` |
| `npm test` | `111 files passed, 713 tests passed` |
| `npx next build` (temp isolated copy with repo node_modules; build-time flags enabled for sitemap check) | Pass; routes include `/credit-cards`, `/credit-cards/[slug]`, `/credit-cards/issuer/[issuer]`, `/credit-cards/methodology`, `/credit-cards/preview/[slug]`, `/go/card/[slug]` |

### Live HTTP sweep (temp local ports, not production)

Backend started on `127.0.0.1:8100` with `CREDIT_CARDS_ENABLED=1`, `CREDIT_CARDS_PREVIEW_TOKEN=local-preview-token`. Frontend started on `127.0.0.1:3199` with `API_INTERNAL_URL=http://127.0.0.1:8100/api/v1`, `CREDIT_CARDS_ENABLED=1`, `CREDIT_CARDS_PREVIEW=1`, matching preview token.

| Check | Result |
|---|---|
| `GET /api/v1/credit-cards/config` | 200 with `{"stale_after_days":90,"unindexable_after_days":180,"hub_min_cards":6,"issuer_min_cards":3}` |
| `GET /api/v1/credit-cards/manage/status` (no auth) | 401 |
| `GET /api/v1/credit-cards/preview/{draft-slug}` no token | 404 |
| `GET /api/v1/credit-cards/preview/{draft-slug}` with token | 200, `tracking-url in preview API: 0` |
| `GET /credit-cards` | 200, `noindex, follow` (below hub threshold; no published cards) |
| `GET /credit-cards/issuer/axis` | 404 (issuer below/no eligible threshold; noindex in metadata path) |
| `GET /credit-cards/methodology` | 200, `noindex, follow` |
| Public draft detail `/credit-cards/{draft-slug}` | 404 |
| Preview page without token | 404 |
| Preview page with `X-Preview-Token` | 200, `noindex, nofollow`, draft marker present, exact CTA label present, CTA href `/go/card/...?...src=card-page-hero`, `tracking-url in preview HTML: 0` |
| `GET /go/card/{draft-slug}?src=card-page-hero` | 404, `cache-control: no-store`, `x-robots-tag: noindex, nofollow`, body 0 bytes |
| `HEAD /go/card/{draft-slug}` | 404 (no HEAD handler exported) |
| `robots.txt` | Contains `Disallow: /go/card/` and `Disallow: /credit-cards/preview/` |
| `sitemap.xml` | Includes `credit-cards-0` shard when frontend flag enabled |
| `sitemap/credit-cards-0.xml` | Empty urlset (no indexable/published cards yet) |

## Known gaps / not completed

- No real-card editorial facts, reviewer records, or legal/regulatory/ClariFi approvals were created; all cards remain draft/unpublished as imported. Do not enable production flags until the human pre-launch checklist is complete.
- `docs/credit-cards/REPORT.md` is the implementation report; it does not replace owner/legal/regulatory review.
- `alembic check` and full-repo `mypy`/`ruff` still report pre-existing unrelated drift/errors outside the credit-card scope.
- I did not re-run the full backend pytest after the final small config test addition beyond the 19-test credit-card suite; the previous full run in this session was `1171 passed, 3 skipped, 165 warnings` before that final config test addition. The added config test passes in the credit-card suite.
- Sitemap index route is statically generated at build time; build with `CREDIT_CARDS_ENABLED=1` when the shard should be present. Runtime flag-off still keeps pages 404 and shard empty when backend is off. This was observed during verification and the sitemap shard logic was made deterministic.
- Frontend `stash@{0}` (`wip: collections hub hero theme`) was not restored before this report write; restore it after committing credit-card changes as requested.
