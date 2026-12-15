/*
 * State and submit logic of the enquiry form ("Tell Us About Your Requirement"), shared by the
 * services page and the contact page.
 *
 *   - same required-field checks and warning as before (Name, Email, Phone/WhatsApp,
 *     Organization Name); the phone is sent as "+<country code> <number>" and must have 8 to 15
 *     digits in all, as the API requires
 *   - "Other" in Organization Type / Service Interested In needs the "Please specify" text, which
 *     is sent in its place
 *   - submit: POST /api/v1/enquiries; the enquiry then shows in the admin panel (/admin)
 *   - success, or a send that failed, opens the result popup (EnquiryResultDialog) with a chime;
 *     if the API can't be reached or refuses for another reason, the popup offers the previous
 *     Email / WhatsApp hand-off links, filled in with what they typed, so nothing is lost
 *
 * Options
 *   source          "services" | "contact": the page the form is on (shown in the admin panel)
 *   initialService  pre-selected "Service Interested In" (defaults to the first option)
 */
import { useCallback, useRef, useState } from "react";
import { apiRequest } from "@/lib/api";
import { primeChime } from "@/lib/chime";
import { checkFields, emailOk, phoneOk } from "@/lib/formValidation";
import { countryByIso } from "./countryCodes";
import { ORGANIZATION_TYPES, OTHER_OPTION, SERVICE_OPTIONS } from "./enquiryOptions";

const REQUIRED_MESSAGE =
  "Please complete all required fields (Name, Email, Phone/WhatsApp, and Organization Name).";
const OTHER_MESSAGE = 'Please tell us what you meant by "Other".';

// API field name → form control id
const FIELD_IDS = {
  name: "enqName",
  email: "enqEmail",
  phone: "enqPhone",
  organization: "enqOrg",
  organizationType: "enqOrgTypeOther",
  service: "enqServiceOther",
  description: "enqDescription",
};

/** Email / WhatsApp links with the enquiry filled in (the form's submit step before the API). */
function handoffLinks({
  name,
  email,
  phone,
  organization,
  organizationType,
  service,
  description,
}) {
  const subject = encodeURIComponent("[Services Enquiry] " + service + " — " + organization);
  const bodyText = [
    `Name: ${name}`,
    `Email: ${email}`,
    `Phone / WhatsApp: ${phone}`,
    `Organization: ${organization} (${organizationType})`,
    `Service Interested In: ${service}`,
    "",
    "Project Description:",
    description || "Not specified",
  ].join("\n");
  return {
    mailtoHref:
      "mailto:mayur@siliconmango.com?subject=" + subject + "&body=" + encodeURIComponent(bodyText),
    waHref:
      "https://wa.me/971561566459?text=" +
      encodeURIComponent("Hi Silicon Mango, I'm submitting a service enquiry:\n" + bodyText),
  };
}

export function useEnquirySubmit({ source, initialService }) {
  const [service, setService] = useState(initialService || SERVICE_OPTIONS[0]);
  const [invalid, setInvalid] = useState(null);
  const [alert, setAlert] = useState(null);
  const [sending, setSending] = useState(false);
  const sendingRef = useRef(false);

  const onServiceChange = useCallback((e) => setService(e.target.value), []);
  const dismissAlert = useCallback(() => setAlert(null), []);

  const onSubmit = async (e) => {
    e.preventDefault();
    if (sendingRef.current) return;
    const form = e.currentTarget;
    const f = form.elements;
    const orgTypeOther = f.enqOrgType.value === OTHER_OPTION ? f.enqOrgTypeOther : null;
    const serviceOther = f.enqService.value === OTHER_OPTION ? f.enqServiceOther : null;
    const localNumber = f.enqPhone.value.trim();
    const values = {
      name: f.enqName.value.trim(),
      email: f.enqEmail.value.trim(),
      // A number typed with its own "+<code>" is already international: keep it as typed.
      phone: localNumber.startsWith("+")
        ? localNumber
        : localNumber && `${countryByIso(f.enqPhoneCountry.value).dial} ${localNumber}`,
      organization: f.enqOrg.value.trim(),
      organizationType: orgTypeOther ? orgTypeOther.value.trim() : f.enqOrgType.value,
      service: serviceOther ? serviceOther.value.trim() : f.enqService.value,
      description: f.enqDescription.value.trim(),
    };

    const required = [
      { field: f.enqName, ok: !!values.name },
      { field: f.enqEmail, ok: emailOk(values.email) },
      { field: f.enqPhone, ok: phoneOk(values.phone) },
      { field: f.enqOrg, ok: !!values.organization },
    ];
    const others = [
      orgTypeOther && { field: orgTypeOther, ok: !!values.organizationType },
      serviceOther && { field: serviceOther, ok: !!values.service },
    ].filter(Boolean);
    const check = checkFields([...required, ...others]);
    setInvalid(check.invalid);
    if (!check.valid) {
      const onlyOther = required.every((r) => r.ok);
      setAlert({ type: "warning", message: onlyOther ? OTHER_MESSAGE : REQUIRED_MESSAGE });
      return;
    }

    primeChime(); // still inside the submit gesture, so the result popup may play its sound
    sendingRef.current = true;
    setSending(true);
    setAlert(null);
    try {
      const body = { ...values, source };
      if (f.website.value) body.website = f.website.value;
      const res = await apiRequest("/v1/enquiries", { method: "POST", body });

      if (res.ok) {
        // Clear the form for a possible next enquiry (selects keep their choice).
        f.enqName.value = "";
        f.enqEmail.value = "";
        f.enqPhone.value = "";
        f.enqOrg.value = "";
        f.enqDescription.value = "";
        setInvalid(null);
        setAlert({
          type: "success",
          name: values.name,
          service: values.service,
        });
        return;
      }

      const fields = res.status === 400 && res.data?.fields;
      if (fields) {
        const map = {};
        let first = null;
        for (const [name, id] of Object.entries(FIELD_IDS)) {
          map[id] = name in fields;
          if (name in fields && !first) first = f[id];
        }
        setInvalid(map);
        first?.focus();
        setAlert({ type: "warning", message: REQUIRED_MESSAGE });
        return;
      }

      setAlert({ type: "warning", fallback: true, ...handoffLinks(values) });
    } catch {
      setAlert({ type: "warning", fallback: true, ...handoffLinks(values) });
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  };

  return {
    service,
    setService,
    onServiceChange,
    organizationTypes: ORGANIZATION_TYPES,
    serviceOptions: SERVICE_OPTIONS,
    invalid,
    alert,
    sending,
    onSubmit,
    dismissAlert,
  };
}
