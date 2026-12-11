"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import MapPicker from "@/components/MapPicker";
import { PlatformIcon, PLATFORMS, iconForLink } from "@/components/icons";

const IDENTITY_FIELDS = [
  ["name", "Organisation name", "text"],
  ["directoryTag", "Directory tag (top right)", "text"],
  ["headline", "Headline", "textarea"],
  ["description", "Intro line", "textarea"],
  ["motto", "Footer motto", "text"]
];

const CONTACT_FIELDS = [
  ["phoneDisplay", "Phone (as displayed)", "text"],
  ["phoneE164", "Phone (E.164, for dialing)", "text"],
  ["whatsappE164", "WhatsApp (E.164)", "text"],
  ["whatsappLabel", "WhatsApp tile label", "text"],
  ["email", "Email", "text"]
];

let rowSeq = 0;
function newLinkRow() {
  rowSeq += 1;
  return { id: `row-${Date.now()}-${rowSeq}`, label: "", url: "" };
}

export default function SiteForm({ initialSite, notify }) {
  const router = useRouter();
  const [site, setSite] = useState(initialSite);
  const [busy, setBusy] = useState(false);

  function set(key, value) {
    setSite((s) => ({ ...s, [key]: value }));
  }

  function setLink(id, key, value) {
    setSite((s) => ({ ...s, links: (s.links || []).map((l) => (l.id === id ? { ...l, [key]: value } : l)) }));
  }
  function addLink() {
    setSite((s) => ({ ...s, links: [...(s.links || []), newLinkRow()] }));
  }
  function removeLink(id) {
    setSite((s) => ({ ...s, links: (s.links || []).filter((l) => l.id !== id) }));
  }

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    const payload = { ...site, location: site.location || { lat: null, lng: null, label: "" }, links: site.links || [] };
    const res = await fetch("/api/admin/site", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    setBusy(false);
    notify(data.message || data.error, !res.ok);
    if (res.ok) router.refresh();
  }

  const links = site.links || [];

  return (
    <form onSubmit={save}>
      <div className="panel">
        <h2>Identity</h2>
        <p className="panel-hint">Name and words shown at the top of the card. In the headline, wrap words in *stars* for emphasis.</p>
        <div className="form-grid cols-2">
          {IDENTITY_FIELDS.map(([key, labelText, type]) => (
            <div className="field" key={key} style={type === "textarea" ? { gridColumn: "1 / -1" } : undefined}>
              <label htmlFor={`site-${key}`}>{labelText}</label>
              {type === "textarea" ? (
                <textarea id={`site-${key}`} value={site[key] ?? ""} onChange={(e) => set(key, e.target.value)} />
              ) : (
                <input id={`site-${key}`} value={site[key] ?? ""} onChange={(e) => set(key, e.target.value)} />
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="panel">
        <h2>Contact</h2>
        <p className="panel-hint">Phone, WhatsApp and email power the tappable action tiles and the bottom bar.</p>
        <div className="form-grid cols-2">
          {CONTACT_FIELDS.map(([key, labelText]) => (
            <div className="field" key={key}>
              <label htmlFor={`site-${key}`}>{labelText}</label>
              <input id={`site-${key}`} value={site[key] ?? ""} onChange={(e) => set(key, e.target.value)} />
            </div>
          ))}
        </div>
      </div>

      <div className="panel">
        <h2>Location</h2>
        <p className="panel-hint">
          Search for the place, or click the map to drop an exact pin. Visitors who tap “Visit” get precise
          directions. The text below is the address shown on the card.
        </p>
        <MapPicker
          value={site.location && (Number.isFinite(Number(site.location.lat)) || site.location.label) ? site.location : { lat: null, lng: null, label: "" }}
          onChange={(location) => set("location", location)}
          label="Address / area (text shown on the card)"
        />
        <div className="field">
          <label htmlFor="site-address">Address text (kept for maps fallback &amp; the .vcf file)</label>
          <input
            id="site-address"
            value={site.address ?? ""}
            onChange={(e) => set("address", e.target.value)}
            placeholder="Janda, Namugongo, Wakiso District, Uganda"
          />
        </div>
      </div>

      <div className="panel">
        <h2>Links &amp; social accounts</h2>
        <p className="panel-hint">
          Anything with a URL: X, Instagram, Facebook, your website, a magazine feature, a partner page…
          Each row is one chip on the card — label first, link second. Leave both empty and it disappears.
        </p>
        <div className="links-editor">
          {links.map((row) => (
            <div className="link-row" key={row.id}>
              <span className="link-row-icon" aria-hidden="true">
                {row.url ? <PlatformIcon url={row.url} /> : PLATFORMS[iconForLink("https://example.com")] }
              </span>
              <div className="link-row-fields">
                <div className="field">
                  <label htmlFor={`lk-${row.id}-label`}>Label / what it is</label>
                  <input
                    id={`lk-${row.id}-label`}
                    value={row.label}
                    placeholder="e.g. X, Instagram, Feature in Daily Monitor"
                    onChange={(e) => setLink(row.id, "label", e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor={`lk-${row.id}-url`}>URL</label>
                  <input
                    id={`lk-${row.id}-url`}
                    value={row.url}
                    placeholder="https://…"
                    onChange={(e) => setLink(row.id, "url", e.target.value)}
                  />
                </div>
              </div>
              <button type="button" className="button btn-danger link-remove" onClick={() => removeLink(row.id)} aria-label={`Remove ${row.label || "this link"}`}>
                ✕
              </button>
            </div>
          ))}
        </div>
        <button type="button" className="button button-outline" onClick={addLink}>
          + Add a link
        </button>
      </div>

      <div className="form-actions">
        <button className="button button-primary" type="submit" disabled={busy}>
          {busy ? "Saving…" : "Save site details"}
        </button>
      </div>
    </form>
  );
}
