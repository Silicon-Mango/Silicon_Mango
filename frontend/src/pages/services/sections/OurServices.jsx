/* Our services: ref for the tube illustration (useTubeArt) and the cards' "Enquire Now" click handler. */

export default function OurServices({ tubeArtRef, onEnquire }) {
  return (
    <section className="svc-section" id="our-services" aria-labelledby="our-services-heading">
      <div className="svc-container">
        <div className="svc-head-split" data-reveal="">
          <div>
            <h2 className="svc-heading" id="our-services-heading">
              Six Specialized Capabilities Under One Roof
            </h2>
          </div>
          <p className="svc-lead">
            Every service is built around social-sector budgets, field-level realities, and
            long-term self-reliance—with zero vendor lock-in.
          </p>
        </div>
        <div className="svc-cards" data-reveal-group="">
          <figure ref={tubeArtRef} className="svc-tile svc-cards-art" data-tube-art="">
            <svg
              className="svc-tube svc-tube--v"
              viewBox="0 0 600 2000"
              preserveAspectRatio="xMidYMid slice"
              aria-hidden="true"
              focusable="false"
            >
              <defs>
                <linearGradient id="tgv" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#ff1f10" />
                  <stop offset="0.42" stopColor="#ff4d0c" />
                  <stop offset="0.78" stopColor="#ff7d12" />
                  <stop offset="1" stopColor="#ff9b1c" />
                </linearGradient>
                <filter id="tsv" x="-50%" y="-50%" width="200%" height="200%">
                  <feGaussianBlur stdDeviation="30" />
                </filter>
                <mask
                  id="tmv"
                  maskUnits="userSpaceOnUse"
                  x="-600"
                  y="-600"
                  width="3200"
                  height="3200"
                >
                  <g className="svc-tube-under" />
                </mask>
              </defs>
              <path
                className="svc-tube-path"
                d="M840,230 C 620,370 400,490 215,610 C 105,681 110,790 260,770 C 410,750 560,600 640,470 C 690,389 572,510 505,610 C 405,760 325,930 265,1130 C 195,1370 135,1680 60,2160"
                fill="none"
                stroke="none"
              />
              <path
                className="svc-tube-split"
                d="M840,230 C 620,370 400,490 215,610 C 105,681 110,790 260,770"
                fill="none"
                stroke="none"
              />
              <g
                className="svc-tube-body"
                data-fill="url(#tgv)"
                data-shadow-mask="url(#tmv)"
                data-shadow-filter="url(#tsv)"
              />
            </svg>{" "}
            <svg
              className="svc-tube svc-tube--h"
              viewBox="0 0 2000 600"
              preserveAspectRatio="xMidYMid slice"
              aria-hidden="true"
              focusable="false"
            >
              <g transform="translate(0 600) rotate(-90)">
                <defs>
                  <linearGradient id="tgh" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#ff1f10" />
                    <stop offset="0.42" stopColor="#ff4d0c" />
                    <stop offset="0.78" stopColor="#ff7d12" />
                    <stop offset="1" stopColor="#ff9b1c" />
                  </linearGradient>
                  <filter id="tsh" x="-50%" y="-50%" width="200%" height="200%">
                    <feGaussianBlur stdDeviation="30" />
                  </filter>
                  <mask
                    id="tmh"
                    maskUnits="userSpaceOnUse"
                    x="-600"
                    y="-600"
                    width="3200"
                    height="3200"
                  >
                    <g className="svc-tube-under" />
                  </mask>
                </defs>
                <path
                  className="svc-tube-path"
                  d="M840,230 C 620,370 400,490 215,610 C 105,681 110,790 260,770 C 410,750 560,600 640,470 C 690,389 572,510 505,610 C 405,760 325,930 265,1130 C 195,1370 135,1680 60,2160"
                  fill="none"
                  stroke="none"
                />
                <path
                  className="svc-tube-split"
                  d="M840,230 C 620,370 400,490 215,610 C 105,681 110,790 260,770"
                  fill="none"
                  stroke="none"
                />
                <g
                  className="svc-tube-body"
                  data-fill="url(#tgh)"
                  data-shadow-mask="url(#tmh)"
                  data-shadow-filter="url(#tsh)"
                />
              </g>
            </svg>
          </figure>
          {/* Card a: Website Development */}
          <article className="svc-card" id="pillar-website">
            <div>
              <div className="svc-card-top">
                <div className="svc-card-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24">
                    <use href="#ic-website" />
                  </svg>
                </div>{" "}
                <span className="svc-card-num" aria-hidden="true">
                  01
                </span>
              </div>
              <h3 className="svc-card-title">Website Development</h3>
              <p className="svc-card-prop">
                Credible Digital Identities That Win Donor &amp; CSR Trust.
              </p>
              <p className="svc-card-desc">
                Fast, mobile-first, accessible websites built for NGOs, schools, and social
                enterprises—complete with 80G/12A compliance sections, Razorpay donation gateways,
                impact report hubs, and easy content updates.
              </p>
            </div>
            <div className="svc-card-actions">
              <button
                type="button"
                className="svc-card-enquire"
                data-enquire-service="Website Development"
                data-service-slug="website-development"
                onClick={onEnquire}
              >
                {" "}
                Enquire Now{" "}
              </button>{" "}
              <a href="/services/website-development.html" className="svc-card-explore">
                {" "}
                Explore{" "}
                <svg className="i" aria-hidden="true">
                  <use href="#i-arrow-right" />
                </svg>{" "}
              </a>
            </div>
          </article>
          {/* Card b: Software Development */}
          <article className="svc-card" id="pillar-apps">
            <div>
              <div className="svc-card-top">
                <div className="svc-card-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24">
                    <use href="#ic-software" />
                  </svg>
                </div>{" "}
                <span className="svc-card-num" aria-hidden="true">
                  02
                </span>
              </div>
              <h3 className="svc-card-title">Software Development</h3>
              <p className="svc-card-prop">
                Custom Portals &amp; MIS Built Around Your Exact Programs.
              </p>
              <p className="svc-card-desc">
                End-to-end web and mobile applications—from CSR Volunteer Management Systems and
                scholarship portals to beneficiary tracking MIS, KoboToolbox integrations, and
                Learning Management Systems (LMS).
              </p>
            </div>
            <div className="svc-card-actions">
              <button
                type="button"
                className="svc-card-enquire"
                data-enquire-service="Software Development"
                data-service-slug="software-development"
                onClick={onEnquire}
              >
                {" "}
                Enquire Now{" "}
              </button>{" "}
              <a href="/services/software-development.html" className="svc-card-explore">
                {" "}
                Explore{" "}
                <svg className="i" aria-hidden="true">
                  <use href="#i-arrow-right" />
                </svg>{" "}
              </a>
            </div>
          </article>
          {/* Card c: Workflow Automation */}
          <article className="svc-card" id="pillar-automation">
            <div>
              <div className="svc-card-top">
                <div className="svc-card-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24">
                    <use href="#ic-automation" />
                  </svg>
                </div>{" "}
                <span className="svc-card-num" aria-hidden="true">
                  03
                </span>
              </div>
              <h3 className="svc-card-title">Workflow Automation</h3>
              <p className="svc-card-prop">
                Eliminate Repetitive Admin &amp; Manual Spreadsheet Chaos.
              </p>
              <p className="svc-card-desc">
                Connect your forms, CRMs, emailers, and accounting tools. We automate 80G donor
                receipts, quarterly donor audit reports, HR attendance logs, and bulk communications
                using tools like n8n and custom scripts.
              </p>
            </div>
            <div className="svc-card-actions">
              <button
                type="button"
                className="svc-card-enquire"
                data-enquire-service="Workflow Automation"
                data-service-slug="workflow-automation"
                onClick={onEnquire}
              >
                {" "}
                Enquire Now{" "}
              </button>{" "}
              <a href="/services/workflow-automation.html" className="svc-card-explore">
                {" "}
                Explore{" "}
                <svg className="i" aria-hidden="true">
                  <use href="#i-arrow-right" />
                </svg>{" "}
              </a>
            </div>
          </article>
          {/* Card d: AI Solutions */}
          <article className="svc-card" id="pillar-ai">
            <div>
              <div className="svc-card-top">
                <div className="svc-card-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24">
                    <use href="#ic-ai" />
                  </svg>
                </div>{" "}
                <span className="svc-card-num" aria-hidden="true">
                  04
                </span>
              </div>
              <h3 className="svc-card-title">AI Solutions</h3>
              <p className="svc-card-prop">Practical, Privacy-First AI That Works on Your Data.</p>
              <p className="svc-card-desc">
                Turn thousands of PDFs, field surveys, and annual reports into searchable knowledge
                bases (RAG). We build custom AI assistants, automated resume/grant screeners, and
                local open-weights AI workflows with zero data leakage.
              </p>
            </div>
            <div className="svc-card-actions">
              <button
                type="button"
                className="svc-card-enquire"
                data-enquire-service="AI Solutions"
                data-service-slug="ai-solutions"
                onClick={onEnquire}
              >
                {" "}
                Enquire Now{" "}
              </button>{" "}
              <a href="/services/ai-solutions.html" className="svc-card-explore">
                {" "}
                Explore{" "}
                <svg className="i" aria-hidden="true">
                  <use href="#i-arrow-right" />
                </svg>{" "}
              </a>
            </div>
          </article>
          {/* Card e: Hardware Solutions */}
          <article className="svc-card" id="pillar-hardware">
            <div>
              <div className="svc-card-top">
                <div className="svc-card-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24">
                    <use href="#ic-hardware" />
                  </svg>
                </div>{" "}
                <span className="svc-card-num" aria-hidden="true">
                  05
                </span>
              </div>
              <h3 className="svc-card-title">Hardware Solutions</h3>
              <p className="svc-card-prop">
                Reliable On-Premise Servers &amp; Office Infrastructure.
              </p>
              <p className="svc-card-desc">
                Stop paying runaway cloud bills for heavy compute or internal storage. We design,
                assemble, and configure custom workstations, local GPU servers, and low-power edge
                servers (like Raspberry Pi clusters) tailored to your office workload.
              </p>
            </div>
            <div className="svc-card-actions">
              <button
                type="button"
                className="svc-card-enquire"
                data-enquire-service="Hardware Solutions"
                data-service-slug="hardware-solutions"
                onClick={onEnquire}
              >
                {" "}
                Enquire Now{" "}
              </button>{" "}
              <a href="/services/hardware-solutions.html" className="svc-card-explore">
                {" "}
                Explore{" "}
                <svg className="i" aria-hidden="true">
                  <use href="#i-arrow-right" />
                </svg>{" "}
              </a>
            </div>
          </article>
          {/* Card f: Open Source Software Deployment */}
          <article className="svc-card" id="pillar-opensource">
            <div>
              <div className="svc-card-top">
                <div className="svc-card-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24">
                    <use href="#ic-opensource" />
                  </svg>
                </div>{" "}
                <span className="svc-card-num" aria-hidden="true">
                  06
                </span>
              </div>
              <h3 className="svc-card-title">Open Source Software Deployment</h3>
              <p className="svc-card-prop">Enterprise Power Without Recurring License Fees.</p>
              <p className="svc-card-desc">
                We deploy, customize, and secure battle-tested open-source platforms—including
                ERPNext, CiviCRM, Frappe LMS, Invoice Ninja, and Listmonk—on your own cloud or local
                servers.
              </p>
            </div>
            <div className="svc-card-actions">
              <button
                type="button"
                className="svc-card-enquire"
                data-enquire-service="Open Source Software Deployment"
                data-service-slug="open-source-deployment"
                onClick={onEnquire}
              >
                {" "}
                Enquire Now{" "}
              </button>{" "}
              <a href="/services/open-source-deployment.html" className="svc-card-explore">
                {" "}
                Explore{" "}
                <svg className="i" aria-hidden="true">
                  <use href="#i-arrow-right" />
                </svg>{" "}
              </a>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
