import { useEffect, useState } from "react";
import { useRouteError } from "react-router";
import { canReloadForStaleChunk, isStaleChunkError, reloadForStaleChunk } from "@/lib/staleChunk";

/*
 * Root error screen, replacing React Router's developer screen. A missing page chunk (the site was
 * redeployed while this tab was open) reloads the page to get the new version. Anything else shows
 * a bare message: inline styles only, no header or page CSS, since those may be what failed.
 */
export default function RouteError() {
  const error = useRouteError();
  // A stale chunk shows nothing while the page reloads. If it reloaded moments ago, show the
  // message instead of looping. Decided once, when the error screen appears.
  const [reload] = useState(() => isStaleChunkError(error) && canReloadForStaleChunk());
  useEffect(() => {
    if (reload) reloadForStaleChunk();
  }, [reload]);
  if (reload) return null;

  return (
    <main
      style={{
        fontFamily: "system-ui, sans-serif",
        maxWidth: 560,
        margin: "15vh auto",
        padding: "0 24px",
        color: "#1c2b24",
        lineHeight: 1.5,
      }}
    >
      <h1 style={{ fontSize: 28, marginBottom: 8 }}>Something went wrong</h1>
      <p style={{ marginBottom: 24 }}>This page couldn&rsquo;t be shown. Please try again.</p>
      <p style={{ display: "flex", gap: 16 }}>
        <a href={window.location.href} onClick={() => window.location.reload()}>
          Reload
        </a>
        <a href="/">Home</a>
      </p>
    </main>
  );
}
