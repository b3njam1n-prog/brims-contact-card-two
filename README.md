# BRIMS Contact Card — dynamic card + owner portal

A compact, mobile-first contact card for **BRIMS Heritage Resource Centre** (Janda, Namugongo, Wakiso District, Uganda) with a built-in owner portal. All content is data-driven — the owner updates everything from `/admin`, never touching code.

## What's inside

- `/` — the public contact card
  - **Sticky event floater on top**: the closest or currently-running published event is the first thing every visitor sees, with a live countdown ("In 9 days") or a pulsing **Live now** badge. It polls every 60 s, so events go live/hide themselves automatically.
  - Contact quick tiles: Call, WhatsApp, Email, Visit (exact Google Maps directions from the saved pin) + one-tap **Save to contacts** (.vcf).
  - Event card with **poster** (tap to view full-size), Google Calendar + .ics invitation, "View location" map link and organiser links, "More dates" for further events.
  - **Past events slider**: the moment an event's end date passes it moves itself into the "Past events" slider — two poster cards at a time, swipe or arrows; once the archive holds more than two events the slider advances itself every 8 seconds (pauses while you hover or touch it, resumes when you leave). Tapping a card opens the full details — poster, date, **the description the admin typed**, location, organiser links. No extra admin step.
  - Social chips for **any** link the owner adds (X, Instagram, Facebook, website, magazine features, partner pages…) — equal-width boxes, each with its platform mark.
  - Vintage icon set over the clean paper background.
  - Page height is kept tight — it's a card, not a website.
- `/admin` — the owner portal (password protected, 12 h session)
  - **Events**: create / edit / publish / unpublish / delete; poster upload (auto-resized in the browser); **map location picker** (search a place or tap the map to drop an exact pin, OpenStreetMap, no API keys); **dynamic event links** ("Photo album", "Organiser's page" — label + URL rows); times handled in Kampala time (EAT, UTC+3); past events archive themselves automatically.
  - **Site details**: name, headline (`*stars*` = emphasis, new line = line break), intro, motto, phone / WhatsApp / email; **map picker + address text for the centre**; **dynamic links list** — add, edit, reorder-free, remove any account or publication, not just the known platforms.
  - **Password**: change the portal password.
- `data/site.json`, `data/events.json` — bundled seed content; also the local storage backend (see “Where your content lives”).
- `public/uploads/` — uploaded posters when running outside Netlify.
- `lib/storage.js` — the storage layer: Netlify Blobs when a Blobs context is reachable, local files everywhere else.

## Run locally / in the sandbox

```bash
npm install
npm run dev        # http://0.0.0.0:3000
```

Default portal password: **brims2026** (override with `BRIMS_ADMIN_PASSWORD` env var, then change it in the portal).

## Where your content lives (storage)

`lib/storage.js` picks the backend automatically — no configuration needed:

- **On Netlify**: all content (site details, events, password, uploaded posters) is stored in **Netlify Blobs** (store name `brims-content`). The app detects Blobs automatically at runtime — no env-var guessing — and edits/posters survive redeploys. Uploaded posters are served by `/api/media/<name>`.
- **Anywhere else** (local dev, VPS, Docker, any Node host with a persistent disk): content is written to `data/*.json` and posters to `public/uploads/`, served through the same `/api/media/<name>` route.

The bundled `data/*.json` files act as the seed/demo content on both backends: on a fresh deploy the card shows the samples until you save your own content in the portal.

### Troubleshooting: “the local data folder is not writable” on Netlify

That error means the app ended up in file mode on Netlify's read-only serverless disk, i.e. Blobs was not reachable. Fix it like this:

1. Open the site's function logs (your project → **Functions** / the deploy's function log) and find the line starting with `storage:` — it states the exact reason.
2. Add two environment variables (Site configuration → Environment variables) and redeploy:
   - `BRIMS_BLOBS_SITE_ID` — your project ID (Project configuration → General → Project information → Project ID / API ID).
   - `BRIMS_BLOBS_TOKEN` — a Netlify personal access token (avatar → **User settings → Applications → New access token**).
3. Redeploy (Deploys → Trigger deploy) and try a save again. The success line in the logs reads `storage: using Netlify Blobs (manual BRIMS_BLOBS_SITE_ID + BRIMS_BLOBS_TOKEN).`

## Deploying on Netlify (step by step)

1. **Put the code on GitHub** — create a repository and push this folder:
   ```bash
   git init && git add -A && git commit -m "BRIMS contact card v2"
   git remote add origin https://github.com/<you>/brims-contact-card.git
   git push -u origin main
   ```
2. **Netlify → Add new site → Import an existing project** → pick the repo. Netlify detects Next.js; `netlify.toml` already sets the build (`npm run build`) and the Next.js runtime plugin.
3. **Environment variables** (Site configuration → Environment variables):
   - `BRIMS_ADMIN_PASSWORD` — the initial portal password (do this before first login; otherwise the default `brims2026` seeds, and you change it in the portal right away).
   - `NEXT_PUBLIC_SITE_URL` — e.g. `https://brims-heritage.netlify.app` (final domain), used for share previews.
4. **Deploy**, then open `https://<your-site>.netlify.app/admin`, log in, **change the password** (Password tab), replace the sample events and site details with the real ones.
5. Test one admin save + one poster upload; redeploy the site (Deploys → Trigger deploy) and confirm the changes are still there — that is Netlify Blobs doing its job.
6. When everything looks right, point the old domain at the new site (or keep using the same `brims-heritage` site name by deploying this repo into it).

## Deploying elsewhere

Any Node host with a persistent disk (Render, Railway, Fly.io, a VPS): `npm run build && npm start`. The file-based backend keeps working as-is; no changes needed.

## Sample data

Events are seeded for demonstration: an upcoming "The Vintage Old School — End-of-Year Showcase" (with a generated sample poster and organiser links), an upcoming Children Heritage Camp, a draft "Heritage Open Day", and three past events that populate the "Past events" slider. They are placeholders — edit or delete them in the portal and publish real ones.
