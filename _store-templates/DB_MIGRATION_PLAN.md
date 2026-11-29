# Store Template DB Migration Plan

> **Historical / superseded research document:** this plan was written before the editorial migration. The dedicated `store_pages` table was deliberately **not** built; the implemented design uses `editorial_contents` (`store_page` rows). All JSON documents and the `loadStorePage`/registry filesystem path described below have been permanently removed, and no JSON files exist in the repository. See `PHASE2_STATUS.md` and `STORE_PAGE_EDITORIAL_CONTRACT.md` for the current state.

## Scope

This plan covers migrating the 72 custom store-page JSON documents in `data/store-pages/*.json` into PostgreSQL-backed editorial infrastructure, while keeping live offers, campaign metadata, affiliate redirects, and store stats in the existing domain/API models. It is a research/design document only; no production routes, store pages, or route patch should be applied as part of this phase.

**Worktree inspected:** `/tmp/opencode/store-templates-phase1`  
**Backend inspected:** `/home/harsh-bansal/Downloads/Couponza/couponza`  
**Current package state:** 72 JSON docs present; `route-integration.patch` is unapplied; `app/stores/[slug]/page.tsx` still guards custom pages via `lib/custom-store-pages.ts`; preview route exists at `app/store-template-preview/[slug]/page.tsx`.

## Current State (grounded)

### Frontend template/content system

- **Contract/schema:** `lib/store-pages/schema.ts` defines `StorePage` (Zod), `schemaVersion: 1`, `template: basic|luxury|guide|showcase`, `status: draft|published|archived`, `needsReview`, `brand`, `seo`, `hero`, `highlights`, `blocks`, `faqs`, `disclosure`, `mobileCta`, `exploreCta`, `links`, `live`, `design`, `legacy`.
- **File loader:** `lib/store-pages/load.ts` reads `data/store-pages/{slug}.json`, validates with `storePageSchema.safeParse`, returns only `status === "published"`, and falls back to null on invalid/missing docs. `listStorePageSlugs()` enumerates JSON files.
- **Live data:** `lib/store-pages/live.ts` calls `resilient.getStoreDestination(page.brand.apiSlug, {skip:0,limit:10})` and computes `StoreLive` via `toOfferCards`/`computeStoreStats`/`storeLogoUrl`/`admitadLogoForSlug`. Operational data stays API-owned.
- **Metadata:** `lib/store-pages/metadata.ts` builds base metadata from `page.seo`, then applies `customStoreMetadata(page.brand.apiSlug, base)` (`lib/custom-store-metadata.ts`) for thin-page `noindex,follow` when store has no live offers (except substantive tool slugs `firstcry`, `havells`).
- **Render:** `components/store-templates/StoreTemplatePage.tsx` loads live data, renders breadcrumbs, FAQ JSON-LD (`faqPageJsonLd(page.faqs)`), `StoreTemplate`, and `RelatedGuides`. `components/store-templates/StoreTemplate.tsx` dispatches by `page.template` to `LuxuryTemplate`, `GuideTemplate`, `ShowcaseTemplate`; `basic` is intentionally handled by existing ledger page when no JSON doc exists.
- **Preview:** `app/store-template-preview/[slug]/page.tsx` is `force-dynamic`, `noindex,nofollow`, disabled in production unless `STORE_TEMPLATE_PREVIEW=1`, loads via `loadStorePage`.
- **Route integration patch:** `_store-templates/route-integration.patch` targets `app/stores/[slug]/page.tsx` to check `loadStorePage(slug)` before `hasCustomStorePage` and render `StoreTemplatePage`/`storePageMetadata`.
- **Custom page discovery:** `lib/custom-store-pages.ts` derives `CUSTOM_STORE_SLUGS` from filesystem dirs under `app/stores/*/page.tsx`, excluding `[slug]`, `__tests__`, `.`, `hok-makeup`. Used by `app/stores/[slug]/page.tsx` and `lib/sitemap-entries.ts`.

### Backend editorial system (reusable patterns)

