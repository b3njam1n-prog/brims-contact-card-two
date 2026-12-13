/**
 * Content storage for the BRIMS contact card.
 *
 * Two backends, selected automatically:
 *  - Netlify Blobs when the server can reach a Blobs context — the normal case
 *    on Netlify (free, persistent; admin edits and uploaded posters survive
 *    redeploys).
 *  - The local `data/` folder (+ `public/uploads` for posters) anywhere else:
 *    local development, a VPS, Docker, any traditional Node host.
 *
 * Detection (re-resolved automatically):
 *  1. Automatic — create the store with no extra configuration and probe-read
 *     a key. Inside Netlify Functions the runtime injects the Blobs context,
 *     so this just works; there is no dependence on build-time env vars.
 *  2. Manual — if the automatic context is missing but the site defines
 *     BRIMS_BLOBS_SITE_ID + BRIMS_BLOBS_TOKEN (a Netlify personal access
 *     token), the store is created with that explicit configuration.
 *  3. Local filesystem when neither is available.
 *
 * Reliability rules:
 *  - The resolved store is cached briefly (TTL) and is dropped as soon as an
 *    operation fails, so the next call re-probes and picks up a refreshed
 *    runtime context or a new token without waiting for a redeploy.
 *  - Admin/mutation paths read with `strict: true`: when a store exists but a
 *    read fails, the request is refused instead of continuing with the bundled
 *    placeholder data — that prevents a broken read from ever being written
 *    back and overwriting the real content.
 *  - Public pages keep the graceful fallback (bundled seed content) so the
 *    card still renders during a storage hiccup.
 *
 * All helpers are async so the Blobs backend can be awaited uniformly.
 */

import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import { getStore as netlifyGetStore } from "@netlify/blobs";

const DATA_DIR = path.join(process.cwd(), "data");
const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");
const STORE_NAME = "brims-content";

const BLOBS_TTL_MS = 10 * 60 * 1000; // re-probe the context periodically
const DROP_DAMPEN_MS = 30 * 1000; // at most one cache drop per 30 s

const EXT_BY_TYPE = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp"
};
const TYPE_BY_EXT = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".svg": "image/svg+xml"
};

let blobsPromise = null;
let blobsResolvedAt = 0;
let blobsDroppedAt = 0;

/** A read of an unused key; throws when the runtime has no Blobs context. */
async function probeStore(store) {
  await store.get("__probe__");
  return store;
}

async function resolveBlobsStore() {
  // 1. Automatic context (the normal case inside Netlify Functions).
  try {
    const store = await probeStore(netlifyGetStore({ name: STORE_NAME }));
    console.log(`storage: using Netlify Blobs (automatic context, store "${STORE_NAME}").`);
    return store;
  } catch (autoError) {
    // 2. Explicit siteID + token, when the site provides them.
    const siteID = process.env.BRIMS_BLOBS_SITE_ID;
    const token = process.env.BRIMS_BLOBS_TOKEN;
    if (siteID && token) {
      try {
        const store = await probeStore(netlifyGetStore({ name: STORE_NAME, siteID, token }));
        console.log(`storage: using Netlify Blobs (manual BRIMS_BLOBS_SITE_ID + BRIMS_BLOBS_TOKEN, store "${STORE_NAME}").`);
        return store;
      } catch (manualError) {
        console.error(
          "storage: manual Blobs configuration (BRIMS_BLOBS_SITE_ID / BRIMS_BLOBS_TOKEN) failed.",
          manualError?.message || manualError
        );
      }
    } else {
      console.warn(
        "storage: no Netlify Blobs context on this server — using the local data folder (fine for local development).",
        `Reason: ${autoError?.message || autoError}`,
        "On a deployed site you can enable Blobs by setting the BRIMS_BLOBS_SITE_ID and BRIMS_BLOBS_TOKEN env vars (see README)."
      );
    }
  }
  return null;
}

function blobs() {
  if (!blobsPromise || Date.now() - blobsResolvedAt > BLOBS_TTL_MS) {
    blobsPromise = resolveBlobsStore().then((store) => {
      blobsResolvedAt = Date.now();
      return store;
    });
  }
  return blobsPromise;
}

/** Drop the cached store so the next storage call re-probes (fresh context / new token). */
function dropCachedStore() {
  if (Date.now() - blobsDroppedAt < DROP_DAMPEN_MS) return;
  blobsDroppedAt = Date.now();
  blobsPromise = null;
  blobsResolvedAt = 0;
}

/** Short version of an underlying error for user-facing messages. */
function briefReason(error) {
  const msg = String(error?.message || error || "unknown error").trim();
  return msg.length > 140 ? `${msg.slice(0, 140)}…` : msg;
}

