-- Up Migration

-- One-time codes emailed to a visitor to prove they own the address before a discovery call is
-- booked. One row per email address (lower case): asking again replaces the code. Only a hash of
-- the code is stored. Rows are deleted when the booking succeeds, and expired ones on the next send.
CREATE TABLE email_codes (
  email            text        PRIMARY KEY CHECK (char_length(email) <= 254),
  code_hash        text        NOT NULL,
  expires_at       timestamptz NOT NULL,
  attempts         integer     NOT NULL DEFAULT 0,
  -- Codes sent to this address in the current hour window (limits email-bombing a stranger)
  sent_count       integer     NOT NULL DEFAULT 1,
  window_started   timestamptz NOT NULL DEFAULT now(),
  created_at       timestamptz NOT NULL DEFAULT now()
);

-- Down Migration

DROP TABLE email_codes;
