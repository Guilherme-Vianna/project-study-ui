/** The school's time zone: weeks, "today" and every displayed date follow it. */
export const TIME_ZONE = "America/Sao_Paulo";

const dateFormat = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", year: "numeric", timeZone: TIME_ZONE });
const dateTimeFormat = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: TIME_ZONE,
});
const isoFormat = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" });
const shortFormat = new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", day: "2-digit", month: "short" });

export function formatDate(iso: string) {
  return dateFormat.format(new Date(iso));
}

export function formatDateTime(iso: string) {
  return dateTimeFormat.format(new Date(iso));
}

/** Calendar day (`YYYY-MM-DD`) of an instant in the school's time zone. */
export function isoDate(date: Date) {
  return isoFormat.format(date);
}

export function shiftDate(iso: string, days: number) {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** Monday of the week that contains the given day. */
export function weekStart(iso: string) {
  const weekday = new Date(`${iso}T00:00:00Z`).getUTCDay();
  return shiftDate(iso, -((weekday + 6) % 7));
}

export function weekLabel(start: string, end: string) {
  return `${shortFormat.format(new Date(`${start}T00:00:00Z`))} a ${shortFormat.format(new Date(`${end}T00:00:00Z`))}`;
}

const hourFormat = new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, hour: "2-digit", hourCycle: "h23" });

export function greeting(now: Date) {
  const hour = Number(hourFormat.format(now));
  if (hour < 5 || hour >= 18) return "Boa noite";
  return hour < 12 ? "Bom dia" : "Boa tarde";
}