- **Model:** `app/models/editorial.py` `EditorialContent` has UUID PK/timestamps, `content_type` check (`guide,review,comparison,collection`), `status` check (`draft,in_review,published,archived`), `priority`, `slug` unique indexed, `summary`, `content_blocks` JSON, `structured_data` JSON, hero/author/market/SEO/canonical/indexable/featured/published_at/needs_review. Related tables: `EditorialRelation`, `EditorialEntityLink`, `EditorialFAQ`, `StoreFAQ`, `StoreRelationship`. Governance FKs: author/topic/methodology. Content revisions: `app/models/content_revision.py` append-only `content_revisions(content_id, body JSON, created_at)`.
- **Schema:** `app/schemas/editorial.py` Pydantic create/update/read, enum validation, publish rule and relation uniqueness checks; `needs_review` exposed.
- **Service:** `app/services/editorial_service.py` has slug generation, publish validation, entity link target validation, published/managed listing, batched related-data reads, replace-related-data, append-only revision on create/update, cache/ISR invalidation hooks in router.
- **API:** `app/routers/api/v1/editorial.py` exposes public homepage/list/by-slug/collection-items and editor manage/id/create/patch/delete; caches `durza:editorial:*`, invalidates ISR tags.
- **Migrations:** `f3a41b7c9d20_smart_savings_editorial.py` creates editorial tables with `sa.JSON()`; later migrations add governance, `needs_review` (`f6a7b8c9d0e2`), `priority` (`l1m2n3o4p5q6`).
- **Import scripts:** `scripts/upsert_content.py` validates JSON through Pydantic, idempotent upsert by `(slug, content_type)`, dry-run, `--prefer-richer`, `--clear-needs-review`, `--sync-listing-metadata`, appends revisions via service, invalidates editorial cache/ISR. `scripts/seed_editorial_guides.py` shows manifest-driven upsert pattern.

### Frontend editorial consumption

- `lib/api.ts` exposes `listEditorial`, `getEditorial`, `getEditorialFresh`, `listEditorialFresh`, `getEditorialHomepage`, `getCollectionLiveItems`; tags/revalidate for `/editorial` paths.
- `lib/content/index.ts` maps `EditorialContent` to validated `ContentPage` using `lib/content/schema.ts`; fail-soft in prod, fail-loud in dev/seed; no-store fresh detail reads, tagged cached lists.
- `lib/content/schema.ts` is editorial block schema, different from store-page block schema.
- Editorial detail routes (`app/guides/[slug]/page.tsx`, `app/reviews/[slug]/page.tsx`, `app/compare/[slug]/page.tsx`) render via `getPage` + `ContentPage`.

## 1) How the 72 stores will be represented in PostgreSQL

### Recommendation: dedicated `store_pages` table, reusing editorial patterns/infrastructure

**Do not overload `editorial_contents` as the primary store-page record.** Reusing `editorial_contents` is tempting because it already has slug/status/SEO/needs_review/JSON/timestamps, but the store-page domain is materially different:

- `editorial_contents.content_type` CHECK allows only `guide,review,comparison,collection` (`app/models/editorial.py:30-37`, migration `f3a41b7c9d20`); extending it to include `store_page` affects every editorial query, type enum, content schema, sitemap/content loaders, and publish validation.
- Editorial pages are block-stream content rendered by `lib/content/*`; store pages are a single template document rendered by `components/store-templates/*` and require `template`, `brand.apiSlug/goSlug`, `live.offers` mode, `design`, `mobileCta`, `legacy`, etc.
- Store pages are routed under `/stores/{slug}` and depend on live store destination data; they are not editorial guides/reviews/comparisons.
- Existing editorial service enforces "summary and at least one content block" for published content and collection-specific validation; store-page publish rules are different.

**Reuse instead:** UUIDPK/Timestamp mixins, JSON/JSONB payload pattern, status/needs_review/SEO/indexability fields, slug uniqueness, append-only revision concept, upsert script conventions, cache prefix invalidation, ISR tag invalidation, and Zod-first validation.

### Recommended table: `store_pages`

One row per store URL slug. The full `StorePage` document is stored as validated JSONB payload; selected columns are promoted for query/index/routing/SEO.

