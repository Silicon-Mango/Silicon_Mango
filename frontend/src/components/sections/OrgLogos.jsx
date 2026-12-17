/* "Organizations That Trust Us" logo strip, shared by home, services and about.
   A single row that scrolls continuously; the list is rendered twice so the loop is
   seamless, and the copy is hidden from assistive tech and the tab order.
   The logos come from the API (edited in the admin panel); each page uses its own heading id,
   kept via `headingId`. */

import { useEffect, useState } from "react";
import { apiRequest } from "@/lib/api";

/* Shown only if the API can't be reached. The live list is edited in the admin panel (Logo strip). */
const FALLBACK_ORGS = [
  {
    url: "https://www.soilfoundation.org.in/",
    image: "/images/SOIL Foundation Logo.jpg",
    name: "SOIL Foundation, Sirsi",
  },
  { url: "https://www.tamuku.org/", image: "/images/tamuku.jpeg", name: "Tamuku" },
  {
    url: "https://www.nitiniketan.org/",
    image: "/images/niti niketan.jpeg",
    name: "Niti Niketan Trust",
  },
  {
    url: "https://ecobasketconsultancy.org/",
    image: "/images/eco-basket.jpeg",
    name: "Eco Basket Consultancy",
  },
  { url: "https://indigramlabs.org/", image: "/images/indigram-labs.webp", name: "Indigram Labs" },
  { url: "https://isapindia.org/", image: "/images/isap.webp", name: "ISAP" },
  {
    url: "https://pasidipantafoundation.org/",
    image: "/images/pasidi-panta.png",
    name: "Pasidi Panta Foundation",
  },
  { url: "https://pexrise.com/", image: "/images/pexrise.jpg", name: "PExRiSE" },
  {
    url: "https://www.thermaxglobal.com/corporate-social-responsibility",
    image: "/images/thermax.png",
    name: "Thermax",
  },
  {
    url: "https://www.linkedin.com/company/the-people-order",
    image: "/images/the-people-order.jpg",
    name: "The People Order",
  },
  {
    url: "https://purplegroundadvisory.com/",
    image: "/images/purple-ground-advisory.webp",
    name: "Purple Ground Advisory",
  },
];

let cached = null;

/** The logos to show, or null while loading. One request per page load, shared by every strip. */
function useOrgLogos() {
  const [orgs, setOrgs] = useState(cached);
  useEffect(() => {
    if (cached) return undefined;
    const controller = new AbortController();
    apiRequest("/v1/org-logos", { signal: controller.signal })
      .then((res) => {
        if (!res.ok || !Array.isArray(res.data?.items)) throw new Error("bad response");
        cached = res.data.items;
        setOrgs(cached);
      })
      .catch(() => {
        if (!controller.signal.aborted) setOrgs(FALLBACK_ORGS);
      });
    return () => controller.abort();
  }, []);
  return orgs;
}

function Item({ org, hidden }) {
  return (
    <li>
      <a href={org.url} target="_blank" rel="noopener" tabIndex={hidden ? -1 : undefined}>
        <span className="org-logo">
          <img src={org.image} alt="" width="140" height="64" loading="lazy" />
        </span>
        <span className="org-name">
          {org.name}
          <span className="sr-only"> (opens in a new tab)</span>
        </span>
      </a>
    </li>
  );
}

export default function OrgLogos({ headingId = "home-logos-heading" }) {
  const orgs = useOrgLogos();
  // Every logo hidden or removed in the admin panel: no strip at all.
  if (orgs && orgs.length === 0) return null;
  return (
    <section className="org-logos" aria-labelledby={headingId}>
      <div className="org-logos-inner">
        <h2 className="org-logos-title" id={headingId}>
          Organizations That Trust Us
        </h2>
      </div>
      <div className="org-marquee" aria-busy={!orgs}>
        {orgs && (
          <>
            <ul className="org-logos-list">
              {orgs.map((o) => (
                <Item key={o.id ?? o.name} org={o} />
              ))}
            </ul>
            <ul className="org-logos-list" aria-hidden="true">
              {orgs.map((o) => (
                <Item key={o.id ?? o.name} org={o} hidden />
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  );
}
