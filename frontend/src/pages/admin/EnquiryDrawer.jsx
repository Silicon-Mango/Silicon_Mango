/*
 * One enquiry, in a side panel (native modal <dialog>: focus trap and Esc built in): full details,
 * quick contact links, status and internal notes, delete.
 */
import { useEffect, useRef, useState } from "react";
import { SessionEnded, adminApi } from "./adminApi";
import {
  ENQUIRY_STATUSES,
  SOURCE_LABELS,
  formatDateTime,
  telHref,
  timeAgo,
  whatsAppHref,
} from "./format";
import { Icon, StatusPill } from "./ui";

export default function EnquiryDrawer({ enquiry, onClose, onChanged, onDeleted, onSessionEnded }) {
  const dialogRef = useRef(null);
  const [status, setStatus] = useState(enquiry.status);
  const [notes, setNotes] = useState(enquiry.notes);
  const [busy, setBusy] = useState(null); // "save" | "delete" | null
  const [message, setMessage] = useState(null); // { type: "ok" | "error", text }

  const dirty = status !== enquiry.status || notes !== enquiry.notes;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog.open) dialog.showModal();
  }, []);

  const requestClose = () => {
    if (dirty && !window.confirm("Discard your unsaved changes?")) return;
    dialogRef.current.close();
  };

  const handleError = (err) => {
    if (err instanceof SessionEnded) onSessionEnded();
    else setMessage({ type: "error", text: "Couldn’t save. Check your connection and try again." });
  };

  const save = async () => {
    const patch = {};
    if (status !== enquiry.status) patch.status = status;
    if (notes !== enquiry.notes) patch.notes = notes;
    setBusy("save");
    setMessage(null);
    try {
      const updated = await adminApi.updateEnquiry(enquiry.id, patch);
      setMessage({ type: "ok", text: "Saved." });
      onChanged(updated);
    } catch (err) {
      handleError(err);
    } finally {
      setBusy(null);
    }
  };

  const remove = async () => {
    if (!window.confirm(`Delete the enquiry from ${enquiry.name}? This can’t be undone.`)) return;
    setBusy("delete");
    setMessage(null);
    try {
      await adminApi.deleteEnquiry(enquiry.id);
      dialogRef.current.close();
      onDeleted(enquiry.id);
    } catch (err) {
      handleError(err);
      setBusy(null);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="adm-drawer"
      aria-labelledby="adm-drawer-title"
      onClose={onClose}
      onCancel={(e) => {
        // Esc: ask before throwing away edits.
        e.preventDefault();
        requestClose();
      }}
      onClick={(e) => e.target === e.currentTarget && requestClose()}
    >
      <div className="adm-drawer-panel">
        <header className="adm-drawer-head">
          <div className="adm-drawer-heading">
            <p className="adm-eyebrow">
              Enquiry · {timeAgo(enquiry.createdAt)} · {formatDateTime(enquiry.createdAt)}
            </p>
            <h2 className="adm-drawer-title" id="adm-drawer-title">
              {enquiry.name}
            </h2>
            <p className="adm-drawer-org">{enquiry.organization}</p>
          </div>
          <button
            type="button"
            className="adm-btn adm-btn--icon adm-btn--ghost-dark"
            onClick={requestClose}
            aria-label="Close"
          >
            <Icon name="x" />
          </button>
          <div className="adm-quick">
            <a className="adm-btn adm-btn--ghost-dark" href={`mailto:${enquiry.email}`}>
              <Icon name="mail" />
              Email
            </a>
            <a className="adm-btn adm-btn--ghost-dark" href={telHref(enquiry.phone)}>
              <Icon name="phone" />
              Call
            </a>
            <a
              className="adm-btn adm-btn--ghost-dark"
              href={whatsAppHref(enquiry.phone)}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Icon name="chat" />
              WhatsApp
            </a>
          </div>
        </header>

        <div className="adm-drawer-body">
          <dl className="adm-details">
            <div>
              <dt>Work email</dt>
              <dd>
                <a href={`mailto:${enquiry.email}`}>{enquiry.email}</a>
              </dd>
            </div>
            <div>
              <dt>Phone / WhatsApp</dt>
              <dd>{enquiry.phone}</dd>
            </div>
            <div>
              <dt>Organization type</dt>
              <dd>{enquiry.organizationType}</dd>
            </div>
            <div>
              <dt>Service interested in</dt>
              <dd>{enquiry.service}</dd>
            </div>
            <div>
              <dt>Sent from</dt>
              <dd>{SOURCE_LABELS[enquiry.source] || enquiry.source}</dd>
            </div>
            <div>
              <dt>Current status</dt>
              <dd>
                <StatusPill status={enquiry.status} />
              </dd>
            </div>
          </dl>

          <section className="adm-block">
            <h3 className="adm-block-title">Project description / challenge</h3>
            {enquiry.description ? (
              <p className="adm-description">{enquiry.description}</p>
            ) : (
              <p className="adm-muted">Not specified.</p>
            )}
          </section>

          <section className="adm-block">
            <h3 className="adm-block-title" id="adm-status-label">
              Status
            </h3>
            <div className="adm-segmented" role="radiogroup" aria-labelledby="adm-status-label">
              {ENQUIRY_STATUSES.map((s) => (
                <button
                  key={s.value}
                  type="button"
                  role="radio"
                  aria-checked={status === s.value}
                  className={`adm-segment adm-segment--${s.value}`}
                  onClick={() => {
                    setStatus(s.value);
                    setMessage(null);
                  }}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </section>

          <section className="adm-block">
            <label className="adm-block-title" htmlFor="adm-notes">
              Internal notes
            </label>
            <textarea
              id="adm-notes"
              className="adm-textarea"
              rows="5"
              maxLength={5000}
              value={notes}
              onChange={(e) => {
                setNotes(e.target.value);
                setMessage(null);
              }}
              placeholder="Calls, follow-ups, quotes sent… Only visible here."
            />
          </section>
        </div>

        <footer className="adm-drawer-foot">
          <button
            type="button"
            className="adm-btn adm-btn--danger"
            onClick={remove}
            disabled={busy !== null}
          >
            <Icon name="trash" />
            {busy === "delete" ? "Deleting…" : "Delete"}
          </button>
          <div className="adm-drawer-save">
            {message && (
              <span
                className={message.type === "ok" ? "adm-saved" : "adm-save-error"}
                role="status"
              >
                {message.text}
              </span>
            )}
            <button
              type="button"
              className="adm-btn adm-btn--primary"
              onClick={save}
              disabled={!dirty || busy !== null}
            >
              {busy === "save" ? "Saving…" : "Save changes"}
            </button>
          </div>
        </footer>
      </div>
    </dialog>
  );
}
