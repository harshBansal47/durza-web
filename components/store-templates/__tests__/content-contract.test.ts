import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { storePageSchema, type StorePage } from "@/lib/store-pages/schema";

const DIR = path.join(process.cwd(), "data", "store-pages");
const FILES = fs.readdirSync(DIR).filter((f) => f.endsWith(".json")).sort();
const DOCS = FILES.map((file) => ({
  file,
  page: storePageSchema.parse(JSON.parse(fs.readFileSync(path.join(DIR, file), "utf8"))),
}));

function collect(node: unknown, key: string, found: string[]): void {
  if (Array.isArray(node)) {
    for (const item of node) collect(item, key, found);
    return;
  }
  if (!node || typeof node !== "object") return;
  for (const [k, value] of Object.entries(node as Record<string, unknown>)) {
    if (k === key && typeof value === "string") found.push(value);
    collect(value, key, found);
  }
}

describe("store page content contract", () => {
  it("has the expected published document set", () => {
    expect(FILES).toHaveLength(72);
    expect(DOCS.filter(({ page }) => page.status === "published")).toHaveLength(72);
    expect(DOCS.filter(({ page }) => page.template === "luxury")).toHaveLength(10);
    expect(DOCS.filter(({ page }) => page.template === "guide")).toHaveLength(21);
    expect(DOCS.filter(({ page }) => page.template === "showcase")).toHaveLength(41);
    expect(DOCS.filter(({ page }) => page.needsReview)).toHaveLength(24);
  });

  it("keeps every canonical URL on its own /stores/{slug} path", () => {
    for (const { file, page } of DOCS) {
      expect(page.seo.canonical, file).toBe(`/stores/${page.slug}`);
    }
  });

  it("contains no unevaluated JavaScript expressions in href fields", () => {
    const broken = /(?:\$\{|\blink\(|\bstoreGoHref\(|\boutHref\(|\?\?|\.(?:url|href)\b)/;
    for (const { file, page } of DOCS) {
      const hrefs: string[] = [];
      collect(page, "href", hrefs);
      expect(hrefs.filter((href) => broken.test(href)), file).toEqual([]);
    }
  });

  it("builds tracked links at render time instead of freezing campaign IDs in JSON", () => {
    const ctas: Record<string, unknown>[] = [];
    const visit = (node: unknown): void => {
      if (Array.isArray(node)) return node.forEach(visit);
      if (!node || typeof node !== "object") return;
      const obj = node as Record<string, unknown>;
      if (obj.liveOffer === true) ctas.push(obj);
      Object.values(obj).forEach(visit);
    };
    for (const { file, page } of DOCS) {
      ctas.length = 0;
      visit(page);
      for (const cta of ctas) {
        expect(cta.brand, `${file}: liveOffer CTA needs a brand`).toBeTruthy();
      }
      const hrefs: string[] = [];
      collect(page, "href", hrefs);
      expect(
        hrefs.filter((href) => href.startsWith("https://track.vcommission.com/")),
        file,
      ).toEqual([]);
    }
  });

  it("only references local images that exist", () => {
    for (const { file, page } of DOCS) {
      const srcs: string[] = [];
      collect(page, "src", srcs);
      for (const src of srcs.filter((value) => value.startsWith("/"))) {
        const candidate = path.join(process.cwd(), "public", src.replace(/^\//, ""));
        expect(fs.existsSync(candidate), `${file}: ${src}`).toBe(true);
      }
    }
  });

  it("preserves FirstCry's three standalone tool links", () => {
    const firstcry: StorePage = DOCS.find(({ page }) => page.slug === "firstcry")!.page;
    const hrefs: string[] = [];
    collect(firstcry, "href", hrefs);
    expect(hrefs).toContain("/stores/firstcry/club-calculator");
    expect(hrefs).toContain("/stores/firstcry/baby-gear-finder");
    expect(hrefs).toContain("/stores/firstcry/diaper-cost-tracker");
  });
});
