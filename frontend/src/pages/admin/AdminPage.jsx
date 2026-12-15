/*
 * Admin panel (/admin): sign-in, then the menus the signed-in admin may see (enquiries, discovery
 * calls; the super admin also manages the other admins).
 * Not linked from the site and never indexed (robots noindex in seo/pageMeta.js). Everything it
 * shows comes from the backend's /api/v1/admin routes, which check the session themselves.
 */
import { useCallback, useEffect, useState } from "react";
import PageStyles from "@/components/common/PageStyles";
import { useDocumentClass } from "@/hooks/useDocumentClass";
import adminCss from "@/styles/pages/admin.css?inline";
import AdminDashboard from "./AdminDashboard";
import AdminLogin from "./AdminLogin";
import FirstPasswordScreen from "./FirstPasswordScreen";
import { adminApi } from "./adminApi";

const NOT_CONFIGURED =
  "The admin panel isn’t set up on the server yet: set ADMIN_USERNAME, ADMIN_PASSWORD_HASH and ADMIN_JWT_SECRET.";
const OFFLINE = "Can’t reach the server. Check your connection and reload the page.";

export default function AdminPage() {
  useDocumentClass("adm-body");
  // checking → signedOut | signedIn
  const [session, setSession] = useState({ phase: "checking" });

  useEffect(() => {
    let alive = true;
    adminApi
      .me()
      .then((res) => {
        if (!alive) return;
        if (res.ok) setSession({ phase: "signedIn", me: res.data });
        else if (res.status === 503) setSession({ phase: "signedOut", notice: NOT_CONFIGURED });
        else setSession({ phase: "signedOut" });
      })
      .catch(() => alive && setSession({ phase: "signedOut", notice: OFFLINE }));
    return () => {
      alive = false;
    };
  }, []);

  // me: { username, superAdmin, permissions } from GET /admin/me
  const onSignedIn = useCallback((me) => setSession({ phase: "signedIn", me }), []);
  const onSessionEnded = useCallback(
    () =>
      setSession({ phase: "signedOut", notice: "Your session has ended. Please sign in again." }),
    [],
  );
  // Own password set: the panel opens without asking the server again.
  const onPasswordSet = useCallback(
    () =>
      setSession((s) =>
        s.phase === "signedIn" ? { ...s, me: { ...s.me, mustChangePassword: false } } : s,
      ),
    [],
  );
  const onSignOut = useCallback(async () => {
    await adminApi.logout().catch(() => {});
    setSession({ phase: "signedOut" });
  }, []);

  return (
    <>
      <PageStyles id="admin" css={adminCss} />
      {session.phase === "checking" && (
        <div className="adm-splash" role="status">
          <span className="adm-spinner" aria-hidden="true" />
          <span className="adm-sr">Loading</span>
        </div>
      )}
      {session.phase === "signedOut" && (
        <AdminLogin notice={session.notice} onSignedIn={onSignedIn} />
      )}
      {session.phase === "signedIn" && session.me.mustChangePassword && (
        <FirstPasswordScreen
          username={session.me.username}
          onDone={onPasswordSet}
          onSignOut={onSignOut}
          onSessionEnded={onSessionEnded}
        />
      )}
      {session.phase === "signedIn" && !session.me.mustChangePassword && (
        <AdminDashboard me={session.me} onSignOut={onSignOut} onSessionEnded={onSessionEnded} />
      )}
    </>
  );
}
