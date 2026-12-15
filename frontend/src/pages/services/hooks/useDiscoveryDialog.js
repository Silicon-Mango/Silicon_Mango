/*
 * Discovery call dialog (#discoveryCallModal) and its slot form. Ports section 7 of the legacy
 * services.js:
 *   - [data-open-discovery] buttons open the native modal <dialog> (focus trap + Esc built in),
 *     dispatch `svc:dialogopen` (the motion layer plays the entrance and pauses smooth scroll) and
 *     focus the first field; closing returns focus to the button that opened it
 *   - [data-close-dialog] and a click on the backdrop close it
 *   - submit: same validation and messages as before, then the calendar request / WhatsApp links
 *
 * Open / closed lives in the native <dialog> itself (showModal() / close()), as before; the slot
 * form's aria-invalid flags and alert are React state.
 */
import { useCallback, useRef, useState } from "react";
import { checkFields, emailOk } from "@/lib/formValidation";

/**
 * Submit step: builds the links the visitor uses to confirm the slot.
 * Phase 2: replace with a POST to the Node.js backend (see README)
 */
function submitDiscoverySlot({ slotName, slotEmail, slotDay, slotTime }) {
  const slotMsg = [
    "Discovery Call Request",
    `Name & Org: ${slotName}`,
    `Email: ${slotEmail}`,
    `Preferred Slot: ${slotDay} at ${slotTime}`,
  ].join("\n");
  return {
    mailtoHref:
      "mailto:mayur@siliconmango.com?subject=" +
      encodeURIComponent("Discovery Call Request — " + slotName) +
      "&body=" +
      encodeURIComponent(slotMsg),
    waHref:
      "https://wa.me/919503633029?text=" +
      encodeURIComponent("Hi Silicon Mango, I'd like to book a 30-min Discovery Call:\n" + slotMsg),
  };
}

export function useDiscoveryDialog() {
  const dialogRef = useRef(null);
  const opener = useRef(null);
  const [invalid, setInvalid] = useState(null);
  const [alert, setAlert] = useState(null);

  const openDialog = useCallback((e) => {
    const dialog = dialogRef.current;
    opener.current = (e && e.currentTarget) || null;
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
    dialog.dispatchEvent(new CustomEvent("svc:dialogopen"));
    const first = dialog.querySelector("#slotName");
    if (first) first.focus();
  }, []);

  const closeDialog = useCallback(() => {
    const dialog = dialogRef.current;
    if (typeof dialog.close === "function") dialog.close();
    else dialog.removeAttribute("open");
  }, []);

  const onClose = () => {
    if (opener.current) opener.current.focus();
  };

  // Click on the backdrop closes the dialog.
  const onDialogClick = (e) => {
    const dialog = e.currentTarget;
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    const inside =
      e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    if (!inside) closeDialog();
  };

  const onSubmit = (e) => {
    e.preventDefault();
    const f = e.currentTarget.elements;
    const values = {
      slotName: f.slotName.value.trim(),
      slotEmail: f.slotEmail.value.trim(),
      slotDay: f.slotDay.value,
      slotTime: f.slotTime.value,
    };

    const check = checkFields([
      { field: f.slotName, ok: !!values.slotName },
      { field: f.slotEmail, ok: emailOk(values.slotEmail) },
    ]);
    setInvalid(check.invalid);
    if (!check.valid) {
      setAlert({ type: "warning", message: "Please enter your name/organization and work email." });
      return;
    }

    const { mailtoHref, waHref } = submitDiscoverySlot(values);
    setAlert({ type: "success", day: values.slotDay, time: values.slotTime, mailtoHref, waHref });
  };

  return { dialogRef, openDialog, closeDialog, onClose, onDialogClick, invalid, alert, onSubmit };
}
