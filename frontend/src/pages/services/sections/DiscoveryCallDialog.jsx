/* Discovery call dialog: dialog ref and close handlers, slot form state and submit
   (useDiscoveryDialog) and the alert's content. */
import { alertClass, ariaInvalid } from "../hooks/formValidation";

export default function DiscoveryCallDialog({ dialog }) {
  const { dialogRef, closeDialog, onClose, onDialogClick, invalid, alert, onSubmit } = dialog;
  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={onDialogClick}
      className="svc-dialog"
      id="discoveryCallModal"
      aria-labelledby="discoveryCallModalTitle"
    >
      <div className="svc-dialog-head">
        <div>
          <h2 id="discoveryCallModalTitle">Book Your Free 30-Minute Discovery Call</h2>
          <p>Pick a preferred window and we will send a calendar invite.</p>
        </div>{" "}
        <button
          type="button"
          className="svc-icon-btn svc-dialog-close"
          data-close-dialog=""
          onClick={closeDialog}
          aria-label="Close"
        >
          {" "}
          <svg className="i" aria-hidden="true">
            <use href="#i-x" />
          </svg>{" "}
        </button>
      </div>
      <div className="svc-dialog-body">
        <form id="discoverySlotForm" noValidate onSubmit={onSubmit}>
          <div className="svc-form-grid">
            <div className="svc-field--full">
              <label htmlFor="slotName" className="svc-label">
                Your Name &amp; Organization{" "}
                <span className="req" aria-hidden="true">
                  *
                </span>
              </label>{" "}
              <input
                type="text"
                className="svc-input"
                id="slotName"
                aria-invalid={ariaInvalid(invalid, "slotName")}
                placeholder="e.g., Rohan Deshmukh — Sahyadri Trust"
                required
              />
            </div>
            <div className="svc-field--full">
              <label htmlFor="slotEmail" className="svc-label">
                Work Email{" "}
                <span className="req" aria-hidden="true">
                  *
                </span>
              </label>{" "}
              <input
                type="email"
                className="svc-input"
                id="slotEmail"
                aria-invalid={ariaInvalid(invalid, "slotEmail")}
                placeholder="rohan@organization.org"
                autoComplete="email"
                required
              />
            </div>
            <div>
              <label htmlFor="slotDay" className="svc-label">
                Preferred Day
              </label>{" "}
              <select className="svc-input" id="slotDay">
                <option value="Next Available Weekday">Next Available Weekday</option>
                <option value="Monday">Monday</option>
                <option value="Tuesday">Tuesday</option>
                <option value="Wednesday">Wednesday</option>
                <option value="Thursday">Thursday</option>
                <option value="Friday">Friday</option>
              </select>
            </div>
            <div>
              <label htmlFor="slotTime" className="svc-label">
                Preferred Slot (IST)
              </label>{" "}
              <select className="svc-input" id="slotTime">
                <option value="11:00 AM - 11:30 AM IST">11:00 AM - 11:30 AM IST</option>
                <option value="02:30 PM - 03:00 PM IST">02:30 PM - 03:00 PM IST</option>
                <option value="04:30 PM - 05:00 PM IST">04:30 PM - 05:00 PM IST</option>
              </select>
            </div>
          </div>
          <div id="slotStatus" className={alertClass(alert)} role="alert" hidden={!alert}>
            {alert?.type === "warning" && alert.message}
            {alert?.type === "success" && (
              <>
                <strong>Slot reserved:</strong> {alert.day}, {alert.time}. Confirm directly:
                <span className="svc-alert-actions">
                  <a href={alert.mailtoHref}>Send Calendar Request</a>
                  <a href={alert.waHref} target="_blank" rel="noopener" className="is-wa">
                    Confirm on WhatsApp
                  </a>
                </span>
              </>
            )}
          </div>{" "}
          <button type="submit" className="svc-btn svc-btn--dark svc-btn--block">
            Confirm Discovery Call Slot
          </button>
        </form>
      </div>
    </dialog>
  );
}