| Column | Type | Null | Default | Notes |
|---|---:|:---:|---|---|
| `id` | UUID PK | no | uuid | `UUIDPKMixin` pattern. |
| `created_at` | timestamptz | no | now() | `TimestampMixin`. |
| `updated_at` | timestamptz | no | now() | `TimestampMixin`. |
| `slug` | varchar(120) | no |  | URL slug, unique, indexed. Must equal payload `slug` and match `^[a-z0-9][a-z0-9-]*$`. |
| `store_id` | uuid FK `stores.id` ON DELETE RESTRICT/SET NULL? | yes initially, prefer no after backfill |  | Resolved from `brand.apiSlug`; useful for joins/admin and integrity. Nullable only during bootstrap if some stores are unresolved; migration should report unresolved rows. |
| `brand_name` | varchar(160) | no |  | Denormalized from payload for admin listing/search. |
| `api_slug` | varchar(160) | no |  | `brand.apiSlug`; indexed. Used by live loader and custom-store-metadata checks. |
| `go_slug` | varchar(160) | no |  | `brand.goSlug`; indexed for audit/debug. |
| `template` | varchar(20) | no |  | CHECK `template IN ('basic','luxury','guide','showcase')`. Indexed. |
| `status` | varchar(20) | no | `draft` | CHECK `status IN ('draft','in_review','published','archived')`. Indexed. |
| `needs_review` | boolean | no | false | Mirrors payload `needsReview`; queryable. Indexed partial where true optional. |
| `schema_version` | integer | no | 1 | Payload version gate. |
| `seo_title` | varchar(240) | no |  | Promoted from `seo.title`. |
| `meta_description` | varchar(500) | no |  | Promoted from `seo.description`. |
| `canonical_path` | varchar(300) | no |  | Promoted from `seo.canonical`; enforce `/stores/{slug}`. |
| `is_indexable` | boolean | no | true | Base editorial/index flag; final robots still ANDed with thin-page guard at render time. |
| `published_at` | timestamptz | yes | null | Set on first publish, like editorial service. |
| `payload` | JSONB | no |  | Full validated `StorePage` document. Canonical source for template rendering. |
| `legacy_source_files` | JSONB | no | `[]` | Optional promoted audit field from `legacy.sourceFiles`; also inside payload. |
| `import_checksum` | varchar(64) | yes | null | SHA-256 of canonicalized JSON for idempotent imports. |

### Constraints/indexes

- `UNIQUE (slug)`.
- `CHECK (template IN ('basic','luxury','guide','showcase'))`.
- `CHECK (status IN ('draft','in_review','published','archived'))`.
- `CHECK (schema_version >= 1)`.
- Indexes: `slug` unique btree; `(status, template)`; `(status, updated_at desc)` for admin; `(api_slug)`; `(needs_review)` partial or normal; optional GIN on `payload` only if needed later (not required for 72 rows).
- Consider `UNIQUE (api_slug)` only after confirming no two URL slugs intentionally map to same backend store slug; current data suggests 1:1 for these custom pages but verify before adding hard constraint.

### Validation using existing Zod schema

- **Source of truth for payload shape:** `lib/store-pages/schema.ts` (`storePageSchema`). Keep this schema as the contract.
- **Import/write path:** before DB insert/update, parse JSON with `storePageSchema` (or an equivalent generated/shared schema). Reject invalid docs at write time; do not persist invalid payloads.
- **Backend validation options:**
  1. **Preferred for migration/import:** Node/TS importer script in frontend repo/worktree uses existing Zod schema directly, then calls backend admin API or writes through a backend endpoint that accepts already-validated payload.
  2. **Backend-native:** add Pydantic model mirroring StorePage schema for API write validation; keep Zod as frontend contract and add parity tests/fixtures generated from `data/store-pages/*.json`.
  3. **Hybrid:** backend stores JSONB and validates required promoted fields + lightweight structural checks; full Zod validation runs in CI/import script. Less safe; avoid for long-term.
- **DB-level safety:** CHECK constraints for enums/status/template/schema_version; trigger or application-level check that promoted columns match payload (`slug`, `template`, `status`, `needsReview`, `seo.*`, `brand.apiSlug/goSlug/name`). Avoid complex JSONB CHECKs initially; enforce in service layer.
- **Publish rule:** `status='published'` requires valid payload, `seo.canonical == /stores/{slug}`, `brand.apiSlug/goSlug` present, and template in allowed set. `needs_review` does not block storage but can block publication depending on rollout policy; for migrated 72 docs, preserve existing `needsReview`.

