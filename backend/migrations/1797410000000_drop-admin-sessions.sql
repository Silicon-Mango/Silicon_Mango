-- Up Migration

-- Admin sign-ins are JWTs now (signed with ADMIN_JWT_SECRET), so nothing is stored per session.
DROP TABLE IF EXISTS admin_sessions;

-- Down Migration

CREATE TABLE admin_sessions (
  token_hash bytea       PRIMARY KEY,
  username   text        NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL
);

CREATE INDEX admin_sessions_expires_at ON admin_sessions (expires_at);
