/**
 * Content storage for the BRIMS contact card.
 *
 * Two backends, selected automatically:
 *  - Netlify Blobs when the app runs on Netlify (free, persistent — admin edits
 *    and uploaded posters survive redeploys).
 *  - The local `data/` folder (+ `public/uploads` for posters) anywhere else:
 *    local development, a VPS, Docker, any traditional Node host.
 *
 * All helpers are async so the Blobs backend can be awaited uniformly.
 */

import fs from "fs/promises";
import path from "path";
import crypto from "crypto";

const DATA_DIR = path.join(process.cwd(), "data");
const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");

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

/**
 * Resolve (once per server instance) to a Netlify Blobs store, or null when
 * unavailable. `NETLIFY_BLOBS=1` forces the check (handy for netlify dev).
 */
function blobs() {
  if (!blobsPromise) {
    blobsPromise = (async () => {
      try {
        const onNetlify = process.env.NETLIFY === "true";
        const forced = process.env.NETLIFY_BLOBS === "1";
        if (!onNetlify && !forced) return null;
        const mod = await import("@netlify/blobs");
        const getStore = mod.getStore || mod.default?.getStore;
        if (!getStore) return null;
        const store = getStore({ name: "brims-content" });
        // Probe: throws when the runtime has no Blobs context attached.
        await store.get("__probe__");
        return store;
      } catch (error) {
        console.warn("storage: Netlify Blobs unavailable — using the local filesystem.", error?.message || error);
        return null;
      }
    })();
  }
  return blobsPromise;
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
    throw new Error("Could not save — the local data folder is not writable.");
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
    throw new Error("Could not upload — the uploads folder is not writable.");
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
