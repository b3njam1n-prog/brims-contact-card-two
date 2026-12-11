"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Sticky top banner: the closest or currently running event is the first thing seen.
 * Polls for freshness so a "live" event appears without a manual reload.
 */
export default function NextEventFloater({ initial }) {
  const [event, setEvent] = useState(initial);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!initial) return;
    const tick = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(tick);
  }, [initial]);

  useEffect(() => {
    const poll = setInterval(async () => {
      try {
        const res = await fetch("/api/public/next-event", { cache: "no-store" });
        if (res.ok) setEvent(await res.json());
      } catch {}
    }, 60000);
    return () => clearInterval(poll);
  }, []);

  if (!event) return null;
  const start = new Date(event.start).getTime();
  const end = new Date(event.end).getTime();
  const isLive = now >= start && now <= end;

  const when = isLive
    ? "Happening now"
    : `In ${humanDelta(start - now)}`;

  return (
    <a
      className={`floater${isLive ? " is-live" : ""}`}
      href="#event"
      aria-label={`Next event: ${event.title}. ${when}`}
    >
      <span className={`float-badge${isLive ? "" : ""}`}>
        {isLive && <span className="float-dot" aria-hidden="true" />}
        {isLive ? "Live now" : "Next up"}
      </span>
      <span className="float-title">{event.title}</span>
      <span className="float-when">{when}</span>
      <span className="float-arrow" aria-hidden="true">▾</span>
    </a>
  );
}

function humanDelta(ms) {
  const mins = Math.round(ms / 60000);
  if (mins < 1) return "moments";
  if (mins < 60) return `${mins} min`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} hr${hours === 1 ? "" : "s"}`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days} day${days === 1 ? "" : "s"}`;
  const months = Math.round(days / 30);
  return `${months} mo`;
}
