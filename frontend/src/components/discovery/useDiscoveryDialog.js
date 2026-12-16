/*
 * Discovery call dialog (#discoveryCallModal) and its slot form. Ports section 7 of the legacy
 * services.js:
 *   - openDialog (from the "Book a Discovery Call" buttons, via DiscoveryProvider) opens the native
 *     modal <dialog> (focus trap + Esc built in), locks the page scroll, dispatches
 *     `svc:dialogopen` (the services page pauses its smooth scroll) and focuses the first field;
 *     closing returns focus to the button that opened it
 *   - the close button and a click on the backdrop close it
 *   - opening loads the open slots (GET /api/v1/discovery-calls/availability); the day and slot
 *     selects only offer what is free
 *   - submit: validates, then POST /api/v1/discovery-calls, which books the slot and sends the
 *     calendar invite with a Meet link; the dialog then closes and the confirmation shows in the
 *     same result popup as the enquiry form (EnquiryResultDialog, with a chime)
 *   - if booking is switched off or the API can't be reached, that popup offers the previous
 *     Email / WhatsApp hand-off links, filled in with what the visitor chose
 *
 * Open / closed lives in the native <dialog> itself (showModal() / close()), as before; the slot
 * form's aria-invalid flags, alert and booking state are React state.
 */
import { useCallback, useRef, useState } from "react";
import { apiRequest } from "@/lib/api";
import { primeChime } from "@/lib/chime";
import { checkFields, emailOk, phoneOk } from "@/lib/formValidation";

const REQUIRED_MESSAGE =
  "Please enter your name, organization, email and a mobile number (10 to 15 digits).";

// API field name → form control id
const FIELD_IDS = {
  name: "slotName",
  organisation: "slotOrg",
  email: "slotEmail",
  mobile: "slotMobile",
  date: "slotDay",
  slotId: "slotTime",
};

