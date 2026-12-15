-- Up Migration

-- Project enquiries from the website's enquiry form (services page and contact page).
CREATE TABLE enquiries (
  id                uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  name              text        NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120),
  email             text        NOT NULL CHECK (char_length(email) <= 254),
  phone             text        NOT NULL CHECK (char_length(phone) <= 30),
  organization      text        NOT NULL CHECK (char_length(organization) BETWEEN 1 AND 200),
  organization_type text        NOT NULL CHECK (char_length(organization_type) <= 100),
  service           text        NOT NULL CHECK (char_length(service) <= 100),
  description       text        NOT NULL DEFAULT '' CHECK (char_length(description) <= 5000),
  -- Page the form was sent from
  source            text        NOT NULL DEFAULT 'services' CHECK (source IN ('services', 'contact')),
  -- Admin panel workflow
  status            text        NOT NULL DEFAULT 'new'
                                CHECK (status IN ('new', 'contacted', 'closed')),
  notes             text        NOT NULL DEFAULT '' CHECK (char_length(notes) <= 5000),
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX enquiries_created_at ON enquiries (created_at DESC);
CREATE INDEX enquiries_status_created_at ON enquiries (status, created_at DESC);

-- Admin panel sign-ins. Only a SHA-256 hash of the cookie token is stored, so a database leak does
-- not hand out working sessions.
CREATE TABLE admin_sessions (
  token_hash bytea       PRIMARY KEY,
  username   text        NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL
);

CREATE INDEX admin_sessions_expires_at ON admin_sessions (expires_at);

-- Down Migration

DROP TABLE admin_sessions;
DROP TABLE enquiries;
