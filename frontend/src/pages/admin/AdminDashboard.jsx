/*
 * Signed-in admin panel: the menus this admin may see (enquiries, discovery calls, and for the
 * super admin, Admins) and sign-out. The backend enforces the same permissions on every request.
 */
import { useState } from "react";
import { useSearchParams } from "react-router";
import ChangePasswordDialog from "./ChangePasswordDialog";
import AdminsView from "./AdminsView";
import DiscoveryCallsView from "./DiscoveryCallsView";
import EnquiriesView from "./EnquiriesView";
import LogoStripView from "./LogoStripView";
import { Icon } from "./ui";

const TABS = [
  {
    id: "enquiries",
    label: "Enquiries",
    icon: "inbox",
    allowed: (me) => me.permissions.includes("enquiries"),
    View: EnquiriesView,
  },
  {
    id: "calls",
    label: "Discovery calls",
    icon: "calendar",
    allowed: (me) => me.permissions.includes("discovery_calls"),
    View: DiscoveryCallsView,
  },
  {
    id: "logos",
    label: "Logo strip",
    icon: "image",
    allowed: (me) => me.permissions.includes("logo_strip"),
    View: LogoStripView,
  },
  {
    id: "admins",
    label: "Admins",
    icon: "users",
    allowed: (me) => me.superAdmin,
    View: AdminsView,
  },
];

export default function AdminDashboard({ me, onSignOut, onSessionEnded }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [changingPassword, setChangingPassword] = useState(false);
  const tabs = TABS.filter((t) => t.allowed(me));
  const requested = searchParams.get("tab") || "enquiries";
  const current = tabs.find((t) => t.id === requested) || tabs[0];
  const selectTab = (id) =>
    setSearchParams(id === "enquiries" ? {} : { tab: id }, { replace: true });

  return (
    <div className="adm-shell">
      <header className="adm-topbar">
        <div className="adm-container adm-topbar-inner">
          <div className="adm-brand">
            <img src="/images/logo 1.png" alt="" width="32" height="32" />
            <div>
              <p className="adm-brand-name">Silicon Mango</p>
              <p className="adm-brand-sub">{me.superAdmin ? "Super admin" : "Admin panel"}</p>
            </div>
          </div>
          <nav className="adm-tabs" role="tablist" aria-label="Admin sections">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                id={`adm-tab-${t.id}`}
                aria-selected={current.id === t.id}
                aria-controls="adm-panel"
                className="adm-tab"
                onClick={() => selectTab(t.id)}
              >
                <Icon name={t.icon} />
                {t.label}
              </button>
            ))}
          </nav>
          <div className="adm-user">
            <span className="adm-user-name" title="Signed in as">
              <Icon name="user" />
              {me.username}
            </span>
            {!me.superAdmin && (
              <button
                type="button"
                className="adm-btn adm-btn--ghost-dark"
                onClick={() => setChangingPassword(true)}
                aria-label="Change password"
                title="Change password"
              >
                <Icon name="lock" />
                <span className="adm-hide-sm">Change password</span>
              </button>
            )}
            <button type="button" className="adm-btn adm-btn--ghost-dark" onClick={onSignOut}>
              Sign out
            </button>
          </div>
        </div>
      </header>
      <main
        className="adm-main"
        id="adm-panel"
        role={current ? "tabpanel" : undefined}
        aria-labelledby={current ? `adm-tab-${current.id}` : undefined}
      >
        <div className="adm-container">
          {current ? (
            <current.View onSessionEnded={onSessionEnded} />
          ) : (
            <div className="adm-empty adm-empty--page">
              <Icon name="lock" className="adm-empty-icon" />
              <p className="adm-strong">You don’t have access to any section yet.</p>
              <p className="adm-muted">
                Ask the super admin to give you access, then reload this page.
              </p>
            </div>
          )}
        </div>
      </main>
      {changingPassword && (
        <ChangePasswordDialog
          onClose={() => setChangingPassword(false)}
          onSessionEnded={onSessionEnded}
        />
      )}
    </div>
  );
}