/** "2026-12-21" → "Mon, 21 Dec 2026" (the date is a calendar day, so no time zone applies). */
export function formatDay(date) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** Email / WhatsApp links with the request filled in (used when booking can't be done online). */
function handoffLinks({ name, organisation, email, mobile, day, time }) {
  const slotMsg = [
    "Discovery Call Request",
    `Name: ${name}`,
    `Organization: ${organisation}`,
    `Email: ${email}`,
    `Mobile: ${mobile}`,
    `Preferred Slot: ${day} at ${time}`,
  ].join("\n");
  return {
    mailtoHref:
      "mailto:mayur@siliconmango.com?subject=" +
      encodeURIComponent("Discovery Call Request — " + name + ", " + organisation) +
      "&body=" +
      encodeURIComponent(slotMsg),
    waHref:
      "https://wa.me/971561566459?text=" +
      encodeURIComponent("Hi Silicon Mango, I'd like to book a 45-min Discovery Call:\n" + slotMsg),
  };
}

/** First available slot of a day, or "" when the day has none. */
const firstOpenSlot = (day) => day?.slots.find((s) => s.available)?.id ?? "";

export function useDiscoveryDialog() {
  const dialogRef = useRef(null);
  const opener = useRef(null);
  const sendingRef = useRef(false);
  const loadRef = useRef(0);
  const [invalid, setInvalid] = useState(null);
  const [alert, setAlert] = useState(null);
  const [sending, setSending] = useState(false);
  const [booking, setBooking] = useState(null); // the confirmed booking, once made
  // Open slots: status "loading" | "ready" | "off" (booking switched off) | "error"
  const [availability, setAvailability] = useState({ status: "loading", days: [] });
  const [day, setDay] = useState("");
  const [slotId, setSlotId] = useState("");
  const selection = useRef({ day: "", slotId: "" }); // latest day / slot, for async reloads

  const select = useCallback((nextDay, nextSlot) => {
    selection.current = { day: nextDay, slotId: nextSlot };
    setDay(nextDay);
    setSlotId(nextSlot);
  }, []);

  /** Loads the open slots and keeps the visitor's day / slot when they are still free. */
  const loadAvailability = useCallback(async () => {
    const run = ++loadRef.current;
    setAvailability((a) => ({ ...a, status: "loading" }));
    let next;
    try {
      const res = await apiRequest("/v1/discovery-calls/availability");
      if (res.ok && res.data?.days) {
        next = {
          status: "ready",
          days: res.data.days.filter((d) => d.slots.some((s) => s.available)),
        };
      } else {
        next = { status: res.status === 503 ? "off" : "error", days: [] };
      }
    } catch {
      next = { status: "error", days: [] };
    }
    if (run !== loadRef.current) return; // a newer load replaced this one
    setAvailability(next);
    const { day: current, slotId: currentSlot } = selection.current;
    const keep = next.days.find((d) => d.date === current);
    const chosen = keep ?? next.days[0];
    const slot = keep?.slots.some((x) => x.id === currentSlot && x.available)
      ? currentSlot
      : firstOpenSlot(chosen);
    select(chosen?.date ?? "", slot);
  }, [select]);

  const openDialog = useCallback(
    (e) => {
      const dialog = dialogRef.current;
      opener.current = (e && e.currentTarget) || null;
      setBooking(null);
      setAlert(null);
      setInvalid(null);
      loadAvailability();
      document.documentElement.classList.add("dcd-lock"); // page behind doesn't scroll
      // Already open when React StrictMode runs the arrival effect twice in dev: showModal() would throw.
      if (!dialog.open) {
        if (typeof dialog.showModal === "function") dialog.showModal();
        else dialog.setAttribute("open", "");
      }
      dialog.dispatchEvent(new CustomEvent("svc:dialogopen"));
      const first = dialog.querySelector("#slotName");
      if (first) first.focus();
    },
    [loadAvailability],
  );

  const closeDialog = useCallback(() => {
    const dialog = dialogRef.current;
    if (typeof dialog.close === "function") dialog.close();
    else dialog.removeAttribute("open");
  }, []);

  const onClose = () => {
    document.documentElement.classList.remove("dcd-lock");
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

  /** The result popup was closed: forget the booking / hand-off alert. */
  const dismissResult = useCallback(() => {
    setBooking(null);
    setAlert((a) => (a?.fallback ? null : a));
  }, []);

  const onDayChange = (e) =>
    select(e.target.value, firstOpenSlot(availability.days.find((d) => d.date === e.target.value)));
  const onSlotChange = (e) => select(day, e.target.value);

  const onSubmit = async (e) => {
    e.preventDefault();
    if (sendingRef.current) return;
    const f = e.currentTarget.elements;
    const values = {
      name: f.slotName.value.trim(),
      organisation: f.slotOrg.value.trim(),
      email: f.slotEmail.value.trim(),
      mobile: f.slotMobile.value.trim(),
    };
    const chosenDay = availability.days.find((d) => d.date === day);
    const chosenSlot = chosenDay?.slots.find((s) => s.id === slotId);
    const bookable = availability.status === "ready" && availability.days.length > 0;

    const check = checkFields([
      { field: f.slotName, ok: values.name.length >= 2 },
      { field: f.slotOrg, ok: values.organisation.length >= 2 },
      { field: f.slotEmail, ok: emailOk(values.email) },
      {
        field: f.slotMobile,
        ok: phoneOk(values.mobile) && values.mobile.replace(/\D/g, "").length >= 10,
      },
      ...(bookable ? [{ field: f.slotTime, ok: !!chosenSlot?.available }] : []),
    ]);
    setInvalid(check.invalid);
    if (!check.valid) {
      setAlert({
        type: "warning",
        message:
          bookable && !chosenSlot?.available
            ? "Please pick an open day and slot."
            : REQUIRED_MESSAGE,
      });
      return;
    }

    const fallback = () => ({
      type: "warning",
      fallback: true,
      ...handoffLinks({
        ...values,
        day: chosenDay ? formatDay(chosenDay.date) : "Next Available Weekday",
        time: chosenSlot ? `${chosenSlot.label} IST` : "Any slot",
      }),
    });
    if (!bookable) {
      setAlert(fallback());
      return;
    }

    primeChime(); // still inside the submit gesture, so the result popup may play its sound
    sendingRef.current = true;
    setSending(true);
    setAlert(null);
    try {
      const res = await apiRequest("/v1/discovery-calls", {
        method: "POST",
        body: { ...values, date: day, slotId },
      });
      if (res.ok) {
        setInvalid(null);
        f.slotName.value = "";
        f.slotOrg.value = "";
        f.slotEmail.value = "";
        f.slotMobile.value = "";
        setBooking({ ...res.data, name: values.name, email: values.email });
        closeDialog();
        return;
      }
      if (res.status === 400 && res.data?.fields) {
        const map = {};
        let first = null;
        for (const [field, id] of Object.entries(FIELD_IDS)) {
          map[id] = field in res.data.fields;
          if (field in res.data.fields && !first) first = f[id];
        }
        setInvalid(map);
        first?.focus();
        setAlert({ type: "warning", message: REQUIRED_MESSAGE });
        return;
      }
      if (res.status === 409) {
        loadAvailability();
        setAlert({
          type: "warning",
          message: "That slot was just taken. Please pick another day or slot.",
        });
        return;
      }
      if (res.status === 503) {
        setAvailability({ status: "off", days: [] });
      }
      setAlert(fallback());
    } catch {
      setAlert(fallback());
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  };

  return {
    dialogRef,
    openDialog,
    closeDialog,
    onClose,
    onDialogClick,
    invalid,
    alert,
    sending,
    booking,
    dismissResult,
    availability,
    day,
    slotId,
    onDayChange,
    onSlotChange,
    onSubmit,
  };
}
