import fs from "node:fs";
import path from "node:path";
import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ToastProvider from "@/components/ui/Toast";
import StoreTemplate from "@/components/store-templates/StoreTemplate";
import type { StorePage } from "@/lib/store-pages/schema";
import {
  firstcryPage,
  guidePage,
  luxuryPage,
  miltonPage,
  showcasePage,
} from "@/lib/store-pages/__tests__/fixtures";
import type { StoreLive } from "@/components/store-templates/util";

vi.mock("next/image", () => ({
  default: ({ src, alt, fill, className, ...rest }: Record<string, unknown>) => {
    const htmlProps = { ...rest };
    delete htmlProps.sizes;
    delete htmlProps.priority;
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src as string} alt={alt as string} className={className as string} style={fill ? { position: "absolute", inset: 0, width: "100%", height: "100%" } : (htmlProps.style as object)} />
    );
  },
}));
vi.mock("next/link", () => ({ default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }));
vi.mock("@/components/Analytics", () => ({ RecordView: () => null }));

const renderCases: ReadonlyArray<[string, StorePage]> = [
  ["guide", guidePage],
  ["luxury", luxuryPage],
  ["showcase", showcasePage],
  ["milton-alias", miltonPage],
  ["firstcry-tools", firstcryPage],
];

const live = (forced?: string): StoreLive => ({
  offers: [
    { id: "1", code: "WELCOME10", badge: "10% OFF", title: "Extra 10% off your first order", description: "Applies on orders above ₹999.", targetUrl: "", subId: "a", expiresAt: null, sort: 0 },
    { id: "2", code: "", badge: "₹250 OFF", title: "Flat ₹250 off on select ranges", description: "Auto-applied at checkout.", targetUrl: "", subId: "b", expiresAt: null, sort: 1 },
    { id: "3", code: "SAVE15", badge: "15% OFF", title: "Bank offer: 15% instant discount", description: "On eligible cards only.", targetUrl: "", subId: "c", expiresAt: null, sort: 2 },
  ],
  stats: { verifiedRecently: 14, avgRate: 82, latestCheck: "2026-11-27T10:00:00Z", totalReports: 63 },
  heroImageUrl: null,
  offerCount: 3,
  forcedStoreHref: forced ?? null,
});

describe("store templates render each editorial fixture", () => {
  it("has a fixture for every template", () => {
    expect(new Set(renderCases.map(([label]) => label))).toEqual(
      new Set(["guide", "luxury", "showcase", "milton-alias", "firstcry-tools"]),
    );
  });

  for (const [label, page] of renderCases) {
    it(`${label}`, () => {
      const { container } = render(<ToastProvider><StoreTemplate page={page} live={live()} /></ToastProvider>);

      // exactly one h1, containing the page's brand
      expect(container.querySelectorAll("h1")).toHaveLength(1);
      // every outbound store link goes through /go (tracked), never a raw merchant URL
      const raw = [...container.querySelectorAll("a[href^='http']")].map((a) => a.getAttribute("href"));
      // (vCommission / Amazon Associates deep links are the only other legitimate outbound hosts)
      expect(raw.filter((h) => !/^https:\/\/(track\.vcommission\.com|www\.amazon\.in|amazon\.in|link\.amazon)\//.test(h ?? ""))).toEqual([]);
      // outbound links carry the sponsored rel
      for (const a of container.querySelectorAll("a[href^='/go/']")) expect(a.getAttribute("rel")).toContain("sponsored");

      if (process.env.PREVIEW_DIR) {
        fs.mkdirSync(process.env.PREVIEW_DIR, { recursive: true });
        fs.writeFileSync(path.join(process.env.PREVIEW_DIR, `${label}.html`), container.innerHTML);
      }
    });
  }

  it("forced Admitad href replaces every /go link but not Admitad /out deep links", () => {
    const forced = "https://ad.admitad.example/click/abc";
    // No live-offer ledger here: those cards own their own /go links and are
    // not part of the store-page forced-link override.
    const withForcedStore = { ...live(forced), offers: [] };
    const { container } = render(<ToastProvider><StoreTemplate page={guidePage} live={withForcedStore} /></ToastProvider>);
    expect(container.querySelectorAll("a[href^='/go/']")).toHaveLength(0);
    expect(container.querySelectorAll(`a[href='${forced}']`).length).toBeGreaterThan(3);
    // Admitad /out deep links (deals, Adobe bundle) are NOT overridden, same as the original page
    expect(container.querySelectorAll("a[href^='/out?program=36176']").length).toBeGreaterThan(0);
  });
});
