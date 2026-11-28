import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { GO_REL } from "@/lib/go";
import type { StoreOfferCard } from "@/lib/store-offers";
import { storePageSchema, type Cta, type StorePage } from "@/lib/store-pages/schema";
import { ctaHref, outbound } from "../util";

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

  it("passes direct links through unchanged", () => {
    const href = "https://www.amazon.in/dp/B0FS1VB862?tag=durza02-21";
    expect(ctaHref(page, cta({ via: "direct", href }))).toBe(href);
    expect(outbound(href)).toEqual({ target: "_blank", rel: GO_REL });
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
});
