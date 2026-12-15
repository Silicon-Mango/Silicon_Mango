/*
 * State and submit logic of the enquiry form ("Tell Us About Your Requirement"), shared by the
 * services page and the contact page.
 *
 *   - same required-field checks and warning as before (Name, Work Email, Phone/WhatsApp,
 *     Organization Name); the phone must have 8 to 15 digits, as the API requires
 *   - submit: POST /api/v1/enquiries; the enquiry then shows in the admin panel (/admin)
 *   - if the API can't be reached or refuses for another reason, the visitor gets the previous
 *     Email / WhatsApp hand-off links instead, filled in with what they typed, so nothing is lost
 *
 * Options
 *   source          "services" | "contact": the page the form is on (shown in the admin panel)
 *   initialService  pre-selected "Service Interested In" (defaults to the first option)
 */
import { useCallback, useRef, useState } from "react";
import { apiRequest } from "@/lib/api";
import { checkFields, emailOk, phoneOk } from "@/lib/formValidation";
import { ORGANIZATION_TYPES, SERVICE_OPTIONS } from "./enquiryOptions";

const REQUIRED_MESSAGE =
  "Please complete all required fields (Name, Work Email, Phone/WhatsApp, and Organization Name).";

// API field name → form control id
const FIELD_IDS = {
  name: "enqName",
  email: "enqEmail",
  phone: "enqPhone",
  organization: "enqOrg",
  organizationType: "enqOrgType",
  service: "enqService",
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
    `Work Email: ${email}`,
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
      "https://wa.me/919503633029?text=" +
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

  const onSubmit = async (e) => {
    e.preventDefault();
    if (sendingRef.current) return;
    const form = e.currentTarget;
    const f = form.elements;
    const values = {
      name: f.enqName.value.trim(),
      email: f.enqEmail.value.trim(),
      phone: f.enqPhone.value.trim(),
      organization: f.enqOrg.value.trim(),
      organizationType: f.enqOrgType.value,
      service: f.enqService.value,
      description: f.enqDescription.value.trim(),
    };

    const check = checkFields([
      { field: f.enqName, ok: !!values.name },
      { field: f.enqEmail, ok: emailOk(values.email) },
      { field: f.enqPhone, ok: phoneOk(values.phone) },
      { field: f.enqOrg, ok: !!values.organization },
    ]);
    setInvalid(check.invalid);
    if (!check.valid) {
      setAlert({ type: "warning", message: REQUIRED_MESSAGE });
      return;
    }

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
        f.enqPhone.value = "+91 ";
        f.enqOrg.value = "";
        f.enqDescription.value = "";
        setInvalid(null);
        setAlert({ type: "success", name: values.name, service: values.service });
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
  };
}
