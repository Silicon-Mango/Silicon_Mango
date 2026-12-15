/* Services hero: carousel state (active slide / tab, autoplay, pause button) and handlers come from
   useHeroCarousel; "Book a Discovery Call" opens the dialog. */

export default function ServicesHero({ carousel, onOpenDiscovery }) {
  const { carouselProps, slideProps, tabProps, fillProps, pauseProps, prevProps, nextProps } =
    carousel;
  return (
    <section className="svc-hero" aria-label="Services Overview Carousel">
      <div {...carouselProps} id="svcHeroCarousel" style={{ "--slide-ms": "11000ms" }}>
        <div className="svc-stage">
          {/* Slide 1: Focus on Mission */}
          <article
            {...slideProps(0)}
            id="mission"
            data-slide-index="0"
            aria-roledescription="slide"
            aria-label="1 of 3"
          >
            <div className="svc-slide-copy">
              <h1 className="svc-hero-title" data-hero-item="">
                We Take the Tech Burden Off Your Shoulders—So You Can Multiply Your Social Impact.
              </h1>
              <p className="svc-hero-sub" data-hero-item="">
                Purpose-built websites, custom software, and automation designed for NGOs,
                foundations, and CSR teams that want higher productivity without technical
                overwhelm.
              </p>
              <div className="svc-hero-actions" data-hero-item="">
                <a href="#enquire-form" className="svc-btn svc-btn--amber" data-scroll-enquire="">
                  {" "}
                  Enquire Now{" "}
                  <svg className="i i-arrow" aria-hidden="true">
                    <use href="#i-arrow-right" />
                  </svg>{" "}
                </a>{" "}
                <a href="#our-services" className="svc-btn svc-btn--ghost">
                  Explore Our Services
                </a>
              </div>
            </div>
            <div className="svc-visual svc-band" data-hero-visual="">
              <figure className="svc-tile svc-tile--media">
                <img
                  src="/images/hero-team-workspace.jpg"
                  alt="Team working together over laptops, tablets and printed reports at a shared desk"
                  width="1080"
                  height="1350"
                  fetchPriority="high"
                />
              </figure>
              <div
                className="svc-tile svc-tile--light svc-dash"
                aria-label="Simplified NGO Program Dashboard Mockup"
              >
                <div className="svc-dash-top">
                  <span>
                    <strong>Program Impact Overview</strong>Live MIS
                  </span>{" "}
                  <span className="svc-dash-pill">Auto-Synced</span>
                </div>
                <div className="svc-dash-metrics">
                  <div className="svc-dash-stat">
                    <strong data-count-to="12480">12,480</strong> <span>Beneficiaries Tracked</span>
                  </div>
                  <div className="svc-dash-stat">
                    <strong data-count-to="100" data-count-suffix="%">
                      100%
                    </strong>{" "}
                    <span>80G Receipts Automated</span>
                  </div>
                  <div className="svc-dash-stat">
                    <strong>Zero</strong> <span>Vendor Lock-In</span>
                  </div>
                </div>
              </div>
              <div className="svc-tile svc-tile--dark svc-sync">
                <svg className="i svc-tile-icon" aria-hidden="true">
                  <use href="#i-map-pin" />
                </svg>{" "}
                <div>
                  <p className="svc-tile-title">Grassroots &amp; CSR Program Sync</p>{" "}
                  <span className="svc-badge svc-badge--green">Offline Ready</span>
                </div>
              </div>
            </div>
          </article>
          {/* Slide 2: Partnership Over Transactions */}
          <article
            {...slideProps(1)}
            id="partnership"
            data-slide-index="1"
            aria-roledescription="slide"
            aria-label="2 of 3"
          >
            <div className="svc-slide-copy">
              <h2 className="svc-hero-title" data-hero-item="">
                Not Just a Tech Vendor—Your Long-Term Impact Partner.
              </h2>
              <p className="svc-hero-sub" data-hero-item="">
                Built by technologists who have worked inside grassroots NGOs and CSR ecosystems. We
                speak your language, understand donor compliance, and build for sustainability.
              </p>
              <div className="svc-hero-actions" data-hero-item="">
                <a href="#enquire-form" className="svc-btn svc-btn--amber" data-scroll-enquire="">
                  {" "}
                  Enquire Now{" "}
                  <svg className="i i-arrow" aria-hidden="true">
                    <use href="#i-arrow-right" />
                  </svg>{" "}
                </a>{" "}
                <button
                  type="button"
                  className="svc-btn svc-btn--ghost"
                  data-open-discovery=""
                  onClick={onOpenDiscovery}
                >
                  {" "}
                  Book a Discovery Call{" "}
                  <svg className="i" aria-hidden="true">
                    <use href="#i-calendar-check" />
                  </svg>{" "}
                </button>
              </div>
            </div>
            <div className="svc-visual svc-band svc-band--partner" data-hero-visual="">
              <div className="svc-tile svc-tile--light svc-wb">
                <div className="svc-wb-head">
                  <span>
                    <svg className="i" aria-hidden="true">
                      <use href="#i-presentation" />
                    </svg>
                    Architecture Whiteboard
                  </span>{" "}
                  <span className="svc-badge svc-badge--amber">Joint Discovery</span>
                </div>
                <div className="svc-wb-item">
                  <div>
                    <strong>Field Reality First</strong> Designed for low-bandwidth districts &amp;
                    regional languages.
                  </div>
                </div>
                <div className="svc-wb-item">
                  <div>
                    <strong>Donor Compliance</strong> 80G, 12A &amp; quarterly CSR audit trails
                    mapped in.
                  </div>
                </div>
                <div className="svc-wb-item">
                  <div>
                    <strong>Team Handover</strong> Staff trained with plain-English playbooks.
                  </div>
                </div>
              </div>
              <div className="svc-tile svc-tile--dark svc-tablet">
                <div className="svc-tablet-badge">
                  <svg className="i" aria-hidden="true">
                    <use href="#i-tablet" />
                  </svg>{" "}
                  Field Survey Tablet
                </div>
                <div className="svc-tablet-check">
                  <svg className="i" aria-hidden="true">
                    <use href="#i-check-circle" />
                  </svg>
                  KoboToolbox Sync
                </div>
                <div className="svc-tablet-check">
                  <svg className="i" aria-hidden="true">
                    <use href="#i-check-circle" />
                  </svg>
                  SHG Ledger Validation
                </div>
                <div className="svc-tablet-check">
                  <svg className="i" aria-hidden="true">
                    <use href="#i-check-circle" />
                  </svg>
                  Zero Manual Re-entry
                </div>
                <div className="svc-tablet-foot">80% Team from Social Sector</div>
              </div>
            </div>
          </article>
          {/* Slide 3: Full-Spectrum Capability */}
          <article
            {...slideProps(2)}
            id="full-spectrum"
            data-slide-index="2"
            aria-roledescription="slide"
            aria-label="3 of 3"
          >
            <div className="svc-slide-copy">
              <h2 className="svc-hero-title" data-hero-item="">
                From Small Workflow Automations to Enterprise CSR Platforms—Everything Under One
                Roof.
              </h2>
              <p className="svc-hero-sub" data-hero-item="">
                Whether you need a single automated donor receipt pipeline, an 8,000-user volunteer
                portal, or an on-premise AI server, we architect and manage it end-to-end.
              </p>
              <div className="svc-hero-actions" data-hero-item="">
                <a href="#enquire-form" className="svc-btn svc-btn--amber" data-scroll-enquire="">
                  {" "}
                  Enquire Now{" "}
                  <svg className="i i-arrow" aria-hidden="true">
                    <use href="#i-arrow-right" />
                  </svg>{" "}
                </a>{" "}
                <a href="#why-choose-us" className="svc-btn svc-btn--ghost">
                  See How We Work
                </a>
              </div>
            </div>
            <div className="svc-visual" data-hero-visual="">
              <div className="svc-flow svc-band" aria-label="Single-Roof Architecture Flow Diagram">
                <div className="svc-tile svc-tile--light svc-flow-node">
                  <div className="svc-flow-icon">
                    <svg className="i" aria-hidden="true">
                      <use href="#i-globe" />
                    </svg>
                  </div>
                  <div>
                    <div className="svc-flow-title">1. Field Data &amp; Websites</div>
                    <ul className="svc-flow-meta">
                      <li>80G Donation Sites</li>
                      <li>KoboToolbox Surveys</li>
                      <li>Volunteer Signups</li>
                    </ul>
                  </div>
                </div>
                <div className="svc-tile svc-tile--dark svc-flow-node is-highlight">
                  <div className="svc-flow-icon">
                    <svg className="i" aria-hidden="true">
                      <use href="#i-workflow" />
                    </svg>
                  </div>
                  <div>
                    <div className="svc-flow-title">2. Automated Workflows</div>
                    <ul className="svc-flow-meta">
                      <li>n8n Pipelines</li>
                      <li>Auto 80G Receipts</li>
                      <li>Quarterly CSR Audit Reports</li>
                    </ul>
                  </div>
                </div>
                <div className="svc-tile svc-tile--light svc-flow-node">
                  <div className="svc-flow-icon">
                    <svg className="i" aria-hidden="true">
                      <use href="#i-cpu" />
                    </svg>
                  </div>
                  <div>
                    <div className="svc-flow-title">3. Custom Software &amp; Local AI</div>
                    <ul className="svc-flow-meta">
                      <li>CSR MIS Portals</li>
                      <li>ERPNext &amp; CiviCRM</li>
                      <li>On-Premise RAG Knowledge AI</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </article>
        </div>
        {/* Slide tabs with autoplay progress + controls */}
        <div className="svc-controls">
          <div className="svc-tabs" role="tablist" aria-label="Hero Carousel Slides">
            <button type="button" {...tabProps(0)} role="tab" data-slide-target="0">
              {" "}
              <span className="svc-tab-label">
                <span>01</span>
                <span className="svc-tab-text">Focus on Mission</span>
                <span className="svc-tab-short">Mission</span>
              </span>{" "}
              <span className="svc-tab-bar" aria-hidden="true">
                <span className="svc-tab-fill" {...fillProps(0)} />
              </span>{" "}
            </button>{" "}
            <button type="button" {...tabProps(1)} role="tab" data-slide-target="1">
              {" "}
              <span className="svc-tab-label">
                <span>02</span>
                <span className="svc-tab-text">Partnership</span>
                <span className="svc-tab-short">Partner</span>
              </span>{" "}
              <span className="svc-tab-bar" aria-hidden="true">
                <span className="svc-tab-fill" {...fillProps(1)} />
              </span>{" "}
            </button>{" "}
            <button type="button" {...tabProps(2)} role="tab" data-slide-target="2">
              {" "}
              <span className="svc-tab-label">
                <span>03</span>
                <span className="svc-tab-text">Full-Spectrum</span>
                <span className="svc-tab-short">Services</span>
              </span>{" "}
              <span className="svc-tab-bar" aria-hidden="true">
                <span className="svc-tab-fill" {...fillProps(2)} />
              </span>{" "}
            </button>
          </div>
          <div className="svc-arrows">
            <button type="button" className="svc-icon-btn" id="svcPauseSlide" {...pauseProps}>
              {" "}
              <svg className="i i-pause" aria-hidden="true">
                <use href="#i-pause" />
              </svg>{" "}
              <svg className="i i-play" aria-hidden="true">
                <use href="#i-play" />
              </svg>{" "}
            </button>{" "}
            <button
              type="button"
              className="svc-icon-btn"
              id="svcPrevSlide"
              aria-label="Previous slide"
              {...prevProps}
            >
              {" "}
              <svg className="i" aria-hidden="true">
                <use href="#i-chevron-left" />
              </svg>{" "}
            </button>{" "}
            <button
              type="button"
              className="svc-icon-btn"
              id="svcNextSlide"
              aria-label="Next slide"
              {...nextProps}
            >
              {" "}
              <svg className="i" aria-hidden="true">
                <use href="#i-chevron-right" />
              </svg>{" "}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
