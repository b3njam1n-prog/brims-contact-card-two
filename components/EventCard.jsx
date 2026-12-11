"use client";

import { useEffect, useState } from "react";
import { ICONS } from "@/components/icons";

/** Tap the poster to view it full-size (event posters are the shareable artwork). */
export default function EventCard({ event, isLive }) {
  const [zoom, setZoom] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (!zoom) return;
    const onKey = (e) => e.key === "Escape" && setZoom(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoom]);

  const longDesc = (event.description || "").length > 180;
  /* Location in words — the admin-entered place name, falling back to venue · address. */
  const whereWords =
    event.locationLabel || [event.venue, event.address].filter(Boolean).join(" · ");

  return (
    <>
      <article className={`event-card${event.poster ? " has-poster" : ""}`}>
        {event.poster && (
          <button
            type="button"
            className="event-poster"
            onClick={() => setZoom(true)}
            aria-label="View event poster full size"
          >
            <img src={event.poster} alt={`Poster for ${event.title}`} loading="lazy" />
            <span className="poster-zoom" aria-hidden="true">View poster ⤢</span>
          </button>
        )}
        <div className="event-body">
          <span className={`status-pill ${isLive ? "live" : "upcoming"}`}>
            {isLive ? "● Happening now" : "Upcoming appearance"}
          </span>
          <h3>{event.title}</h3>
          <p className="event-when">{event.dateLine}</p>
          {event.description && (
            <p className={`event-desc${longDesc && !expanded ? " clamped" : ""}`}>{event.description}</p>
          )}
          {longDesc && (
            <button type="button" className="desc-toggle" onClick={() => setExpanded(!expanded)}>
              {expanded ? "Show less" : "Read more"}
            </button>
          )}
          <div className="event-actions">
            <a className="button button-primary" href={event.googleUrl} target="_blank" rel="noopener">
              <span className="evt-full">Add to Google Calendar ↗</span>
              <span className="evt-compact">Calendar ↗</span>
            </a>
            {/* Download + View on map travel as one glued pair, so the location
                name can never push the map button off their shared line. */}
            <span className="dl-map-row">
              <a className="button button-outline" href={`/api/events/${event.id}/ics`}>
                <span className="evt-full">Download invitation ↓</span>
                <span className="evt-compact">Download ↓</span>
              </a>
              {event.map && (
                <a className="button button-outline" href={event.map} target="_blank" rel="noopener">
                  {ICONS.pin}
                  <span className="evt-full">View on map ↗</span>
                  <span className="evt-compact">View map ↗</span>
                </a>
              )}
            </span>
            {/* Location in words on its own full-width line — wraps onto a
                second line when the admin-entered address is long. */}
            {whereWords && <p className="event-where">{whereWords}</p>}
          </div>

          {event.links?.length > 0 && (
            <div className="event-links">
              <p className="eyebrow">From the organisers</p>
              {event.links.map((l) => (
                <a key={l.id} className="event-link-row" href={l.url} target="_blank" rel="noopener">
                  <span className="event-link-label">{l.label || l.url}</span>
                  <span className="event-link-go" aria-hidden="true">↗</span>
                </a>
              ))}
            </div>
          )}
        </div>
      </article>
      {zoom && (
        <div className="lightbox" role="dialog" aria-label="Event poster" onClick={() => setZoom(false)}>
          <button type="button" className="lb-close" aria-label="Close poster view" onClick={() => setZoom(false)}>
            Close ✕
          </button>
          <img src={event.poster} alt={`Poster for ${event.title}`} />
        </div>
      )}
    </>
  );
}
