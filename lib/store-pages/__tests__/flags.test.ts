import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

async function loadFlags() {
  vi.resetModules();
  return import("../flags");
}

describe("editorial store page pilot flags", () => {
  it("is off by default and accepts no slug", async () => {
    vi.stubEnv("EDITORIAL_STORE_PAGES_ENABLED", "");
    vi.stubEnv("EDITORIAL_STORE_PAGE_SLUGS", "firstcry,asus");
    const flags = await loadFlags();
    expect(flags.EDITORIAL_STORE_PAGES_ENABLED).toBe(false);
    expect(flags.useEditorialStorePage("asus")).toBe(false);
  });

  it("allows only the six pilot slugs when enabled", async () => {
    vi.stubEnv("EDITORIAL_STORE_PAGES_ENABLED", "true");
    vi.stubEnv("EDITORIAL_STORE_PAGE_SLUGS", "firstcry, amazon-in ,asus,salty,myntra,milton, ../bad");
    const flags = await loadFlags();
    expect(flags.EDITORIAL_STORE_PAGES_ENABLED).toBe(true);
    expect([...flags.EDITORIAL_STORE_PAGE_SLUGS]).toEqual([
      "firstcry",
      "amazon-in",
      "asus",
      "salty",
      "myntra",
      "milton",
    ]);
    for (const slug of ["firstcry", "amazon-in", "asus", "salty", "myntra", "milton"]) {
      expect(flags.useEditorialStorePage(slug)).toBe(true);
    }
    expect(flags.useEditorialStorePage("palmonas")).toBe(false);
    expect(flags.useEditorialStorePage("../bad")).toBe(false);
  });

  it("treats any value other than the literal true as disabled", async () => {
    vi.stubEnv("EDITORIAL_STORE_PAGES_ENABLED", "TRUE");
    vi.stubEnv("EDITORIAL_STORE_PAGE_SLUGS", "asus");
    const flags = await loadFlags();
    expect(flags.useEditorialStorePage("asus")).toBe(false);
  });
});
