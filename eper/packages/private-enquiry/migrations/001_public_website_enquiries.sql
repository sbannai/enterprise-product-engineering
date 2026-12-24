CREATE TABLE IF NOT EXISTS public_website_enquiries (
  id text PRIMARY KEY,
  name varchar(120) NOT NULL,
  email varchar(254) NOT NULL,
  organisation varchar(160),
  phone varchar(40),
  subject varchar(160) NOT NULL,
  message text NOT NULL CHECK (char_length(message) BETWEEN 1 AND 5000),
  created_at timestamptz NOT NULL DEFAULT now(),
  status text NOT NULL DEFAULT 'received'
    CHECK (status IN ('received', 'notification_pending', 'notified', 'notification_failed'))
);

CREATE INDEX IF NOT EXISTS public_website_enquiries_created_at_idx
  ON public_website_enquiries (created_at DESC);
CREATE INDEX IF NOT EXISTS public_website_enquiries_status_created_at_idx
  ON public_website_enquiries (status, created_at);

-- Stores only keyed hashes, never raw visitor IP addresses.
CREATE TABLE IF NOT EXISTS public_website_enquiry_rate_limits (
  key_hash char(64) NOT NULL,
  window_start timestamptz NOT NULL,
  request_count integer NOT NULL CHECK (request_count >= 1),
  PRIMARY KEY (key_hash, window_start)
);

CREATE INDEX IF NOT EXISTS public_website_enquiry_rate_limits_window_idx
  ON public_website_enquiry_rate_limits (window_start);
