import type { CollectionExperienceData } from "@/lib/collection-experience";
import { validateCollection } from "@/lib/collection-integrity";
import { DISCLOSURE } from "@/lib/share-text";

/**
 * Eligibility for generated share assets. Text only, no figures, no urgency.
 */
export function assetEligibility(entry: CollectionExperienceData | undefined): string[] {
  if (!entry) return ["Collection not found"];
  return validateCollection(entry);
}

export function shareImageText(entry: CollectionExperienceData): string {
  const lines = [
    entry.title,
    "",
    ...entry.allProducts.slice(0, 5).map((product) => `- ${product.name}`),
    "",
    DISCLOSURE,
  ];
  return lines.join("\n");
}
