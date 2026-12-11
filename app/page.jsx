import { getSite, getEvents } from "@/lib/store";
import { partitionEvents, featuredEvent, eventDateLine, googleCalendarUrl, mapsUrl, fmtDate, eventLinksOf } from "@/lib/events";
import NextEventFloater from "@/components/NextEventFloater";
import EventCard from "@/components/EventCard";
import PastEventsSlider from "@/components/PastEventsSlider";
import { ICONS, PlatformIcon } from "@/components/icons";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const site = await getSite();
  const featured = featuredEvent(await getEvents());
  const title = `${site.name} | Heritage, Preserved`;
  const description = `Save our contact details and discover our next public appearance. ${site.eyebrow}.`;
  const images = featured?.poster ? [featured.poster] : ["/assets/heritage-collage.jpg"];
  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://brims-heritage.netlify.app"),
    title,
    description,
    openGraph: { title, description, images, type: "profile" },
    twitter: { card: "summary_large_image", title, description, images }
  };
}

export default async function ContactCardPage() {
  const site = await getSite();
  const events = await getEvents();
  const featured = featuredEvent(events);
  const { live, upcoming, past } = partitionEvents(events);
  const rest = featured ? (live.includes(featured) ? upcoming : upcoming.filter((e) => e.id !== featured.id)) : [];

  const featuredVM = featured
    ? {
        id: featured.id,
        title: featured.title,
        description: featured.description,
        poster: featured.poster,
        venue: featured.venue,
        address: featured.location?.label || featured.address,
        locationLabel:
          featured.location?.label ||
          [featured.venue, featured.address].filter(Boolean).join(" · "),
        start: featured.start,
        end: featured.end,
        dateLine: eventDateLine(featured),
        googleUrl: googleCalendarUrl(featured),
        map: mapsUrl(featured.location?.lat != null ? featured.location : (featured.location?.label || featured.address || featured.venue || "")),
        links: eventLinksOf(featured).filter((l) => l.url)
      }
    : null;

  const maps = mapsUrl(site.location?.lat != null ? site.location : (site.location?.label || site.address));
  const whatsapp = `https://wa.me/${site.whatsappE164.replace(/^\+/, "")}`;
  const year = new Date().getFullYear();
  const links = (site.links || []).filter((l) => l.url);

  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <NextEventFloater initial={featuredVM} />

      <div className="page-shell">
        <header className="topbar">
          <a className="brand" href="#main" aria-label={`${site.name} home`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/assets/brims-logo.svg" alt={`${site.name} logo`} />
          </a>
          <span className="archive-tag"><span className="tag-dot" /> {site.directoryTag}</span>
        </header>

        <main id="main">
          <div className="card-columns">
            <div className="col-left">
              <section className="identity" aria-label="Who we are">
                <p className="org-name">{site.name}</p>
                <h1 dangerouslySetInnerHTML={{ __html: headlineHtml(site.headline) }} />
                <p className="lead">{site.description}</p>
              </section>

              <section className="contact-block" aria-label="Contact details">
                <p className="eyebrow">Reach us directly</p>
                <div className="contact-grid">
                  <a className="tile" href={`tel:${site.phoneE164}`}>
                    <span className="tile-icon">{ICONS.phone}</span>
                    <span className="tile-copy">
                      <span className="tile-label">Call</span>
                      <span className="tile-value">{site.phoneDisplay}</span>
                      <span className="tile-hint">Tap to call the centre</span>
                    </span>
                  </a>
                  <a className="tile" href={whatsapp} target="_blank" rel="noopener">
                    <span className="tile-icon">{ICONS.whatsapp}</span>
                    <span className="tile-copy">
                      <span className="tile-label">{site.whatsappLabel}</span>
                      <span className="tile-value">Chat with us</span>
                      <span className="tile-hint">Quick questions &amp; bookings</span>
                    </span>
                  </a>
                  <a className="tile" href={`mailto:${site.email}`}>
                    <span className="tile-icon">{ICONS.mail}</span>
                    <span className="tile-copy">
                      <span className="tile-label">Email</span>
                      <span className="tile-value">{site.email}</span>
                      <span className="tile-hint">Props, visits &amp; projects</span>
                    </span>
                  </a>
                  {maps && (
                    <a className="tile" href={maps} target="_blank" rel="noopener">
                      <span className="tile-icon">{ICONS.pin}</span>
                      <span className="tile-copy">
                        <span className="tile-label">Visit</span>
                        <span className="tile-value">{shortLine(site.location?.label || site.address)}</span>
                        <span className="tile-hint">Exact directions in Maps</span>
                      </span>
                    </a>
                  )}
                </div>

                <a className="save-row" href="/api/vcard" download>
                  <span className="save-icon" aria-hidden="true">↓</span>
                  <span>
                    <strong>Save to contacts</strong>
                    <small>One tap adds BRIMS to your address book (.vcf)</small>
                  </span>
                </a>
              </section>
            </div>

            <div className="col-right">
              <section className="event-block" id="event" aria-label="Events">
                <div className="event-heading">
                  <h2>Meet us out there</h2>
                  {featured && <span className="count">{upcoming.length + live.length} upcoming</span>}
                </div>

                {featuredVM ? (
                  <EventCard event={featuredVM} isLive={live.includes(featured)} />
                ) : (
                  <div className="no-event">
                    <span aria-hidden="true" style={{ fontSize: 22 }}>✳</span>
                    <p>
                      <strong>No upcoming event announced just yet.</strong>
                      Follow BRIMS on our social pages below — when the next date is confirmed, its poster and
                      calendar invitation appear right here.
                    </p>
                  </div>
                )}

                {rest.length > 0 && (
                  <details className="more-dates">
                    <summary>More dates ({rest.length})</summary>
                    <ul>
                      {rest.map((e) => (
                        <li key={e.id}>
                          <span className="md-date">{fmtDate(e.start)}</span>
                          <span>{e.title}</span>
                          {e.venue && <span className="md-venue">{e.venue}</span>}
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </section>
            </div>
          </div>

          <PastEventsSlider past={past} />

          <section className="social-block" aria-label="Follow BRIMS">
            <p className="eyebrow">Follow the stories</p>
            {links.length > 0 && (
              <div className="social-row">
                {links.map((l) => (
                  <a className="chip" key={l.id} href={l.url} target="_blank" rel="noopener">
                    <span className="chip-icon" aria-hidden="true"><PlatformIcon url={l.url} /></span>
                    <span className="chip-label">{l.label || hostOf(l.url)}</span>
                    <small>{shortLine(l.label ? hostOf(l.url) : "", 26)}</small>
                  </a>
                ))}
              </div>
            )}
          </section>
        </main>

        <footer className="footer">
          <p className="motto">{site.motto}</p>
          <small>© {year} {site.name} · Uganda</small>
          <br />
          <a className="admin-link" href="/admin">Owner login</a>
        </footer>
      </div>

      <nav className="bottom-bar" aria-label="Quick contact actions">
        <a href={`tel:${site.phoneE164}`}>{ICONS.phone}<span>Call</span></a>
        <a href={whatsapp} target="_blank" rel="noopener">{ICONS.whatsapp}<span>WhatsApp</span></a>
        {maps && <a href={maps} target="_blank" rel="noopener">{ICONS.pin}<span>Directions</span></a>}
      </nav>
    </>
  );
}

/** Headline is plain text; `*text*` becomes emphasis, new lines become <br>. */
function headlineHtml(text) {
  const escaped = String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  return escaped
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/\n/g, "<br>");
}

function hostOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

function shortLine(text, max = 22) {
  const line = String(text || "").trim();
  if (!line) return "";
  return line.length > max ? `${line.slice(0, max - 1)}…` : line;
}
