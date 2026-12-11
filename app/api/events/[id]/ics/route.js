import { getEvents } from "@/lib/store";
import { buildICS } from "@/lib/events";

export const dynamic = "force-dynamic";

export async function GET(request, { params }) {
  const { id } = await params;
  const event = (await getEvents()).find((e) => e.id === id && e.published);
  if (!event) return new Response("Event not found.", { status: 404 });

  return new Response(buildICS(event), {
    headers: {
      "Content-Type": "text/calendar;charset=utf-8",
      "Content-Disposition": `attachment; filename="BRIMS-event.ics"`,
      "Cache-Control": "no-store"
    }
  });
}
