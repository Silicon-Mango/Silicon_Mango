-- Up Migration

-- The "Organizations That Trust Us" logo strip on the site, edited from the admin panel.
-- A logo's picture is either a file shipped with the site (image_url, e.g. /images/tamuku.jpeg) or
-- an upload kept here (image_data + image_type); an upload wins when both are set.
CREATE TABLE org_logos (
  id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  name        text        NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120),
  url         text        NOT NULL CHECK (char_length(url) <= 500 AND url ~ '^https?://'),
  image_url   text        CHECK (char_length(image_url) <= 500),
  image_data  bytea,
  image_type  text        CHECK (image_type IN ('image/png', 'image/jpeg', 'image/webp', 'image/gif')),
  -- Shown left to right in this order
  position    integer     NOT NULL DEFAULT 0,
  -- Hidden logos stay in the list but are not shown on the site
  visible     boolean     NOT NULL DEFAULT true,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  CHECK (image_url IS NOT NULL OR image_data IS NOT NULL),
  CHECK ((image_data IS NULL) = (image_type IS NULL))
);

INSERT INTO org_logos (name, url, image_url, position) VALUES
  ('SOIL Foundation, Sirsi', 'https://www.soilfoundation.org.in/', '/images/SOIL Foundation Logo.jpg', 1),
  ('Tamuku', 'https://www.tamuku.org/', '/images/tamuku.jpeg', 2),
  ('Niti Niketan Trust', 'https://www.nitiniketan.org/', '/images/niti niketan.jpeg', 3),
  ('Eco Basket Consultancy', 'https://ecobasketconsultancy.org/', '/images/eco-basket.jpeg', 4),
  ('Indigram Labs', 'https://indigramlabs.org/', '/images/indigram-labs.webp', 5),
  ('ISAP', 'https://isapindia.org/', '/images/isap.webp', 6),
  ('Pasidi Panta Foundation', 'https://pasidipantafoundation.org/', '/images/pasidi-panta.png', 7),
  ('PExRiSE', 'https://pexrise.com/', '/images/pexrise.jpg', 8),
  ('Thermax', 'https://www.thermaxglobal.com/corporate-social-responsibility', '/images/thermax.png', 9),
  ('The People Order', 'https://www.linkedin.com/company/the-people-order', '/images/the-people-order.jpg', 10),
  ('Purple Ground Advisory', 'https://purplegroundadvisory.com/', '/images/purple-ground-advisory.webp', 11);

-- The new "Logo strip" menu can be given to added admins
ALTER TABLE admin_users DROP CONSTRAINT admin_users_permissions_check;
ALTER TABLE admin_users ADD CONSTRAINT admin_users_permissions_check
  CHECK (permissions <@ ARRAY['enquiries', 'discovery_calls', 'logo_strip']::text[]);

-- Down Migration

ALTER TABLE admin_users DROP CONSTRAINT admin_users_permissions_check;
UPDATE admin_users SET permissions = array_remove(permissions, 'logo_strip');
ALTER TABLE admin_users ADD CONSTRAINT admin_users_permissions_check
  CHECK (permissions <@ ARRAY['enquiries', 'discovery_calls']::text[]);
DROP TABLE org_logos;
