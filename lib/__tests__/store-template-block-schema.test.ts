import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { storePageToEditorialInput } from "@/lib/store-pages/adapter";
import { storePageSchema } from "@/lib/store-pages/schema";
import { contentBlockSchema, contentPageSchema, storeTemplateBlockSchema } from "@/lib/content/schema";

const page = storePageSchema.parse(
  JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "store-pages", "asus.json"), "utf8")),
);
const block = storePageToEditorialInput(page)!.content_blocks[0];

describe("storeTemplate content block", () => {
  it("accepts the exact block emitted by the adapter", () => {
    const parsed = storeTemplateBlockSchema.safeParse(block);
    expect(parsed.success).toBe(true);
    expect(parsed.success && parsed.data.template).toBe("guide");
    expect(parsed.success && parsed.data).not.toHaveProperty("title");
    expect(parsed.success && parsed.data.hero).not.toHaveProperty("title");
  });

  it("is recognised by the content block union but rejected inside an article", () => {
    expect(contentBlockSchema.safeParse(block).success).toBe(true);
    expect(
      contentPageSchema.safeParse({
        kind: "guide",
        slug: "not-a-store-page",
        title: "Guide",
        description: "Guide",
        status: "published",
        content_blocks: [block],
      }).success,
    ).toBe(false);
  });

  it("rejects a wrong schema version, template or CTA mechanism", () => {
    expect(storeTemplateBlockSchema.safeParse({ ...block, schemaVersion: 2 }).success).toBe(false);
    expect(storeTemplateBlockSchema.safeParse({ ...block, template: "poster" }).success).toBe(false);
    expect(
      storeTemplateBlockSchema.safeParse({
        ...block,
        hero: { ...(block.hero as object), cta: { label: "Go", href: "/go/asus", via: "teleport" } },
      }).success,
    ).toBe(false);
  });

  it("strips operational keys instead of carrying them into editorial content", () => {
    const parsed = storeTemplateBlockSchema.parse({
      ...block,
      coupons: [{ code: "SECRET" }],
      stats: { clicks_count: 10 },
    });
    expect(parsed).not.toHaveProperty("coupons");
    expect(parsed).not.toHaveProperty("stats");
  });
});