### Why not put payload in `editorial_contents.structured_data`?

Possible as a short-term hack, but poor fit: it muddies editorial semantics, complicates editorial queries/caches/sitemaps, couples store-page schema evolution to editorial block schema, and makes admin/editor tooling ambiguous. A dedicated table is small and clear, while still reusing the same implementation patterns.

## 2) How the three templates will consume DB content

"Three templates" refers to the JSON-driven custom templates: `luxury`, `guide`, `showcase`. `basic` remains the existing ledger page and is not rendered by `components/store-templates/StoreTemplate.tsx` except as fallback behavior in route logic.

### Loader function shape

Replace filesystem reads in `lib/store-pages/load.ts` with DB/API-backed reads, preserving the same return contract:

```ts
export async function loadStorePage(slug: string): Promise<StorePage | null>
export async function listStorePageSlugs(): Promise<string[]> // or listPublishedStorePages()
```

Recommended implementation:

- Add `api.getStorePageBySlug(slug)` in `lib/api.ts`, e.g. `GET /api/v1/store-pages/by-slug/{slug}` returning the payload or a wrapper `{...promoted fields, payload}`.
- `loadStorePage` should:
  1. reject invalid slug format;
  2. fetch DB-backed record via resilient/cached API;
  3. `storePageSchema.safeParse(record.payload ?? record)`; on failure log and return null;
  4. return null unless published and eligible for current environment (preview can allow draft by explicit flag).
- Add `loadStorePageForPreview(slug, { includeDrafts: true })` for admin/preview use; never use on public route unless gated.

### Caching/revalidation

- **Public store page payload:** cache like editorial/static content. Use Next fetch tags, e.g. `store-page:{slug}` and `store-pages`. Suggested `revalidate: 300` or align with `STATIC_REVALIDATE` in `lib/api.ts`; payload changes are infrequent.
- **Live offer data:** keep `resilient.getStoreDestination` with existing `STATIC_REVALIDATE` behavior. Do not cache live offers inside store_page payload.
- **Metadata thin-page guard:** `customStoreMetadata` currently does live API checks; keep it. Accept that indexability may depend on live offers.
- **Invalidation:** on store-page create/update/publish/archive, invalidate backend cache prefix `durza:store-pages:` and request Next ISR revalidation for `/stores/{slug}`, `/stores`, sitemap store shard, and preview path if needed. Follow `app/routers/api/v1/editorial.py` invalidation pattern.
- **Preview:** `app/store-template-preview/[slug]/page.tsx` should use no-store/fresh fetch (`getStorePageFresh`) or `cache: "no-store"` and remain `force-dynamic`, `noindex`.

### Fallback behaviour

- If DB row missing, invalid, unpublished, or archived: return null; `app/stores/[slug]/page.tsx` falls through to existing custom-page guard/filesystem legacy during migration, then eventually to basic ledger page.
- If payload fails Zod validation in production: log error with slug/id/checksum, return null (fail-soft), alert/metric. In dev/import/CI: fail loud.
- If live destination API fails: `loadStoreLive`/resilient already returns null-ish; template should render editorial content with empty offers/stats fallback where components support it. Preserve current behavior.
- `template === "basic"` in DB should not be rendered by custom template dispatcher; either exclude from store_pages or treat as "no custom template" and let ledger handle it.

### API endpoint shape

Add backend endpoints parallel to editorial, but simpler:

- `GET /api/v1/store-pages/by-slug/{slug}` - public, published only, returns validated payload + promoted metadata. Used by `loadStorePage`.
- `GET /api/v1/store-pages` - public/admin list with `status`, `template`, `needs_review`, `skip`, `limit`.
- `GET /api/v1/store-pages/id/{id}` - editor/admin.
- `POST /api/v1/store-pages` - editor/admin, validates payload, upserts/promotes fields.
- `PATCH /api/v1/store-pages/id/{id}` - editor/admin.
- `POST /api/v1/store-pages/import` or script-only DB upsert - bulk idempotent import from JSON files.
- `DELETE /api/v1/store-pages/id/{id}` - admin only, optional; prefer archive.

Response shape recommendation:

