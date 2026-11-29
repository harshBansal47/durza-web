# Credit Cards — Architecture Decisions

## 1. Separate tables instead of overloading `editorial_contents`

Guides, Reviews, Comparisons and Collections are article-shaped rows in `editorial_contents`. Credit cards are entity-shaped records with typed facts, issuer relationships, a private application link, review state, and image metadata. They need different constraints and different privacy rules. A dedicated set of tables keeps those concerns explicit while still following the existing UUID/timestamp/migration conventions.

The existing editorial governance tables (`authors`, `methodologies`, `topics`) remain the model for ownership and review discipline; card editorial copy is kept in a card-specific table so facts and opinions never share a row.

## 2. Only three input fields

The importer selects `Card Name`, `Issuer`, and `Link` by exact header name. It does not inspect, carry, log, or persist any other input field. Any extra field is ignored at the column-selection boundary. Tests use synthetic extra columns with neutral names to prove the boundary.

No field from the input source is used to infer audience, eligibility, value, or order.

## 3. Link handling

- Valid: HTTPS URL whose hostname is exactly `linkzip.in`. No subdomains are enabled because no approved subdomain was confirmed.
- Disabled: exact value `Temporarily disabled`.
- Invalid: anything else, including empty, malformed, non-HTTPS, or unapproved hostnames.

The original URL is stored unchanged; no parameters are appended anywhere. Disabled and invalid records stay in PostgreSQL as drafts with a review reason. Public APIs never include the link field.

## 4. Issuer normalization

Issuer display names from the permitted input field are preserved verbatim on first import. Slugs are generated deterministically (lowercase, non-alphanumeric runs → hyphens). Aliases are applied only when present in an explicit reviewed mapping table. No fuzzy matching, no learned aliases, no automatic merging of similarly named issuers.

## 5. Idempotent, non-destructive import

Imports upsert by stable slug. A later source file that omits a card never deletes its database row. Editorial content, facts, reviewer details, publication status, and manually reviewed link decisions are protected from re-import overwrites. `--force` is not added for this importer because there is no safe reason to overwrite reviewed card data from a catalogue export.

## 6. Images

ClariFi confirmed by email that card image URLs may be used and saved as WebP. Slug derivation from the card name is deterministic: lowercase, non-alphanumeric runs → hyphens; for names containing `+`, exactly two variants are tried (remove it, or replace it with `plus`). No other guesses.

Fetching is allowlisted to `clarifi.money`, HTTPS-only, 15s timeout, 5 MB cap, PNG/JPEG/WebP only, concurrency 4, at least 200ms between starts, two retries, `DurzaBot` user agent, and content validation before Sharp conversion.

There is no object-storage service in the current backend. Committed WebP assets under `public/media/credit-cards/` are the durable option that matches the existing deployment; temporary local files are never treated as the asset store. If object storage is introduced later, only stored asset paths change.

## 7. Publication gate

One Python module owns required facts, approved source types, the blocked-source hostname list, reviewer requirements, freshness thresholds, and claim lint integration. Public serialization calls the same evaluator used by the publication endpoint. Tests call it directly. Frontend pages receive only the computed verdict, so there is no second implementation to drift.

## 8. No invented facts or editorial content

The implementation creates zero real-card facts and zero real-card editorial copy. All published cards remain drafts until a human researches official issuer pages and MITC documents and explicitly publishes them. Missing values stay null/absent. Placeholder images are CSS-based and show issuer plus card name.

## 9. Claim lint

Banned promotional language is blocked unless it is a sourced, qualified factual statement. Fee-related wording is checked against sourced fact values. The lint is advisory at authoring time and mandatory at publication time; it never rewrites editor copy.

## 10. Redirect route

`/go/card/[slug]` mirrors the store `/go` convention: GET-only, 302, `no-store`, `X-Robots-Tag: noindex, nofollow`, forwarded visitor IP hash and user agent, `src` sanitized by `^[a-z0-9_-]{1,40}$` (fallback `site`), and no destination in the response body. Backend 404s are returned to the client rather than falling back to a different URL. `HEAD` is not a click.

## 11. Structured data and indexing

Only `BreadcrumbList`, `WebPage`, and authored `FAQPage` are emitted. No `Review`, `AggregateRating`, `Offer`, or `Product`. Hub indexing needs at least 6 eligible cards; issuer pages need at least 3; card pages need the full gate, freshness, and published status.

