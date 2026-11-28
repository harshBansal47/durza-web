import { describe, expect, it } from "vitest";
import { formatIstDate, windowState } from "../util";

/** Reference boundary: a wall-clock time in Asia/Kolkata expressed as a UTC epoch. */
const atIst = (date: string, hour = 0, minute = 0, second = 0, ms = 0): number =>
  Date.parse(`${date}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:${String(second).padStart(2, "0")}.${String(ms).padStart(3, "0")}+05:30`);

const promo = { start: "2026-11-18", end: "2026-11-30" };

describe("windowState", () => {
  it("is upcoming before the start day, in Asia/Kolkata time", () => {
    expect(windowState(promo, atIst("2026-11-17", 23, 59, 59, 999))).toBe("upcoming");
    expect(windowState(promo, atIst("2026-11-18") - 1)).toBe("upcoming");
  });

  it("is live from the first moment of the start day", () => {
    expect(windowState(promo, atIst("2026-11-18"))).toBe("live");
    expect(windowState(promo, atIst("2026-11-18", 23, 59, 59, 999))).toBe("live");
  });

  it("is live through the last moment of the end day", () => {
    expect(windowState(promo, atIst("2026-11-30"))).toBe("live");
    expect(windowState(promo, atIst("2026-11-30", 23, 59, 59, 999))).toBe("live");
  });

  it("is ended after the end day, in Asia/Kolkata time", () => {
    expect(windowState(promo, atIst("2026-11-30", 23, 59, 59, 999) + 1)).toBe("ended");
    expect(windowState(promo, atIst("2026-12-01"))).toBe("ended");
  });

  it("does not depend on the host machine's timezone", () => {
    // 2026-11-17T18:30Z is already 2026-11-18 00:00 in India.
    expect(windowState(promo, Date.parse("2026-11-17T18:30:00Z"))).toBe("live");
    // 2026-11-30T18:30Z is already 2026-12-01 00:00 in India.
    expect(windowState(promo, Date.parse("2026-11-30T18:30:00Z"))).toBe("ended");
  });

  it("ignores empty or malformed windows instead of advertising a deal", () => {
    expect(windowState(undefined)).toBe("none");
    expect(windowState({}, atIst("2026-11-18"))).toBe("none");
    expect(windowState({ start: "18-11-2026", end: "2026-11-30" }, atIst("2026-11-18"))).toBe("none");
  });
});

describe("formatIstDate", () => {
  it("prints a date-only promo boundary as the India calendar date", () => {
    expect(formatIstDate("2026-11-30")).toBe("30 Nov 2026");
    expect(formatIstDate("2026-11-18")).toBe("18 Nov 2026");
  });
});