```json
{
  "id": "uuid",
  "slug": "palmonas",
  "template": "luxury",
  "status": "published",
  "needs_review": false,
  "api_slug": "palmonas",
  "go_slug": "palmonas",
  "seo_title": "...",
  "meta_description": "...",
  "canonical_path": "/stores/palmonas",
  "published_at": "...",
  "updated_at": "...",
  "payload": { "...StorePage..." }
}
```

Public route only needs `payload`; promoted fields help admin and debugging. Keep payload as canonical.

### Metadata path

- Public: `storePageMetadata(page)` in `lib/store-pages/metadata.ts` remains the metadata builder. It should receive the same `StorePage` shape loaded from DB.
- `app/stores/[slug]/page.tsx` (when route patch is applied) should `await loadStorePage(slug)` and pass result to `storePageMetadata`.
- Thin-page noindex guard remains in `lib/custom-store-metadata.ts`; it already uses `apiSlug` and live coupon count. No store-page content should bypass this unless intentionally marked substantive.
- Canonical/OG/Twitter come from `page.seo`; keep `customStoreMetadata` applying robots override.

### Preview path

- Keep `app/store-template-preview/[slug]/page.tsx` as hidden preview. Change loader from filesystem to DB fresh read.
- Support draft/in_review preview only behind admin auth or secret/preview token; do not expose unpublished content publicly. Current route is noindex and prod-gated by env var - acceptable for internal preview, but draft access should still require auth if exposed beyond internal network.
- Preview should show validation/template/status/needs_review banner (optional UI improvement) but not required for migration.

## 3) Existing components/tools that must be preserved

These are functional/custom components or routes that must not be removed or broken by template migration. The JSON template system cannot represent their interactive behavior.

| Path | Why preserved | Migration note |
|---|---|---|
| `app/stores/firstcry/club-calculator/` | Interactive calculator tool; substantive standalone value. | Keep route/folder intact. |
| `app/stores/firstcry/baby-gear-finder/` | Interactive finder tool. | Keep route/folder intact. |
| `app/stores/firstcry/diaper-cost-tracker/` | Interactive tracker tool. | Keep route/folder intact. |
| `app/stores/havells/bldc-calculator/` | Interactive calculator tool; substantive tool slug in `lib/custom-store-metadata.ts`. | Keep route/folder intact. |
| `app/stores/firstcry/page.tsx` / `client.tsx` (if present) | Parent custom page currently; only remove after FirstCry JSON/template is validated and tool links preserved. | Do **not** delete whole `app/stores/firstcry` folder; delete only parent page files when migrating. |
| `app/stores/havells/page.tsx` / `client.tsx` (if present) | Parent custom page; same rule. | Keep subtool folder. |
| `components/stores/ProductDealRouter.tsx` | Custom interactive routing used by specific store pages. | Preserve component and any imports/usages until equivalent structured block exists. |
| `components/stores/StackingExample.tsx` | Custom stacking UI used by store pages. | Preserve. |
| Any Asus-specific Product JSON-LD emission in custom page | `_store-templates/README.md` notes Asus Product JSON-LD was not carried over by template route. | Preserve by either keeping custom Asus page until parity or adding structured JSON-LD support in template renderer. Do not lose rich result markup silently. |
| Any Acer promo policy/banner logic if still business-required | README notes Acer fake-urgency banner intentionally dropped; confirm with product/legal. | Preserve only if required by policy; otherwise document deliberate omission. |
| `lib/custom-store-metadata.ts` | Thin-page noindex guard. | Keep; store-page metadata must continue using it. |
| `lib/go.ts`, `lib/affiliate.ts`, CTA resolution in `components/store-templates/util.ts` | Outbound tracking/affiliate correctness. | Preserve exactly. |
| `lib/api.ts#getStoreDestination` and `lib/store-pages/live.ts` | Live operational data boundary. | Preserve. |
| `components/store/StoreBannerAds.tsx`, `components/StorePageClient.tsx` | Basic template/ledger path. | Preserve. |
| `lib/sitemap-entries.ts` static curated URLs for tool pages (`/stores/firstcry/club-calculator`, etc.) | SEO/discoverability. | Keep these entries. |

**Audit before each store migration:** grep for `ProductDealRouter`, `StackingExample`, `Product` JSON-LD, calculator/tool links, and custom client components under `app/stores/{slug}/`.

## 4) Code/data to be removed or replaced