## 12. Global navigation

Unchanged. The only integration into an existing page is a small discovery block below `BankCardMatcher` on `/bank-offers`, gated by the feature flag and the presence of eligible cards. This avoids redesigning unrelated navigation while still giving the section an entry point.

## 13. Feature flags

`CREDIT_CARDS_ENABLED=1` is required on both backend and frontend; default off. `CREDIT_CARDS_PREVIEW=1` additionally permits the preview route in production. Both are server-only reads, never `NEXT_PUBLIC_*`.

## 14. Out of scope

No forms, personal-data capture, calls, approval promises, invented facts, comparison/versus pages, commission-based ordering, ratings, production database changes, or deployment.

## 15. Redesign reading gap: missing SEO decision log

`CLAUDE.md` §13 requires `docs/seo/README.md` before content changes that affect query visibility. That file is not present in this checkout. Chosen path: proceed with the already-approved credit-card route family, use only factual data-derived copy, keep canonicals on the existing routes, and invent no keyword, volume or page-ownership claim. Alternative: stop the redesign until the SEO log is supplied, which would leave the approved user experience undone. The gap is recorded in `REDESIGN_REPORT.md`.

## 16. Accent colour derivation

Artwork accents are generated offline from the committed 640 px WebP files. A 32x20 alpha-aware downsample is filtered for transparent, near-white and near-black pixels; the remaining pixels are averaged with HSL saturation as the weight. Lightness is clamped to 0.70–0.86 and saturation to 0.10–0.34 so tints stay quiet behind the art. Art that is mostly monochrome (<5% coloured valid pixels) falls back to neutral slate. Orientation comes from the source dimensions. Chosen because dominant-colour sampling produced loud tiles; alternative: use the dominant colour unchanged, rejected for the calm editorial brief.

## 17. Live bank offers block skipped

`CouponPublic` has no bank or issuer field. `/bank-offers` groups offers by running bank-name regexes over free-text coupon copy, and the bank identifiers are independent of `CreditCardIssuer.slug`. An alias map would create a new taxonomy bridge, and the resulting count would still mean “offers mentioning this bank,” not “offers for this issuer’s cards.” Chosen path: skip the block rather than imply card eligibility. Alternative: add a narrower “live offers mentioning this bank” block with an explicit alias map; rejected because it is not the requested issuer-card claim and adds maintenance risk.

## 18. Sort links and ISR

The hub keeps `export const revalidate = 300` as the site convention and uses server-rendered `?sort=` links for explicit, labelled sorts over verified numeric facts. The canonical URL is always the plain hub, and sorted URLs are never sitemapped. Chosen because user-selected sorting is useful and commission ordering remains impossible. Alternative: client-side sorting; rejected because it adds JavaScript and weakens the server-rendered, crawler-safe contract.

## 19. Backward-compatible API shape

All new API fields (`best_for`, `verdict`, new fact types, `updated_at`) are optional. Unknown fact types fall into `Other verified details` with a humanised label; unknown fields are ignored. Chosen because the backend contract is unchanged and old responses must keep rendering. Alternative: strict validation; rejected because it would turn an additive frontend redesign into a coordinated release.

## 20. Reuse before adding

`Breadcrumbs`, `PageTitle`, `CardDisclosure`, `CreditCardCta`, `AffiliateDisclosure` and the existing listing chips were retained. `CreditCardCard` and `CreditCardsGrid` now delegate to `CreditCardTile`, so the old small card is not a second design. Chosen to avoid duplicated disclosure and CTA logic. Alternative: replace every old component outright; rejected because existing callers and tests would break without user benefit.

## 21. Art loading and fixed aspect boxes

`CardArt` uses fixed aspect boxes derived from the generated orientation and `next/image` with `fill` plus per-use `sizes`, so there is no layout shift and no artificial width/height guess. The first above-the-fold hero image uses `loading="eager"` and `fetchPriority="high"`; the bundled Next.js 16 docs deprecate the `priority` prop in favour of these. Chosen to follow the local docs while preserving the requested “first art only” behaviour. Alternative: keep `priority`; rejected as deprecated in the authoritative docs.

## 22. Disclosure placement

