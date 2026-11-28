import fs from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getEditorialFresh: vi.fn(),
  getEditorial: vi.fn(),
}));
vi.mock("@/lib/api", () => ({ api: mocks }));

import { loadEditorialStorePage } from "../editorial";
import { storePageToEditorialInput } from "../adapter";
import { storePageSchema, type StorePage } from "../schema";
import type { EditorialContent } from "@/lib/types";

const page: StorePage = storePageSchema.parse(
  JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "store-pages", "asus.json"), "utf8")),
);
const input = storePageToEditorialInput(page)!;

function row(status: EditorialContent["status"] = "published"): EditorialContent {
  return {
    id: "row-1",
    content_type: "store_page",
    status,
    title: input.title,
    slug: input.slug,
    summary: input.summary,
    content_blocks: input.content_blocks,
    structured_data: input.structured_data,
    hero_image_url: null,
    author_name: null,
    market: "IN",
    seo_title: input.seo_title,
    meta_description: input.meta_description,
    canonical_url: input.canonical_url,
    is_indexable: true,
    is_featured: false,
    published_at: null,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    relations: [],
    entity_links: [],
    faqs: input.faqs,
    adsense_eligible: false,
    needs_review: input.needs_review,
  };
}

beforeEach(() => {
  mocks.getEditorialFresh.mockReset();
  mocks.getEditorial.mockReset();
  mocks.getEditorialFresh.mockResolvedValue(row());
  mocks.getEditorial.mockResolvedValue(row());
});

describe("editorial store page loader", () => {
  it("uses the fresh editorial read by default and returns a validated page", async () => {
    expect(await loadEditorialStorePage("asus")).toEqual(page);
    expect(mocks.getEditorialFresh).toHaveBeenCalledWith("store_page", "store-asus");
    expect(mocks.getEditorial).not.toHaveBeenCalled();
  });

  it("supports an explicitly cached read", async () => {
    await loadEditorialStorePage("asus", { fresh: false });
    expect(mocks.getEditorial).toHaveBeenCalledWith("store_page", "store-asus");
    expect(mocks.getEditorialFresh).not.toHaveBeenCalled();
  });

  it("hides unpublished rows from the public route but allows preview drafts", async () => {
    mocks.getEditorialFresh.mockResolvedValue(row("draft"));
    expect(await loadEditorialStorePage("asus")).toBeNull();
    expect(await loadEditorialStorePage("asus", { fresh: true, includeUnpublished: true })).toEqual({
      ...page,
      status: "draft",
    });
  });

  it("treats needs_review: true as unpublished unless explicitly previewing", async () => {
    const unreviewed = { ...row(), needs_review: true };
    mocks.getEditorialFresh.mockResolvedValue(unreviewed);

    expect(await loadEditorialStorePage("asus")).toBeNull();
    expect(
      await loadEditorialStorePage("asus", { fresh: true, includeUnpublished: true }),
    ).toEqual({ ...page, needsReview: true });
  });

  it("returns null when the API fails or the row is missing", async () => {
    mocks.getEditorialFresh.mockRejectedValueOnce(new Error("down"));
    expect(await loadEditorialStorePage("asus")).toBeNull();
    mocks.getEditorialFresh.mockResolvedValueOnce(null);
    expect(await loadEditorialStorePage("asus")).toBeNull();
  });

  it("never builds an editorial slug from an invalid URL slug", async () => {
    expect(await loadEditorialStorePage("../etc/passwd")).toBeNull();
    expect(mocks.getEditorialFresh).not.toHaveBeenCalled();
  });
});
