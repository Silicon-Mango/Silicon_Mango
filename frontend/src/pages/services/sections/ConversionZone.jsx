/* Conversion zone: the enquiry form (shared EnquiryForm; state from useEnquiryForm) and the
   "Book a Discovery Call" card and click handler. */
import EnquiryForm from "@/components/forms/EnquiryForm";

export default function ConversionZone({ enquiry, onOpenDiscovery }) {
  const { formCardRef } = enquiry;
  return (
    <section
      className="svc-section ct-sky svc-convert-sky"
      id="conversion-zone"
      aria-labelledby="conversion-heading"
    >
      <div className="svc-container">
        <div className="svc-convert-grid" data-reveal-group="">
          {/* Project Enquiry Form (#enquire-form) */}
          <div ref={formCardRef} className="svc-form-card" id="enquire-form">
            <h2 className="svc-heading" id="conversion-heading">
              Tell Us About Your Requirement
            </h2>
            <p className="svc-form-intro">
              Share a few details below. Our team will review your needs and respond within 1-2
              business days with clear next steps.
            </p>
            <EnquiryForm enquiry={enquiry} buttonClassName="svc-btn svc-btn--dark svc-btn--block" />
          </div>
          {/* Discovery Call Card */}
          <aside className="svc-discovery" id="discovery-call" aria-label="Discovery Call Option">
            <div>
              <h2 className="svc-discovery-title">
                Not Sure Where to Start? Let’s Map It Out Together.
              </h2>
              <p className="svc-discovery-copy">
                You don’t need a technical specification document to talk to us. Book a free
                45-minute Discovery Call directly with our tech leadership. We’ll audit your current
                bottlenecks, suggest practical quick wins, and recommend the most cost-effective
                roadmap—even if you don’t hire us.
              </p>
              <p className="svc-discovery-sub">What We Cover in 45 Minutes:</p>
              <ul className="svc-checklist">
                <li>
                  <svg className="i" aria-hidden="true">
                    <use href="#i-check-circle" />
                  </svg>{" "}
                  <span>Identifying manual workflows costing your team hours every week</span>
                </li>
                <li>
                  <svg className="i" aria-hidden="true">
                    <use href="#i-check-circle" />
                  </svg>{" "}
                  <span>Choosing between ready open-source tools vs. custom software</span>
                </li>
                <li>
                  <svg className="i" aria-hidden="true">
                    <use href="#i-check-circle" />
                  </svg>{" "}
                  <span>Ballpark budget and realistic timeline estimation</span>
                </li>
              </ul>
            </div>
            <div>
              <button
                type="button"
                className="svc-btn svc-btn--amber svc-btn--block"
                data-open-discovery=""
                onClick={onOpenDiscovery}
              >
                {" "}
                <svg className="i" aria-hidden="true">
                  <use href="#i-calendar" />
                </svg>{" "}
                Book a Discovery Call{" "}
              </button>{" "}
              <p className="svc-discovery-contact">
                Direct WhatsApp / Call: <a href="tel:+971561566459">+971 56 156 6459</a>
              </p>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
