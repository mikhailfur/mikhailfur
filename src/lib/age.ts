export const INCHEON_TIME_ZONE = "Asia/Seoul";
export const BIRTH_DATE = new Date(2007, 0, 2); // 2 January 2007 (month is zero-based)
export const BIRTH_DATE_ISO = "2007-01-02";
export const BIRTH_DATE_LABEL = "2 January 2007";

type CalendarParts = {
  year: number;
  month: number;
  day: number;
};

const incheonDateFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: INCHEON_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Calendar year, month (1-12) and day for an instant in the given time zone. */
export function getDatePartsInTimeZone(
  date: Date,
  timeZone: string = INCHEON_TIME_ZONE,
): CalendarParts {
  if (Number.isNaN(date.getTime())) {
    throw new RangeError("getDatePartsInTimeZone needs a valid date");
  }

  const formatter =
    timeZone === INCHEON_TIME_ZONE
      ? incheonDateFormatter
      : new Intl.DateTimeFormat("en-US", {
          timeZone,
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
        });

  const parts = formatter.formatToParts(date);
  const lookup = (type: "year" | "month" | "day") =>
    Number(parts.find((part) => part.type === type)?.value);

  return { year: lookup("year"), month: lookup("month"), day: lookup("day") };
}

/**
 * Whole years elapsed between two dates, measured in local calendar time.
 * Useful for plain calendar dates; Mikhail's birthday rollover uses Incheon time.
 */
export function calculateAge(birthDate: Date, now: Date = new Date()): number {
  if (Number.isNaN(birthDate.getTime()) || Number.isNaN(now.getTime())) {
    throw new RangeError("calculateAge needs two valid dates");
  }

  let age = now.getFullYear() - birthDate.getFullYear();
  const monthDelta = now.getMonth() - birthDate.getMonth();
  const hasHadBirthdayThisYear =
    monthDelta > 0 || (monthDelta === 0 && now.getDate() >= birthDate.getDate());

  if (!hasHadBirthdayThisYear) {
    age -= 1;
  }

  return age;
}

/**
 * Mikhail's age at an instant, rolled over at midnight in Incheon (UTC+9)
 * regardless of the visitor's own time zone.
 */
export function getMikhailAge(now: Date = new Date()): number {
  const todayInIncheon = getDatePartsInTimeZone(now, INCHEON_TIME_ZONE);
  const todayAsLocalCalendarDate = new Date(
    todayInIncheon.year,
    todayInIncheon.month - 1,
    todayInIncheon.day,
  );
  return calculateAge(BIRTH_DATE, todayAsLocalCalendarDate);
}
