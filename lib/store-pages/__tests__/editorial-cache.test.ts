import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ getEditorialFresh: vi.fn(), getEditorial: vi.fn() }));

/**
 * A small identity-aware stand-in for React's request-scoped cache. A fresh
 * `{}` passed as options is a different key; a module-level DEFAULT_OPTIONS
 * object is not. That is the behaviour generateMetadata and the page rely on.
 */
vi.mock("react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react")>();
  const ids = new WeakMap<object, number>();
  let nextId = 0;
  const keyPart = (value: unknown): string => {
    if (value !== null && (typeof value === "object" || typeof value === "function")) {
      if (!ids.has(value as object)) ids.set(value as object, ++nextId);
      return `ref:${ids.get(value as object)}`;
    }
    return `${typeof value}:${String(value)}`;
  };
  return {
    ...actual,
    cache: <Args extends unknown[], Result>(fn: (...args: Args) => Result) => {
      const memo = new Map<string, Result>();
      return ((...args: Args) => {
        const key = args.map(keyPart).join("|");
        if (!memo.has(key)) memo.set(key, fn(...args));
        return memo.get(key)!;
      }) as (...args: Args) => Result;
    },
  };
});

vi.mock("@/lib/api", () => ({ api: mocks }));
vi.mock("../adapter", () => ({ editorialRecordToStorePage: (record: unknown) => record }));

describe("editorial store page React cache", () => {
  beforeEach(() => {
    vi.resetModules();
    mocks.getEditorialFresh.mockReset();
    mocks.getEditorial.mockReset();
    mocks.getEditorialFresh.mockResolvedValue({ status: "published", slug: "store-asus" });
    mocks.getEditorial.mockResolvedValue({ status: "published", slug: "store-asus" });
  });

  it("shares one API call between two no-option loads", async () => {
    const { loadEditorialStorePage } = await import("../editorial");

    const first = await loadEditorialStorePage("asus");
    const second = await loadEditorialStorePage("asus");

    expect(second).toBe(first);
    expect(mocks.getEditorialFresh).toHaveBeenCalledTimes(1);
    expect(mocks.getEditorialFresh).toHaveBeenCalledWith("store_page", "store-asus");
  });

  it("keeps explicit option objects as distinct calls", async () => {
    const { loadEditorialStorePage } = await import("../editorial");

    await loadEditorialStorePage("asus", { fresh: false });
    await loadEditorialStorePage("asus", { fresh: false });

    expect(mocks.getEditorial).toHaveBeenCalledTimes(2);
  });
});
