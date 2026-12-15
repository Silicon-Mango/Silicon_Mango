/* Scroll-step showcase (useHardwareShowcase). */
import { useRef } from "react";
import { useHardwareShowcase } from "../hooks/useHardwareShowcase";

export default function HardwareInfrastructure() {
  const frameRef = useRef(null);
  const showcaseRef = useRef(null);
  useHardwareShowcase(frameRef, showcaseRef);

  return (
    <section ref={frameRef} className="hw-infra-section" id="hardware-infrastructure">
      {/* Scroll-synced hardware showcase: names left, pinned image + caption right */}
      <div ref={showcaseRef} className="hw-showcase" id="hwShowcase" style={{ "--hw-count": "3" }}>
        <div className="hw-showcase-frame">
          {/* Aurora Flow background: hidden for now (plain white backdrop); hw-aurora.js no longer loaded */}
          <div className="hw-aurora" aria-hidden="true">
            <canvas className="hw-aurora-canvas" />
          </div>
          <div className="container hw-showcase-inner">
            <div className="hw-stage">
              {/* Left column: heading, subtitle and names as one block */}
              <div className="hw-lead">
                <div className="hw-intro">
                  <h2 className="hw-intro-title">Affordable On-Premise Infrastructure</h2>
                  <p className="hw-intro-sub">
                    Eliminate recurring cloud bills and keep 100% of beneficiary data private by
                    hosting tools on compact, low-power hardware in your office.
                  </p>
                </div>
                <ol className="hw-names" aria-label="On-premise hardware">
                  <li>
                    <button
                      type="button"
                      className="hw-name is-active"
                      data-index="0"
                      aria-controls="hwPanel0"
                      aria-current="true"
                    >
                      NAS Storage
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      className="hw-name"
                      data-index="1"
                      aria-controls="hwPanel1"
                    >
                      Office Server
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      className="hw-name"
                      data-index="2"
                      aria-controls="hwPanel2"
                    >
                      Private AI
                    </button>
                  </li>
                </ol>
              </div>
              <div className="hw-panels">
                <figure className="hw-panel is-active" id="hwPanel0">
                  <div className="hw-panel-media hw-panel-media--fit">
                    <img
                      src="/images/hw-nas-storage.png"
                      alt="Four-bay NAS storage unit"
                      width="1024"
                      height="512"
                    />
                  </div>
                  <figcaption className="hw-panel-caption">
                    <h3 className="hw-panel-title">NAS Private Cloud Storage</h3>
                    <p className="hw-panel-desc">
                      Your organization's private cloud, located right in your office. Replace
                      recurring Google Workspace or Dropbox charges while keeping full custody of
                      sensitive beneficiary files.
                    </p>
                    <p className="hw-panel-meta">
                      <i className="fas fa-piggy-bank" aria-hidden="true" /> Saves
                      ₹15,000–₹40,000/year
                    </p>
                  </figcaption>
                </figure>
                <figure className="hw-panel" id="hwPanel1">
                  <div className="hw-panel-media hw-panel-media--square">
                    <img
                      src="/images/hw-raspberry-pi-trim.png"
                      alt="Compact Raspberry Pi office server"
                      width="905"
                      height="952"
                      loading="lazy"
                    />
                  </div>
                  <figcaption className="hw-panel-caption">
                    <h3 className="hw-panel-title">Raspberry Pi Office Server</h3>
                    <p className="hw-panel-desc">
                      Compact, low-power hardware that hosts internal tools, local CiviCRM instances
                      or offline inventory systems on your office network.
                    </p>
                    <p className="hw-panel-meta">
                      <i className="fas fa-plug" aria-hidden="true" /> Low power · Zero server rent
                    </p>
                  </figcaption>
                </figure>
                <figure className="hw-panel" id="hwPanel2">
                  <div className="hw-panel-media hw-panel-media--fit">
                    <img
                      src="/images/hw-gpu-server-trim.png"
                      alt="Rack-mounted GPU AI server"
                      width="978"
                      height="362"
                      loading="lazy"
                    />
                  </div>
                  <figcaption className="hw-panel-caption">
                    <h3 className="hw-panel-title">Private GPU AI Server</h3>
                    <p className="hw-panel-desc">
                      Run document intelligence, OCR and speech transcription on your own hardware.
                      No per-token API charges, and data never leaves the building.
                    </p>
                    <p className="hw-panel-meta">
                      <i className="fas fa-lock" aria-hidden="true" /> 100% beneficiary data privacy
                    </p>
                  </figcaption>
                </figure>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
