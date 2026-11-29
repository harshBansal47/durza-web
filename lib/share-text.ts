import type { CollectionExperienceData } from "@/lib/collection-experience";

/** Share text assembled only from DB-backed collection fields. */
export const DISCLOSURE = "Durza may earn a commission on tracked links at no extra cost to you.";

export function shareUrl(entry: CollectionExperienceData, origin = "https://durza.in"): string {
  const url = new URL(entry.canonical || `/collections/${entry.slug}`, origin);
  url.searchParams.set("utm_source", "share");
  return url.toString();
}

export function buildShareText(
  entry: CollectionExperienceData,
  origin?: string,
): string {
  const lines = [entry.title, "", entry.description, ""];
  for (const product of entry.allProducts.slice(0, 5)) {
    lines.push(`- ${product.name}: ${product.description}`);
  }
  lines.push("", DISCLOSURE, "", shareUrl(entry, origin));
  return lines.join("\n").trim();
}
