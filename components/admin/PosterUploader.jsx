"use client";

import { useRef, useState } from "react";

/**
 * Poster uploader: downsizes the image in the browser (max 1400px, JPEG ~0.85)
 * before sending, so uploads stay small and the card stays fast.
 */
export default function PosterUploader({ value, onChange }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const [error, setError] = useState("");

  async function handleFile(file) {
    setError("");
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
      setError("Use a JPG, PNG or WebP image.");
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      setError("Image is too large — keep it under 12 MB.");
      return;
    }
    setBusy(true);
    try {
      const blob = await downscale(file);
      const form = new FormData();
      form.append("file", blob, "poster.jpg");
      const res = await fetch("/api/admin/upload", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) setError(data.error || "Upload failed.");
      else onChange(data.url);
    } catch {
      setError("Upload failed — network error.");
    }
    setBusy(false);
  }

  return (
    <div>
      <div
        className={`uploader${drag ? " drag" : ""}`}
        role="button"
        tabIndex={0}
        aria-label="Upload event poster"
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); handleFile(e.dataTransfer.files?.[0]); }}
      >
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt="Event poster preview" />
        ) : (
          <p className="up-hint">
            <strong>Drop a poster here</strong> or tap to choose an image.<br />
            JPG / PNG / WebP — resized to 1400px automatically. Portrait 4:5 works best.
          </p>
        )}
        {busy && <p className="up-hint">Uploading…</p>}
        {error && <p className="err" role="alert">{error}</p>}
      </div>
      {value && (
        <div className="form-actions">
          <button type="button" className="button btn-ghost" onClick={() => onChange("")}>Remove poster</button>
          <button type="button" className="button button-outline" onClick={() => inputRef.current?.click()}>Replace</button>
        </div>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        hidden
        onChange={(e) => handleFile(e.target.files?.[0])}
      />
    </div>
  );
}

/** Canvas downscale; falls back to the original file if the canvas path fails. */
async function downscale(file) {
  try {
    const bitmap = await createImageBitmap(file);
    const maxSide = 1400;
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    if (scale >= 1 && file.type === "image/jpeg" && file.size < 800 * 1024) return file;
    const w = Math.round(bitmap.width * scale);
    const h = Math.round(bitmap.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    canvas.getContext("2d").drawImage(bitmap, 0, 0, w, h);
    return await new Promise((resolve) =>
      canvas.toBlob((b) => resolve(b || file), "image/jpeg", 0.85)
    );
  } catch {
    return file;
  }
}
