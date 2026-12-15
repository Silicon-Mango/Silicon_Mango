/*
 * Contact Us (legacy contact.html), on the shared header and footer: title, breadcrumb, "Contact"
 * with the email address, and the enquiry form (the same form as on the services page; it replaced
 * the old four-field contact form, which never sent anything).
 */
import EnquiryForm from "@/components/forms/EnquiryForm";
import { useEnquirySubmit } from "@/components/forms/useEnquirySubmit";
import SimplePage from "@/components/common/SimplePage";

export default function ContactPage() {
  const enquiry = useEnquirySubmit({ source: "contact" });

  return (
    <SimplePage title="Contact Us" crumb="Contact Us">
      <section className="sp-section">
        <div className="ab-container sp-contact-grid">
          <div>
            <h2 className="sp-heading">Contact</h2>
            <a className="sp-contact-line" href="mailto:mayur@siliconmango.com">
              <svg className="i" aria-hidden="true">
                <use href="#i-mail" />
              </svg>
              mayur@siliconmango.com
            </a>
          </div>
          <div className="sp-card" id="enquire-form">
            <h2 className="sp-heading">Tell Us About Your Requirement</h2>
            <p className="sp-intro">
              Share a few details below. Our team will review your needs and respond within 1
              business day with clear next steps.
            </p>
            <EnquiryForm enquiry={enquiry} buttonClassName="ab-btn ab-btn--amber" />
          </div>
        </div>
      </section>
    </SimplePage>
  );
}
