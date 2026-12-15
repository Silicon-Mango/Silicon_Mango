/*
 * The enquiry form ("Tell Us About Your Requirement"): fields, alert and submit button, as on the
 * services page. Used by the services page's conversion zone and by the contact page; state and
 * submit come from useEnquirySubmit(). Styles: styles/legacy/enquiry-form.css.
 *
 * Props
 *   enquiry          the object useEnquirySubmit() (or the services page's useEnquiryForm()) returns
 *   buttonClassName  classes of the submit button, so it matches the page's own buttons
 */
import { alertClass, ariaInvalid } from "@/lib/formValidation";

export default function EnquiryForm({ enquiry, buttonClassName }) {
  const {
    service,
    onServiceChange,
    organizationTypes,
    serviceOptions,
    invalid,
    alert,
    sending,
    onSubmit,
  } = enquiry;

  return (
    <form id="svcEnquiryForm" noValidate onSubmit={onSubmit} aria-busy={sending || undefined}>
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
            maxLength={120}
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
            maxLength={254}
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
            maxLength={30}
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
            maxLength={200}
            required
          />
        </div>
        <div>
          <label htmlFor="enqOrgType" className="svc-label">
            Organization Type
          </label>{" "}
          <select className="svc-input" id="enqOrgType" name="organizationType">
            {organizationTypes.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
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
            {serviceOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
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
            maxLength={5000}
            placeholder="Tell us what manual process you want to simplify, or what portal/system you are planning..."
          />
        </div>
      </div>
      {/* Honeypot: hidden from people and screen readers, so only bots fill it in. */}
      <div className="enq-hp" aria-hidden="true">
        <label htmlFor="enqWebsite">Website</label>
        <input type="text" id="enqWebsite" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <div id="enqAlert" className={alertClass(alert)} role="alert" hidden={!alert}>
        {alert?.type === "warning" && !alert.fallback && alert.message}
        {alert?.fallback && (
          <>
            We couldn’t send your enquiry just now. Please try again, or send it to us directly:
            <span className="svc-alert-actions">
              <a href={alert.mailtoHref}>Send via Email</a>
              <a href={alert.waHref} target="_blank" rel="noopener" className="is-wa">
                Send via WhatsApp
              </a>
            </span>
          </>
        )}
        {alert?.type === "success" && (
          <>
            <strong>Thank you, {alert.name}!</strong> Your enquiry for{" "}
            <strong>{alert.service}</strong> has been received.
          </>
        )}
      </div>
      <div className="svc-form-footer">
        <button type="submit" className={buttonClassName} disabled={sending}>
          {" "}
          {sending ? "Sending…" : "Submit Enquiry"}{" "}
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
  );
}
