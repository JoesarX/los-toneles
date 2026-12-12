import { describe, expect, it } from "vitest";
import { isWithinBusinessHours, nextBusinessOpening } from "./business-hours";

// America/Tegucigalpa is UTC-6 year-round.
// 2026-01-05 is a Monday; 2026-01-04 is a Sunday.
const at = (utcIso: string) => new Date(utcIso);

describe("isWithinBusinessHours", () => {
  it("is open Monday 10:00 local (16:00 UTC)", () => {
    expect(isWithinBusinessHours(at("2026-01-05T16:00:00Z"))).toBe(true);
  });

  it("is closed Monday 09:59 local", () => {
    expect(isWithinBusinessHours(at("2026-01-05T15:59:00Z"))).toBe(false);
  });

  it("is closed at 19:00 local (closing time is exclusive)", () => {
    expect(isWithinBusinessHours(at("2026-01-06T01:00:00Z"))).toBe(false);
  });

  it("is closed all day Sunday", () => {
    expect(isWithinBusinessHours(at("2026-01-04T18:00:00Z"))).toBe(false);
  });
});

describe("nextBusinessOpening", () => {
  it("rolls Sunday forward to Monday opening", () => {
    const next = nextBusinessOpening(at("2026-01-04T18:00:00Z"));
    expect(isWithinBusinessHours(next)).toBe(true);
    expect(next.getTime()).toBeGreaterThan(at("2026-01-04T18:00:00Z").getTime());
  });
});
