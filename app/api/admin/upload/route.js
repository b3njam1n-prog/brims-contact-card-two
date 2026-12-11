import { requireAdmin, ok, fail } from "@/lib/api-helpers";
import { saveMedia } from "@/lib/storage";

const MAX_BYTES = 6 * 1024 * 1024;
const TYPES = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp"
};

/** Poster upload: client sends an already-downscaled JPEG/PNG/WebP. */
export async function POST(request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  let form;
  try {
    form = await request.formData();
  } catch {
    return fail("Upload failed — could not read the file.");
  }

  const file = form.get("file");
  if (!file || typeof file === "string") return fail("Choose a poster image to upload.");
  const type = file.type;
  if (!TYPES[type]) return fail("Use a JPG, PNG or WebP image.");
  if (file.size > MAX_BYTES) return fail("Poster is too large — keep it under 6 MB.");

  const buffer = Buffer.from(await file.arrayBuffer());
  if (!looksLikeImage(buffer, type)) return fail("That file does not look like a valid image.");

  try {
    const url = await saveMedia(buffer, type);
    return ok({ url, message: "Poster uploaded." });
  } catch (error) {
    return fail(error?.message || "Upload failed — could not store the image.", 500);
  }
}

function looksLikeImage(buffer, type) {
  if (type === "image/jpeg") return buffer[0] === 0xff && buffer[1] === 0xd8;
  if (type === "image/png") return buffer[0] === 0x89 && buffer[1] === 0x50;
  if (type === "image/webp") return buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP";
  return false;
}
