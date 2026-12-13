import { getEvents, saveEvents } from "@/lib/store";
import { kampalaToUTC, sanitizeLinks } from "@/lib/events";
import { requireAdmin, ok, fail } from "@/lib/api-helpers";

export async function PUT(request, { params }) {
  try {
    const denied = await requireAdmin(request);
    if (denied) return denied;

  const { id } = await params;
  const body = await request.json().catch(() => ({}));
  // Strict read: refuse the save when the backend is failing, so placeholder
  // data can never overwrite the real events.
  const events = await getEvents({ strict: true });
  const index = events.findIndex((e) => e.id === id);
  if (index === -1) return fail("Event not found.", 404);

  const current = events[index];
  const start = body.start ? kampalaToUTC(body.start) : current.start;
  const end = body.end ? kampalaToUTC(body.end) : current.end;
  if (new Date(end) <= new Date(start)) return fail("The end must be after the start.");

  const updated = {
    ...current,
    title: (body.title ?? current.title).trim(),
    category: (body.category ?? current.category).trim(),
    description: (body.description ?? current.description).trim(),
    venue: (body.venue ?? current.venue).trim(),
    address: (body.address ?? current.address).trim(),
    location: body.location !== undefined ? sanitizeEventLocation(body.location) : current.location || { lat: null, lng: null, label: "" },
    url: (body.url ?? current.url).trim(),
    links: body.links !== undefined ? sanitizeLinks(body.links) : current.links || [],
    poster: body.poster !== undefined ? body.poster : current.poster,
    published: typeof body.published === "boolean" ? body.published : current.published,
    start,
    end,
    updatedAt: new Date().toISOString()
  };

  events[index] = updated;
  await saveEvents(events);
  return ok({ event: updated, message: "Event saved." });
  } catch (error) {
    return fail(`Could not save the event: ${error?.message || "unexpected failure"}`, 500);
  }
}

export async function DELETE(request, { params }) {
  try {
    const denied = await requireAdmin(request);
    if (denied) return denied;

    const { id } = await params;
    const events = await getEvents({ strict: true });
    const next = events.filter((e) => e.id !== id);
    if (next.length === events.length) return fail("Event not found.", 404);
    await saveEvents(next);
    return ok({ message: "Event deleted." });
  } catch (error) {
    return fail(`Could not delete the event: ${error?.message || "unexpected failure"}`, 500);
  }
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
