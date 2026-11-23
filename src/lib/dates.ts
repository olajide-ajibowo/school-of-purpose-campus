// Dates and times as Nigerian readers expect them: day first, Lagos time.
const TZ = "Africa/Lagos";

export const fmtDate = (d: string | number | Date): string =>
  new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: TZ });

export const fmtDateTime = (d: string | number | Date): string =>
  new Date(d).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true, timeZone: TZ });
