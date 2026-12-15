/* Signed-in admin panel: top bar with the two lists (enquiries, discovery calls) and sign-out. */
import { useSearchParams } from "react-router";
import DiscoveryCallsView from "./DiscoveryCallsView";
import EnquiriesView from "./EnquiriesView";
import { Icon } from "./ui";

const TABS = [
  { id: "enquiries", label: "Enquiries", icon: "inbox" },
  { id: "calls", label: "Discovery calls", icon: "calendar" },
];

export default function AdminDashboard({ username, onSignOut, onSessionEnded }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get("tab") === "calls" ? "calls" : "enquiries";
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
              <p className="adm-brand-sub">Admin panel</p>
            </div>
          </div>
          <nav className="adm-tabs" role="tablist" aria-label="Form submissions">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                id={`adm-tab-${t.id}`}
                aria-selected={tab === t.id}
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
              {username}
            </span>
            <button type="button" className="adm-btn adm-btn--ghost-dark" onClick={onSignOut}>
              Sign out
            </button>
          </div>
        </div>
      </header>
      <main className="adm-main" id="adm-panel" role="tabpanel" aria-labelledby={`adm-tab-${tab}`}>
        <div className="adm-container">
          {tab === "enquiries" ? (
            <EnquiriesView onSessionEnded={onSessionEnded} />
          ) : (
            <DiscoveryCallsView onSessionEnded={onSessionEnded} />
          )}
        </div>
      </main>
    </div>
  );
}
