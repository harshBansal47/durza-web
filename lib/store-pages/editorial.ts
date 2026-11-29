import { cache } from "react";
import { api } from "@/lib/api";
import { editorialRecordToStorePage } from "./adapter";
import type { StorePage } from "./schema";

/**
 * Runtime read for a store page stored as an editorial_contents row.
 *
 * The public route calls this for every store slug; a missing/unpublished row
 * simply falls back to the live-ledger page. A caller can also fetch a draft
 * explicitly (preview route). Reads are fresh by default; react cache dedupes
 * the call between generateMetadata and the page component in one request.
 */

export interface LoadEditorialStorePageOptions {
  /** Default true. `false` uses the tagged, short-lived API fetch. */
  fresh?: boolean;
  /** Default false: only published rows become pages. */
  includeUnpublished?: boolean;
}

const STORE_SLUG = /^[a-z0-9][a-z0-9-]*$/;

/**
 * One stable default object: React cache hashes arguments by identity, so a
 * fresh `{}` on every call would make generateMetadata and the page component
 * look like different calls and issue the API request twice.
 */
const DEFAULT_OPTIONS: LoadEditorialStorePageOptions = {};

export const loadEditorialStorePage = cache(async function loadEditorialStorePage(
  slug: string,
  options: LoadEditorialStorePageOptions = DEFAULT_OPTIONS,
): Promise<StorePage | null> {
  // Never build an editorial slug from arbitrary path input.
  if (!STORE_SLUG.test(slug)) return null;
  const editorialSlug = `store-${slug}`;
  const record = await (options.fresh === false ? api.getEditorial : api.getEditorialFresh)(
    "store_page",
    editorialSlug,
  ).catch(() => null);
  if (!record) return null;
  // A row still awaiting review is a draft even when its status says published.
  const unreviewed = record.status !== "published" || record.needs_review === true;
  if (!options.includeUnpublished && unreviewed) return null;
  return editorialRecordToStorePage(record);
});
