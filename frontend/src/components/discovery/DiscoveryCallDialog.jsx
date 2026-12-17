/* Discovery call dialog: dialog ref and close handlers, slot form state and submit
   (useDiscoveryDialog) and the alert's content. Styles: discovery-dialog.css (dcd- classes). */
import EnquiryResultDialog from "@/components/forms/EnquiryResultDialog";
import CodeInput from "./CodeInput";
import { formatDay } from "./useDiscoveryDialog";

const ariaInvalid = (invalid, id) => (invalid && id in invalid ? String(invalid[id]) : undefined);

function Required() {
  return (
    <span className="dcd-req" aria-hidden="true">
      *
    </span>
  );
}

export default function DiscoveryCallDialog({ dialog }) {
  const {
    dialogRef,
    closeDialog,
    onClose,
    onDialogClick,
    invalid,
    alert,
    sending,
    step,
    codeEmail,
    resendIn,
    onResend,
    onBack,
    booking,
    dismissResult,
    availability,
    day,
    slotId,
    onDayChange,
    onSlotChange,
    onSubmit,
  } = dialog;
  const bookable = availability.status === "ready" && availability.days.length > 0;
  const verifying = bookable && availability.emailVerification;
  const codeStep = verifying && step === "code";
  const loading = availability.status === "loading";
  const slots = availability.days.find((d) => d.date === day)?.slots ?? [];

  // Same result popup as the enquiry form: booked, or the Email / WhatsApp hand-off.
  let result = null;
  if (booking) {
    result = {
      type: "success",
      name: booking.name,
      title: `Thank you, ${booking.name.split(/\s+/)[0]}!`,
      text: (
        <>
          Your discovery call is booked for{" "}
          <strong>
            {formatDay(booking.date)}, {booking.label} IST
          </strong>
          . A calendar invite with the Google Meet link is on its way to {booking.email}.
        </>
      ),
      link: booking.meetLink ? { href: booking.meetLink, label: "Google Meet link" } : null,
    };
  } else if (alert?.fallback) {
    result = {
      ...alert,
      title: "We couldn’t book your call",
      text: "Please try again, or send your request to us directly:",
    };
  }
  const inlineAlert = alert && !alert.fallback ? alert : null;

  return (
    <>
      <dialog
        ref={dialogRef}
        onClose={onClose}
        onClick={onDialogClick}
        className="dcd-dialog"
        id="discoveryCallModal"
        aria-labelledby="discoveryCallModalTitle"
      >
        <button type="button" className="dcd-close" onClick={closeDialog} aria-label="Close">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
        <h2 id="discoveryCallModalTitle" className="dcd-title">
          Book Your Free 45-Minute Discovery Call
        </h2>
        <p className="dcd-intro">Pick a preferred window and we will send a calendar invite.</p>

        <form id="discoverySlotForm" noValidate onSubmit={onSubmit}>
          <div hidden={codeStep}>
            <div className="dcd-grid">
              <div>
                <label htmlFor="slotName" className="dcd-label">
                  Your Name <Required />
                </label>
                <input
                  type="text"
                  className="dcd-input"
                  id="slotName"
                  aria-invalid={ariaInvalid(invalid, "slotName")}
                  autoComplete="name"
                  required
                />
              </div>
              <div>
                <label htmlFor="slotOrg" className="dcd-label">
                  Organization <Required />
                </label>
                <input
                  type="text"
                  className="dcd-input"
                  id="slotOrg"
                  aria-invalid={ariaInvalid(invalid, "slotOrg")}
                  autoComplete="organization"
                  required
                />
              </div>
              <div>
                <label htmlFor="slotEmail" className="dcd-label">
                  Your Email <Required />
                </label>
                <input
                  type="email"
                  className="dcd-input"
                  id="slotEmail"
                  aria-invalid={ariaInvalid(invalid, "slotEmail")}
                  placeholder="name@example.com"
                  autoComplete="email"
                  required
                />
              </div>
              <div>
                <label htmlFor="slotMobile" className="dcd-label">
                  Mobile <Required />
                </label>
                <input
                  type="tel"
                  className="dcd-input"
                  id="slotMobile"
                  aria-invalid={ariaInvalid(invalid, "slotMobile")}
                  autoComplete="tel"
                  required
                />
              </div>
              {bookable && (
                <>
                  <div>
                    <label htmlFor="slotDay" className="dcd-label">
                      Preferred Day
                    </label>
                    <select className="dcd-input" id="slotDay" value={day} onChange={onDayChange}>
                      {availability.days.map((d) => (
                        <option key={d.date} value={d.date}>
                          {formatDay(d.date)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="slotTime" className="dcd-label">
                      Preferred Slot (IST)
                    </label>
                    <select
                      className="dcd-input"
                      id="slotTime"
                      value={slotId}
                      aria-invalid={ariaInvalid(invalid, "slotTime")}
                      onChange={onSlotChange}
                    >
                      {slots.map((s) => (
                        <option key={s.id} value={s.id} disabled={!s.available}>
                          {s.label}
                          {s.available ? "" : " (unavailable)"}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}
            </div>
          </div>
          {/* Honeypot: hidden from people and screen readers, so only bots fill it in. */}
          <div className="dcd-hp" aria-hidden="true">
            <label htmlFor="slotWebsite">Website</label>
            <input type="text" id="slotWebsite" name="website" tabIndex={-1} autoComplete="off" />
          </div>
          {!bookable && !loading && (
            <p className="dcd-note" role="status">
              Online booking is not available right now. Send your request by email or WhatsApp and
              we will confirm a time.
            </p>
          )}
          <div className="dcd-code" hidden={!codeStep}>
            <p className="dcd-code-text">
              We sent a 6-digit code to <strong>{codeEmail}</strong>. Enter it to confirm your email
              and book the call.
            </p>
            <p className="dcd-label" id="slotCodeLabel">
              Verification code <Required />
            </p>
            <CodeInput labelledBy="slotCodeLabel" invalid={ariaInvalid(invalid, "slotCode")} />
            <div className="dcd-code-actions">
              <button
                type="button"
                className="dcd-linkbtn"
                onClick={onResend}
                disabled={resendIn > 0 || sending}
              >
                {resendIn > 0 ? `Send a new code in ${resendIn}s` : "Send a new code"}
              </button>
              <button type="button" className="dcd-linkbtn" onClick={onBack}>
                Change details
              </button>
            </div>
          </div>
          <div
            id="slotStatus"
            className={`dcd-alert${inlineAlert ? ` dcd-alert--${inlineAlert.type}` : ""}`}
            role="alert"
            hidden={!inlineAlert}
          >
            {inlineAlert?.message}
          </div>
          <button type="submit" className="dcd-submit" disabled={sending || loading}>
            {sending
              ? codeStep || !verifying
                ? "Booking…"
                : "Sending code…"
              : codeStep
                ? "Verify & Confirm Booking"
                : verifying
                  ? "Email Me a Verification Code"
                  : bookable
                    ? "Confirm Discovery Call Slot"
                    : "Send Request"}
          </button>
        </form>
      </dialog>
      <EnquiryResultDialog alert={result} onClose={dismissResult} />
    </>
  );
}
