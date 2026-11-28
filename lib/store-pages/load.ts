import fs from "node:fs";
import path from "node:path";
import { storePageSchema, type StorePage } from "./schema";

/**
 * Loads a store page document by URL slug.
 *
 * Today: JSON files in /data/store-pages (one per store). Tomorrow: swap the body of
 * `readRaw` for a database / API call — the schema is the contract, nothing else changes.
 */
const DIR = path.join(process.cwd(), "data", "store-pages");

function readRaw(slug: string): unknown | null {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(slug)) return null; // never build a path from arbitrary input
  try {
    return JSON.parse(fs.readFileSync(path.join(DIR, `${slug}.json`), "utf8"));
  } catch {
    return null;
  }
}

export function loadStorePage(slug: string): StorePage | null {
  const raw = readRaw(slug);
  if (!raw) return null;
  const parsed = storePageSchema.safeParse(raw);
  if (!parsed.success) {
    console.error(`[store-pages] ${slug}.json failed validation`, parsed.error.issues.slice(0, 3));
    return null; // fall back to the basic template rather than rendering a broken page
  }
  return parsed.data.status === "published" ? parsed.data : null;
}

export function listStorePageSlugs(): string[] {
  try {
    return fs.readdirSync(DIR).filter((f) => f.endsWith(".json")).map((f) => f.replace(/\.json$/, ""));
  } catch {
    return [];
  }
}
