import DiscoveryCallLink from "@/components/discovery/DiscoveryCallLink";
import { Link } from "react-router";

export default function AboutHero() {
  return (
    <section className="ab-hero" aria-labelledby="ab-title">
      <div className="ab-container">
        <nav className="ab-crumbs" aria-label="Breadcrumb">
          <Link to="/">Home</Link> <span aria-hidden="true">/</span>{" "}
          <span aria-current="page">About Us</span>
        </nav>
        <div className="ab-hero-grid">
          <h1 className="ab-hero-title" id="ab-title">
            Empowering organisations to create lasting change
          </h1>
          <div className="ab-hero-side">
            <p className="ab-hero-sub">
              We deliver innovative data, training, and web solutions that help NGOs and businesses
              increase their efficiency and effectiveness, and contribute to a more prosperous and
              equitable India.
            </p>
            <div className="ab-actions">
              <DiscoveryCallLink className="ab-btn ab-btn--amber">
                {" "}
                Book a Discovery Call{" "}
                <svg className="i i-arrow" aria-hidden="true">
                  <use href="#i-arrow-right" />
                </svg>{" "}
              </DiscoveryCallLink>{" "}
              <Link to="/services" className="ab-btn ab-btn--ghost">
                Explore Our Solutions
              </Link>
            </div>
          </div>
        </div>
      </div>
      {/* Full-bleed artwork: drawn in SVG so it stays sharp; masks "draw" each piece in */}
      <figure className="ab-flight" data-flight="">
        <svg
          className="ab-flight-art"
          viewBox="0 0 1672 941"
          preserveAspectRatio="xMaxYMax slice"
          role="img"
          aria-labelledby="abFlightTitle"
        >
          <title id="abFlightTitle">Where Your Vision Takes Flight</title>
          <defs>
            <linearGradient id="abFlightRed" x1="0" y1="1" x2="1" y2="0">
              <stop offset="0" stopColor="#b8000a" />
              <stop offset="1" stopColor="#e0141c" />
            </linearGradient>
            <linearGradient id="abFlightGrey" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#c3c6cc" />
              <stop offset="1" stopColor="#d6d8dc" />
            </linearGradient>
            <mask
              id="abMaskWedge"
              maskUnits="userSpaceOnUse"
              x="-100"
              y="0"
              width="1900"
              height="1000"
            >
              <path className="ab-draw ab-draw--wedge" d="M-60 884 L1032 660" pathLength="1" />
            </mask>
            <mask
              id="abMaskArrow"
              maskUnits="userSpaceOnUse"
              x="-100"
              y="0"
              width="1900"
              height="1000"
            >
              <path className="ab-draw ab-draw--arrow" d="M1000 678 L1206 322" pathLength="1" />
            </mask>
            <mask
              id="abMaskBase"
              maskUnits="userSpaceOnUse"
              x="-100"
              y="0"
              width="1900"
              height="1000"
            >
              <path className="ab-draw ab-draw--base" d="M1012 672 L1700 586" pathLength="1" />
            </mask>
          </defs>
          <polygon
            mask="url(#abMaskBase)"
            points="1019,668 1680,582 1680,600 1023,671"
            fill="url(#abFlightGrey)"
          />
          <polygon
            mask="url(#abMaskWedge)"
            points="-20,852 993,664 1019,668 175,941 -20,941"
            fill="url(#abFlightRed)"
          />
          <g mask="url(#abMaskArrow)" fill="#d40d16">
            <polygon points="993,664 1019,668 1186,356 1178,350" />
            <polygon points="1162,349 1192,336 1199,361" />
          </g>
          <g className="ab-flight-words" fill="#0b1f3a" textAnchor="end" aria-hidden="true">
            <text className="ab-flight-line" x="1408" y="196">
              Where Your Vision
            </text>
            <text className="ab-flight-strong" x="1408" y="290">
              Takes Flight
            </text>
          </g>
        </svg>
      </figure>
    </section>
  );
}
