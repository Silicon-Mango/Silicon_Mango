/* Conversion zone: enquiry form state and handlers (useEnquiryForm: selected service,
   aria-invalid, alert, submit), the alert's content and the "Book a Discovery
   Call" click handler. */
import { alertClass, ariaInvalid } from "../hooks/formValidation";

export default function ConversionZone({ enquiry, onOpenDiscovery }) {
  const { formCardRef, service, onServiceChange, invalid, alert, onSubmit } = enquiry;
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
              Share a few details below. Our team will review your needs and respond within 1
              business day with clear next steps.
            </p>
            <form id="svcEnquiryForm" noValidate onSubmit={onSubmit}>
              <div className="svc-form-grid">
                <div>
                  <label htmlFor="enqName" className="svc-label">
                    Your Name{" "}
                    <span className="req" aria-hidden="true">
                      *
                    </span>
                  </label>{" "}
                  <input
                    type="text"
                    className="svc-input"
                    id="enqName"
                    aria-invalid={ariaInvalid(invalid, "enqName")}
                    name="name"
                    placeholder="e.g., Ananya Kulkarni"
                    autoComplete="name"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="enqEmail" className="svc-label">
                    Work Email{" "}
                    <span className="req" aria-hidden="true">
                      *
                    </span>
                  </label>{" "}
                  <input
                    type="email"
                    className="svc-input"
                    id="enqEmail"
                    aria-invalid={ariaInvalid(invalid, "enqEmail")}
                    name="email"
                    placeholder="name@organization.org"
                    autoComplete="email"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="enqPhone" className="svc-label">
                    Phone / WhatsApp Number{" "}
                    <span className="req" aria-hidden="true">
                      *
                    </span>
                  </label>{" "}
                  <input
                    type="tel"
                    className="svc-input"
                    id="enqPhone"
                    aria-invalid={ariaInvalid(invalid, "enqPhone")}
                    name="phone"
                    defaultValue="+91 "
                    placeholder="+91 98XXXXXXXX"
                    autoComplete="tel"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="enqOrg" className="svc-label">
                    Organization Name{" "}
                    <span className="req" aria-hidden="true">
                      *
                    </span>
                  </label>{" "}
                  <input
                    type="text"
                    className="svc-input"
                    id="enqOrg"
                    aria-invalid={ariaInvalid(invalid, "enqOrg")}
                    name="organization"
                    placeholder="e.g., Gramin Vikas Foundation"
                    autoComplete="organization"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="enqOrgType" className="svc-label">
                    Organization Type
                  </label>{" "}
                  <select className="svc-input" id="enqOrgType" name="organizationType">
                    <option value="NGO / Non-Profit">NGO / Non-Profit</option>
                    <option value="Corporate CSR">Corporate CSR</option>
                    <option value="Foundation / Trust">Foundation / Trust</option>
                    <option value="MSME / Social Enterprise">MSME / Social Enterprise</option>
                    <option value="Educational Institution">Educational Institution</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="enqService" className="svc-label">
                    Service Interested In
                  </label>{" "}
                  <select
                    className="svc-input"
                    id="enqService"
                    name="service"
                    value={service}
                    onChange={onServiceChange}
                  >
                    <option value="Website Development">Website Development</option>
                    <option value="Software Development">Software Development</option>
                    <option value="Workflow Automation">Workflow Automation</option>
                    <option value="AI Solutions">AI Solutions</option>
                    <option value="Hardware Solutions">Hardware Solutions</option>
                    <option value="Open Source Software Deployment">
                      Open Source Software Deployment
                    </option>
                    <option value="Multiple / End-to-End Tech">Multiple / End-to-End Tech</option>
                  </select>
                </div>
                <div className="svc-field--full">
                  <label htmlFor="enqDescription" className="svc-label">
                    Brief Project Description / Challenge
                  </label>{" "}
                  <textarea
                    className="svc-input"
                    id="enqDescription"
                    name="description"
                    rows="4"
                    placeholder="Tell us what manual process you want to simplify, or what portal/system you are planning..."
                  />
                </div>
              </div>
              <div id="enqAlert" className={alertClass(alert)} role="alert" hidden={!alert}>
                {alert?.type === "warning" && alert.message}
                {alert?.type === "success" && (
                  <>
                    <strong>Thank you, {alert.name}!</strong> Your enquiry for{" "}
                    <strong>{alert.service}</strong> is ready to send.
                    <span className="svc-alert-actions">
                      <a href={alert.mailtoHref}>Send via Email</a>
                      <a href={alert.waHref} target="_blank" rel="noopener" className="is-wa">
                        Send via WhatsApp
                      </a>
                    </span>
                  </>
                )}
              </div>
              <div className="svc-form-footer">
                <button type="submit" className="svc-btn svc-btn--dark svc-btn--block">
                  {" "}
                  Submit Enquiry{" "}
                  <svg className="i i-arrow" aria-hidden="true">
                    <use href="#i-arrow-right" />
                  </svg>{" "}
                </button>{" "}
                <p className="svc-trust-note">
                  <svg className="i" aria-hidden="true">
                    <use href="#i-shield-check" />
                  </svg>{" "}
                  100% confidential. No spam, no aggressive sales calls.
                </p>
              </div>
            </form>
          </div>
          {/* Discovery Call Card */}
          <aside className="svc-discovery" id="discovery-call" aria-label="Discovery Call Option">
            <div>
              <h2 className="svc-discovery-title">
                Not Sure Where to Start? Let’s Map It Out Together.
              </h2>
              <p className="svc-discovery-copy">
                You don’t need a technical specification document to talk to us. Book a free
                30-minute Discovery Call directly with our tech leadership. We’ll audit your current
                bottlenecks, suggest practical quick wins, and recommend the most cost-effective
                roadmap—even if you don’t hire us.
              </p>
              <p className="svc-discovery-sub">What We Cover in 30 Minutes:</p>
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
                Direct WhatsApp / Call: <a href="tel:+919503633029">+91 9503633029</a>
              </p>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
