"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { fmtDate } from "@/lib/events";
import { eventLinksOf, mapsUrl } from "@/lib/events";
import { ICONS } from "@/components/icons";

/**
 * "Past events" slider — two cards at a time, poster + name.
 * An event lands here automatically once its end date has passed; the admin
 * does nothing extra. Tapping a card opens the same information in a light panel.
 */
export default function PastEventsSlider({ past }) {
  const trackRef = useRef(null);
  const [canScroll, setCanScroll] = useState(false);
  const [openEvent, setOpenEvent] = useState(null);

  const items = useMemo(
    () =>
      past.map((event) => ({
        id: event.id,
        title: event.title,
        poster: event.poster || "",
        dateLine: fmtDate(event.start),
        venue: event.venue || "",
        address: event.location?.label || event.address || "",
        locationLabel:
          event.location?.label ||
          [event.venue, event.address].filter(Boolean).join(" · "),
        links: eventLinksOf(event).filter((l) => l.url),
        map: mapsUrl(event.location?.lat != null ? event.location : (event.location?.label || event.address || event.venue || ""))
      })),
    [past]
  );

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const update = () => setCanScroll(track.scrollWidth > track.clientWidth + 8);
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [items.length]);

  useEffect(() => {
    if (!openEvent) return;
    const onKey = (e) => e.key === "Escape" && setOpenEvent(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openEvent]);

  function nudge(direction) {
    const track = trackRef.current;
    if (!track) return;
    track.scrollBy({ left: direction * track.clientWidth, behavior: "smooth" });
  }

  if (items.length === 0) return null;

  return (
    <section className="past-block" aria-label="Past events">
      <div className="event-heading">
        <h2>Past events</h2>
        <span className="count">{items.length} in the archive</span>
      </div>

      <div className="past-slider">
        {canScroll && (
          <button type="button" className="past-nav past-nav-left" onClick={() => nudge(-1)} aria-label="Previous past events">
            {ICONS.chevronLeft}
          </button>
        )}
        <div className="past-track" ref={trackRef}>
          {items.map((item) => (
            <article className="past-card" key={item.id}>
              <button
                type="button"
                className="past-poster"
                onClick={() => setOpenEvent(item)}
                aria-label={`See details of ${item.title}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.poster || "/assets/no-poster.svg"} alt="" loading="lazy" />
                <span className="past-open" aria-hidden="true">Details</span>
              </button>
              <h3 className="past-title" title={item.title}>{item.title}</h3>
            </article>
          ))}
        </div>
        {canScroll && (
          <button type="button" className="past-nav past-nav-right" onClick={() => nudge(1)} aria-label="Next past events">
            {ICONS.chevronRight}
          </button>
        )}
      </div>

      {openEvent && (
        <div className="past-modal" role="dialog" aria-label={`${openEvent.title} — details`} onClick={() => setOpenEvent(null)}>
          <div className="past-modal-card" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="lb-close" onClick={() => setOpenEvent(null)} aria-label="Close">
              Close ✕
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="past-modal-poster" src={openEvent.poster || "/assets/no-poster.svg"} alt={`Poster of ${openEvent.title}`} />
            <div className="past-modal-body">
              <span className="status-pill past-pill">Past event</span>
              <h3>{openEvent.title}</h3>
              <p className="event-when">{openEvent.dateLine}</p>
              {openEvent.map ? (
                <>
                  <a className="button button-outline" href={openEvent.map} target="_blank" rel="noopener">
                    {ICONS.pin} View on map ↗
                  </a>
                  {openEvent.locationLabel && <p className="event-where">{openEvent.locationLabel}</p>}
                </>
              ) : (
                (openEvent.venue || openEvent.address) && (
                  <p className="event-where">{[openEvent.venue, openEvent.address].filter(Boolean).join(" · ")}</p>
                )
              )}
              {openEvent.links.length > 0 && (
                <div className="event-links">
                  <p className="eyebrow">From the organisers</p>
                  {openEvent.links.map((l) => (
                    <a key={l.id} className="event-link-row" href={l.url} target="_blank" rel="noopener">
                      <span className="event-link-label">{l.label || l.url}</span>
                      <span className="event-link-go" aria-hidden="true">↗</span>
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
