import { TZ, utcToKampalaLocal, statusOf } from "./time";

export { TZ, utcToKampalaLocal, statusOf };

/** Split events into live (happening now), upcoming (sorted by start), and past. */
export function partitionEvents(events, now = new Date()) {
  const live = [];
  const upcoming = [];
  const past = [];
  for (const event of events) {
    if (!event.published) continue;
    const start = new Date(event.start);
    const end = new Date(event.end);
    if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime())) continue;
    if (end <= start) continue;
    if (now >= start && now <= end) live.push(event);
    else if (start > now) upcoming.push(event);
    else past.push(event);
  }
  live.sort((a, b) => new Date(a.start) - new Date(b.start));
  upcoming.sort((a, b) => new Date(a.start) - new Date(b.start));
  past.sort((a, b) => new Date(b.start) - new Date(a.start));
  return { live, upcoming, past };
}

/** The event to feature in the floater and event card: live event first, else next upcoming. */
export function featuredEvent(events, now = new Date()) {
  const { live, upcoming } = partitionEvents(events, now);
  return live[0] || upcoming[0] || null;
}

const dtf = (options) => new Intl.DateTimeFormat("en-GB", { timeZone: TZ, ...options });

export function fmtDate(value) {
  return dtf({ weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(new Date(value));
}

export function fmtTime(value) {
  return dtf({ hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(value));
}

export function fmtDateParts(value) {
  const d = new Date(value);
  return {
    month: dtf({ month: "short" }).format(d).toUpperCase(),
    day: dtf({ day: "2-digit" }).format(d),
    year: dtf({ year: "numeric" }).format(d)
  };
}

export function eventDateLine(event) {
  const start = new Date(event.start);
  const end = new Date(event.end);
  const sameDay = dtf({ day: "numeric", month: "short", year: "numeric" }).format(start) === dtf({ day: "numeric", month: "short", year: "numeric" }).format(end);
  if (sameDay) return `${fmtDate(start)} · ${fmtTime(start)}–${fmtTime(end)} EAT`;
  return `${fmtDate(start)} ${fmtTime(start)} → ${fmtDate(end)} ${fmtTime(end)} EAT`;
}

export function icsDate(value) {
  return new Date(value).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

export function escapeICS(value = "") {
  return String(value)
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

export function buildICS(event) {
  const location = [event.venue, event.address].filter(Boolean).join(", ");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//BRIMS Heritage Resource Centre//Contact Card//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${event.id}@brimsheritage.org`,
    `DTSTAMP:${icsDate(new Date())}`,
    `DTSTART:${icsDate(event.start)}`,
    `DTEND:${icsDate(event.end)}`,
    `SUMMARY:${escapeICS(event.title)}`,
    `DESCRIPTION:${escapeICS([event.description, eventUrlList(event)].filter(Boolean).join("\n\n"))}`,
    `LOCATION:${escapeICS(location)}`,
    "END:VEVENT",
    "END:VCALENDAR"
  ].join("\r\n");
}

export function googleCalendarUrl(event) {
  const url = new URL("https://calendar.google.com/calendar/render");
  url.searchParams.set("action", "TEMPLATE");
  url.searchParams.set("text", event.title);
  url.searchParams.set("dates", `${icsDate(event.start)}/${icsDate(event.end)}`);
  url.searchParams.set("details", [event.description, eventUrlList(event)].filter(Boolean).join("\n\n"));
  url.searchParams.set("location", [event.venue, event.address].filter(Boolean).join(", "));
  return url.toString();
}

/** Any event link count above this is ignored on the card. */
export const MAX_EVENT_LINKS = 4;

/** Normalise a links array coming from the admin forms. Empty rows are dropped. */
export function sanitizeLinks(input, max = MAX_EVENT_LINKS) {
  if (!Array.isArray(input)) return [];
  const out = [];
  for (const raw of input.slice(0, max + 4)) {
    if (!raw || typeof raw !== "object") continue;
    const label = String(raw.label ?? "").trim().slice(0, 80);
    const url = String(raw.url ?? "").trim().slice(0, 500);
    if (!url && !label) continue;
    out.push({ id: String(raw.id ?? "").trim().slice(0, 60) || linkId(label, out.length), label, url });
    if (out.length >= max) break;
  }
  return out;
}

function linkId(label, index) {
  const base = String(label || "link").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 30);
  return `${base || "link"}-${index}`;
}

/** Legacy single `url` field becomes one link row. */
export function eventLinksOf(event) {
  if (Array.isArray(event?.links) && event.links.length) return event.links.filter((l) => l && (l.url || l.label));
  if (event?.url) return [{ id: "event-page", label: "Event page", url: event.url }];
  return [];
}

/** All URLs of an event (used in ICS / Google Calendar descriptions). */
export function eventUrlList(event) {
  const links = eventLinksOf(event).filter((l) => l.url);
  if (links.length) return links.map((l) => `${l.label}: ${l.url}`).join("\n");
  return event?.url || "";
}

/** Maps URL. Accepts a coords object {lat,lng}, {lat,lng,label} or a plain query string. */
export function mapsUrl(target) {
  if (target && typeof target === "object") {
    const lat = Number(target.lat);
    const lng = Number(target.lng);
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
    }
    target = target?.label || "";
  }
  const query = String(target || "").trim();
  if (!query) return null;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function kampalaToUTC(localValue) {
  if (!localValue) return null;
  const d = new Date(`${localValue}:00+03:00`);
  return Number.isFinite(d.getTime()) ? d.toISOString() : null;
}
