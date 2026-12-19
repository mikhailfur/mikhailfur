import { describe, expect, it } from "vitest";
import { formatTime } from "./format";

describe("formatTime", () => {
  it("formats minutes and zero-padded seconds", () => {
    expect(formatTime(0)).toBe("0:00");
    expect(formatTime(1.9)).toBe("0:01");
    expect(formatTime(65)).toBe("1:05");
    expect(formatTime(80.23)).toBe("1:20");
    expect(formatTime(161.47)).toBe("2:41");
  });

  it("adds hours for long tracks", () => {
    expect(formatTime(3599)).toBe("59:59");
    expect(formatTime(3600)).toBe("1:00:00");
    expect(formatTime(3661.9)).toBe("1:01:01");
  });

  it("falls back to 0:00 for unusable values", () => {
    expect(formatTime(-12)).toBe("0:00");
    expect(formatTime(Number.NaN)).toBe("0:00");
    expect(formatTime(Number.POSITIVE_INFINITY)).toBe("0:00");
  });
});
