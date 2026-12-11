"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import PosterUploader from "./PosterUploader";
import MapPicker from "@/components/MapPicker";
import { ICONS } from "@/components/icons";
import { utcToKampalaLocal, statusOf } from "@/lib/time";
import { eventLinksOf } from "@/lib/events";

const EMPTY = {
  title: "",
  category: "Upcoming appearance",
  description: "",
  start: "",
  end: "",
  venue: "",
  address: "",
  location: { lat: null, lng: null, label: "" },
  poster: "",
  links: [],
  published: true
};

export default function EventsManager({ initialEvents, notify }) {
  const router = useRouter();
  const [events, setEvents] = useState(initialEvents);
  const [editing, setEditing] = useState(null); // null | {id} for edit | "new"
  const [busy, setBusy] = useState(false);

  async function reload() {
    const res = await fetch("/api/admin/events", { cache: "no-store" });
    const data = await res.json();
    if (res.ok) {
      setEvents(
        data.events.map((e) => ({
          ...e,
          _status: statusOf(e),
          _localStart: utcToKampalaLocal(e.start),
          _localEnd: utcToKampalaLocal(e.end)
        }))
      );
    }
    router.refresh();
  }

  async function togglePublish(event) {
    setBusy(true);
    const res = await fetch(`/api/admin/events/${event.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ published: !event.published })
    });
    const data = await res.json();
    setBusy(false);
    notify(data.message || (res.ok ? "Updated." : data.error), !res.ok);
    if (res.ok) reload();
  }

  async function remove(event) {
    if (!confirm(`Delete “${event.title}”? This cannot be undone.`)) return;
    const res = await fetch(`/api/admin/events/${event.id}`, { method: "DELETE" });
    const data = await res.json();
    notify(data.message || (res.ok ? "Deleted." : data.error), !res.ok);
    if (res.ok) reload();
  }

  const sorted = [...events].sort((a, b) => {
    const order = { live: 0, upcoming: 1, past: 2, draft: 3 };
    const byStatus = (a.published ? order[a._status] : 3) - (b.published ? order[b._status] : 3);
    if (byStatus !== 0) return byStatus;
    return new Date(a.start) - new Date(b.start);
  });

  if (editing) {
    const event = editing === "new" ? null : events.find((e) => e.id === editing);
    return (
      <EventForm
        event={event}
        busy={busy}
        setBusy={setBusy}
        notify={notify}
        onDone={async (saved) => {
          setEditing(null);
          if (saved) await reload();
        }}
      />
    );
  }

  return (
    <div>
      <div className="panel">
        <h2>Events on the card</h2>
        <p className="panel-hint">
          The closest or currently running published event is featured automatically — it appears in the
          sticky banner at the top of the card and as the main event with its poster. The moment an event’s
          end date passes, it moves itself to the “Past events” slider on the card — no extra step for you.
        </p>
        {sorted.length === 0 && <p className="panel-hint">No events yet. Add the first one — the card shows a quiet “no event” note until then.</p>}
        {sorted.map((event) => (
          <div className="event-admin-row" key={event.id}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="thumb" src={event.poster || "/assets/no-poster.svg"} alt="" aria-hidden="true" />
            <span className="ea-copy">
              <span className="ea-title">{event.title}</span>
              <span className="ea-sub">
                {event._localStart?.date} {event._localStart?.time}–{event._localEnd?.time} EAT{event.venue ? ` · ${event.venue}` : ""}
              </span>
            </span>
            <span className={`badge ${event.published ? event._status : "draft"}`}>
              {event.published ? event._status : "draft"}
            </span>
            <span className="ea-actions">
              <button type="button" className="button btn-ghost" style={{ minHeight: 36 }} onClick={() => togglePublish(event)}>
                {event.published ? "Unpublish" : "Publish"}
              </button>
              <button type="button" className="button button-outline" style={{ minHeight: 36 }} onClick={() => setEditing(event.id)}>
                Edit
              </button>
              <button type="button" className="button btn-danger" style={{ minHeight: 36 }} onClick={() => remove(event)}>
                Delete
              </button>
            </span>
          </div>
        ))}
      </div>
      <div className="form-actions">
        <button type="button" className="button button-primary" onClick={() => setEditing("new")}>
          + Add event
        </button>
      </div>
    </div>
  );
}

function EventForm({ event, busy, setBusy, notify, onDone }) {
  const [form, setForm] = useState(
    event
      ? {
          title: event.title,
          category: event.category,
          description: event.description,
          start: toLocalInput(event._localStart),
          end: toLocalInput(event._localEnd),
          venue: event.venue || "",
          address: event.address || "",
          location: event.location && (Number.isFinite(Number(event.location.lat)) || event.location.label)
            ? event.location
            : { lat: null, lng: null, label: "" },
          poster: event.poster || "",
          links: eventLinksOf(event),
          published: event.published
        }
      : { ...EMPTY, links: [] }
  );
  const [errors, setErrors] = useState({});

  function set(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function setLink(id, key, value) {
    setForm((f) => ({ ...f, links: (f.links || []).map((l) => (l.id === id ? { ...l, [key]: value } : l)) }));
  }
  function addLink() {
    setForm((f) => ({ ...f, links: [...(f.links || []), { id: `row-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, label: "", url: "" }] }));
  }
  function removeLink(id) {
    setForm((f) => ({ ...f, links: (f.links || []).filter((l) => l.id !== id) }));
  }

  async function save() {
    const nextErrors = {};
    if (!form.title.trim()) nextErrors.title = "A title is required.";
    if (!form.start) nextErrors.start = "Start date and time required.";
    if (!form.end) nextErrors.end = "End date and time required.";
    if (form.start && form.end && form.end <= form.start) nextErrors.end = "End must be after start.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setBusy(true);
    const res = await fetch(event ? `/api/admin/events/${event.id}` : "/api/admin/events", {
      method: event ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form)
    });
    const data = await res.json();
    setBusy(false);
    notify(data.message || data.error, !res.ok);
    onDone(res.ok);
  }

  return (
    <div className="panel">
      <h2>{event ? "Edit event" : "New event"}</h2>
      <p className="panel-hint">All times are Kampala time (EAT). The poster is what visitors see first — portrait images work best.</p>

      <div className="form-grid cols-2">
        <div className="field">
          <label htmlFor="ev-title">Event title *</label>
          <input id="ev-title" value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Vintage Wheels Open Day" />
          {errors.title && <span className="err">{errors.title}</span>}
        </div>
        <div className="field">
          <label htmlFor="ev-cat">Category label</label>
          <input id="ev-cat" value={form.category} onChange={(e) => set("category", e.target.value)} placeholder="Upcoming appearance" />
        </div>
        <div className="field">
          <label htmlFor="ev-start">Starts (Kampala) *</label>
          <input id="ev-start" type="datetime-local" value={form.start} onChange={(e) => set("start", e.target.value)} />
          {errors.start && <span className="err">{errors.start}</span>}
        </div>
        <div className="field">
          <label htmlFor="ev-end">Ends (Kampala) *</label>
          <input id="ev-end" type="datetime-local" value={form.end} onChange={(e) => set("end", e.target.value)} />
          {errors.end && <span className="err">{errors.end}</span>}
        </div>
        <div className="field">
          <label htmlFor="ev-venue">Venue</label>
          <input id="ev-venue" value={form.venue} onChange={(e) => set("venue", e.target.value)} placeholder="e.g. BRIMS grounds, Janda" />
        </div>
        <div className="field">
          <label htmlFor="ev-addr">Address / area</label>
          <input id="ev-addr" value={form.address} onChange={(e) => set("address", e.target.value)} placeholder="e.g. Namugongo, Wakiso District" />
        </div>
      </div>

      <div className="field">
        <label htmlFor="ev-desc">Description</label>
        <textarea id="ev-desc" value={form.description} onChange={(e) => set("description", e.target.value)} placeholder="What happens at the event? Long text collapses to three lines on the card with a Read more link." />
      </div>

      <div className="field">
        <label>Location on the map</label>
        <p className="field-inline-hint">Search or tap the map to drop an exact pin — visitors get precise directions.</p>
        <MapPicker
          value={form.location}
          onChange={(location) => set("location", location)}
          label="Place name / address (text shown with the event)"
          height={220}
        />
      </div>

      <div className="field">
        <label>Event poster</label>
        <PosterUploader value={form.poster} onChange={(url) => set("poster", url)} />
      </div>

      <div className="field event-links-editor">
        <label>Event links — albums, organisers, partner sites</label>
        <p className="field-inline-hint">
          Add a row for anything visitors may want to open: a photo album, the organiser’s page, a partner
          museum. The label tells visitors what the link is for.
        </p>
        {(form.links || []).map((row) => (
          <div className="link-row" key={row.id}>
            <span className="link-row-icon" aria-hidden="true">{ICONS.link}</span>
            <div className="link-row-fields">
              <div className="field">
                <label htmlFor={`evl-${row.id}-label`}>What is this link for?</label>
                <input
                  id={`evl-${row.id}-label`}
                  value={row.label}
                  placeholder="e.g. Photo album, Organiser’s page"
                  onChange={(e) => setLink(row.id, "label", e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor={`evl-${row.id}-url`}>URL</label>
                <input
                  id={`evl-${row.id}-url`}
                  value={row.url}
                  placeholder="https://…"
                  onChange={(e) => setLink(row.id, "url", e.target.value)}
                />
              </div>
            </div>
            <button type="button" className="button btn-danger link-remove" onClick={() => removeLink(row.id)} aria-label={`Remove ${row.label || "this link"}`}>
              ✕
            </button>
          </div>
        ))}
        <button type="button" className="button button-outline" onClick={addLink}>
          + Add a link
        </button>
      </div>

      <label className="switch" style={{ marginBottom: 14 }}>
        <input type="checkbox" checked={form.published} onChange={(e) => set("published", e.target.checked)} />
        Published — visible on the public card
      </label>

      <div className="form-actions">
        <button type="button" className="button button-primary" disabled={busy} onClick={save}>
          {busy ? "Saving…" : event ? "Save changes" : "Create event"}
        </button>
        <button type="button" className="button btn-ghost" onClick={() => onDone(false)}>Cancel</button>
      </div>
    </div>
  );
}

function toLocalInput(parts) {
  if (!parts?.iso && !parts?.date) return "";
  return `${parts.iso || parts.date}T${parts.time || "00:00"}`;
}
