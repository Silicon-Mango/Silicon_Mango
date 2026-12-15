/*
 * Contact Us (legacy contact.html), on the shared header and footer: title, breadcrumb, "Contact"
 * with the email address, phone number and office addresses, and the enquiry form (the same form as on the services page; it replaced
 * the old four-field contact form, which never sent anything).
 */
import EnquiryForm from "@/components/forms/EnquiryForm";
import { useEnquirySubmit } from "@/components/forms/useEnquirySubmit";
import SimplePage from "@/components/common/SimplePage";

const OFFICES = [
  {
    address: "C2R, Rahul Nagar, Kothrud, Pune, Maharashtra 411038",
    mapHref: "https://maps.app.goo.gl/e7yw1wjRFfL2sFPD9",
  },
  {
    address: "One Central 8th and 9th Floor - Trade Center Second - Dubai",
    mapHref:
      "https://www.google.com/maps/search/?api=1&query=" +
      encodeURIComponent("One Central, Trade Center Second, Dubai"),
  },
];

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
            <a className="sp-contact-line" href="tel:+919503633029">
              <svg className="i" aria-hidden="true">
                <use href="#i-phone" />
              </svg>
              +91 95036 33029
              <span className="sp-contact-region">India</span>
            </a>
            <a className="sp-contact-line" href="tel:+971561566459">
              <svg className="i" aria-hidden="true">
                <use href="#i-phone" />
              </svg>
              +971 56 156 6459
              <span className="sp-contact-region">Dubai</span>
            </a>

            <h2 className="sp-heading sp-offices-heading">Our Offices</h2>
            <ul className="sp-offices">
              {OFFICES.map((office) => (
                <li className="sp-office" key={office.address}>
                  <svg className="i" aria-hidden="true">
                    <use href="#i-map-pin" />
                  </svg>
                  <div>
                    <address className="sp-office-address">{office.address}</address>
                    <a
                      className="sp-office-map"
                      href={office.mapHref}
                      target="_blank"
                      rel="noopener"
                    >
                      View on Google Maps
                    </a>
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <div className="sp-card" id="enquire-form">
            <h2 className="sp-heading">Tell Us About Your Requirement</h2>
            <p className="sp-intro">
              Share a few details below. Our team will review your needs and respond within 1-2
              business days with clear next steps.
            </p>
            <EnquiryForm enquiry={enquiry} buttonClassName="ab-btn ab-btn--amber" />
          </div>
        </div>
      </section>
    </SimplePage>
  );
}
