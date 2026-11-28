import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { storePageSchema, type StorePage } from "@/lib/store-pages/schema";

const mocks = vi.hoisted(() => ({
  loadEditorialStorePage: vi.fn(),
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
}));

vi.mock("@/lib/store-pages/editorial", () => ({
  loadEditorialStorePage: (...args: unknown[]) => mocks.loadEditorialStorePage(...args),
}));
vi.mock("@/components/store-templates/StoreTemplatePage", () => ({
  default: ({ page }: { page: StorePage }) => <div data-testid="preview-store">{page.slug}</div>,
}));
vi.mock("next/navigation", () => ({ notFound: mocks.notFound }));

import { render, screen } from "@testing-library/react";
import Preview, { dynamic, metadata } from "../[slug]/page";

const page: StorePage = storePageSchema.parse(
  JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "store-pages", "asus.json"), "utf8")),
);
const params = Promise.resolve({ slug: "asus" });

beforeEach(() => {
  vi.clearAllMocks();
  mocks.loadEditorialStorePage.mockResolvedValue(page);
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("store template preview", () => {
  it("stays noindex, nofollow and force-dynamic", () => {
    expect(metadata.robots).toEqual({ index: false, follow: false });
    expect(dynamic).toBe("force-dynamic");
  });

  it("loads a fresh editorial draft regardless of the public pilot flag", async () => {
    mocks.loadEditorialStorePage.mockResolvedValue({ ...page, status: "draft" });

    render(await Preview({ params }));

    expect(mocks.loadEditorialStorePage).toHaveBeenCalledWith("asus", {
      fresh: true,
      includeUnpublished: true,
    });
    expect(screen.getByTestId("preview-store")).toHaveTextContent("asus");
  });

  it("404s when no editorial row exists — JSON files are never a runtime fallback", async () => {
    mocks.loadEditorialStorePage.mockResolvedValue(null);

    await expect(Preview({ params })).rejects.toThrow("NEXT_NOT_FOUND");
    expect(mocks.notFound).toHaveBeenCalled();
  });

  it("keeps the production gate", async () => {
    vi.stubEnv("NODE_ENV", "production");
    await expect(Preview({ params })).rejects.toThrow("NEXT_NOT_FOUND");
    expect(mocks.notFound).toHaveBeenCalled();
    expect(mocks.loadEditorialStorePage).not.toHaveBeenCalled();

    vi.stubEnv("STORE_TEMPLATE_PREVIEW", "1");
    render(await Preview({ params }));
    expect(screen.getByTestId("preview-store")).toBeInTheDocument();
  });
});
