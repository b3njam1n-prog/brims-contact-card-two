/**
 * Shared inline SVG icons — vintage / engraved style.
 * Thin strokes, small ornaments; colours come from the surrounding CSS.
 */
export const ICONS = {
  /* Vintage candlestick telephone */
  phone: (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M18 53h28" />
      <path d="M25 53v-7h14v7" />
      <path d="M32 46V25" />
      <circle cx="32" cy="38" r="7" />
      <circle cx="32" cy="38" r="2.6" />
      <path d="M26 38h-2.2M40.2 38H38M32 30.5v-2.2M32 47.5v-2.2" />
      <path d="M24 11h16" />
      <path d="M26 11v5a6 6 0 0 0 12 0v-5" />
      <circle cx="25" cy="9" r="3.2" />
      <circle cx="39" cy="9" r="3.2" />
      <path d="M29 55.5c1.8 1.2 4.2 1.2 6 0" />
    </svg>
  ),
  /* Speech bubble with an old handset */
  whatsapp: (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M32 8a24 24 0 0 0-20.6 36.2L8 56l12.3-3.2A24 24 0 1 0 32 8Z" />
      <path d="M24 22c-1.5 1.5-2 3.4-1 5.8 2.6 6.3 6.9 10.6 13.2 13.2 2.4 1 4.3.5 5.8-1 1.2-1.2 1.3-2.6.4-3.7l-3-3.4c-.9-1-2.2-1-3.4-.3l-1.6 1c-2.6-1.5-4.5-3.4-6-6l1-1.6c.7-1.2.7-2.5-.3-3.4l-3.4-3c-1.1-.9-2.5-.8-3.7.4Z" />
      <path d="M46.5 16.5c1.6 1 3 2.4 4 4" />
    </svg>
  ),
  /* Envelope with a wax seal */
  mail: (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M9 19h46v27H9z" />
      <path d="m10 21 22 16 22-16" />
      <circle cx="32" cy="38" r="3.6" />
      <path d="M9 46l14-11M55 46 41 35" />
    </svg>
  ),
  /* Map pin with an inner star */
  pin: (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M32 53S14 36 14 25a18 18 0 1 1 36 0C50 36 32 53 32 53Z" />
      <path d="M32 18l2.2 4.6 5 .7-3.6 3.6.9 5-4.5-2.4-4.5 2.4.9-5-3.6-3.6 5-.7Z" />
      <path d="M22 56.5c3.4 1.8 16.6 1.8 20 0" />
    </svg>
  ),
  /* Vintage calendar page */
  calendar: (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M12 14h40v40H12z" />
      <path d="M12 24h40" />
      <path d="M22 10v8M42 10v8" />
      <circle cx="32" cy="36" r="5" />
      <path d="M20 46h24" />
    </svg>
  ),
  /* Chain link */
  link: (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M27 37 37 27" />
      <path d="M30 20.5 34.5 16a10 10 0 0 1 14 14L44 34.5" />
      <path d="M34 43.5 29.5 48a10 10 0 0 1-14-14L20 29.5" />
    </svg>
  ),
  download: (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M32 10v30" />
      <path d="m20 30 12 12 12-12" />
      <path d="M12 50h40" />
    </svg>
  ),
  external: (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M14 14h14M14 14v36h36V36" />
      <path d="M36 12h16v16" />
      <path d="M52 12 30 34" />
    </svg>
  ),
  chevronLeft: (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M39 12 19 32l20 20" />
    </svg>
  ),
  chevronRight: (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M25 12l20 20-20 20" />
    </svg>
  )
};

/* Platform marks — simplified, single-stroke vintage renderings */
const PLATFORMS = {
  x: (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M14 13h9l28 38h-9Z" />
      <path d="M47 13 20 45" />
      <path d="M17 51 47 13" opacity="0" />
      <path d="M14 51h9" />
    </svg>
  ),
  instagram: (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <rect x="12" y="12" width="40" height="40" rx="10" />
      <circle cx="32" cy="32" r="9" />
      <circle cx="43" cy="21" r="2.4" />
      <path d="M17 15.5c-1.5 1.5-2.5 3.3-2.7 5.5" opacity="0.6" />
    </svg>
  ),
  facebook: (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r="20" />
      <path d="M36 20h-4a6 6 0 0 0-6 6v6h-4v8h4v10h8V40h4.5l1-8H34v-4c0-1.2.8-2 2-2h3.5Z" />
    </svg>
  ),
  tiktok: (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M33 12v26a10 10 0 1 1-8-9.8" />
      <path d="M33 12c1.5 6 6 10.5 12 11.5" />
      <circle cx="41" cy="45" r="7" opacity="0" />
    </svg>
  ),
  youtube: (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <rect x="8" y="17" width="48" height="30" rx="9" />
      <path d="M28 25.5 40 32 28 38.5Z" />
    </svg>
  ),
  linkedin: (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <rect x="12" y="12" width="40" height="40" rx="6" />
      <path d="M21 28v14" />
      <circle cx="21" cy="21.5" r="2.4" />
      <path d="M30 42V28" />
      <path d="M30 34c0-3.5 2.6-6 6-6s7 2 7 6.5V42" />
    </svg>
  ),
  whatsapp: (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M32 8a24 24 0 0 0-20.6 36.2L8 56l12.3-3.2A24 24 0 1 0 32 8Z" />
      <path d="M24 22c-1.5 1.5-2 3.4-1 5.8 2.6 6.3 6.9 10.6 13.2 13.2 2.4 1 4.3.5 5.8-1 1.2-1.2 1.3-2.6.4-3.7l-3-3.4c-.9-1-2.2-1-3.4-.3l-1.6 1c-2.6-1.5-4.5-3.4-6-6l1-1.6c.7-1.2.7-2.5-.3-3.4l-3.4-3c-1.1-.9-2.5-.8-3.7.4Z" />
    </svg>
  ),
  link: (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r="20" />
      <path d="M12 32h40" />
      <path d="M32 12c-6 6-9 13-9 20s3 14 9 20c6-6 9-13 9-20s-3-14-9-20Z" />
    </svg>
  )
};

/** Pick a platform mark from a URL; anything unknown falls back to a globe. */
export function iconForLink(url) {
  let host = "";
  try {
    host = new URL(String(url)).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return "link";
  }
  if (/(^|\.)x\.com$/.test(host) || /(^|\.)twitter\.com$/.test(host)) return "x";
  if (/instagram/.test(host)) return "instagram";
  if (/facebook|(^|\.)fb\.com$/.test(host)) return "facebook";
  if (/tiktok/.test(host)) return "tiktok";
  if (/youtube/.test(host)) return "youtube";
  if (/linkedin/.test(host)) return "linkedin";
  if (/wa\.me$|whatsapp/.test(host)) return "whatsapp";
  return "link";
}

export function PlatformIcon({ url }) {
  return PLATFORMS[iconForLink(url)] || PLATFORMS.link;
}

export { PLATFORMS };
