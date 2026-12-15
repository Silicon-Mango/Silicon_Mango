/*
 * "Change password" for an added admin (the super admin's password lives in the server settings).
 * Needs the current password. On success the server signs this admin out everywhere else and gives
 * this browser a fresh session cookie, so the panel stays open.
 */
import { useEffect, useRef, useState } from "react";
import PasswordForm from "./PasswordForm";
import { Icon } from "./ui";

export default function ChangePasswordDialog({ onClose, onSessionEnded }) {
  const dialogRef = useRef(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog.open) dialog.showModal();
  }, []);

  const close = () => dialogRef.current.close();

  return (
    <dialog
      ref={dialogRef}
      className="adm-modal"
      aria-labelledby="adm-pw-title"
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && close()}
    >
      <div className="adm-modal-head">
        <h2 className="adm-modal-title" id="adm-pw-title">
          Change password
        </h2>
        <button type="button" className="adm-btn adm-btn--icon" onClick={close} aria-label="Close">
          <Icon name="x" />
        </button>
      </div>

      {done ? (
        <div className="adm-modal-body">
          <p className="adm-note" role="status">
            Password changed. You’re still signed in here; any other devices have been signed out.
          </p>
          <div className="adm-form-foot">
            <button type="button" className="adm-btn adm-btn--primary" onClick={close}>
              Done
            </button>
          </div>
        </div>
      ) : (
        <PasswordForm
          className="adm-modal-body"
          hint="Changing it signs you out on every other device."
          onDone={() => setDone(true)}
          onCancel={close}
          onSessionEnded={onSessionEnded}
        />
      )}
    </dialog>
  );
}
