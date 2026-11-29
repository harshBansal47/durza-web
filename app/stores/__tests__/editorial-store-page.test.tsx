import { beforeEach, describe, expect, it, vi } from "vitest";
import { guidePage as page, miltonPage as aliasPage } from "@/lib/store-pages/__tests__/fixtures";

const mocks = vi.hoisted(() => ({
  loadEditorialStorePage: vi.fn(),
  storePageMetadata: vi.fn(),
  getStoreDestination: vi.fn(),
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
}));

vi.mock("@/lib/store-pages/editorial", () => ({
  loadEditorialStorePage: (...args: unknown[]) => mocks.loadEditorialStorePage(...args),
}));
vi.mock("@/lib/store-pages/metadata", () => ({
  storePageMetadata: (...args: unknown[]) => mocks.storePageMetadata(...args),
}));
vi.mock("@/components/store-templates/StoreTemplatePage", () => ({
  default: ({ page }: { page: { slug: string } }) => <div data-testid="editorial-store">{page.slug}</div>,
}));
vi.mock("next/navigation", () => ({ notFound: mocks.notFound }));
vi.mock("@/lib/api", () => ({
  ApiError: class ApiError extends Error {
    status: number;
    constructor(message: string, status: number) {
      super(message);
      this.status = status;
    }
  },
  lookup: { getStoreDestination: (...args: unknown[]) => mocks.getStoreDestination(...args) },
  resilient: { listStores: vi.fn() },
  api: {},
}));

import { render, screen } from "@testing-library/react";
import StorePage, { generateMetadata } from "../[slug]/page";

/** Public slug `milton` differs from the canonical backend store slug `milton-in`. */

const params = (slug: string) => Promise.resolve({ slug });
const search = Promise.resolve({});
const destination = {
  store: { id: "s1", name: "ASUS", slug: "asus", is_active: true, description: null },
  deals: [],
  coupons: [{ id: "c1", code: "X" }],
  alternatives: [],
  faqs: [],
  related_content: [],
  offer_total: 1,
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.loadEditorialStorePage.mockResolvedValue(null);
  mocks.storePageMetadata.mockResolvedValue({ title: "Editorial title" });
  mocks.getStoreDestination.mockResolvedValue(destination);
});

