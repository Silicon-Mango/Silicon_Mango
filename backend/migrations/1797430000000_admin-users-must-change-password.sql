-- Up Migration

-- A password the super admin set (new account or reset) is temporary: until the admin replaces it
-- with their own, the panel shows only the "set your password" form and the API refuses the rest.
-- Existing accounts got their passwords from the super admin too, so they start out needing one.
ALTER TABLE admin_users ADD COLUMN must_change_password boolean NOT NULL DEFAULT true;

-- Down Migration

ALTER TABLE admin_users DROP COLUMN must_change_password;
