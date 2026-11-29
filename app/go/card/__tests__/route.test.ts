import { NextRequest } from "next/server";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const fetchMock = vi.fn();
type Route = typeof import("../[slug]/route");
let route: Route;

function request(path: string, headers: Record<string, string> = {}) {
  return new NextRequest(`https://durza.example${path}`, { headers });
}

const ctx = (slug: string) => ({ params: Promise.resolve({ slug }) });

function backend(status: number, location?: string) {
  return new Response(null, { status, headers: location ? { location } : {} });
}

beforeAll(async () => {
  vi.stubEnv("CREDIT_CARDS_ENABLED", "1");
  vi.stubEnv("NEXT_PUBLIC_API_URL", "https://api.example/api/v1");
  route = await import("../[slug]/route");
});

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => vi.unstubAllGlobals());

describe("GET /go/card/[slug]", () => {
  it("relays only an allowlisted redirect, with no response body", async () => {
    fetchMock.mockResolvedValue(backend(302, "https://linkzip.in/card/test"));

    const response = await route.GET(
      request("/go/card/test-bank-example-card?src=card-page-hero", {
        "user-agent": "Mozilla/5.0 test",
        "x-forwarded-for": "203.0.113.7, 10.0.0.1",
        cookie: "durza_refresh=SECRET",
      }),
      ctx("test-bank-example-card"),
    );

    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe("https://linkzip.in/card/test");
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("x-robots-tag")).toBe("noindex, nofollow");
    expect(await response.text()).toBe("");

    const [url, init] = fetchMock.mock.calls[0] as [
      string,
      RequestInit & { headers: Record<string, string> },
    ];
    const target = new URL(url);
    expect(target.pathname.endsWith("/credit-cards/cards/test-bank-example-card/go")).toBe(true);
    expect(Object.fromEntries(target.searchParams)).toEqual({ src: "card-page-hero" });
    expect(init.redirect).toBe("manual");
    expect(init.cache).toBe("no-store");
    expect(Object.keys(init.headers).sort()).toEqual(["user-agent", "x-forwarded-for"]);
    expect(init.headers["x-forwarded-for"]).toBe("203.0.113.7");
  });

  it("sanitises src and appends no other parameters", async () => {
    fetchMock.mockResolvedValue(backend(302, "https://linkzip.in/card/test"));
    await route.GET(
      request("/go/card/test-bank-example-card?src=BAD%20SRC&content_ref=post-9&token=secret"),
      ctx("test-bank-example-card"),
    );
    const target = new URL(fetchMock.mock.calls[0][0] as string);
    expect(Object.fromEntries(target.searchParams)).toEqual({ src: "site" });
  });

  it.each(["hub-grid", "issuer-hub", "need-hub", "compare", "bank-offers"])(
    "accepts the new %s placement tag",
    async (src) => {
      fetchMock.mockResolvedValue(backend(302, "https://linkzip.in/card/test"));
      await route.GET(
        request(`/go/card/test-bank-example-card?src=${src}`),
        ctx("test-bank-example-card"),
      );
      const target = new URL(fetchMock.mock.calls[0][0] as string);
      expect(target.searchParams.get("src")).toBe(src);
    },
  );

  it.each([
    backend(404),
    backend(302, "https://other.example/card"),
    backend(302, "http://linkzip.in/card/test"),
    backend(302, "https://sub.linkzip.in/card/test"),
    backend(200, "https://linkzip.in/card/test"),
  ])("returns 404 with no Location for an unusable backend response", async (response) => {
    fetchMock.mockResolvedValue(response);
    const result = await route.GET(
      request("/go/card/test-bank-example-card"),
      ctx("test-bank-example-card"),
    );
    expect(result.status).toBe(404);
    expect(result.headers.get("location")).toBeNull();
    expect(await result.text()).toBe("");
  });

  it("returns 404 without calling the API for an impossible slug", async () => {
    const response = await route.GET(request("/go/card/..%2Fadmin"), ctx("../admin"));
    expect(response.status).toBe(404);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("does not export HEAD, so link previews cannot count as clicks", () => {
    expect((route as Record<string, unknown>).HEAD).toBeUndefined();
  });

  it("is a 404 when the flag is off", async () => {
    vi.unstubAllEnvs();
    vi.resetModules();
    const disabled = await import("../[slug]/route");
    const response = await disabled.GET(
      request("/go/card/test-bank-example-card"),
      ctx("test-bank-example-card"),
    );
    expect(response.status).toBe(404);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
