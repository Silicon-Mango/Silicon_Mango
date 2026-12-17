/*
 * Logo strip: the "Organizations That Trust Us" logos on the site. Add, edit, hide, reorder and
 * remove them; the site shows the change on its next load.
 */
import { useState } from "react";
import LogoDrawer from "./LogoDrawer";
import { Forbidden, ServerError, SessionEnded, adminApi } from "./adminApi";
import { Icon } from "./ui";
import { useAdminList } from "./useAdminList";

const NO_PARAMS = {};

export default function LogoStripView({ onSessionEnded }) {
  const list = useAdminList(adminApi.logos, NO_PARAMS, onSessionEnded);
  // null | { mode: "create" } | { mode: "edit", logo }
  const [drawer, setDrawer] = useState(null);
  const [flash, setFlash] = useState(null);
  const [error, setError] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const items = list.data?.items || [];
  const shown = items.filter((l) => l.visible).length;

  const run = async (id, action) => {
    setBusyId(id);
    setError(null);
    setFlash(null);
    try {
      await action();
      list.reload();
    } catch (err) {
      if (err instanceof SessionEnded) onSessionEnded();
      else
        setError(
          err instanceof Forbidden
            ? "You no longer have access to this section. Reload the page to see your menus."
            : err instanceof ServerError && err.message === "list_changed"
              ? "The list changed in another window. It has been reloaded; try again."
              : "Couldn’t save. Check your connection and try again.",
        );
      if (err instanceof ServerError) list.reload();
    } finally {
      setBusyId(null);
    }
  };

  const move = (index, by) => {
    const ids = items.map((l) => l.id);
    const [id] = ids.splice(index, 1);
    ids.splice(index + by, 0, id);
    run(id, () => adminApi.reorderLogos(ids));
  };

  const toggle = (logo) =>
    run(logo.id, () => adminApi.updateLogo(logo.id, { visible: !logo.visible }));

  const remove = (logo) => {
    if (!window.confirm(`Remove ${logo.name} from the logo strip?`)) return;
    run(logo.id, () => adminApi.deleteLogo(logo.id));
  };

  return (
    <section aria-labelledby="adm-logos-title">
      <header className="adm-hero">
        <div className="adm-view-head adm-view-head--solo">
          <div>
            <h1 className="adm-title" id="adm-logos-title">
              Logo strip
            </h1>
            <p className="adm-subtitle">
              The “Organizations That Trust Us” logos on the home, services and about pages, shown
              left to right in this order. Changes go live straight away.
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
              Add logo
            </button>
          </div>
        </div>
      </header>

      {(list.error || error) && (
        <p className="adm-note adm-note--error adm-note--spaced" role="alert">
          {list.error || error}
        </p>
      )}
      {flash && (
        <p className="adm-note adm-note--spaced" role="status">
          {flash}
        </p>
      )}

      <div className={list.loading ? "adm-card is-loading" : "adm-card"} aria-busy={list.loading}>
        {list.data && items.length > 0 && (
          <>
            <p className="adm-muted adm-logo-count">
              {shown} of {items.length} shown on the site
            </p>
            <ol className="adm-logo-list">
              {items.map((logo, i) => (
                <li
                  key={logo.id}
                  className={logo.visible ? "adm-logo-row" : "adm-logo-row is-hidden"}
                >
                  <span className="adm-logo-thumb">
                    <img src={logo.image} alt="" loading="lazy" />
                  </span>
                  <span className="adm-logo-info">
                    <button
                      type="button"
                      className="adm-row-link adm-ellipsis"
                      onClick={() => setDrawer({ mode: "edit", logo })}
                    >
                      {logo.name}
                    </button>
                    <span className="adm-muted adm-ellipsis">{logo.url}</span>
                  </span>
                  {!logo.visible && <span className="adm-tag">Hidden</span>}
                  <span className="adm-logo-actions">
                    <button
                      type="button"
                      className="adm-btn adm-btn--icon adm-btn--sm"
                      onClick={() => move(i, -1)}
                      disabled={i === 0 || busyId !== null}
                      aria-label={`Move ${logo.name} earlier`}
                      title="Move earlier"
                    >
                      <Icon name="arrowUp" />
                    </button>
                    <button
                      type="button"
                      className="adm-btn adm-btn--icon adm-btn--sm"
                      onClick={() => move(i, 1)}
                      disabled={i === items.length - 1 || busyId !== null}
                      aria-label={`Move ${logo.name} later`}
                      title="Move later"
                    >
                      <Icon name="arrowDown" />
                    </button>
                    <button
                      type="button"
                      className="adm-btn adm-btn--secondary adm-btn--sm"
                      onClick={() => toggle(logo)}
                      disabled={busyId !== null}
                    >
                      {logo.visible ? "Hide" : "Show"}
                    </button>
                    <button
                      type="button"
                      className="adm-btn adm-btn--secondary adm-btn--sm"
                      onClick={() => setDrawer({ mode: "edit", logo })}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="adm-btn adm-btn--icon adm-btn--sm"
                      onClick={() => remove(logo)}
                      disabled={busyId !== null}
                      aria-label={`Remove ${logo.name}`}
                      title="Remove"
                    >
                      <Icon name="trash" />
                    </button>
                  </span>
                </li>
              ))}
            </ol>
          </>
        )}
        {list.data && items.length === 0 && (
          <div className="adm-empty">
            <Icon name="image" className="adm-empty-icon" />
            <p className="adm-strong">The logo strip is empty.</p>
            <p className="adm-muted">The strip is hidden on the site until you add a logo.</p>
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
        <LogoDrawer
          key={drawer.mode === "edit" ? drawer.logo.id : "new"}
          logo={drawer.mode === "edit" ? drawer.logo : null}
          onClose={() => setDrawer(null)}
          onCreated={(created) => {
            setFlash(`${created.name} was added at the end of the strip.`);
            list.reload();
          }}
          onSaved={(saved) => {
            setDrawer({ mode: "edit", logo: saved });
            list.reload();
          }}
          onSessionEnded={onSessionEnded}
        />
      )}
    </section>
  );
}
