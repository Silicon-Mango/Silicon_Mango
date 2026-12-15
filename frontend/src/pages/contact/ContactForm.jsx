/*
 * Contact form (fields and labels exactly as on the legacy contact.html).
 *
 * The legacy form had no action and no field names, so submitting did nothing. Field names are
 * added now so the payload is ready for the backend; the submit itself is wired up in phase 2.
 */
export default function ContactForm() {
  const handleSubmit = (event) => {
    event.preventDefault();
    // Phase 2: POST the form data to the FastAPI backend (see README → "Backend integration").
  };

  return (
    <form className="sp-form" onSubmit={handleSubmit}>
      <div className="sp-field">
        <label htmlFor="contact-name">Name -</label>
        <input type="text" id="contact-name" name="name" autoComplete="name" />
      </div>
      <div className="sp-field">
        <label htmlFor="contact-email">Email -</label>
        <input type="email" id="contact-email" name="email" autoComplete="email" />
      </div>
      <div className="sp-field">
        <label htmlFor="contact-subject">Subject -</label>
        <input type="text" id="contact-subject" name="subject" />
      </div>
      <div className="sp-field">
        <label htmlFor="contact-message">Message -</label>
        <textarea id="contact-message" name="message" rows="3" cols="5" />
      </div>
      <button type="submit" className="ab-btn ab-btn--amber">
        Send Message
      </button>
    </form>
  );
}
