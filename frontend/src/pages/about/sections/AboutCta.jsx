import DiscoveryCallLink from "@/components/discovery/DiscoveryCallLink";
import { Link } from "react-router";

export default function AboutCta() {
  return (
    <section className="ct-section" aria-labelledby="ab-cta-heading">
      <div className="ct-container">
        <div className="ct-main">
          <h2 className="ct-heading" id="ab-cta-heading">
            Let's talk about what your organisation needs.
          </h2>
          <div className="ct-aside">
            <p className="ct-lead">
              A free 45-minute discovery call. We audit your workflows, find the manual bottlenecks,
              and show where you can stop paying recurring licence costs.
            </p>
            <div className="ct-actions">
              <DiscoveryCallLink className="ct-btn">
                {" "}
                Book a Discovery Call{" "}
                <span className="ct-btn-icon" aria-hidden="true">
                  {" "}
                  <span className="ct-btn-arrow">
                    {" "}
                    <svg viewBox="0 0 16 12" focusable="false">
                      <path d="M1 6h13M9.5 1.5 14 6l-4.5 4.5" />
                    </svg>{" "}
                    <svg viewBox="0 0 16 12" focusable="false">
                      <path d="M1 6h13M9.5 1.5 14 6l-4.5 4.5" />
                    </svg>{" "}
                  </span>{" "}
                </span>{" "}
              </DiscoveryCallLink>{" "}
              <Link to="/services" className="ct-textlink">
                Explore Our Solutions
              </Link>
            </div>
          </div>
        </div>
        <ul className="ct-contacts">
          <li>
            <span className="ct-label">Email</span>{" "}
            <a className="ct-link" href="mailto:mayur@siliconmango.com">
              mayur@siliconmango.com
            </a>
          </li>
          <li>
            <span className="ct-label">Phone / WhatsApp (India)</span>{" "}
            <a className="ct-link" href="tel:+919503633029">
              +91 95036 33029
            </a>
          </li>
          <li>
            <span className="ct-label">Phone (Dubai)</span>{" "}
            <a className="ct-link" href="tel:+971561566459">
              +971 56 156 6459
            </a>
          </li>
        </ul>
      </div>
    </section>
  );
}
