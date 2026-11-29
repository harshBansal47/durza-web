import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  notFound: vi.fn(() => { throw new Error("NEXT_NOT_FOUND"); }),
}));

vi.mock("next/navigation", () => ({
  notFound: () => mocks.notFound(),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));

beforeEach(() => {
  vi.resetModules();
  mocks.notFound.mockClear();
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("credit-card flag enforcement", () => {
  it("throws a 404 when the flag is absent", async () => {
    vi.stubEnv("CREDIT_CARDS_ENABLED", "0");
    const { requireCreditCardsFlag } = await import("@/lib/credit-card-pages");
    expect(() => requireCreditCardsFlag()).toThrow("NEXT_NOT_FOUND");
    expect(mocks.notFound).toHaveBeenCalled();
  });

  it("allows rendering only when both sides opt in", async () => {
    vi.stubEnv("CREDIT_CARDS_ENABLED", "1");
    const { requireCreditCardsFlag } = await import("@/lib/credit-card-pages");
    expect(() => requireCreditCardsFlag()).not.toThrow();
    expect(mocks.notFound).not.toHaveBeenCalled();
  });
});
