/*
 * First sign-in of an added admin (or the first after the super admin reset their password): they
 * choose their own password before the panel opens. The API refuses everything else until then
 * (403 password_change_required), so this screen is the only way in.
 */
import PasswordForm from "./PasswordForm";

export default function FirstPasswordScreen({ username, onDone, onSignOut, onSessionEnded }) {
  return (
    <main className="adm-login">
      <aside className="adm-login-art" aria-hidden="true">
        <div className="adm-login-art-top">
          <img src="/images/logo 1.png" alt="" width="40" height="40" />
          <p className="adm-login-art-name">Silicon Mango</p>
        </div>
        <p className="adm-login-wordmark">
          10x Better
          <br />
          10x Cheaper
        </p>
      </aside>

      <section className="adm-login-pane">
        <div className="adm-brand adm-login-mobile-brand">
          <img src="/images/logo 1.png" alt="" width="40" height="40" />
          <p className="adm-brand-name">Silicon Mango</p>
        </div>

        <div className="adm-login-card">
          <header className="adm-login-head">
            <h1 className="adm-login-title">Set your password</h1>
            <p className="adm-login-intro">
              You signed in as <strong>{username}</strong> with a password you were given. Choose
              your own to open the admin panel.
            </p>
          </header>
          <PasswordForm
            className="adm-login-form"
            currentLabel="Password you were given"
            submitLabel="Save and continue"
            hint="Only you will know this password. The password you were given stops working."
            onDone={onDone}
            onSessionEnded={onSessionEnded}
          />
          <button type="button" className="adm-link-btn" onClick={onSignOut}>
            Not you? Sign out
          </button>
        </div>
      </section>
    </main>
  );
}
