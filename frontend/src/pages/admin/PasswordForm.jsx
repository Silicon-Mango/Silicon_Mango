/*
 * Current password + new password (twice), sent to POST /api/v1/admin/me/password. Used by the
 * "Change password" dialog and by the first sign-in screen. On success the server ends this admin's
 * other sessions and gives this browser a fresh cookie, then onDone() runs.
 */
import { useState } from "react";
import { adminApi } from "./adminApi";

export const PASSWORD_MIN_LENGTH = 12;

const ERRORS = {
  wrong_password: "Your current password isn’t right.",
  same_password: "Choose a password different from your current one.",
  invalid_request: `Use a new password of at least ${PASSWORD_MIN_LENGTH} characters.`,
};

export default function PasswordForm({
  currentLabel = "Current password",
  submitLabel = "Change password",
  hint,
  onDone,
  onCancel,
  onSessionEnded,
  className,
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const onSubmit = async (e) => {
    e.preventDefault();
    const f = e.currentTarget.elements;
    const current = f.current.value;
    const next = f.next.value;
    if (!current) {
      setError(`Enter your ${currentLabel.toLowerCase()}.`);
      f.current.focus();
      return;
    }
    if (next.length < PASSWORD_MIN_LENGTH) {
      setError(`Use a new password of at least ${PASSWORD_MIN_LENGTH} characters.`);
      f.next.focus();
      return;
    }
    if (next !== f.repeat.value) {
      setError("The new passwords don’t match.");
      f.repeat.focus();
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await adminApi.changePassword(current, next);
      if (res.ok) {
        onDone();
        return;
      }
      if (res.status === 401) {
        onSessionEnded();
        return;
      }
      setError(
        res.status === 429
          ? "Too many attempts. Try again in 15 minutes."
          : ERRORS[res.data?.error] || "Couldn’t change your password. Please try again.",
      );
      if (res.data?.error === "wrong_password") {
        f.current.value = "";
        f.current.focus();
      }
    } catch {
      setError("Can’t reach the server. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className={className} onSubmit={onSubmit} noValidate>
      {error && (
        <p className="adm-note adm-note--error" role="alert">
          {error}
        </p>
      )}
      <label className="adm-field">
        {currentLabel}
        <input
          name="current"
          type="password"
          autoComplete="current-password"
          maxLength={200}
          autoFocus
        />
      </label>
      <label className="adm-field">
        New password
        <input
          name="next"
          type="password"
          autoComplete="new-password"
          maxLength={200}
          placeholder={`At least ${PASSWORD_MIN_LENGTH} characters`}
        />
      </label>
      <label className="adm-field">
        Repeat new password
        <input name="repeat" type="password" autoComplete="new-password" maxLength={200} />
      </label>
      {hint && <p className="adm-hint">{hint}</p>}
      <div className="adm-form-foot">
        {onCancel && (
          <button type="button" className="adm-btn adm-btn--secondary" onClick={onCancel}>
            Cancel
          </button>
        )}
        <button type="submit" className="adm-btn adm-btn--primary" disabled={busy}>
          {busy ? "Saving…" : submitLabel}
        </button>
      </div>
    </form>
  );
}
