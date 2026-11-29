import { describe, expect, it } from "vitest";
import { collectionFixture, collectionProduct } from "@/lib/__tests__/fixtures/collection-experience";
import { validateCollection, validateCollections } from "@/lib/collection-integrity";

describe("DB-backed collection publish rules", () => {
  it("an editorial collection with editor-written reasons passes", () => {
    expect(validateCollections([collectionFixture()])).toEqual([]);
  });

  it("rejects missing why, missing skipIf field and too few items", () => {
    const draft = collectionFixture({
      slug: "draft-test-only",
      allProducts: [
        collectionProduct("B0ONE", { description: "" }),
        collectionProduct("B0TWO"),
      ],
    });
    delete (draft.allProducts[1] as Partial<typeof draft.allProducts[1]>).skipIf;
    const errors = validateCollection(draft);
    expect(errors.some((error) => error.includes("why"))).toBe(true);
    expect(errors.some((error) => error.includes("skipIf"))).toBe(true);
    expect(errors.some((error) => error.includes("at least 3"))).toBe(true);
  });
});
