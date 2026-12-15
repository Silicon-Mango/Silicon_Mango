/*
 * Request schemas for the enquiry routes, plus the field rules of the website's enquiry form
 * ("Tell Us About Your Requirement"):
 *   name, organization  required
 *   email               something@domain.tld
 *   phone               8 to 15 digits (spaces, +, -, dots, brackets allowed around them)
 *   organizationType    one of ORGANIZATION_TYPES, or the visitor's own text when they picked
 *                       "Other" (default: the first)
 *   service             one of SERVICES, or the visitor's own text after "Other" (default: the
 *                       first)
 *   description         optional, up to 5000 characters
 *   website             honeypot: hidden from people, so only bots fill it in
 *
 * The lists match the form's <select> options in frontend/src/components/forms/enquiryOptions.js.
 * The form sends the "Please specify" text in place of "Other", so "Other" itself (or an empty
 * value) means the visitor never said what they meant and is refused.
 */

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UUID_PATTERN = "^[0-9a-fA-F-]{36}$";

export const ORGANIZATION_TYPES = [
  "NGO / Non-Profit",
  "Corporate CSR",
  "Foundation / Trust",
  "MSME / Social Enterprise",
  "Educational Institution",
];

export const SERVICES = [
  "Website Development",
  "Software Development",
  "Workflow Automation",
  "AI Solutions",
  "Hardware Solutions",
  "Open Source Software Deployment",
  "Multiple / End-to-End Tech",
];

export const SOURCES = ["services", "contact"];

/** A listed option or the visitor's own "Other" text (up to 100 characters, checked by the schema). */
const choiceOk = (v) => v !== "" && v.toLowerCase() !== "other";
export const ENQUIRY_STATUSES = ["new", "contacted", "closed"];

export const createEnquirySchema = {
  body: {
    type: "object",
    additionalProperties: false,
    required: ["name", "email", "phone", "organization"],
    properties: {
      name: { type: "string", maxLength: 120 },
      email: { type: "string", maxLength: 254 },
      phone: { type: "string", maxLength: 30 },
      organization: { type: "string", maxLength: 200 },
      organizationType: { type: "string", maxLength: 100 },
      service: { type: "string", maxLength: 100 },
      description: { type: "string", maxLength: 5000 },
      source: { type: "string", maxLength: 20 },
      website: { type: "string", maxLength: 200 },
    },
  },
};

export const listEnquiriesSchema = {
  querystring: {
    type: "object",
    additionalProperties: false,
    properties: {
      status: { type: "string", enum: ["all", ...ENQUIRY_STATUSES] },
      q: { type: "string", maxLength: 200 },
      page: { type: "integer", minimum: 1, maximum: 100000 },
      pageSize: { type: "integer", minimum: 1, maximum: 100 },
    },
  },
};

export const exportEnquiriesSchema = {
  querystring: {
    type: "object",
    additionalProperties: false,
    properties: {
      status: { type: "string", enum: ["all", ...ENQUIRY_STATUSES] },
      q: { type: "string", maxLength: 200 },
    },
  },
};

const idParams = {
  type: "object",
  required: ["id"],
  properties: { id: { type: "string", pattern: UUID_PATTERN } },
};

export const updateEnquirySchema = {
  params: idParams,
  body: {
    type: "object",
    additionalProperties: false,
    minProperties: 1,
    properties: {
      status: { type: "string", enum: ENQUIRY_STATUSES },
      notes: { type: "string", maxLength: 5000 },
    },
  },
};

export const deleteEnquirySchema = { params: idParams };

/** Trims the fields and checks them. Returns { value, errors } (errors: { field: code } or null). */
export function validateEnquiry(body) {
  const value = {
    name: body.name.trim(),
    email: body.email.trim(),
    phone: body.phone.trim(),
    organization: body.organization.trim(),
    organizationType: (body.organizationType ?? ORGANIZATION_TYPES[0]).trim(),
    service: (body.service ?? SERVICES[0]).trim(),
    description: (body.description ?? "").trim(),
    source: (body.source ?? "services").trim(),
  };

  const errors = {};
  if (!value.name) errors.name = "required";
  if (!EMAIL_PATTERN.test(value.email)) errors.email = "invalid";
  const digits = value.phone.replace(/\D/g, "").length;
  if (!/^[\d\s+().-]+$/.test(value.phone) || digits < 8 || digits > 15) errors.phone = "invalid";
  if (!value.organization) errors.organization = "required";
  if (!choiceOk(value.organizationType)) errors.organizationType = "invalid";
  if (!choiceOk(value.service)) errors.service = "invalid";
  if (!SOURCES.includes(value.source)) errors.source = "invalid";

  return { value, errors: Object.keys(errors).length ? errors : null };
}
