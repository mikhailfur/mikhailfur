import { describe, expect, it } from "vitest";
import {
  BIRTH_DATE,
  BIRTH_DATE_ISO,
  calculateAge,
  getDatePartsInTimeZone,
  getMikhailAge,
} from "./age";

describe("calculateAge", () => {
  it("increments on the birthday itself", () => {
    const birthDate = new Date(2007, 0, 2);
    expect(calculateAge(birthDate, new Date(2026, 0, 2))).toBe(19);
    expect(calculateAge(birthDate, new Date(2027, 0, 2))).toBe(20);
    expect(calculateAge(birthDate, new Date(2028, 0, 2))).toBe(21);
  });

  it("does not increment before the birthday", () => {
    const birthDate = new Date(2007, 0, 2);
    expect(calculateAge(birthDate, new Date(2026, 0, 1))).toBe(18);
    expect(calculateAge(birthDate, new Date(2027, 0, 1, 23, 59, 59))).toBe(19);
    expect(calculateAge(birthDate, new Date(2027, 9, 31))).toBe(19);
  });

  it("handles leap-day birthdays", () => {
    const leapBirth = new Date(2000, 1, 29);
    expect(calculateAge(leapBirth, new Date(2023, 1, 28))).toBe(22);
    expect(calculateAge(leapBirth, new Date(2023, 2, 1))).toBe(23);
    expect(calculateAge(leapBirth, new Date(2024, 1, 29))).toBe(24);
  });

  it("uses the birth date constants exported for the UI", () => {
    expect(BIRTH_DATE.getFullYear()).toBe(2007);
    expect(BIRTH_DATE.getMonth()).toBe(0);
    expect(BIRTH_DATE.getDate()).toBe(2);
    expect(BIRTH_DATE_ISO).toBe("2007-01-02");
  });

  it("rejects invalid dates", () => {
    expect(() => calculateAge(new Date("not a date"), new Date(2026, 0, 1))).toThrow(RangeError);
    expect(() => calculateAge(new Date(2007, 0, 2), new Date(Number.NaN))).toThrow(RangeError);
  });
});

describe("getMikhailAge in Incheon time (UTC+9)", () => {
  it("rolls over at midnight in Incheon, not at the visitor's local midnight", () => {
    // 23:59:59 on 1 January in Incheon.
    expect(getMikhailAge(new Date("2027-01-01T14:59:59Z"))).toBe(19);
    // 00:00:00 on 2 January in Incheon.
    expect(getMikhailAge(new Date("2027-01-01T15:00:00Z"))).toBe(20);
    // Still 1 January in US Pacific, already 2 January in Incheon.
    expect(getMikhailAge(new Date("2027-01-01T20:00:00-08:00"))).toBe(20);
    // 2 January in UTC is already 19 November in Incheon, still 20.
    expect(getMikhailAge(new Date("2027-01-02T23:30:00Z"))).toBe(20);
  });

  it("gives the expected ages around the 2026 birthday", () => {
    expect(getMikhailAge(new Date("2026-01-01T14:59:59Z"))).toBe(18);
    expect(getMikhailAge(new Date("2026-01-01T15:00:00Z"))).toBe(19);
    expect(getMikhailAge(new Date("2026-12-20T00:00:00Z"))).toBe(19);
    expect(getMikhailAge(new Date("2027-01-01T14:59:59Z"))).toBe(19);
    expect(getMikhailAge(new Date("2028-01-01T15:00:00Z"))).toBe(21);
  });
});

describe("getDatePartsInTimeZone", () => {
  it("reads the calendar date in Incheon and in other zones", () => {
    const instant = new Date("2027-01-01T15:00:00Z");
    expect(getDatePartsInTimeZone(instant)).toEqual({ year: 2027, month: 1, day: 2 });
    expect(getDatePartsInTimeZone(instant, "America/Los_Angeles")).toEqual({
      year: 2027,
      month: 1,
      day: 1,
    });
  });

  it("rejects invalid dates", () => {
    expect(() => getDatePartsInTimeZone(new Date("nope"))).toThrow(RangeError);
  });
});