### Replace

| Item | Current | Target | Notes |
|---|---|---|---|
| `lib/store-pages/load.ts` file reads | `fs.readFileSync` from `data/store-pages` | DB/API-backed `loadStorePage` | Keep function name/contract where possible to minimize churn. |
| `lib/store-pages/load.ts#listStorePageSlugs` | `fs.readdirSync` | DB query / API list | Used for migration/previews/sitemaps if needed. |
| `app/stores/[slug]/page.tsx` custom guard flow | filesystem custom page guard via `hasCustomStorePage` | DB store-page lookup first, then fallback | Apply only after approval; patch exists at `_store-templates/route-integration.patch` but is not applied now. |
| `app/store-template-preview/[slug]/page.tsx` loader | filesystem | DB fresh/preview loader | Keep route hidden/noindex. |
| `lib/custom-store-pages.ts` filesystem derivation | derived from `app/stores/*/page.tsx` | DB-backed published store-page slug set or remove after full migration | Keep during pilot/transition for non-migrated custom pages. |
| Sitemap custom-store handling in `lib/sitemap-entries.ts` | `CUSTOM_STORE_SLUGS` filesystem + static custom URLs | DB-backed store-page slugs/templates/status; keep tool URLs static | Avoid duplicate URL ownership; static shard currently contains many custom store URLs. |

### Remove after successful import and validation

| Item | Remove when | Preconditions |
|---|---|---|
| `data/store-pages/*.json` | After DB import verified, parity checked, rollback window passed | Checksums/manifests stored; export command available; pilot stable. |
| 72 custom parent `app/stores/{slug}/page.tsx` and `client.tsx` files | Per-store or batch after preview parity and QA | Do not remove tool subroutes; do not remove pages with unmapped interactive components. |
| `app/stores/{slug}/*.css` and store-specific assets only used by removed custom pages | After confirming no references | Run grep/build test. |
| `_store-templates/route-integration.patch` | After route integrated and tested | Keep in history until merged. |
| `components/store-templates/__tests__` fixture assumptions tied to filesystem only | Update, not necessarily remove | Tests should cover DB loader adapter. |

### Keep

- `lib/store-pages/schema.ts` - contract and validation source of truth (may evolve to shared package/location).
- `components/store-templates/*` - template renderer.
- `lib/store-pages/metadata.ts` and `lib/store-pages/live.ts` - metadata/live boundaries; adapt loader input only.
- `lib/custom-store-metadata.ts` thin-page noindex guard.
- `data/vcommission-campaigns.ts`, affiliate/go/out plumbing.
- Tool subroutes under FirstCry/Havells.

### Sitemap handling

Current `lib/sitemap-entries.ts` has two relevant behaviors:
- `STATIC_PAGES` hardcodes many custom store URLs.
- Store shard includes stores where `CUSTOM_STORE_SLUGS.has(store.slug)` or indexable by offer/description; custom stores get priority 0.8.

Target:
- Add DB-backed source for published store-page slugs/templates. Sitemap store shard should include published store pages even if filesystem custom page is removed.
- Remove hardcoded custom store URLs from `STATIC_PAGES` once the dynamic store shard reliably covers them; keep static entries only for non-store tool routes or truly curated landing pages.
- Ensure `sitemapUrlKey` dedupe prevents double submission during transition.
- Keep `REDIRECTED_STORE_ALIAS_SLUGS` exclusions.
- Use `store_pages.updated_at/published_at` as `lastModified` when available; better than current "no lastmod" for custom pages.

## 5) Rollback plan

### Code rollback

- Keep migration in small commits/PRs. Rollback is `git revert` of route/loader/sitemap changes; do not delete git history.
- Preserve old custom store folders until a store is fully migrated and observed. For pilot, migrate by allowlist only.
- If DB loader fails, feature flag can force filesystem/legacy path.

### Data/import reversibility

- Before import, snapshot `data/store-pages/*.json` checksums and keep the files in git until decommission signoff.
- Import script must be idempotent and support `--dry-run`. Store `import_checksum`, `legacy_source_files`, and optional `imported_at` metadata.
- Create an export script: `store_pages` rows -> `data/store-pages-export/{slug}.json` canonicalized by Zod schema. Run before and after pilot.
- DB rollback: do not drop table immediately after pilot. If rollback needed, disable flag and keep rows; optionally archive imported rows by migration batch tag.

