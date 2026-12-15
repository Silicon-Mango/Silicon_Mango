/* Columns rise in once in view (useInViewOnce). */
import { useRef } from "react";
import { useInViewOnce } from "../hooks/useInViewOnce";

export default function PartnershipCycle() {
  const sectionRef = useRef(null);
  useInViewOnce(sectionRef, {
    targetSelector: ".pc-cols",
    armedClass: "pc-armed",
    inClass: "pc-in",
    threshold: 0.15,
  });

  return (
    <section
      ref={sectionRef}
      className="pc-section"
      id="partnership-cycle"
      aria-labelledby="pc-heading"
    >
      <div className="pc-container">
        <div className="pc-head">
          <div>
            <h2 className="pc-heading" id="pc-heading">
              The 6-Step Partnership Cycle
            </h2>
          </div>
          <p className="pc-lead">
            We are long-term efficiency allies, not transactional software agencies. Our methodology
            ensures high adoption, grassroots usability, and measurable ROI.
          </p>
        </div>
        <ol className="pc-cols">
          <li className="pc-col" style={{ "--i": "0" }}>
            <span className="pc-num" aria-hidden="true">
              01
            </span>{" "}
            <h3 className="pc-title">Discovery</h3>
            <div className="pc-tile pc-tile--dark" aria-hidden="true">
              <i className="fas fa-compass" />
            </div>
            <p className="pc-text">
              Field visits and in-depth discussions to observe ground operations and non-profit
              workflow challenges firsthand.
            </p>
          </li>
          <li className="pc-col" style={{ "--i": "1" }}>
            <span className="pc-num" aria-hidden="true">
              02
            </span>{" "}
            <h3 className="pc-title">Diagnosis</h3>
            <div className="pc-tile pc-tile--cream" aria-hidden="true">
              <i className="fas fa-microscope" />
            </div>
            <p className="pc-text">
              Mapping existing operational processes, identifying manual bottlenecks, and
              documenting license cost drains.
            </p>
          </li>
          <li className="pc-col" style={{ "--i": "2" }}>
            <span className="pc-num" aria-hidden="true">
              03
            </span>{" "}
            <h3 className="pc-title">Solution Design</h3>
            <div className="pc-tile pc-tile--amber" aria-hidden="true">
              <i className="fas fa-drafting-compass" />
            </div>
            <p className="pc-text">
              Co-designing tailored technical blueprints with fixed, transparent budgets and clear
              milestones.
            </p>
          </li>
          <li className="pc-col" style={{ "--i": "3" }}>
            <span className="pc-num" aria-hidden="true">
              04
            </span>{" "}
            <h3 className="pc-title">Development</h3>
            <div className="pc-tile pc-tile--dark" aria-hidden="true">
              <i className="fas fa-laptop-code" />
            </div>
            <p className="pc-text">
              Building custom software, configuring open-source modules, and rigorously testing in
              low-bandwidth scenarios.
            </p>
          </li>
          <li className="pc-col" style={{ "--i": "4" }}>
            <span className="pc-num" aria-hidden="true">
              05
            </span>{" "}
            <h3 className="pc-title">Deployment &amp; Training</h3>
            <div className="pc-tile pc-tile--cream" aria-hidden="true">
              <i className="fas fa-chalkboard-teacher" />
            </div>
            <p className="pc-text">
              Hands-on, grassroots-friendly training sessions to ensure total confidence and
              adoption across non-technical field teams.
            </p>
          </li>
          <li className="pc-col" style={{ "--i": "5" }}>
            <span className="pc-num" aria-hidden="true">
              06
            </span>{" "}
            <h3 className="pc-title">Future-Proofing</h3>
            <div className="pc-tile pc-tile--amber" aria-hidden="true">
              <i className="fas fa-infinity" />
            </div>
            <p className="pc-text">
              Ongoing support, scheduled workflow audits, and pragmatic AI upgrades as your
              non-profit expands its reach.
            </p>
          </li>
        </ol>
      </div>
    </section>
  );
}
