"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { fmtDate } from "@/lib/events";
import { eventLinksOf, mapsUrl } from "@/lib/events";
import { ICONS } from "@/components/icons";

/**
 * "Past events" slider — two cards at a time, poster + name.
 * An event lands here automatically once its end date has passed; the admin
 * does nothing extra. Tapping a card opens the same information in a light
 * panel, including the description the admin typed for the event.
 * When the archive holds more than two events, the slider advances itself
 * every 8 seconds (pauses on hover/touch, while the popup is open, and for
 * reduced-motion users); arrows and swipes still work at any time.
 */
export default function PastEventsSlider({ past }) {
  const trackRef = useRef(null);
  const sliderRef = useRef(null);
  const manualAtRef = useRef(0);
  const [canScroll, setCanScroll] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [openEvent, setOpenEvent] = useState(null);

  const items = useMemo(
    () =>
      past.map((event) => ({
        id: event.id,
        title: event.title,
        poster: event.poster || "",
        dateLine: fmtDate(event.start),
        description: (event.description || "").trim(),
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

  /* Hover/touch pause, tracked with NATIVE listeners. Native mouseenter
     provably fires on every real pointer crossing, while the synthetic
     React onMouseEnter proved unreliable in this environment. */
  useEffect(() => {
    const root = sliderRef.current;
    if (!root) return;
    const pause = () => setUserPaused(true);
    const resume = () => setUserPaused(false);
    const touchPause = () => {
      manualAtRef.current = Date.now();
      setUserPaused(true);
    };
    root.addEventListener("mouseenter", pause);
    root.addEventListener("mouseleave", resume);
    root.addEventListener("touchstart", touchPause, { passive: true });
    root.addEventListener("touchend", resume);
    return () => {
      root.removeEventListener("mouseenter", pause);
      root.removeEventListener("mouseleave", resume);
      root.removeEventListener("touchstart", touchPause);
      root.removeEventListener("touchend", resume);
    };
  }, []);

  /* Auto-advance every 8 s once the archive holds more than two events.
     A manual swipe or arrow click pushes the next automatic step 6 s away,
     so the slider never fights the visitor's hand. */
  const autoAdvance = items.length > 2 && canScroll && !userPaused && !openEvent;
  useEffect(() => {
    if (!autoAdvance) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => {
      const track = trackRef.current;
      if (!track || Date.now() - manualAtRef.current < 6000) return;
      const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 8;
      if (atEnd) track.scrollTo({ left: 0, behavior: "smooth" });
      else track.scrollBy({ left: track.clientWidth, behavior: "smooth" });
    }, 8000);
    return () => clearInterval(id);
  }, [autoAdvance]);

  function nudge(direction) {
    const track = trackRef.current;
    if (!track) return;
    manualAtRef.current = Date.now();
    track.scrollBy({ left: direction * track.clientWidth, behavior: "smooth" });
  }

  if (items.length === 0) return null;

  return (
    <section className="past-block" aria-label="Past events">
      <div className="event-heading">
        <h2>Past events</h2>
        <span className="count">{items.length} in the archive</span>
      </div>

      <div
        className="past-slider"
        ref={sliderRef}
      >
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
              {openEvent.description && <p className="event-desc">{openEvent.description}</p>}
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
