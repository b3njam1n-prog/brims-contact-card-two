import { NextResponse } from "next/server";
import { getEvents } from "@/lib/store";
import { featuredEvent, eventDateLine, googleCalendarUrl } from "@/lib/events";

export const dynamic = "force-dynamic";

/** Fresh "closest or active event" for the floater — polled every 60s by the page. */
export async function GET() {
  const event = featuredEvent(await getEvents());
  if (!event) return NextResponse.json(null);
  return NextResponse.json({
    id: event.id,
    title: event.title,
    description: event.description,
    poster: event.poster,
    venue: event.venue,
    address: event.address,
    start: event.start,
    end: event.end,
    dateLine: eventDateLine(event),
    googleUrl: googleCalendarUrl(event)
  });
}
