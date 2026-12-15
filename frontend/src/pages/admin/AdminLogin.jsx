/* Admin sign-in form. One account, checked by the backend (POST /api/v1/admin/login). */
import { useState } from "react";
import { adminApi } from "./adminApi";

// Sign-in worked but the browser didn't store the cookie: it is Secure (HTTPS only) in production.
const COOKIE_REFUSED =
  "Signed in, but your browser didn’t keep the session. Open the admin panel over HTTPS (for a plain-http test server, set ADMIN_COOKIE_SECURE=false).";

const MESSAGES = {
  401: "Wrong email or password.",
  429: "Too many sign-in attempts. Try again in 15 minutes.",
  503: "The admin panel isn’t set up on the server yet: set ADMIN_USERNAME, ADMIN_PASSWORD_HASH and ADMIN_JWT_SECRET.",
};

export default function AdminLogin({ notice, onSignedIn }) {
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    const f = e.currentTarget.elements;
    const username = f.username.value.trim();
    const password = f.password.value;
    if (!username || !password) {
      setError("Enter your email and password.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await adminApi.login(username, password);
      if (res.ok) {
        const me = await adminApi.me();
        if (me.ok) {
          onSignedIn(me.data.username);
          return;
        }
        setError(COOKIE_REFUSED);
        return;
      }
      setError(MESSAGES[res.status] || "Sign-in failed. Please try again.");
      f.password.value = "";
      f.password.focus();
    } catch {
      setError("Can’t reach the server. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  const message = error || notice;

  return (
    <main className="adm-login">
      <form className="adm-login-card" onSubmit={onSubmit} noValidate>
        <div className="adm-brand adm-brand--stacked">
          <img src="/images/logo 1.png" alt="" width="44" height="44" />
          <div>
            <p className="adm-brand-name">Silicon Mango</p>
            <p className="adm-brand-sub">Admin panel</p>
          </div>
        </div>
        <h1 className="adm-login-title">Sign in</h1>
        <p className="adm-login-intro">View and manage enquiries from the website.</p>

        {message && (
          <p className={error ? "adm-note adm-note--error" : "adm-note"} role="alert">
            {message}
          </p>
        )}

        <label className="adm-field">
          <span>Email</span>
          <input
            name="username"
            type="email"
            inputMode="email"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck="false"
            maxLength={200}
            autoFocus
          />
        </label>
        <label className="adm-field">
          <span>Password</span>
          <input name="password" type="password" autoComplete="current-password" maxLength={200} />
        </label>
        <button type="submit" className="adm-btn adm-btn--primary adm-btn--block" disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </main>
  );
}
