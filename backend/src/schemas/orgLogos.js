/*
 * Request schemas for the logo strip. A picture is sent inside the JSON body as a data URL
 * ("data:image/png;base64,..."); decodeImage() checks the type against the file's own first bytes.
 */

export const MAX_IMAGE_BYTES = 1024 * 1024;
// base64 is 4/3 the size, plus the "data:...;base64," prefix and the JSON around it
export const LOGO_BODY_LIMIT = Math.ceil((MAX_IMAGE_BYTES * 4) / 3) + 1024;

const UUID_PATTERN = "^[0-9a-fA-F-]{36}$";

const name = { type: "string", minLength: 1, maxLength: 120 };
const url = { type: "string", maxLength: 500, pattern: "^https?://[^\\s]+$" };
const image = {
  type: "string",
  maxLength: LOGO_BODY_LIMIT,
  pattern: "^data:image/[a-z+]+;base64,",
};
const idParams = {
  type: "object",
  required: ["id"],
  properties: { id: { type: "string", pattern: UUID_PATTERN } },
};

export const createOrgLogoSchema = {
  body: {
    type: "object",
    additionalProperties: false,
    required: ["name", "url", "image"],
    properties: { name, url, image, visible: { type: "boolean" } },
  },
};

export const updateOrgLogoSchema = {
  params: idParams,
  body: {
    type: "object",
    additionalProperties: false,
    minProperties: 1,
    properties: { name, url, image, visible: { type: "boolean" } },
  },
};

export const reorderOrgLogosSchema = {
  body: {
    type: "object",
    additionalProperties: false,
    required: ["ids"],
    properties: {
      ids: {
        type: "array",
        maxItems: 200,
        uniqueItems: true,
        items: { type: "string", pattern: UUID_PATTERN },
      },
    },
  },
};

export const deleteOrgLogoSchema = { params: idParams };
export const orgLogoImageSchema = { params: idParams };

const SIGNATURES = [
  ["image/png", (b) => b.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex"))],
  ["image/jpeg", (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff],
  ["image/gif", (b) => b.subarray(0, 4).toString("latin1") === "GIF8"],
  [
    "image/webp",
    (b) =>
      b.subarray(0, 4).toString("latin1") === "RIFF" &&
      b.subarray(8, 12).toString("latin1") === "WEBP",
  ],
];

/**
 * { data, type } for a data URL holding a PNG, JPEG, WebP or GIF up to MAX_IMAGE_BYTES, or null.
 * The type comes from the bytes, not from what the browser claimed. SVG is refused on purpose: it
 * can carry scripts.
 */
export function decodeImage(dataUrl) {
  const comma = dataUrl.indexOf(",");
  const b64 = dataUrl.slice(comma + 1);
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(b64)) return null;
  const data = Buffer.from(b64, "base64");
  if (data.length === 0 || data.length > MAX_IMAGE_BYTES) return null;
  const match = SIGNATURES.find(([, test]) => test(data));
  return match ? { data, type: match[0] } : null;
}
