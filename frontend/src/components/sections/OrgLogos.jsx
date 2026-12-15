/* "Organizations We Have Supported" logo strip, shared by home, services and about.
   Each page uses its
   own heading id (home-logos-heading / svc-logos-heading), kept via `headingId`. */

export default function OrgLogos({ headingId = "home-logos-heading" }) {
  return (
    <section className="org-logos" aria-labelledby={headingId}>
      <div className="org-logos-inner">
        <h2 className="org-logos-title" id={headingId}>
          Organizations We Have Supported
        </h2>
        <ul className="org-logos-list">
          <li>
            <a href="https://www.shgplus.in/" target="_blank" rel="noopener">
              {" "}
              <span className="org-logo">
                <img src="/images/AKRSP_Logo.jpeg" alt="" width="140" height="64" loading="lazy" />
              </span>{" "}
              <span className="org-name">
                AKRSP (India), Bihar<span className="sr-only"> (opens in a new tab)</span>
              </span>{" "}
            </a>
          </li>
          <li>
            <a href="https://www.soilfoundation.org.in/" target="_blank" rel="noopener">
              {" "}
              <span className="org-logo">
                <img
                  src="/images/SOIL Foundation Logo.jpg"
                  alt=""
                  width="140"
                  height="64"
                  loading="lazy"
                />
              </span>{" "}
              <span className="org-name">
                SOIL Foundation, Sirsi<span className="sr-only"> (opens in a new tab)</span>
              </span>{" "}
            </a>
          </li>
          <li>
            <a href="https://www.dhwani.org.in/" target="_blank" rel="noopener">
              {" "}
              <span className="org-logo">
                <img
                  src="/images/Dhwani Foundation Logo.jpg"
                  alt=""
                  width="140"
                  height="64"
                  loading="lazy"
                />
              </span>{" "}
              <span className="org-name">
                DHWANI Foundation, Mysuru<span className="sr-only"> (opens in a new tab)</span>
              </span>{" "}
            </a>
          </li>
          <li>
            <a href="https://www.tamuku.org/" target="_blank" rel="noopener">
              {" "}
              <span className="org-logo">
                <img src="/images/tamuku.jpeg" alt="" width="140" height="64" loading="lazy" />
              </span>{" "}
              <span className="org-name">
                Tamuku<span className="sr-only"> (opens in a new tab)</span>
              </span>{" "}
            </a>
          </li>
          <li>
            <a href="https://www.karta-initiative.org.uk/" target="_blank" rel="noopener">
              {" "}
              <span className="org-logo">
                <img src="/images/karta.jpeg" alt="" width="140" height="64" loading="lazy" />
              </span>{" "}
              <span className="org-name">
                The Karta Initiative<span className="sr-only"> (opens in a new tab)</span>
              </span>{" "}
            </a>
          </li>
          <li>
            <a href="https://www.nitiniketan.org/" target="_blank" rel="noopener">
              {" "}
              <span className="org-logo">
                <img
                  src="/images/niti niketan.jpeg"
                  alt=""
                  width="140"
                  height="64"
                  loading="lazy"
                />
              </span>{" "}
              <span className="org-name">
                Niti Niketan Trust<span className="sr-only"> (opens in a new tab)</span>
              </span>{" "}
            </a>
          </li>
          <li>
            <a href="https://www.ecobasketconsultancy.com/" target="_blank" rel="noopener">
              {" "}
              <span className="org-logo">
                <img src="/images/eco-basket.jpeg" alt="" width="140" height="64" loading="lazy" />
              </span>{" "}
              <span className="org-name">
                Eco Basket Consultancy<span className="sr-only"> (opens in a new tab)</span>
              </span>{" "}
            </a>
          </li>
        </ul>
      </div>
    </section>
  );
}
