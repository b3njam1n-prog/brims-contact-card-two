/** Client-safe time helpers (no Node dependencies). Uganda is UTC+3 year-round. */
export const TZ = "Africa/Kampala";

const dtf = (options) => new Intl.DateTimeFormat("en-GB", { timeZone: TZ, ...options });
const isoDateFmt = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });

export function utcToKampalaLocal(iso) {
  if (!iso) return { date: "", time: "", iso: "" };
  const d = new Date(iso);
  return {
    date: dtf({ year: "numeric", month: "2-digit", day: "2-digit" }).format(d),
    time: dtf({ hour: "2-digit", minute: "2-digit", hour12: false }).format(d),
    iso: isoDateFmt.format(d) // YYYY-MM-DD for datetime-local inputs
  };
}

export function statusOf(event, now = Date.now()) {
  const start = new Date(event.start).getTime();
  const end = new Date(event.end).getTime();
  if (now >= start && now <= end) return "live";
  if (start > now) return "upcoming";
  return "past";
}
