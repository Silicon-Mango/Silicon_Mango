/*
 * Contact Us (legacy contact.html), moved onto the shared header and footer. Content kept as it
 * was: title, breadcrumb, "Contact" with the email address, and the contact form.
 */
import SimplePage from "@/components/common/SimplePage";
import ContactForm from "./ContactForm";

export default function ContactPage() {
  return (
    <SimplePage title="Contact Us" crumb="Contact Us">
      <section className="sp-section">
        <div className="ab-container sp-contact-grid">
          <div>
            <h2 className="sp-heading">Contact</h2>
            <a className="sp-contact-line" href="mailto:siliconmango.com@gmail.com">
              <svg className="i" aria-hidden="true">
                <use href="#i-mail" />
              </svg>
              siliconmango.com@gmail.com
            </a>
          </div>
          <div className="sp-card">
            <h2 className="sp-heading">Contact Form</h2>
            <ContactForm />
          </div>
        </div>
      </section>
    </SimplePage>
  );
}
