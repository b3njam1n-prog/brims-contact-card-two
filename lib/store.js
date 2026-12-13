import { readJSON, writeJSON } from "./storage";
import { sanitizeLinks } from "./events";

/**
 * Async content store on top of lib/storage (Netlify Blobs on Netlify,
 * data/*.json files everywhere else). Mirrors the original site's
 * content/site.json + content/event.json pattern.
 */

export const DEFAULT_SITE = {
  name: "BRIMS Heritage Resource Centre",
  shortName: "BRIMS",
  eyebrow: "A living archive of everyday history",
  headline: "The past has\n*a place here.*",
  description:
    "Discover the objects, tools and technologies that tell the story of how we lived, worked and connected across generations.",
  motto: "Preserve the memory. Keep the story moving.",
  directoryTag: "Heritage directory / Uganda",
  phoneDisplay: "+256 772 446 323",
  phoneE164: "+256772446323",
  whatsappE164: "+256772446323",
  whatsappLabel: "WhatsApp",
  email: "brimsheritage@gmail.com",
  address: "Janda, Namugongo, Wakiso District, Uganda",
  website: "https://brimsheritage.org/",
  websiteLabel: "brimsheritage.org",
  social: {
    x: "https://x.com/BRIMSHERITAGE",
    xLabel: "@BRIMSHERITAGE",
    instagram: "https://www.instagram.com/brims_heritage/",
    instagramLabel: "@brims_heritage",
    facebook: "https://www.facebook.com/BRIMScollectibles/",
    facebookLabel: "BRIMS Collectibles",
    ucoma:
      "https://ucoma.or.ug/2025/02/17/brims-heritage-resource-centre/",
    ucomaLabel: "UCOMA profile"
  },
  location: { lat: 0.0706, lng: 32.6444, label: "Janda, Namugongo, Wakiso District, Uganda" },
  links: [
    { id: "x", label: "X", url: "https://x.com/BRIMSHERITAGE" },
    { id: "instagram", label: "Instagram", url: "https://www.instagram.com/brims_heritage/" },
    { id: "facebook", label: "Facebook", url: "https://www.facebook.com/BRIMScollectibles/" },
    { id: "website", label: "Website", url: "https://brimsheritage.org/" },
    { id: "ucoma", label: "UCOMA", url: "https://ucoma.or.ug/2025/02/17/brims-heritage-resource-centre/" }
  ]
};

function sanitizeLocation(location) {
  const fallback = DEFAULT_SITE.location;
  if (!location || typeof location !== "object") return fallback;
  const lat = Number(location.lat);
  const lng = Number(location.lng);
  return {
    lat: Number.isFinite(lat) ? lat : null,
    lng: Number.isFinite(lng) ? lng : null,
    label: String(location.label ?? fallback.label ?? "").slice(0, 200)
  };
}

/** New dynamic `links` list; falls back to the legacy fixed social fields. */
function migrateLinks(site) {
  if (Array.isArray(site.links)) {
    return sanitizeLinks(site.links, 12);
  }
  const legacy = [
    [site.social?.xLabel || "X", site.social?.x],
    [site.social?.instagramLabel || "Instagram", site.social?.instagram],
    [site.social?.facebookLabel || "Facebook", site.social?.facebook],
    [site.websiteLabel || "Website", site.website],
    [site.social?.ucomaLabel || "UCOMA", site.social?.ucoma]
  ];
  return legacy
    .filter(([, url]) => url)
    .map(([label, url], index) => ({ id: `legacy-${index}`, label: String(label).slice(0, 80), url: String(url) }));
}

export async function getSite(options) {
  const site = await readJSON("site", null, options);
  const merged = { ...DEFAULT_SITE, ...(site || {}), social: { ...DEFAULT_SITE.social, ...((site || {}).social || {}) } };
  merged.location = sanitizeLocation(site?.location);
  merged.links = migrateLinks(merged);
  return merged;
}

export async function saveSite(patch) {
  // Strict read: if the storage backend is failing, refuse to save rather
  // than write placeholder data over the owner's real content.
  const current = await getSite({ strict: true });
  const next = { ...current, ...patch, social: { ...current.social, ...(patch.social || {}) } };
  next.location = sanitizeLocation(patch.location !== undefined ? patch.location : current.location);
  next.links = sanitizeLinks(patch.links !== undefined ? patch.links : current.links, 12);
  await writeJSON("site", next);
  return next;
}

export async function getEvents(options) {
  const events = await readJSON("events", [], options);
  return Array.isArray(events) ? events : [];
}

export async function saveEvents(events) {
  await writeJSON("events", events);
}

export function slugId(title) {
  const base = String(title || "event")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 48);
  return `${base || "event"}-${Math.random().toString(36).slice(2, 8)}`;
}

export const TZ = "Africa/Kampala";
