/**
 * Pilot flags for runtime store pages backed by editorial_contents.
 *
 * Both conditions must hold before any editorial API call is made. With the
 * flag off — or for a slug outside the allowlist — every caller takes the exact
 * same filesystem/ledger path as before and no request is issued.
 */

export const EDITORIAL_STORE_PAGES_ENABLED =
  process.env.EDITORIAL_STORE_PAGES_ENABLED === "true";

export const EDITORIAL_STORE_PAGE_SLUGS: ReadonlySet<string> = new Set(
  (process.env.EDITORIAL_STORE_PAGE_SLUGS ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter((value) => /^[a-z0-9][a-z0-9-]*$/.test(value)),
);

/** True only for a deliberately enabled pilot slug. */
export function useEditorialStorePage(slug: string): boolean {
  return EDITORIAL_STORE_PAGES_ENABLED && EDITORIAL_STORE_PAGE_SLUGS.has(slug);
}
