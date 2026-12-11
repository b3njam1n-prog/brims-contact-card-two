import { readMedia } from "@/lib/storage";

export const dynamic = "force-dynamic";

/**
 * Serves uploaded posters from either backend:
 * Netlify Blobs when the image was stored there, otherwise public/uploads.
 */
export async function GET(request, { params }) {
  const { key } = await params;
  const media = await readMedia(String(key));
  if (!media) return new Response("Not found.", { status: 404 });

  return new Response(media.buffer, {
    headers: {
      "Content-Type": media.contentType,
      "Cache-Control": "public, max-age=31536000, immutable"
    }
  });
}
