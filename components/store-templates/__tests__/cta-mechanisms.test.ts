import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { getAffiliateLink } from "@/lib/affiliate";
import { GO_REL } from "@/lib/go";
import type { StoreOfferCard } from "@/lib/store-offers";
import { storePageSchema, type Cta, type StorePage } from "@/lib/store-pages/schema";
import { ctaHref, outbound, resolveAmazonHref } from "../util";

const page: StorePage = storePageSchema.parse(
  JSON.parse(
    fs.readFileSync(
      path.join(process.cwd(), "data", "store-pages", "asus.json"),
      "utf8",
    ),
  ),
);

const igpPage: StorePage = storePageSchema.parse(
  JSON.parse(
    fs.readFileSync(
      path.join(process.cwd(), "data", "store-pages", "igp.json"),
      "utf8",
    ),
  ),
);

const amazonPage: StorePage = storePageSchema.parse(
  JSON.parse(
    fs.readFileSync(
      path.join(process.cwd(), "data", "store-pages", "amazon-in.json"),
      "utf8",
    ),
  ),
);

const miltonPage: StorePage = storePageSchema.parse(
  JSON.parse(
    fs.readFileSync(
      path.join(process.cwd(), "data", "store-pages", "milton.json"),
      "utf8",
    ),
  ),
);

function collect(node: unknown, key: string, found: string[]): void {
  if (Array.isArray(node)) {
    for (const item of node) collect(item, key, found);
    return;
  }
  if (!node || typeof node !== "object") return;
  for (const [k, value] of Object.entries(node as Record<string, unknown>)) {
    if (k === key && typeof value === "string") found.push(value);
    collect(value, key, found);
  }
}

const cta = (value: Partial<Cta>): Cta => ({
  label: "Shop",
  href: "https://www.asus.com/in/",
  ...value,
}) as Cta;

const offer: StoreOfferCard = {
  id: "offer-1",
  code: "",
  badge: "Deal",
  title: "Photo mug deal",
  description: null,
  targetUrl: "https://www.igp.com/p/photo-mug",
  subId: "top_offer",
  expiresAt: null,
  sort: 0,
};