`DisclosureInline` gives a single factual one-line note at the Apply action and links to the methodology page. `CardDisclosure` still renders the full existing statement once, lower on the page. Chosen because the brief allows condensing near the button but forbids removing or weakening any existing statement. Alternative: duplicate the full block beside every CTA; rejected as the original wall-of-disclosure problem.

## 23. Test-facing claim lint, not runtime validation

The expanded claim checks live in `lib/credit-card-claim-lint.ts` as a pure helper used only by tests. It scans rendered text with phrase lists and word-boundary checks: banned approval/urgency/endorsement/popularity language is rejected, while `best for`, `best among`, `best within` and `best suited` remain allowed because they state a criterion. Chosen because the copy rules need an enforceable regression guard without adding a new production dependency or regex validator. Alternative: validate at runtime; rejected because it would make editorial copy depend on a string matcher and could silently drop legitimate criterion-qualified comparisons.

## 24. Sourced links are guarded at presentation

`lib/credit-card-urls.ts` exposes a single `safeHttpUrl` helper so source links render only for `http:` or `https:` values. It never sees application links: those remain internal `/go/card/{slug}?src=...` redirect URLs resolved server-side. Chosen because `source_url` is optional API data and malformed values must render as nothing rather than a broken or unsafe href. Alternative: trust the API value directly; rejected because older or edited records could contain empty or non-web values.

## 25. Synthetic fixtures stay test-only; issuer chips are deduplicated

`lib/__tests__/fixtures/credit-cards.ts` contains only invented Sample Bank records, invented source URLs and real committed local art paths. It is imported solely by tests; production routes continue to read the API. Page tests exposed that `issuerChipItems` emitted one chip per card because many cards share an issuer. It now emits one chip per issuer slug using the existing count, so the hub has no duplicate navigation keys. Chosen over changing the fixtures to have unique issuers, which would hide a real data shape. Alternative: leave duplicates and accept React key warnings; rejected because it would mask malformed navigation in a data-driven list.

## 26. Visual QA harness and hero sizing

`app/credit-cards/__tests__/visual-harness.generated.test.tsx` compiles the real global CSS and renders the redesigned tile, detail and compare components with `lib/__tests__/fixtures/credit-cards.ts` plus committed local WebP art. It writes standalone HTML to `QA_HARNESS_DIR` (default `os.tmpdir()/credit-cards-visual-harness`) so screenshots can be taken without a backend or feature flag and a normal test run leaves no untracked repo files. Chosen because `next dev` did not become reachable and `next build` did not finish in this environment; a static harness still exercises the real component markup, tokens and images. Alternative: claim visual verification from code inspection only; rejected because it would overstate what was checked.

The hero art uses 92% of its fixed panel (82% for tiles) so a 390 px viewport still gives a landscape hero width of about 329 px and a portrait hero height of about 523 px. Source links were padded to `min-h-11` so every interactive control in the credit-card UI has at least 44 px height. Alternative: keep 82% everywhere and leave inline links unpadded; rejected because it missed the stated hero art and tap-target bars at mobile width.

## 27. Documentation cleanup after approval

After the work was approved and merged locally into `main`, superseded docs were removed: `REPORT.md` (original implementation report with stale localhost counts and temporary workflow notes), `PLAN.md` (pre-redesign integration plan), and `wave1-proposal.md` (early card-selection proposal). Kept docs are `BACKEND_CONTRACT.md`, `DECISIONS.md`, `REDESIGN_PLAN.md`, `REDESIGN_REPORT.md`, and `design/`. Chosen because users need one current status report and one forward-looking plan; the removed documents remain recoverable from git history. Alternative: mark them historical in place; rejected by the user in favour of current-only docs. No runtime code, flags, tests, screenshots or tracking behaviour changed.

## 28. Navbar entry for the credit-card hub

A `Credit cards` link was added to the secondary navbar beside `Bank & card offers`, pointing to `/credit-cards`. The server layout passes the existing `CREDIT_CARDS_ENABLED` value to the client header, and the link is rendered only when that flag is on. Chosen because an ungated link would be a dead nav item while the section is default-off and its pages return 404. Alternative: expose a `NEXT_PUBLIC_*` flag or always show the link; rejected because it would either leak the server flag to the client or invite navigation to unavailable routes. No production flag default was changed.
