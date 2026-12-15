-- Up Migration

-- Admin panel accounts added by the super admin (the account in ADMIN_USERNAME / ADMIN_PASSWORD_HASH,
-- which is not stored here). Each one sees only the menus listed in `permissions`.
CREATE TABLE admin_users (
  id               uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  -- Stored lower-case; sign-in compares lower-case.
  email            text        NOT NULL UNIQUE
                               CHECK (char_length(email) <= 254 AND email = lower(email)),
  -- scrypt:<N>:<r>:<p>:<salt>:<hash>, as made by services/adminAuth.js hashPassword()
  password_hash    text        NOT NULL,
  permissions      text[]      NOT NULL DEFAULT '{}'
                               CHECK (permissions <@ ARRAY['enquiries', 'discovery_calls']::text[]),
  -- Goes up when the email or password changes: that account's open sessions then stop working.
  session_version  integer     NOT NULL DEFAULT 1,
  last_login_at    timestamptz,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now()
);

-- Down Migration

DROP TABLE admin_users;