describe("store template CTA mechanisms", () => {
  it("keeps /go links tagged with their source", () => {
    const href = ctaHref(page, cta({ via: "go", href: "/go/asus", src: "asus-india-hero" }));
    expect(href).toBe("/go/asus?src=asus-india-hero");
    expect(outbound(href)).toEqual({ target: "_blank", rel: GO_REL });
  });

  it("builds vCommission deep links with the placement tag", () => {
    const href = ctaHref(
      page,
      cta({ via: "vcommission", brand: "milton", href: "https://www.milton.in/", sub: "need_hot" }),
    );
    expect(href).toMatch(/^https:\/\/track\.vcommission\.com\/click\?campaign_id=/);
    expect(href).toContain("p1=need_hot");
    expect(outbound(href)).toEqual({ target: "_blank", rel: GO_REL });
  });

  it("keeps Milton's hero CTA as an unresolved vCommission mechanism", () => {
    const cta = miltonPage.hero.cta!;
    expect(cta).toMatchObject({
      label: "Shop Milton",
      href: "https://www.milton.in/",
      via: "vcommission",
      brand: "milton",
      sub: "store_hub",
    });
    expect(cta.src).toBeUndefined();
    const hrefs: string[] = [];
    collect(miltonPage, "href", hrefs);
    expect(hrefs.some((href) => href.includes("track.vcommission.com"))).toBe(false);
    expect(JSON.stringify(miltonPage)).not.toContain("campaign_id=");
    expect(ctaHref(miltonPage, cta)).toBe(
      getAffiliateLink("milton", "https://www.milton.in/", "store_hub"),
    );
  });

  it("preserves Asus /out deep links and does not override them", () => {
    const href = ctaHref(
      page,
      cta({
        via: "admitad-out",
        program: "36176",
        href: "https://www.asus.com/in/laptops/",
        sub: "asus-deal-vivobook",
      }),
      "https://admitad.example/cps",
    );
    expect(href).toContain("/out?program=36176");
    expect(href).toContain("src=asus-deal-vivobook");
    expect(href).not.toContain("admitad.example");
    expect(outbound(href)).toEqual({ target: "_blank", rel: GO_REL });
  });

  it("lets the forced Admitad link override /go and vCommission", () => {
    const forced = "https://admitad.example/cps";
    expect(
      ctaHref(page, cta({ via: "go", href: "/go/asus", src: "asus-india-hero" }), forced),
    ).toBe(forced);
    expect(
      ctaHref(page, cta({ via: "vcommission", href: "https://www.asus.com/in/" }), forced),
    ).toBe(forced);
  });

  it("resolves an Amazon mechanism token at render time, preserving its placement", () => {
    const href = ctaHref(
      page,
      cta({ via: "direct", href: "https://link.amazon/B0FS1VB862", sub: "amazon-cloth-pick" }),
    );
    expect(href).toBe("https://www.amazon.in/dp/B0FS1VB862?tag=durza02-21&ascsubtag=amazon-cloth-pick");
    expect(href).not.toContain("link.amazon");
    expect(outbound(href)).toEqual({ target: "_blank", rel: GO_REL });
  });

  it("rebuilds a hard-coded tagged Amazon URL from its ASIN with a stable default placement", () => {
    const resolved = ctaHref(
      page,
      cta({
        via: "direct",
        href: "https://www.amazon.in/ShineXPro/dp/B0FS1VB862?tag=durza02-21&linkId=abc&linkCode=ll2",
      }),
    );
    expect(resolved).toBe("https://www.amazon.in/dp/B0FS1VB862?tag=durza02-21&ascsubtag=store_page");
    expect(resolved).not.toContain("linkId=");
  });

  it("keeps non-Amazon direct links unchanged", () => {
    const href = "https://www.asus.com/in/";
    expect(ctaHref(page, cta({ via: "direct", href }))).toBe(href);
  });

  it("keeps every editorial Amazon token equivalent after render-time resolution", () => {
    const hrefs: string[] = [];
    collect(amazonPage, "href", hrefs);
    const tokens = hrefs.filter((href) => href.startsWith("https://link.amazon/"));
    expect(new Set(tokens).size).toBe(36); // the 35 curated tokens + the ShineXPro ASIN
    for (const token of tokens) {
      const asin = token.split("/").pop();
      const resolved = resolveAmazonHref(token);
      expect(resolved).toBe(`https://www.amazon.in/dp/${asin}?tag=durza02-21&ascsubtag=store_page`);
    }
    // No resolved affiliate URL is stored in the document itself.
    expect(hrefs.some((href) => /^https?:\/\/(?:www\.)?amazon\.in\/.+[?&](?:tag|linkId|ascsubtag|linkCode)=/i.test(href))).toBe(false);
  });

  it("deep-links the first live offer, with the /go CTA as fallback", () => {
    const liveCta = cta({
      via: "go",
      href: "/go/igp?src=store-page",
      src: "store-page",
      brand: "igp",
      liveOffer: true,
    });
    const deepLink = ctaHref(igpPage, liveCta, null, [offer]);
    expect(deepLink).toMatch(/^https:\/\/track\.vcommission\.com\/click\?campaign_id=/);
    expect(deepLink).toContain("p1=top_offer");
    expect(decodeURIComponent(deepLink)).toContain("https://www.igp.com/p/photo-mug");
    expect(ctaHref(igpPage, liveCta, null, [])).toBe("/go/igp?src=store-page");
  });

  it("lets the forced Admitad link override a liveOffer resolution too", () => {
    const forced = "https://admitad.example/cps";
    const liveCta = cta({ via: "go", href: "/go/igp?src=store-page", src: "store-page", brand: "igp", liveOffer: true });
    expect(ctaHref(igpPage, liveCta, forced, [offer])).toBe(forced);
  });

  it("does not let the forced Admitad link override an admitad-out deep link", () => {
    const href = ctaHref(
      page,
      cta({ via: "admitad-out", program: "36176", href: "https://www.asus.com/in/laptops/", sub: "shop" }),
      "https://admitad.example/cps",
    );
    expect(href).toContain("/out?program=36176");
    expect(href).not.toContain("admitad.example");
  });

  it("guards against missing src/program instead of emitting 'undefined'", () => {
    const goHref = ctaHref(page, cta({ via: "go", href: "/go/asus" }));
    expect(goHref).toBe("/go/asus");
    expect(goHref).not.toContain("undefined");

    const outHref = ctaHref(page, cta({ via: "admitad-out", href: "https://www.asus.com/in/" }));
    expect(outHref).toContain("/out?program=&ulp=");
    expect(outHref).toContain("src=store-page");
    expect(outHref).not.toContain("undefined");
  });
});
