/*
 * Add or edit one logo in the side panel: organization name, website it links to, picture, and
 * whether it is shown. The picture is sent as a data URL (PNG, JPEG, WebP or GIF, up to 1 MB).
 */
import { useEffect, useRef, useState } from "react";
import { SessionEnded, adminApi } from "./adminApi";
import { Icon } from "./ui";

const MAX_BYTES = 1024 * 1024;
const TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];

const ERRORS = {
  invalid_image: "That picture can’t be used. Choose a PNG, JPEG, WebP or GIF up to 1 MB.",
  invalid_request:
    "Check the name and the website address (it must start with http:// or https://).",
  payload_too_large: "That picture is too big. Use one up to 1 MB.",
  FST_ERR_CTP_BODY_TOO_LARGE: "That picture is too big. Use one up to 1 MB.",
};

const readAsDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

export default function LogoDrawer({ logo, onClose, onSaved, onCreated, onSessionEnded }) {
  const creating = !logo;
  const dialogRef = useRef(null);
  const [name, setName] = useState(logo?.name ?? "");
  const [url, setUrl] = useState(logo?.url ?? "");
  const [visible, setVisible] = useState(logo?.visible ?? true);
  const [image, setImage] = useState(null); // { dataUrl, fileName } for a newly chosen picture
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  const trimmedName = name.trim();
  const trimmedUrl = url.trim();
  const dirty = creating
    ? Boolean(name || url || image)
    : trimmedName !== logo.name ||
      trimmedUrl !== logo.url ||
      visible !== logo.visible ||
      image !== null;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog.open) dialog.showModal();
  }, []);

  const requestClose = () => {
    if (dirty && !window.confirm("Discard your unsaved changes?")) return;
    dialogRef.current.close();
  };

  const chooseFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!TYPES.includes(file.type)) {
      setMessage({ type: "error", text: "Choose a PNG, JPEG, WebP or GIF picture." });
      return;
    }
    if (file.size > MAX_BYTES) {
      setMessage({ type: "error", text: "That picture is over 1 MB. Use a smaller one." });
      return;
    }
    try {
      setImage({ dataUrl: await readAsDataUrl(file), fileName: file.name });
      setMessage(null);
    } catch {
      setMessage({ type: "error", text: "Couldn’t read that file." });
    }
  };

  const save = async (e) => {
    e.preventDefault();
    if (!trimmedName) return setMessage({ type: "error", text: "Enter the organization’s name." });
    if (!/^https?:\/\/\S+$/i.test(trimmedUrl)) {
      return setMessage({
        type: "error",
        text: "Enter the website address, starting with http:// or https://",
      });
    }
    if (creating && !image) return setMessage({ type: "error", text: "Choose a logo picture." });
    setBusy(true);
    setMessage(null);
    try {
      if (creating) {
        const created = await adminApi.createLogo({
          name: trimmedName,
          url: trimmedUrl,
          visible,
          image: image.dataUrl,
        });
        dialogRef.current.close();
        onCreated(created);
        return;
      }
      const patch = {};
      if (trimmedName !== logo.name) patch.name = trimmedName;
      if (trimmedUrl !== logo.url) patch.url = trimmedUrl;
      if (visible !== logo.visible) patch.visible = visible;
      if (image) patch.image = image.dataUrl;
      const updated = await adminApi.updateLogo(logo.id, patch);
      setImage(null);
      setMessage({ type: "ok", text: "Saved." });
      onSaved(updated);
    } catch (err) {
      if (err instanceof SessionEnded) onSessionEnded();
      else
        setMessage({
          type: "error",
          text: ERRORS[err.message] || "Couldn’t save. Check your connection and try again.",
        });
    } finally {
      setBusy(false);
    }
  };

  const preview = image?.dataUrl || logo?.image;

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
            <p className="adm-eyebrow">{creating ? "New logo" : "Logo"}</p>
            <h2 className="adm-drawer-title" id="adm-drawer-title">
              {creating ? "Add a logo" : logo.name}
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
            <h3 className="adm-block-title">Organization</h3>
            <div className="adm-form-grid">
              <label className="adm-field">
                Name
                <input
                  type="text"
                  maxLength={120}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setMessage(null);
                  }}
                  placeholder="Organization name"
                  autoFocus={creating}
                />
              </label>
              <label className="adm-field">
                Website
                <input
                  type="url"
                  inputMode="url"
                  autoCapitalize="none"
                  spellCheck="false"
                  maxLength={500}
                  value={url}
                  onChange={(e) => {
                    setUrl(e.target.value);
                    setMessage(null);
                  }}
                  placeholder="https://example.org/"
                />
              </label>
            </div>
            <p className="adm-hint">The logo links here and opens in a new tab.</p>
          </section>

          <section className="adm-block">
            <h3 className="adm-block-title">Picture</h3>
            {preview && (
              <div className="adm-logo-preview">
                <img src={preview} alt={`${trimmedName || "Logo"} preview`} />
              </div>
            )}
            <label className="adm-btn adm-btn--secondary adm-btn--sm adm-file">
              <Icon name="image" />
              {preview ? "Replace picture" : "Choose picture"}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={chooseFile}
              />
            </label>
            {image && <p className="adm-hint">New picture: {image.fileName}. Save to use it.</p>}
            <p className="adm-hint">
              PNG, JPEG, WebP or GIF up to 1 MB. A transparent or white background looks best.
            </p>
          </section>

          <section className="adm-block">
            <h3 className="adm-block-title">Visibility</h3>
            <div className="adm-checks">
              <label className="adm-check">
                <input
                  type="checkbox"
                  checked={visible}
                  onChange={(e) => {
                    setVisible(e.target.checked);
                    setMessage(null);
                  }}
                />
                <span>
                  <span className="adm-strong">Show on the site</span>
                  <span className="adm-muted">Untick to keep it here without showing it</span>
                </span>
              </label>
            </div>
          </section>
        </div>

        <footer className="adm-drawer-foot">
          <span />
          <div className="adm-drawer-save">
            {message && (
              <span
                className={message.type === "ok" ? "adm-saved" : "adm-save-error"}
                role="status"
              >
                {message.text}
              </span>
            )}
            <button type="submit" className="adm-btn adm-btn--primary" disabled={!dirty || busy}>
              {busy ? "Saving…" : creating ? "Add logo" : "Save changes"}
            </button>
          </div>
        </footer>
      </form>
    </dialog>
  );
}
