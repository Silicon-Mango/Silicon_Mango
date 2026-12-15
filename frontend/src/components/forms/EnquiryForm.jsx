/*
 * The enquiry form ("Tell Us About Your Requirement"): fields, alert and submit button, as on the
 * services page. Used by the services page's conversion zone and by the contact page; state and
 * submit come from useEnquirySubmit(). Styles: styles/legacy/enquiry-form.css.
 *
 * Props
 *   enquiry          the object useEnquirySubmit() (or the services page's useEnquiryForm()) returns
 *   buttonClassName  classes of the submit button, so it matches the page's own buttons
 */
import { useState } from "react";
import { alertClass, ariaInvalid } from "@/lib/formValidation";
import { COUNTRY_CODES, DEFAULT_COUNTRY, countryByIso } from "./countryCodes";
import EnquiryResultDialog from "./EnquiryResultDialog";
import { OTHER_OPTION } from "./enquiryOptions";

export default function EnquiryForm({ enquiry, buttonClassName }) {
  const [countryIso, setCountryIso] = useState(DEFAULT_COUNTRY);
  const [orgType, setOrgType] = useState(enquiry.organizationTypes[0]);
  const country = countryByIso(countryIso);

  const {
    service,
    onServiceChange,
    organizationTypes,
    serviceOptions,
    invalid,
    alert,
    sending,
    onSubmit,
    dismissAlert,
  } = enquiry;
  // Missing fields stay inline, next to the form; a sent enquiry (or a failed send) opens the popup.
  const inlineAlert = alert?.type === "warning" && !alert.fallback ? alert : null;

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
            Your Email{" "}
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
            placeholder="name@example.com"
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
          <div className="svc-phone" data-invalid={ariaInvalid(invalid, "enqPhone")}>
            {/* The real <select> sits invisibly over the flag + code, so keyboard type-ahead,
                screen readers and the phone's own picker all work as on any select. */}
            <div className="svc-phone-country">
              <span className="svc-phone-country-face" aria-hidden="true">
                <span className="svc-phone-flag">{country.flag}</span>
                {country.dial}
              </span>
              <select
                id="enqPhoneCountry"
                name="phoneCountry"
                aria-label="Country calling code"
                value={countryIso}
                onChange={(e) => setCountryIso(e.target.value)}
              >
                {COUNTRY_CODES.map((c) => (
                  <option key={c.iso} value={c.iso}>
                    {c.flag} {c.name} ({c.dial})
                  </option>
                ))}
              </select>
            </div>
            <input
              type="tel"
              className="svc-phone-number"
              id="enqPhone"
              aria-invalid={ariaInvalid(invalid, "enqPhone")}
              name="phone"
              placeholder="98765 43210"
              autoComplete="tel-national"
              inputMode="tel"
              maxLength={20}
              required
            />
          </div>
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
          <select
            className="svc-input"
            id="enqOrgType"
            name="organizationType"
            value={orgType}
            onChange={(e) => setOrgType(e.target.value)}
          >
            {[...organizationTypes, OTHER_OPTION].map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
          {orgType === OTHER_OPTION && (
            <input
              type="text"
              className="svc-input svc-input--other"
              id="enqOrgTypeOther"
              name="organizationTypeOther"
              aria-label="Organization type (please specify)"
              aria-invalid={ariaInvalid(invalid, "enqOrgTypeOther")}
              placeholder="Please specify your organization type"
              maxLength={100}
              required
              autoFocus
            />
          )}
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
            {[...serviceOptions, OTHER_OPTION].map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
          {service === OTHER_OPTION && (
            <input
              type="text"
              className="svc-input svc-input--other"
              id="enqServiceOther"
              name="serviceOther"
              aria-label="Service interested in (please specify)"
              aria-invalid={ariaInvalid(invalid, "enqServiceOther")}
              placeholder="Please specify the service you need"
              maxLength={100}
              required
              autoFocus
            />
          )}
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
      <div id="enqAlert" className={alertClass(inlineAlert)} role="alert" hidden={!inlineAlert}>
        {inlineAlert?.message}
      </div>
      <EnquiryResultDialog alert={inlineAlert ? null : alert} onClose={dismissAlert} />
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
