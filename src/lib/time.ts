const incheonTimeFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Seoul",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** Returns the current clock time in Incheon as HH:MM (24-hour). */
export function getIncheonTimeLabel(date: Date = new Date()): string {
  return incheonTimeFormatter.format(date);
}