### Feature flag / allowlist

- Add env/config flag: `STORE_PAGES_DB_ENABLED=true|false`.
- Add pilot allowlist: `STORE_PAGES_DB_PILOT_SLUGS=asus,charles-and-keith,palmonas,alpino,guvi,nykaa` (or config table). Loader behavior:
  - if flag off: use legacy filesystem/custom path.
  - if flag on and slug in allowlist: DB first, fallback to filesystem/custom only on explicit fallback flag.
  - if flag on and not in allowlist: legacy behavior until general rollout.
- Preview-only staging: `STORE_TEMPLATE_PREVIEW=1` and DB preview endpoint can render DB payloads in `/store-template-preview/{slug}` without affecting public `/stores/{slug}`.

### Operational rollback triggers

Rollback/pause if any pilot store shows: wrong template, missing CTA tracking params, broken /go or /out links, missing FAQ JSON-LD, unintended `noindex`, missing live offers due to bad `apiSlug`, or 5xx/validation-failure spikes.

## 6) Six-store pilot as a separate approval step

Run as a separate, explicitly approved release after schema/import code lands but before mass migration.

### Pilot stores (concrete)

1. **Asus** (`asus`) - `guide`, complex deal cards/promo window/vCommission+Admitad-out mix, Product JSON-LD risk noted in README.
2. **Charles & Keith** (`charles-and-keith`) - `luxury`, image-led editorial and the second luxury template case; exercises the `apiSlug` alias (`charles-keith`).
3. **Palmonas** (`palmonas`) - `luxury`, image-led editorial, many `/go` CTAs, mobile CTA.
4. **Alpino** (`alpino`) - `showcase`/commerce-first representative, CTA and live offers under hero.
5. **Guvi** (`guvi`) - `showcase`/guide-adjacent representative from README visual checks.
6. **Nykaa** (`nykaa`) - large mainstream store, visual-checked in README, good sitemap/metadata sanity case.

Rationale: covers all three custom templates, includes previously visually checked stores, includes complex link mechanisms and promo/date logic.

### Pilot implementation shape

- Import only these 6 rows into `store_pages` as `published` (or `draft` then publish) with `needs_review` preserved from JSON.
- Enable `STORE_PAGES_DB_PILOT_SLUGS` for staging first, then production.
- Keep filesystem JSON and custom page folders for these 6 stores until pilot signoff.
- Do not apply mass route/filesystem deletion. Optionally apply route patch only behind pilot flag.

### Success criteria (all required)

- **Schema/validation:** all 6 payloads pass Zod validation and DB promoted-field consistency checks; no validation errors in logs.
- **Render parity:** preview and public pages render correct template (`luxury/guide/showcase`) with no missing hero, highlights, blocks, FAQs, links, mobile CTA, or disclosure.
- **Live data boundary:** offers/stats/logo/forced Admitad link come from `getStoreDestination`; no hardcoded live offer claims from payload.
- **CTA correctness:** sampled CTAs preserve exact mechanism and params - `/go/{slug}?src=...`, vCommission deep links, Admitad `/out?program=...&ulp=...&src=...`, direct links. `rel="sponsored nofollow noopener noreferrer"` or existing `GO_REL` behavior preserved.
- **Metadata/SEO:** title/description/canonical/OG/Twitter match expected values; FAQ JSON-LD present when FAQs exist; breadcrumbs present; thin-page noindex guard still works.
- **Promo/date behavior:** guide promo windows show live/upcoming/ended by real dates; no stale fake-urgency.
- **Sitemap/ownership:** each pilot URL appears once in sitemap; no redirecting/duplicate ownership; lastmod updated from DB row when enabled.
- **Observability:** no 5xx increase for pilot slugs; loader validation failures and API fallbacks are logged/metriced.
- **Rollback drill:** toggling pilot flag off restores legacy rendering within one deploy/config change, without data loss.

### Post-pilot approval gate

Only after pilot success: approve batch migration of remaining 66 stores, then remove migrated custom `page.tsx/client.tsx` files in batches, then remove JSON files after export/checksum/archive window, then simplify custom-store-pages filesystem derivation.
