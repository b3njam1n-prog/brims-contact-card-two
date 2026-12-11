"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password })
      });
      let data = null;
      try {
        data = await res.json();
      } catch {
        data = null;
      }
      if (!res.ok) {
        setError(data?.error || `Server error (${res.status}). Try again in a minute — if it keeps failing, check the site's deploy logs.`);
        setBusy(false);
        return;
      }
      router.replace("/admin");
      router.refresh();
    } catch {
      setError("Can't reach the server. On Netlify: make sure the deploy is Published and this is the right address. Locally: make sure `npm run dev` is running.");
      setBusy(false);
    }
  }

  return (
    <div className="login-wrap">
      <div className="login-card">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/assets/brims-logo.svg" alt="BRIMS Heritage Resource Centre" />
        <h1>Owner portal</h1>
        <p className="hint">Update the contact card — no code needed.</p>
        {error && <p className="err" role="alert">{error}</p>}
        <form onSubmit={submit}>
          <div className="field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoFocus
              autoComplete="current-password"
              placeholder="Enter your admin password"
            />
          </div>
          <button className="button button-primary" disabled={busy} type="submit">
            {busy ? "Checking…" : "Sign in"}
          </button>
        </form>
      </div>
    </div>
  );
}
