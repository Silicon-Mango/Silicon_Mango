/*
 * Request/response schemas for the discovery call routes, plus the field rules from the reference
 * booking page (silicon_mango_book_a_discovery_call.html):
 *   organisation, name  at least 2 characters (after trimming)
 *   email               something@domain.tld
 *   mobile              10 to 15 digits (spaces, +, -, brackets allowed around them)
 *   website             honeypot: hidden from people, so only bots fill it in
 *
 * The JSON Schema only checks shape and caps sizes; validateBooking() applies the rules above so
 * every failing field can be reported at once, keyed by field name.
 */

const DATE_PATTERN = "^\\d{4}-\\d{2}-\\d{2}$";
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const availabilitySchema = {
  querystring: {
    type: "object",
    additionalProperties: false,
    properties: {
      from: { type: "string", pattern: DATE_PATTERN },
      to: { type: "string", pattern: DATE_PATTERN },
    },
  },
};

export const createBookingSchema = {
  body: {
    type: "object",
    additionalProperties: false,
    required: ["date", "slotId", "organisation", "name", "email", "mobile"],
    properties: {
      date: { type: "string", maxLength: 10 },
      slotId: { type: "string", maxLength: 20 },
      organisation: { type: "string", maxLength: 200 },
      name: { type: "string", maxLength: 120 },
      email: { type: "string", maxLength: 254 },
      mobile: { type: "string", maxLength: 30 },
      // The 6-digit code emailed to `email` (required when email verification is on)
      code: { type: "string", maxLength: 12 },
      // Honeypot: hidden from people, so only bots fill it in.
      website: { type: "string", maxLength: 200 },
    },
  },
};

export const emailCodeSchema = {
  body: {
    type: "object",
    additionalProperties: false,
    required: ["email"],
    properties: {
      email: { type: "string", maxLength: 254 },
      website: { type: "string", maxLength: 200 },
    },
  },
};

export const isEmail = (value) => EMAIL_PATTERN.test(value);

/** Trims the fields and checks them. Returns { value, errors } (errors: { field: code } or null). */
export function validateBooking(body) {
  const value = {
    date: body.date.trim(),
    slotId: body.slotId.trim(),
    organisation: body.organisation.trim(),
    name: body.name.trim(),
    email: body.email.trim(),
    mobile: body.mobile.trim(),
  };

  const errors = {};
  if (value.organisation.length < 2) errors.organisation = "too_short";
  if (value.name.length < 2) errors.name = "too_short";
  if (!EMAIL_PATTERN.test(value.email)) errors.email = "invalid";
  const digits = value.mobile.replace(/\D/g, "").length;
  if (!/^[\d\s+()-]+$/.test(value.mobile) || digits < 10 || digits > 15) errors.mobile = "invalid";

  return { value, errors: Object.keys(errors).length ? errors : null };
}
