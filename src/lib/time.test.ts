import { describe, expect, it } from "vitest";
import { getIncheonTimeLabel } from "./time";

describe("getIncheonTimeLabel", () => {
  it("formats Seoul time in 24-hour HH:MM", () => {
    expect(getIncheonTimeLabel(new Date("2026-12-20T00:00:00Z"))).toBe("09:00");
    expect(getIncheonTimeLabel(new Date("2026-12-20T15:30:00Z"))).toBe("00:30");
    expect(getIncheonTimeLabel(new Date("2026-06-30T14:59:00Z"))).toBe("23:59");
  });

  it("uses midnight as 00:00 rather than 24:00", () => {
    expect(getIncheonTimeLabel(new Date("2026-01-01T15:00:00Z"))).toBe("00:00");
  });
});