describe("editorial store route integration", () => {
  it("uses the editorial metadata when a row exists and the store is active", async () => {
    mocks.loadEditorialStorePage.mockResolvedValue(page);

    const metadata = await generateMetadata({ params: params("asus"), searchParams: search });

    expect(metadata).toEqual({ title: "Editorial title" });
    expect(mocks.storePageMetadata).toHaveBeenCalledWith(page);
    expect(mocks.getStoreDestination).toHaveBeenCalledWith("asus", { skip: 0, limit: 20 });
  });

  it("falls through to the live ledger when the editorial row is missing", async () => {
    mocks.loadEditorialStorePage.mockResolvedValue(null);

    const metadata = await generateMetadata({ params: params("asus"), searchParams: search });

    expect(String(metadata.title)).toMatch(/1 Live Offer/);
    expect(mocks.loadEditorialStorePage).toHaveBeenCalledWith("asus");
    expect(mocks.getStoreDestination).toHaveBeenCalled();
  });

  it("checks every slug for an editorial row", async () => {
    await generateMetadata({ params: params("generic-store"), searchParams: search });
    expect(mocks.loadEditorialStorePage).toHaveBeenCalledWith("generic-store");
  });

  it("renders the store template when an editorial row exists and the store is active", async () => {
    mocks.loadEditorialStorePage.mockResolvedValue(page);

    render(await StorePage({ params: params("asus"), searchParams: search }));

    expect(screen.getByTestId("editorial-store")).toHaveTextContent("asus");
    expect(mocks.getStoreDestination).toHaveBeenCalled();
  });

  it("keeps the existing 404 path when no editorial row exists", async () => {
    mocks.getStoreDestination.mockResolvedValue(null);

    await expect(StorePage({ params: params("asus"), searchParams: search })).rejects.toThrow("NEXT_NOT_FOUND");
    expect(mocks.notFound).toHaveBeenCalled();
  });

  it("404s an editorial row whose store is missing or inactive", async () => {
    mocks.loadEditorialStorePage.mockResolvedValue(page);
    mocks.getStoreDestination.mockResolvedValue({
      ...destination,
      store: { ...destination.store, is_active: false },
    });

    await expect(generateMetadata({ params: params("asus"), searchParams: search })).rejects.toThrow("NEXT_NOT_FOUND");
    await expect(StorePage({ params: params("asus"), searchParams: search })).rejects.toThrow("NEXT_NOT_FOUND");
    expect(mocks.notFound).toHaveBeenCalledTimes(2);
  });

  it("noindexes an off-target editorial store without losing the template metadata", async () => {
    mocks.loadEditorialStorePage.mockResolvedValue(page);
    mocks.getStoreDestination.mockResolvedValue({
      ...destination,
      store: { ...destination.store, slug: "invideo" },
    });

    const metadata = await generateMetadata({ params: params("asus"), searchParams: search });
    expect(metadata).toEqual({
      title: "Editorial title",
      robots: { index: false, follow: true },
    });
  });

  it("looks up an alias route by the editorial apiSlug, not its public slug", async () => {
    mocks.loadEditorialStorePage.mockResolvedValue(aliasPage);
    mocks.getStoreDestination.mockResolvedValue({
      ...destination,
      store: { ...destination.store, slug: "milton-in" },
    });

    const metadata = await generateMetadata({ params: params("milton"), searchParams: search });
    expect(metadata).toEqual({ title: "Editorial title" });
    render(await StorePage({ params: params("milton"), searchParams: search }));

    expect(screen.getByTestId("editorial-store")).toHaveTextContent("milton");
    expect(mocks.getStoreDestination).toHaveBeenCalledWith("milton-in", { skip: 0, limit: 20 });
    expect(mocks.getStoreDestination).not.toHaveBeenCalledWith("milton", { skip: 0, limit: 20 });
  });

  it("404s an alias route whose canonical store is missing or inactive", async () => {
    mocks.loadEditorialStorePage.mockResolvedValue(aliasPage);
    mocks.getStoreDestination.mockResolvedValue(null);

    await expect(
      generateMetadata({ params: params("milton"), searchParams: search }),
    ).rejects.toThrow("NEXT_NOT_FOUND");
    await expect(StorePage({ params: params("milton"), searchParams: search })).rejects.toThrow(
      "NEXT_NOT_FOUND",
    );
    expect(mocks.getStoreDestination).toHaveBeenCalledWith("milton-in", { skip: 0, limit: 20 });

    mocks.getStoreDestination.mockResolvedValue({
      ...destination,
      store: { ...destination.store, slug: "milton-in", is_active: false },
    });
    await expect(
      generateMetadata({ params: params("milton"), searchParams: search }),
    ).rejects.toThrow("NEXT_NOT_FOUND");
    await expect(StorePage({ params: params("milton"), searchParams: search })).rejects.toThrow(
      "NEXT_NOT_FOUND",
    );
  });

  it("noindexes an off-target apiSlug on an India-relevant public URL", async () => {
    mocks.loadEditorialStorePage.mockResolvedValue({
      ...aliasPage,
      brand: { ...aliasPage.brand, apiSlug: "invideo" },
    });

    const metadata = await generateMetadata({ params: params("milton"), searchParams: search });
    expect(metadata).toEqual({
      title: "Editorial title",
      robots: { index: false, follow: true },
    });
    expect(mocks.getStoreDestination).toHaveBeenCalledWith("invideo", { skip: 0, limit: 20 });
  });

  it("keeps the fail-soft page and metadata when the API is down for an editorial store", async () => {
    mocks.loadEditorialStorePage.mockResolvedValue(page);
    mocks.getStoreDestination.mockRejectedValue(new Error("fetch failed"));

    const metadata = await generateMetadata({ params: params("asus"), searchParams: search });
    expect(metadata.title).toBe("asus — Durza");
    expect(metadata.alternates?.canonical).toBe("/stores/asus");
    expect(mocks.storePageMetadata).not.toHaveBeenCalled();

    render(await StorePage({ params: params("asus"), searchParams: search }));
    expect(screen.getByText(/could not load live offers/i)).toBeInTheDocument();
    expect(screen.queryByTestId("editorial-store")).toBeNull();
  });
});
