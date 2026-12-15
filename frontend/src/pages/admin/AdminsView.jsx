/*
 * Admins (super admin only): who can sign in to this panel and which menus each one sees. The
 * super admin's own account comes from the server settings, so it is listed but not editable here.
 */
import { useState } from "react";
import AdminUserDrawer from "./AdminUserDrawer";
import { adminApi } from "./adminApi";
import { PERMISSION_LABELS, formatDate, timeAgo } from "./format";
import { Icon } from "./ui";
import { useAdminList } from "./useAdminList";

const NO_PARAMS = {};

export default function AdminsView({ onSessionEnded }) {
  const list = useAdminList(adminApi.adminUsers, NO_PARAMS, onSessionEnded);
  // null | { mode: "create" } | { mode: "edit", user }
  const [drawer, setDrawer] = useState(null);
  const [flash, setFlash] = useState(null);
  const items = list.data?.items || [];
  const superEmail = list.data?.superAdmin.email;

  return (
    <section aria-labelledby="adm-admins-title">
      <header className="adm-hero">
        <div className="adm-view-head adm-view-head--solo">
          <div>
            <h1 className="adm-title" id="adm-admins-title">
              Admins
            </h1>
            <p className="adm-subtitle">
              Who can sign in to this panel, and which menus each person sees. Changes apply
              straight away.
            </p>
          </div>
          <div className="adm-actions">
            <button
              type="button"
              className="adm-btn adm-btn--ghost-dark"
              onClick={list.reload}
              disabled={list.loading}
            >
              <Icon name="refresh" />
              Refresh
            </button>
            <button
              type="button"
              className="adm-btn adm-btn--light"
              onClick={() => {
                setFlash(null);
                setDrawer({ mode: "create" });
              }}
            >
              <Icon name="plus" />
              Add admin
            </button>
          </div>
        </div>
      </header>

      {list.error && (
        <p className="adm-note adm-note--error adm-note--spaced" role="alert">
          {list.error}
        </p>
      )}

      {flash && (
        <p className="adm-note adm-note--spaced" role="status">
          {flash}
        </p>
      )}

      <div className={list.loading ? "adm-card is-loading" : "adm-card"} aria-busy={list.loading}>
        {list.data && (
          <table className="adm-table adm-table--admins">
            <thead>
              <tr>
                <th scope="col">Admin</th>
                <th scope="col">Menu access</th>
                <th scope="col">Last sign-in</th>
                <th scope="col">Added</th>
              </tr>
            </thead>
            <tbody>
              <tr className="adm-row-static">
                <td data-label="Admin">
                  <span className="adm-strong adm-ellipsis">{superEmail}</span>
                  <span className="adm-tag adm-tag--block">Super admin</span>
                </td>
                <td data-label="Access">
                  <span>All menus</span>
                  <span className="adm-muted">Manages admins</span>
                </td>
                <td data-label="Last sign-in">
                  <span className="adm-muted">—</span>
                </td>
                <td data-label="Added">
                  <span className="adm-muted">Server settings</span>
                </td>
              </tr>
              {items.map((u) => (
                <tr key={u.id} onClick={() => setDrawer({ mode: "edit", user: u })}>
                  <td data-label="Admin">
                    <button
                      type="button"
                      className="adm-row-link adm-ellipsis"
                      onClick={(ev) => {
                        ev.stopPropagation();
                        setDrawer({ mode: "edit", user: u });
                      }}
                    >
                      {u.email}
                    </button>
                    {u.mustChangePassword && (
                      <span className="adm-muted">Hasn’t set their own password yet</span>
                    )}
                  </td>
                  <td data-label="Access">
                    {u.permissions.length ? (
                      <span className="adm-chips">
                        {u.permissions.map((p) => (
                          <span key={p} className="adm-chip">
                            {PERMISSION_LABELS[p] || p}
                          </span>
                        ))}
                      </span>
                    ) : (
                      <span className="adm-muted">No access</span>
                    )}
                  </td>
                  <td data-label="Last sign-in">
                    {u.lastLoginAt ? (
                      <span>{timeAgo(u.lastLoginAt)}</span>
                    ) : (
                      <span className="adm-muted">Never</span>
                    )}
                  </td>
                  <td data-label="Added">
                    <span>{formatDate(u.createdAt)}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {list.data && items.length === 0 && (
          <div className="adm-empty">
            <Icon name="users" className="adm-empty-icon" />
            <p className="adm-strong">No other admins yet.</p>
            <p className="adm-muted">
              Add one to give a colleague their own sign-in and only the menus they need.
            </p>
          </div>
        )}
        {list.loading && !list.data && (
          <div className="adm-empty">
            <span className="adm-spinner" aria-hidden="true" />
            <span className="adm-sr">Loading</span>
          </div>
        )}
      </div>

      {drawer && (
        <AdminUserDrawer
          key={drawer.mode === "edit" ? drawer.user.id : "new"}
          user={drawer.mode === "edit" ? drawer.user : null}
          onClose={() => setDrawer(null)}
          onCreated={(created) => {
            setFlash(`${created.email} can now sign in. Send them their password.`);
            list.reload();
          }}
          onSaved={(saved) => {
            setDrawer({ mode: "edit", user: saved });
            list.reload();
          }}
          onDeleted={() => {
            setDrawer(null);
            list.reload();
          }}
          onSessionEnded={onSessionEnded}
        />
      )}
    </section>
  );
}
