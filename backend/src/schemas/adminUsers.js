/*
 * Request schemas for the super admin's "Admins" routes. PERMISSIONS are the panel menus an added
 * admin can be given; keep them in step with the CHECK in the admin_users migration and the
 * frontend's list in pages/admin/format.js.
 */

export const PERMISSIONS = ["enquiries", "discovery_calls", "logo_strip"];
export const PASSWORD_MIN_LENGTH = 12;
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const UUID_PATTERN = "^[0-9a-fA-F-]{36}$";

const email = { type: "string", maxLength: 254 };
const password = { type: "string", minLength: PASSWORD_MIN_LENGTH, maxLength: 200 };
const permissions = {
  type: "array",
  uniqueItems: true,
  items: { type: "string", enum: PERMISSIONS },
};
const idParams = {
  type: "object",
  required: ["id"],
  properties: { id: { type: "string", pattern: UUID_PATTERN } },
};

export const createAdminUserSchema = {
  body: {
    type: "object",
    additionalProperties: false,
    required: ["email", "password", "permissions"],
    properties: { email, password, permissions },
  },
};

export const updateAdminUserSchema = {
  params: idParams,
  body: {
    type: "object",
    additionalProperties: false,
    minProperties: 1,
    properties: { email, password, permissions },
  },
};

export const deleteAdminUserSchema = { params: idParams };

export const changeOwnPasswordSchema = {
  body: {
    type: "object",
    additionalProperties: false,
    required: ["currentPassword", "newPassword"],
    properties: {
      currentPassword: { type: "string", maxLength: 200 },
      newPassword: password,
    },
  },
};
