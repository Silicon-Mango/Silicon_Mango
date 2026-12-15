/*
 * Validation helpers shared by the enquiry form (services and contact pages) and the discovery-slot
 * form (legacy services.js, section 5 "Alerts + field validation helpers").
 */

export const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

/** Phone / WhatsApp number: 8 to 15 digits, with spaces, +, -, dots or brackets around them. */
export const phoneOk = (v) => {
  const digits = v.replace(/\D/g, "").length;
  return /^[\d\s+().-]+$/.test(v) && digits >= 8 && digits <= 15;
};

/**
 * Legacy markInvalid(): every checked field gets aria-invalid="true" / "false" and the first
 * invalid one is focused. Takes `{ field, ok }` pairs (field = the form control) and returns the
 * aria-invalid map to render (keyed by control id) plus whether the form is valid.
 */
export function checkFields(checks) {
  const invalid = {};
  let firstBad = null;
  checks.forEach(({ field, ok }) => {
    invalid[field.id] = !ok;
    if (!ok && !firstBad) firstBad = field;
  });
  if (firstBad) firstBad.focus();
  return { invalid, valid: !firstBad };
}

/** aria-invalid value for a control: absent until the form has been submitted once. */
export const ariaInvalid = (invalid, id) =>
  invalid && id in invalid ? String(invalid[id]) : undefined;

/** Class of a form alert box (legacy showAlert(): "svc-alert svc-alert--<type>"). */
export const alertClass = (alert) => (alert ? `svc-alert svc-alert--${alert.type}` : "svc-alert");
