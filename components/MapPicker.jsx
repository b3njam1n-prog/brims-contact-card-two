"use client";

import { useEffect, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";

const NOMINATIM = "https://nominatim.openstreetmap.org";

const PIN_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 42" width="30" height="42">
  <path d="M15 41S3 28 3 15a12 12 0 1 1 24 0C27 28 15 41 15 41Z" fill="#7d5a37" stroke="#38291f" stroke-width="1.5"/>
  <circle cx="15" cy="15" r="5" fill="#f4ebdd"/>
</svg>`;

/**
 * Map location picker (OpenStreetMap + Leaflet, no API keys).
 * value: { lat, lng, label } — null coords means "no pin yet".
 * Visitors get exact Google Maps directions from the saved pin.
 */
export default function MapPicker({ value, onChange, height = 250, label = "Location" }) {
  const mapNodeRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const leafletRef = useRef(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const [search, setSearch] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchNote, setSearchNote] = useState("");
  const [mapError, setMapError] = useState("");
  const [ready, setReady] = useState(false);

  const lat = Number(value?.lat);
  const lng = Number(value?.lng);
  const hasPin = Number.isFinite(lat) && Number.isFinite(lng);
  const valueRef = useRef(value);
  valueRef.current = value;

  useEffect(() => {
    let cancelled = false;
    let map = null;

    (async () => {
      try {
        const L = (await import("leaflet")).default;
        if (cancelled || !mapNodeRef.current) return;
        leafletRef.current = L;

        const initial = valueRef.current;
        const startLat = Number.isFinite(Number(initial?.lat)) ? Number(initial.lat) : 0.78;
        const startLng = Number.isFinite(Number(initial?.lng)) ? Number(initial.lng) : 32.6;
        const startZoom = Number.isFinite(Number(initial?.lat)) ? 15 : 7;

        map = L.map(mapNodeRef.current, {
          center: [startLat, startLng],
          zoom: startZoom,
          scrollWheelZoom: false,
          attributionControl: true
        });
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        }).addTo(map);

        const pin = L.divIcon({ className: "map-pin-wrap", html: PIN_SVG, iconSize: [30, 42], iconAnchor: [15, 40] });

        const placeMarker = (lat2, lng2) => {
          if (!markerRef.current) {
            markerRef.current = L.marker([lat2, lng2], { icon: pin, draggable: true }).addTo(map);
            markerRef.current.on("dragend", () => {
              const p = markerRef.current.getLatLng();
              commit(p.lat, p.lng, true);
            });
          } else {
            markerRef.current.setLatLng([lat2, lng2]);
          }
        };

        map.on("click", (e) => {
          placeMarker(e.latlng.lat, e.latlng.lng);
          commit(e.latlng.lat, e.latlng.lng, true);
        });

        if (Number.isFinite(Number(initial?.lat)) && Number.isFinite(Number(initial?.lng))) {
          placeMarker(Number(initial.lat), Number(initial.lng));
        }

        mapRef.current = map;
        setReady(true);
        setTimeout(() => map && map.invalidateSize(), 120);
      } catch {
        if (!cancelled) setMapError("Map could not load — you can still type the address below.");
      }
    })();

    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        markerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function commit(lat2, lng2, reverseGeocode) {
    const current = valueRef.current || {};
    onChangeRef.current({
      lat: Number(lat2.toFixed(6)),
      lng: Number(lng2.toFixed(6)),
      label: current.label || `${lat2.toFixed(5)}, ${lng2.toFixed(5)}`
    });
    if (reverseGeocode) reverseLabel(lat2, lng2);
  }

  async function reverseLabel(lat2, lng2) {
    try {
      const res = await fetch(`${NOMINATIM}/reverse?format=jsonv2&lat=${lat2}&lon=${lng2}&zoom=17&addressdetails=1`);
      if (!res.ok) return;
      const data = await res.json();
      const name = data?.display_name;
      if (name) onChangeRef.current({ lat: Number(lat2.toFixed(6)), lng: Number(lng2.toFixed(6)), label: name });
    } catch {
      /* offline — keep whatever label is set */
    }
  }

  async function runSearch(e) {
    e?.preventDefault();
    const query = search.trim();
    if (!query) return;
    setSearching(true);
    setSearchNote("");
    try {
      const res = await fetch(`${NOMINATIM}/search?format=jsonv2&limit=5&accept-language=en&q=${encodeURIComponent(query)}`);
      if (!res.ok) throw new Error("bad status");
      const data = await res.json();
      setResults(Array.isArray(data) ? data : []);
      if (!Array.isArray(data) || data.length === 0) setSearchNote("No places matched — try a nearby town or drop a pin on the map instead.");
    } catch {
      setSearchNote("Search is unreachable right now — drop a pin on the map instead.");
    } finally {
      setSearching(false);
    }
  }

  function pickResult(item) {
    const lat2 = Number(item.lat);
    const lng2 = Number(item.lon);
    setResults([]);
    setSearch("");
    if (mapRef.current && leafletRef.current) {
      mapRef.current.setView([lat2, lng2], 16);
      if (markerRef.current) markerRef.current.setLatLng([lat2, lng2]);
      else {
        const L = leafletRef.current;
        markerRef.current = L.marker([lat2, lng2], {
          icon: L.divIcon({ className: "map-pin-wrap", html: PIN_SVG, iconSize: [30, 42], iconAnchor: [15, 40] }),
          draggable: true
        }).addTo(mapRef.current);
        markerRef.current.on("dragend", () => {
          const p = markerRef.current.getLatLng();
          commit(p.lat, p.lng, true);
        });
      }
    }
    onChangeRef.current({
      lat: Number(lat2.toFixed(6)),
      lng: Number(lng2.toFixed(6)),
      label: item.display_name || `${lat2}, ${lng2}`
    });
  }

  function setLabel(label2) {
    onChangeRef.current({
      lat: hasPin ? lat : null,
      lng: hasPin ? lng : null,
      label: label2
    });
  }

  function clearPin() {
    if (markerRef.current) {
      markerRef.current.remove();
      markerRef.current = null;
    }
    onChangeRef.current({ lat: null, lng: null, label: "" });
    setResults([]);
  }

  return (
    <div className="map-picker">
      <div className="map-search">
        <input
          type="text"
          value={search}
          placeholder="Search a place, street or town…"
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && runSearch(e)}
          aria-label="Search for a place"
        />
        <button type="button" className="button button-outline" onClick={runSearch} disabled={searching}>
          {searching ? "Searching…" : "Search"}
        </button>
      </div>

      {searchNote && <p className="map-note">{searchNote}</p>}
      {results.length > 0 && (
        <ul className="map-results">
          {results.map((item, i) => (
            <li key={`${item.place_id ?? i}`}>
              <button type="button" onClick={() => pickResult(item)}>
                {item.display_name}
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="map-canvas" style={{ height }} data-ready={ready ? "1" : "0"}>
        <div ref={mapNodeRef} className="map-host" aria-label="Interactive map, click to drop a pin" />
        {mapError && <p className="map-error">{mapError}</p>}
      </div>
      <p className="map-hint">Tap the map to drop the pin, or drag the pin to fine-tune it.</p>

      <div className="field">
        <label htmlFor="map-label">{label} (shown to visitors)</label>
        <input
          id="map-label"
          type="text"
          value={value?.label ?? ""}
          placeholder="e.g. Janda, Namugongo, Wakiso District"
          onChange={(e) => setLabel(e.target.value)}
        />
      </div>

      {hasPin ? (
        <div className="map-coords-row">
          <span className="map-coords">
            Pin at {lat.toFixed(5)}, {lng.toFixed(5)} — visitors get exact directions.
          </span>
          <button type="button" className="button btn-ghost" onClick={clearPin}>
            Remove pin
          </button>
        </div>
      ) : (
        <p className="map-note">No pin yet — the address text will be used for directions until you drop one.</p>
      )}
    </div>
  );
}
