"use client";

import { useState } from "react";

export default function PasswordForm({ notify }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [repeat, setRepeat] = useState("");
  const [busy, setBusy] = useState(false);

  async function save(e) {
    e.preventDefault();
    if (next !== repeat) {
      notify("The two new passwords do not match.", true);
      return;
    }
    setBusy(true);
    const res = await fetch("/api/admin/password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ current, next })
    });
    const data = await res.json();
    setBusy(false);
    notify(data.message || data.error, !res.ok);
    if (res.ok) {
      setCurrent("");
      setNext("");
      setRepeat("");
    }
  }

  return (
    <form onSubmit={save} className="panel" style={{ maxWidth: 480 }}>
      <h2>Change portal password</h2>
      <p className="panel-hint">Used to sign in at /admin. Choose at least 8 characters.</p>
      <div className="field">
        <label htmlFor="pw-current">Current password</label>
        <input id="pw-current" type="password" value={current} onChange={(e) => setCurrent(e.target.value)} autoComplete="current-password" />
      </div>
      <div className="field">
        <label htmlFor="pw-next">New password</label>
        <input id="pw-next" type="password" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" />
      </div>
      <div className="field">
        <label htmlFor="pw-repeat">Repeat new password</label>
        <input id="pw-repeat" type="password" value={repeat} onChange={(e) => setRepeat(e.target.value)} autoComplete="new-password" />
      </div>
      <button className="button button-primary" type="submit" disabled={busy}>
        {busy ? "Updating…" : "Update password"}
      </button>
    </form>
  );
}
