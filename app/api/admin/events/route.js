import { getEvents, saveEvents, slugId } from "@/lib/store";
import { kampalaToUTC, sanitizeLinks } from "@/lib/events";
import { requireAdmin, ok, fail } from "@/lib/api-helpers";

export async function GET(request) {
  try {
    const denied = await requireAdmin(request);
    if (denied) return denied;
    return ok({ events: await getEvents({ strict: true }) });
  } catch (error) {
    return fail(`Server error: ${error?.message || "unexpected failure"}`, 500);
  }
}

export async function POST(request) {
  try {
    const denied = await requireAdmin(request);
    if (denied) return denied;

    const body = await request.json().catch(() => ({}));
  const validation = validateEvent(body);
  if (validation.error) return fail(validation.error);

  const event = {
    id: slugId(body.title),
    title: body.title.trim(),
    category: (body.category || "").trim(),
    description: (body.description || "").trim(),
    start: kampalaToUTC(body.start),
    end: kampalaToUTC(body.end),
    venue: (body.venue || "").trim(),
    address: (body.address || "").trim(),
    location: sanitizeEventLocation(body.location),
    poster: (body.poster || "").trim(),
    url: (body.url || "").trim(),
    links: sanitizeLinks(body.links),
    published: Boolean(body.published),
    timezone: "Africa/Kampala",
    createdAt: new Date().toISOString()
  };

  // Strict read: never build a save on placeholder data — a broken read must
  // not be written back over the real events.
  const events = await getEvents({ strict: true });
  events.push(event);
  await saveEvents(events);
  return ok({ event, message: "Event created." }, { status: 201 });
  } catch (error) {
    return fail(`Could not save the event: ${error?.message || "unexpected failure"}`, 500);
  }
}

export function validateEvent(body) {
  const title = String(body?.title || "").trim();
  if (!title) return { error: "Give the event a title." };
  const start = kampalaToUTC(body?.start);
  const end = kampalaToUTC(body?.end);
  if (!start) return { error: "Pick a start date and time (Kampala time)." };
  if (!end) return { error: "Pick an end date and time (Kampala time)." };
  if (new Date(end) <= new Date(start)) return { error: "The end must be after the start." };
  return { ok: true };
}

function sanitizeEventLocation(location) {
  if (!location || typeof location !== "object") return { lat: null, lng: null, label: "" };
  const lat = Number(location.lat);
  const lng = Number(location.lng);
  return {
    lat: Number.isFinite(lat) ? lat : null,
    lng: Number.isFinite(lng) ? lng : null,
    label: String(location.label ?? "").slice(0, 200)
  };
}
