/*
 * The enquiry form's result popup: "received" after a successful send, or the Email / WhatsApp
 * hand-off when the API could not take it. A native <dialog> (showModal: focus stays inside,
 * Escape closes, the page behind is inert), centred on large screens and a bottom sheet with the
 * close button in a notch on phones. Opening it plays a short chime (lib/chime.js).
 *
 * Shared by the enquiry form and the discovery call dialog. Its stylesheet (enquiry-result.css) is
 * global, so the popup looks the same on every page.
 *
 * Props
 *   alert    the form's alert ({ type: "success", ... } or { fallback: true, ... }); null = closed.
 *            Optional wording overrides: title, text (a node), and on success link
 *            ({ href, label }: an extra button before "Done")
 *   onClose  called once the popup has closed (the form then clears its alert)
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { playChime } from "@/lib/chime";
import "./enquiry-result.css";

const CLOSE_MS = 220;

/** Scalloped badge outline (12 soft bumps) for a 120×120 viewBox. */
const SCALLOP = (() => {
  const points = [];
  for (let i = 0; i <= 120; i++) {
    const a = (i / 120) * Math.PI * 2;
    const r = 50 + 3.2 * Math.cos(12 * a);
    points.push(`${(60 + r * Math.cos(a)).toFixed(2)},${(60 + r * Math.sin(a)).toFixed(2)}`);
  }
  return "M" + points.join("L") + "Z";
})();

const SPARKS = [0, 60, 120, 180, 240, 300];

export default function EnquiryResultDialog({ alert, onClose }) {
  const dialogRef = useRef(null);
  const [closing, setClosing] = useState(false);
  const open = !!alert && (alert.type === "success" || !!alert.fallback);
  const kind = alert?.type === "success" ? "success" : "error";

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog || dialog.open) return;
    setClosing(false);
    dialog.showModal();
    playChime(kind);
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    window.svcLenis?.stop?.();
    return () => {
      root.style.overflow = previous;
      window.svcLenis?.start?.();
    };
  }, [open, kind]);

  const close = useCallback(() => {
    const dialog = dialogRef.current;
    if (!dialog?.open || closing) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setClosing(true);
    window.setTimeout(() => dialog.close(), reduce ? 0 : CLOSE_MS);
  }, [closing]);

  // Escape: animate out like the buttons do, instead of the browser's instant close.
  const onCancel = (e) => {
    e.preventDefault();
    close();
  };
  // A click on the dialog box itself (not its panel) is a click on the backdrop.
  const onClick = (e) => {
    if (e.target === e.currentTarget) close();
  };

  const firstName = alert?.name?.split(/\s+/)[0];

  return (
    <dialog
      ref={dialogRef}
      className={`enq-result enq-result--${kind}${closing ? " is-closing" : ""}`}
      aria-labelledby="enqResultTitle"
      aria-describedby="enqResultText"
      onCancel={onCancel}
      onClose={() => {
        setClosing(false);
        onClose();
      }}
      onClick={onClick}
    >
      <button type="button" className="enq-result-close" onClick={close} aria-label="Close">
        <svg className="i" aria-hidden="true">
          <use href="#i-x" />
        </svg>
      </button>
      <div className="enq-result-panel">
        <div className="enq-result-badge" aria-hidden="true">
          {SPARKS.map((deg, i) => (
            <span key={deg} className="enq-result-spark" style={{ "--a": `${deg}deg`, "--i": i }} />
          ))}
          <svg viewBox="0 0 120 120" className="enq-result-shape">
            <path className="enq-result-halo" d={SCALLOP} />
            {/* The scale sits on the group: the core's own CSS animation sets transform */}
            <g transform="translate(60 60) scale(.72) translate(-60 -60)">
              <path className="enq-result-core" d={SCALLOP} />
            </g>
            {kind === "success" ? (
              <path className="enq-result-mark" d="M46 61.5 56 71l19-21" pathLength="1" />
            ) : (
              <path className="enq-result-mark" d="M60 46v17M60 73.5v.5" pathLength="1" />
            )}
          </svg>
        </div>

        {kind === "success" ? (
          <>
            <h2 className="enq-result-title" id="enqResultTitle">
              {alert?.title ?? `Thank you, ${firstName}!`}
            </h2>
            <p className="enq-result-text" id="enqResultText">
              {alert?.text ?? (
                <>
                  Your enquiry for <strong>{alert?.service}</strong> has been received. Our team
                  will review your needs and respond within 1-2 business days with clear next steps.
                </>
              )}
            </p>
            <div className={`enq-result-actions${alert?.link ? " enq-result-actions--split" : ""}`}>
              {alert?.link && (
                <a
                  className="enq-result-btn enq-result-btn--wa"
                  href={alert.link.href}
                  target="_blank"
                  rel="noopener"
                >
                  {alert.link.label}
                </a>
              )}
              <button type="button" className="enq-result-btn" onClick={close} autoFocus>
                Done
              </button>
            </div>
          </>
        ) : (
          <>
            <h2 className="enq-result-title" id="enqResultTitle">
              {alert?.title ?? "We couldn’t send your enquiry"}
            </h2>
            <p className="enq-result-text" id="enqResultText">
              {alert?.text ?? "Please try again, or send it to us directly:"}
            </p>
            <div className="enq-result-actions enq-result-actions--split">
              <a className="enq-result-btn" href={alert?.mailtoHref}>
                <svg className="i" aria-hidden="true">
                  <use href="#i-mail" />
                </svg>
                Send via Email
              </a>
              <a
                className="enq-result-btn enq-result-btn--wa"
                href={alert?.waHref}
                target="_blank"
                rel="noopener"
              >
                Send via WhatsApp
              </a>
            </div>
            <button type="button" className="enq-result-link" onClick={close} autoFocus>
              Try again
            </button>
          </>
        )}
      </div>
    </dialog>
  );
}
