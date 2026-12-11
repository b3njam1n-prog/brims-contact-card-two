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
 * Detection (resolved once per server instance, then cached):
 *  1. Automatic — create the store with no extra configuration and probe-read
 *     a key. Inside Netlify Functions the runtime injects the Blobs context,
 *     so this just works; there is no dependence on build-time env vars like
 *     NETLIFY/CONTEXT being present at runtime.
 *  2. Manual — if the automatic context is missing but the site defines
 *     BRIMS_BLOBS_SITE_ID + BRIMS_BLOBS_TOKEN (a Netlify personal access
 *     token), the store is created with that explicit configuration. This is
 *     the guaranteed fallback on any host.
 *  3. Local filesystem when neither is available.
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
  if (!blobsPromise) blobsPromise = resolveBlobsStore();
  return blobsPromise;
}

/** Clear, actionable message when a local write fails (read-only disk on serverless hosts). */
function localWriteHint(error, what) {
  const readonly = ["EROFS", "EACCES", "EPERM"].includes(error?.code);
  return readonly
    ? "Could not save — this server's disk is read-only and Netlify Blobs is not active. Check the function logs for the line starting with \"storage:\", and either redeploy from Git (so the Next.js runtime attaches Blobs) or set the BRIMS_BLOBS_SITE_ID and BRIMS_BLOBS_TOKEN env vars (see README)."
    : `Could not save — ${what} is not writable.`;
}

/**
 * Read a JSON document. Order: Blobs (wins when present) → bundled `data/<key>.json`
 * (ships the seed/demo content) → provided fallback.
 */
export async function readJSON(key, fallback) {
  const store = await blobs();
  if (store) {
    try {
      const raw = await store.get(key, { type: "text" });
      if (raw != null && raw !== "") return JSON.parse(raw);
    } catch (error) {
      console.warn(`storage: Blobs read failed for "${key}".`, error?.message || error);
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
      throw new Error("Could not save — Netlify Blobs rejected the write. Please try again.");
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
    throw new Error(localWriteHint(error, "the local data folder"));
  }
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
      throw new Error("Could not upload — Netlify Blobs rejected the image. Please try again.");
    }
  }
  try {
    await fs.mkdir(UPLOAD_DIR, { recursive: true });
    await fs.writeFile(path.join(UPLOAD_DIR, name), Buffer.from(buffer));
    return `/api/media/${name}`;
  } catch (error) {
    console.error("storage: local media write failed.", error?.message || error);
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
    }
  }
  try {
    const buffer = await fs.readFile(path.join(UPLOAD_DIR, name));
    return { buffer, contentType: TYPE_BY_EXT[path.extname(name)] || "application/octet-stream" };
  } catch {
    return null;
  }
}
