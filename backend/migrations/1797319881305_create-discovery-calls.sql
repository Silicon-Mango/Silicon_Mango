-- Up Migration

CREATE TABLE discovery_calls (
  id                uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation      text        NOT NULL CHECK (char_length(organisation) BETWEEN 2 AND 200),
  name              text        NOT NULL CHECK (char_length(name) BETWEEN 2 AND 120),
  email             text        NOT NULL CHECK (char_length(email) <= 254),
  mobile            text        NOT NULL CHECK (char_length(mobile) <= 30),
  slot_id           text        NOT NULL,
  slot_start        timestamptz NOT NULL,
  slot_end          timestamptz NOT NULL CHECK (slot_end > slot_start),
  status            text        NOT NULL DEFAULT 'pending'
                                CHECK (status IN ('pending', 'confirmed', 'failed', 'cancelled')),
  meet_link         text,
  calendar_event_id text,
  failure_reason    text,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now()
);

-- One live booking per slot. Failed and cancelled rows free the slot again, so this index (not
-- application code) is what makes double booking impossible under concurrent requests.
CREATE UNIQUE INDEX discovery_calls_one_live_booking_per_slot
  ON discovery_calls (slot_start)
  WHERE status IN ('pending', 'confirmed');

CREATE INDEX discovery_calls_created_at ON discovery_calls (created_at);

-- Down Migration

DROP TABLE discovery_calls;
