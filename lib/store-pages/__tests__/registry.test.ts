import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { STORE_PAGE_SLUGS, hasStorePageDoc } from "../registry";

describe("store page registry", () => {
  it("recognises every migrated store slug", () => {
    expect(STORE_PAGE_SLUGS.size).toBe(72);
    expect(hasStorePageDoc("asus")).toBe(true);
    expect(hasStorePageDoc("palmonas")).toBe(true);
    expect(hasStorePageDoc("not-a-store-page")).toBe(false);
  });

  it("keeps the borderline classification reference complete", () => {
    // build.js defines 12 borderline stores; the CSV must expose all 12.
    const csv = fs.readFileSync(
      "_store-templates/_reference/classification.csv",
      "utf8",
    );
    for (const slug of [
      "lavie-world", "the-bear-house", "levis", "blissclub", "hacoo", "dot-and-key",
      "mymuse", "croma", "reliance-digital", "hokmakeup", "wearyourwords", "igp",
    ]) {
      const row = csv.split("\n").find((line) => line.startsWith(`${slug},`));
      expect(row, slug).toBeTruthy();
      const columns = row!.split(",");
      expect(columns[5], `${slug} could_also_be`).not.toBe("");
      expect(columns[6], `${slug} why_borderline`).not.toBe("");
    }
  });
});
