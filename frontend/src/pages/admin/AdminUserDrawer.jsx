/*
 * Add or edit one admin, in the same side panel as an enquiry (native modal <dialog>): email,
 * password, and which menus they see. Editing also offers delete. A new email or password signs
 * that admin out of open sessions; menu changes apply on their next click.
 */
import { useEffect, useRef, useState } from "react";
import { SessionEnded, adminApi } from "./adminApi";
import { PERMISSIONS, formatDateTime, timeAgo } from "./format";
import { Icon } from "./ui";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_MIN_LENGTH = 12;

const ERRORS = {
  email_taken: "Another admin already uses this email.",
  invalid_request: `Check the email, and that the password has at least ${PASSWORD_MIN_LENGTH} characters.`,
};

/** 16 random characters, leaving out look-alikes (0/O, 1/l/I) so it can be read out or typed. */
function generatePassword(length = 16) {
  const alphabet = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint32Array(length));
  return Array.from(bytes, (n) => alphabet[n % alphabet.length]).join("");
}

const sameSet = (a, b) => a.length === b.length && a.every((x) => b.includes(x));

export default function AdminUserDrawer({
  user,
  onClose,
  onSaved,
  onCreated,
  onDeleted,
  onSessionEnded,
}) {
  const creating = !user;
  const dialogRef = useRef(null);
  const [email, setEmail] = useState(user?.email ?? "");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [permissions, setPermissions] = useState(user?.permissions ?? []);
  const [busy, setBusy] = useState(null); // "save" | "delete" | null
  const [message, setMessage] = useState(null); // { type: "ok" | "error", text }

  const trimmedEmail = email.trim().toLowerCase();
  const emailChanged = !creating && trimmedEmail !== user.email;
  const dirty = creating
    ? Boolean(email || password || permissions.length)
    : emailChanged || password !== "" || !sameSet(permissions, user.permissions);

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
    else
      setMessage({
        type: "error",
        text: ERRORS[err.message] || "Couldn’t save. Check your connection and try again.",
      });
  };

  const togglePermission = (value) => {
    setPermissions((list) =>
      list.includes(value) ? list.filter((p) => p !== value) : [...list, value],
    );
    setMessage(null);
  };

  const save = async (e) => {
    e.preventDefault();
    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setMessage({ type: "error", text: "Enter a valid email address." });
      return;
    }
    if ((creating || password) && password.length < PASSWORD_MIN_LENGTH) {
      setMessage({
        type: "error",
        text: `Use a password of at least ${PASSWORD_MIN_LENGTH} characters.`,
      });
      return;
    }
    // Keep the order of the list on screen.
    const ordered = PERMISSIONS.map((p) => p.value).filter((v) => permissions.includes(v));
    setBusy("save");
    setMessage(null);
    try {
      if (creating) {
        const created = await adminApi.createAdminUser({
          email: trimmedEmail,
          password,
          permissions: ordered,
        });
        dialogRef.current.close();
        onCreated(created);
        return;
      }
      const patch = {};
      if (emailChanged) patch.email = trimmedEmail;
      if (password) patch.password = password;
      if (!sameSet(permissions, user.permissions)) patch.permissions = ordered;
      const updated = await adminApi.updateAdminUser(user.id, patch);
      setPassword("");
      setShowPassword(false);
      setMessage({ type: "ok", text: "Saved." });
      onSaved(updated);
    } catch (err) {
      handleError(err);
    } finally {
      setBusy(null);
    }
  };

  const remove = async () => {
    if (!window.confirm(`Remove ${user.email}? They will be signed out and can’t sign in again.`))
      return;
    setBusy("delete");
    setMessage(null);
    try {
      await adminApi.deleteAdminUser(user.id);
      dialogRef.current.close();
      onDeleted(user.id);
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
        e.preventDefault();
        requestClose();
      }}
      onClick={(e) => e.target === e.currentTarget && requestClose()}
    >
      <form className="adm-drawer-panel" onSubmit={save} noValidate>
        <header className="adm-drawer-head adm-drawer-head--plain">
          <div className="adm-drawer-heading">
            <p className="adm-eyebrow">
              {creating
                ? "New admin"
                : `Admin · added ${formatDateTime(user.createdAt)}${
                    user.lastLoginAt ? ` · last signed in ${timeAgo(user.lastLoginAt)}` : ""
                  }`}
            </p>
            <h2 className="adm-drawer-title" id="adm-drawer-title">
              {creating ? "Add an admin" : user.email}
            </h2>
          </div>
          <button
            type="button"
            className="adm-btn adm-btn--icon adm-btn--ghost-dark"
            onClick={requestClose}
            aria-label="Close"
          >
            <Icon name="x" />
          </button>
        </header>

        <div className="adm-drawer-body">
          <section className="adm-block">
            <h3 className="adm-block-title">Sign-in</h3>
            <div className="adm-form-grid">
              <label className="adm-field">
                Email
                <input
                  type="email"
                  inputMode="email"
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck="false"
                  maxLength={254}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setMessage(null);
                  }}
                  placeholder="name@example.com"
                  autoFocus={creating}
                />
              </label>
              <div className="adm-field">
                <label htmlFor="adm-admin-password">{creating ? "Password" : "New password"}</label>
                <div className="adm-password">
                  <input
                    id="adm-admin-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    maxLength={200}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setMessage(null);
                    }}
                    placeholder={
                      creating
                        ? `At least ${PASSWORD_MIN_LENGTH} characters`
                        : "Leave empty to keep the current one"
                    }
                  />
                  <button
                    type="button"
                    className="adm-btn adm-btn--secondary adm-btn--sm"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-pressed={showPassword}
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                  <button
                    type="button"
                    className="adm-btn adm-btn--secondary adm-btn--sm"
                    onClick={() => {
                      setPassword(generatePassword());
                      setShowPassword(true);
                      setMessage(null);
                    }}
                  >
                    Generate
                  </button>
                </div>
              </div>
            </div>
            <p className="adm-hint">
              {creating
                ? "Share the email and password with them yourself. At first sign-in they must replace it with their own."
                : "A new email or password signs them out everywhere. A password you set here is temporary: they choose their own at next sign-in."}
            </p>
          </section>

          <section className="adm-block">
            <h3 className="adm-block-title" id="adm-access-label">
              Menu access
            </h3>
            <div className="adm-checks" role="group" aria-labelledby="adm-access-label">
              {PERMISSIONS.map((p) => (
                <label key={p.value} className="adm-check">
                  <input
                    type="checkbox"
                    checked={permissions.includes(p.value)}
                    onChange={() => togglePermission(p.value)}
                  />
                  <span>
                    <span className="adm-strong">{p.label}</span>
                    <span className="adm-muted">{p.hint}</span>
                  </span>
                </label>
              ))}
            </div>
            {permissions.length === 0 && (
              <p className="adm-hint">With no menus ticked, they can sign in but see nothing.</p>
            )}
          </section>
        </div>

        <footer className="adm-drawer-foot">
          {creating ? (
            <span />
          ) : (
            <button
              type="button"
              className="adm-btn adm-btn--danger"
              onClick={remove}
              disabled={busy !== null}
            >
              <Icon name="trash" />
              {busy === "delete" ? "Removing…" : "Remove admin"}
            </button>
          )}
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
              type="submit"
              className="adm-btn adm-btn--primary"
              disabled={!dirty || busy !== null}
            >
              {busy === "save" ? "Saving…" : creating ? "Add admin" : "Save changes"}
            </button>
          </div>
        </footer>
      </form>
    </dialog>
  );
}
