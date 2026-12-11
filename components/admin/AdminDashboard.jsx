"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import SiteForm from "./SiteForm";
import EventsManager from "./EventsManager";
import PasswordForm from "./PasswordForm";

const TABS = [
  { id: "events", label: "Events" },
  { id: "site", label: "Site details", compact: "Site" },
  { id: "password", label: "Password" }
];

export default function AdminDashboard({ initialSite, initialEvents }) {
  const router = useRouter();
  const [tab, setTab] = useState("events");
  const [toast, setToast] = useState(null);

  function notify(message, isError = false) {
    setToast({ message, isError });
    setTimeout(() => setToast(null), 3500);
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.replace("/admin/login");
    router.refresh();
  }

  return (
    <div className="admin-shell">
      <header className="admin-top">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/assets/brims-logo.svg" alt="BRIMS Heritage Resource Centre" style={{ width: 130 }} />
        <span className="who">
          Owner portal
          <button className="button btn-ghost" style={{ minHeight: 34, padding: "6px 12px" }} onClick={logout} type="button">
            Log out
          </button>
        </span>
      </header>

      <nav className="admin-tabs" role="tablist" aria-label="Admin sections">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            type="button"
            aria-selected={tab === t.id}
            className="admin-tab"
            onClick={() => setTab(t.id)}
          >
            {t.compact ? (
              <>
                <span className="tab-full">{t.label}</span>
                <span className="tab-compact" aria-hidden="true">{t.compact}</span>
              </>
            ) : (
              t.label
            )}
          </button>
        ))}
        <a className="admin-tab admin-tab-view" href="/">
          <span className="view-full">View contact card ↗</span>
          <span className="view-compact" aria-hidden="true">View card ↗</span>
        </a>
      </nav>

      {tab === "events" && <EventsManager initialEvents={initialEvents} notify={notify} />}
      {tab === "site" && <SiteForm initialSite={initialSite} notify={notify} />}
      {tab === "password" && <PasswordForm notify={notify} />}

      {toast && <div className={`toast${toast.isError ? " error" : ""}`} role="status">{toast.message}</div>}
    </div>
  );
}
