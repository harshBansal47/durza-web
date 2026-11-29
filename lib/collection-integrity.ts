import type { CollectionExperienceData } from "@/lib/collection-experience";

/**
 * Publish rules for DB-backed collections. Mirrors the backend
 * `collection_service.validate_collection_blocks` rules against the normalised
 * renderer DTO, so admin tooling and the public route agree.
 */
export function validateCollection(entry: CollectionExperienceData): string[] {
  const errors: string[] = [];
  if (entry.allProducts.length < 3) errors.push(`${entry.slug}: needs at least 3 items`);
  entry.allProducts.forEach((product, index) => {
    const label = `${entry.slug} item ${index + 1}`;
    if (!product.description?.trim()) errors.push(`${label}: 'why' must be written by an editor`);
    if (!("skipIf" in product)) errors.push(`${label}: 'skipIf' field is required (may be empty)`);
    if (!product.amazonUrl) errors.push(`${label}: must reference a product or link`);
  });
  return errors;
}

export function validateCollections(entries: readonly CollectionExperienceData[]): string[] {
  return entries.flatMap(validateCollection);
}
