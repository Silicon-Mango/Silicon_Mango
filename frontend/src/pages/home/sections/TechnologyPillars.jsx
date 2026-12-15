/* Banners unfurl once in view (useInViewOnce). */
import { Link } from "react-router";
import { useRef } from "react";
import { useInViewOnce } from "../hooks/useInViewOnce";

export default function TechnologyPillars() {
  const sectionRef = useRef(null);
  useInViewOnce(sectionRef, {
    targetSelector: ".tp-stage",
    armedClass: "tp-armed",
    inClass: "tp-in",
    threshold: 0.25,
  });

  return (
    <section ref={sectionRef} className="section-padding tp-section" id="technology-pillars">
      <div className="container">
        <div className="section-header text-center">
          <h2 className="section-title">The Four Technology Pillars</h2>
          <p className="section-subtitle">
            Modular, sector-proven technology blocks designed to eliminate operational friction and
            scale non-profit capacity.
          </p>
        </div>
      </div>
      <div className="tp-stage">
        <div className="tp-colonnade">
          <svg
            className="tp-rope"
            viewBox="0 0 194 10"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              d="M5 2 Q28 7 51 2 Q74 7 97 2 Q120 7 143 2 Q166 7 189 2"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.2"
              vectorEffect="non-scaling-stroke"
            />
          </svg>{" "}
          <div className="tp-column" aria-hidden="true" />{" "}
          <Link to="/services.html#pillar-apps" className="tp-banner tp-banner--navy">
            <div className="tp-cloth">
              <span className="tp-top">
                {" "}
                <span className="tp-mark">silicon mango</span>{" "}
              </span>{" "}
              <h3 className="tp-title">
                <span>Web &amp;</span> <span>Offline</span> <span>Android</span> <span>Apps</span>
              </h3>{" "}
              <span className="tp-bar" aria-hidden="true" />{" "}
              <p className="tp-desc">Custom portals, MIS and apps that work offline.</p>{" "}
              <span className="tp-foot" aria-hidden="true">
                {" "}
                <span>Explore</span> <span className="tp-arrow">→</span>{" "}
              </span>
            </div>
          </Link>{" "}
          <div className="tp-column" aria-hidden="true" />{" "}
          <Link to="/services.html#pillar-opensource" className="tp-banner tp-banner--orange">
            <div className="tp-cloth">
              <span className="tp-top">
                {" "}
                <span className="tp-mark">silicon mango</span>{" "}
              </span>{" "}
              <h3 className="tp-title">
                <span>Open</span> <span>Source</span> <span>Deployments</span>
              </h3>{" "}
              <span className="tp-bar" aria-hidden="true" />{" "}
              <p className="tp-desc">ERPNext, CiviCRM and more, with no license fees.</p>{" "}
              <span className="tp-foot" aria-hidden="true">
                {" "}
                <span>Explore</span> <span className="tp-arrow">→</span>{" "}
              </span>
            </div>
          </Link>{" "}
          <div className="tp-column" aria-hidden="true" />{" "}
          <Link to="/services.html#pillar-automation" className="tp-banner tp-banner--navy">
            <div className="tp-cloth">
              <span className="tp-top">
                {" "}
                <span className="tp-mark">silicon mango</span>{" "}
              </span>{" "}
              <h3 className="tp-title">
                <span>Workflow</span> <span>Automation</span>
              </h3>{" "}
              <span className="tp-bar" aria-hidden="true" />{" "}
              <p className="tp-desc">Receipts, reports and admin, done automatically.</p>{" "}
              <span className="tp-foot" aria-hidden="true">
                {" "}
                <span>Explore</span> <span className="tp-arrow">→</span>{" "}
              </span>
            </div>
          </Link>{" "}
          <div className="tp-column" aria-hidden="true" />{" "}
          <Link to="/services.html#pillar-ai" className="tp-banner tp-banner--orange">
            <div className="tp-cloth">
              <span className="tp-top">
                {" "}
                <span className="tp-mark">silicon mango</span>{" "}
              </span>{" "}
              <h3 className="tp-title">
                <span>Applied AI</span> <span>Integration</span>
              </h3>{" "}
              <span className="tp-bar" aria-hidden="true" />{" "}
              <p className="tp-desc">Private AI that works on your own data.</p>{" "}
              <span className="tp-foot" aria-hidden="true">
                {" "}
                <span>Explore</span> <span className="tp-arrow">→</span>{" "}
              </span>
            </div>
          </Link>{" "}
          <div className="tp-column" aria-hidden="true" />
        </div>
        <div className="tp-floor" aria-hidden="true" />
      </div>
    </section>
  );
}
