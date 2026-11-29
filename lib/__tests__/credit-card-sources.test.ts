import { describe, expect, it } from "vitest";
import { issuerChipItems } from "@/components/credit-cards/ChipLinks";
import { sourceEntries, sourceSummary } from "@/lib/credit-card-sources";
import { safeHttpUrl } from "@/lib/credit-card-urls";
import { coreOnlyCard, fixtureCard, oldShapeCard } from "@/lib/__tests__/fixtures/credit-cards";

describe("safeHttpUrl", () => {
  it("allows only absolute web URLs", () => {
    expect(safeHttpUrl("https://issuer.example/sample-document")).toBe("https://issuer.example/sample-document");
    expect(safeHttpUrl("http://issuer.example/x")).toBe("http://issuer.example/x");
    expect(safeHttpUrl("/relative")).toBeNull();
    expect(safeHttpUrl("javascript:alert(1)")).toBeNull();
    expect(safeHttpUrl(null)).toBeNull();
  });
});

describe("source summaries", () => {
  it("reads only sourced facts and tolerates an old API shape", () => {
    const entries = sourceEntries(fixtureCard());
    expect(entries.length).toBeGreaterThan(0);
    expect(entries.every((entry) => entry.href === "https://issuer.example/sample-document")).toBe(true);
    expect(sourceSummary(fixtureCard()).count).toBe(1);
    expect(sourceEntries(coreOnlyCard).length).toBe(5);
    expect(sourceEntries(oldShapeCard).length).toBeGreaterThan(0);
  });
});

describe("issuer chips", () => {
  it("emits one chip per issuer even when many cards share it", () => {
    const issuer = fixtureCard().issuer;
    const counts = new Map([[issuer.slug, 4]]);
    expect(issuerChipItems([issuer, issuer, issuer], counts)).toEqual([
      { slug: issuer.slug, label: issuer.name, count: 4 },
    ]);
  });
});
