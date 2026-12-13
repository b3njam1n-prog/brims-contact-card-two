import { getSite, saveSite } from "@/lib/store";
import { sanitizeLinks } from "@/lib/events";
import { requireAdmin, ok, fail } from "@/lib/api-helpers";

const ALLOWED = new Set([
  "name", "shortName", "eyebrow", "headline", "description", "motto",
  "directoryTag", "phoneDisplay", "phoneE164", "whatsappE164", "whatsappLabel",
  "email", "address", "website", "websiteLabel"
]);
const SOCIAL_ALLOWED = new Set(["x", "xLabel", "instagram", "instagramLabel", "facebook", "facebookLabel", "ucoma", "ucomaLabel"]);

function sanitizeLocation(location) {
  if (!location || typeof location !== "object") return undefined;
  const lat = Number(location.lat);
  const lng = Number(location.lng);
  return {
    lat: Number.isFinite(lat) ? lat : null,
    lng: Number.isFinite(lng) ? lng : null,
    label: String(location.label ?? "").slice(0, 200)
  };
}

export async function GET(request) {
  try {
    const denied = await requireAdmin(request);
    if (denied) return denied;
    return ok({ site: await getSite({ strict: true }) });
  } catch (error) {
    return fail(`Server error: ${error?.message || "unexpected failure"}`, 500);
  }
}

export async function PUT(request) {
  try {
    const denied = await requireAdmin(request);
    if (denied) return denied;

    const body = await request.json().catch(() => ({}));
  const patch = {};
  for (const key of ALLOWED) {
    if (typeof body?.[key] === "string") patch[key] = body[key].trim();
  }
  if (body?.social && typeof body.social === "object") {
    const social = {};
    for (const key of SOCIAL_ALLOWED) {
      if (typeof body.social[key] === "string") social[key] = body.social[key].trim();
    }
    patch.social = social;
  }
  if (body?.links !== undefined) patch.links = sanitizeLinks(body.links, 12);
  const location = sanitizeLocation(body?.location);
  if (location) patch.location = location;

  const site = await saveSite(patch);
  return ok({ site, message: "Site details saved. The contact card is updated." });
  } catch (error) {
    return fail(`Could not save the site details: ${error?.message || "unexpected failure"}`, 500);
  }
}