/** Thrown by strict reads when a Blobs store exists but the read fails. */
export class BlobsReadError extends Error {
  constructor(key, cause) {
    super(
      `Netlify Blobs is not answering correctly right now (${briefReason(cause)}). ` +
        "For safety nothing was read, saved or changed — try again in a minute. " +
        "If it keeps failing, check the lines starting with \"storage:\" in your site's function logs."
    );
    this.name = "BlobsReadError";
    this.key = key;
    this.cause = cause;
  }
}

/**
 * Read a JSON document. Order: Blobs (wins when present) → bundled `data/<key>.json`
 * (ships the seed/demo content) → provided fallback.
 *
 * With `{ strict: true }`: when a Blobs store exists but reading it fails,
 * throw instead of falling back — used by admin/save paths so a broken read
 * can never be written back over the real content.
 */
export async function readJSON(key, fallback, options = {}) {
  const store = await blobs();
  if (store) {
    try {
      const raw = await store.get(key, { type: "text" });
      if (raw != null && raw !== "") return JSON.parse(raw);
    } catch (error) {
      console.warn(`storage: Blobs read failed for "${key}".`, error?.message || error);
      dropCachedStore();
      if (options?.strict) throw new BlobsReadError(key, error);
    }
  }
  try {
    const raw = await fs.readFile(path.join(DATA_DIR, `${key}.json`), "utf8");
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

/** Write a JSON document to Blobs when available, otherwise to data/<key>.json. */
export async function writeJSON(key, value) {
  const store = await blobs();
  if (store) {
    try {
      await store.setJSON(key, value);
      return;
    } catch (error) {
      console.error(`storage: Blobs write failed for "${key}".`, error?.message || error);
      dropCachedStore();
      throw new Error(
        `Netlify Blobs rejected the write (${briefReason(error)}). ` +
          "The save was cancelled, so your existing content was NOT changed. " +
          "Try again in a minute; if it keeps failing, check the function logs."
      );
    }
  }
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const full = path.join(DATA_DIR, `${key}.json`);
    const tmp = `${full}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(value, null, 2), "utf8");
    await fs.rename(tmp, full);
  } catch (error) {
    console.error(`storage: local write failed for "${key}".`, error?.message || error);
    dropCachedStore();
    throw new Error(localWriteHint(error, "the local data folder"));
  }
}

/** Clear, actionable message when a local write fails (read-only disk on serverless hosts). */
function localWriteHint(error, what) {
  const readonly = ["EROFS", "EACCES", "EPERM"].includes(error?.code);
  return readonly
    ? "Could not save — this server's disk is read-only and Netlify Blobs is not active. Check the function logs for the line starting with \"storage:\", and either redeploy from Git (so the Next.js runtime attaches Blobs) or set the BRIMS_BLOBS_SITE_ID and BRIMS_BLOBS_TOKEN env vars (see README)."
    : `Could not save — ${what} is not writable.`;
}

/**
 * Save an uploaded image and return the public URL that serves it.
 * Blobs mode stores the bytes in the store; local mode writes public/uploads.
 * Either way the URL is /api/media/<name>, served by app/api/media/[key]/route.js.
 */
export async function saveMedia(buffer, contentType) {
  const ext = EXT_BY_TYPE[contentType] || ".bin";
  const name = `poster-${Date.now()}-${crypto.randomBytes(4).toString("hex")}${ext}`;
  const store = await blobs();
  if (store) {
    try {
      await store.setJSON(`media/${name}`, {
        contentType,
        data: Buffer.from(buffer).toString("base64")
      });
      return `/api/media/${name}`;
    } catch (error) {
      console.error("storage: Blobs media write failed.", error?.message || error);
      dropCachedStore();
      throw new Error(
        `Netlify Blobs rejected the image upload (${briefReason(error)}). ` +
          "Nothing was changed — try again in a minute."
      );
    }
  }
  try {
    await fs.mkdir(UPLOAD_DIR, { recursive: true });
    await fs.writeFile(path.join(UPLOAD_DIR, name), Buffer.from(buffer));
    return `/api/media/${name}`;
  } catch (error) {
    console.error("storage: local media write failed.", error?.message || error);
    dropCachedStore();
    throw new Error(localWriteHint(error, "the uploads folder"));
  }
}

/** Read a stored image: { buffer, contentType } or null. */
export async function readMedia(name) {
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(name) || name.includes("..")) return null;
  const store = await blobs();
  if (store) {
    try {
      const doc = await store.get(`media/${name}`, { type: "json" });
      if (doc?.data) {
        return { buffer: Buffer.from(doc.data, "base64"), contentType: doc.contentType || TYPE_BY_EXT[path.extname(name)] || "application/octet-stream" };
      }
    } catch (error) {
      console.warn(`storage: Blobs media read failed for "${name}".`, error?.message || error);
      dropCachedStore();
    }
  }
  try {
    const buffer = await fs.readFile(path.join(UPLOAD_DIR, name));
    return { buffer, contentType: TYPE_BY_EXT[path.extname(name)] || "application/octet-stream" };
  } catch {
    return null;
  }
}
