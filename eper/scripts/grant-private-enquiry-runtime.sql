-- Apply after migration 001_public_website_enquiries.sql.
-- Execute as the table owner or a database administrator.
-- This script changes grants only for the dedicated runtime role
-- and the two private-enquiry tables.

BEGIN;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_roles
    WHERE rolname = 'eper_private_enquiry_runtime'
  ) THEN
    RAISE EXCEPTION 'Required role eper_private_enquiry_runtime does not exist';
  END IF;

  IF to_regclass('public.public_website_enquiries') IS NULL THEN
    RAISE EXCEPTION 'Required table public.public_website_enquiries does not exist';
  END IF;

  IF to_regclass('public.public_website_enquiry_rate_limits') IS NULL THEN
    RAISE EXCEPTION 'Required table public.public_website_enquiry_rate_limits does not exist';
  END IF;
END
$$;

GRANT USAGE ON SCHEMA public TO eper_private_enquiry_runtime;

-- Submissions: remove previous grants, then allow INSERT only.
REVOKE ALL PRIVILEGES
  ON TABLE public.public_website_enquiries
  FROM eper_private_enquiry_runtime;

REVOKE INSERT (id, name, email, organisation, phone, subject, message, created_at, status),
       SELECT (id, name, email, organisation, phone, subject, message, created_at, status),
       UPDATE (id, name, email, organisation, phone, subject, message, created_at, status),
       REFERENCES (id, name, email, organisation, phone, subject, message, created_at, status)
  ON TABLE public.public_website_enquiries
  FROM eper_private_enquiry_runtime;

GRANT INSERT
  ON TABLE public.public_website_enquiries
  TO eper_private_enquiry_runtime;

-- Rate limits: remove previous table-level and column-level grants.
REVOKE ALL PRIVILEGES
  ON TABLE public.public_website_enquiry_rate_limits
  FROM eper_private_enquiry_runtime;

REVOKE INSERT (key_hash, window_start, request_count),
       SELECT (key_hash, window_start, request_count),
       UPDATE (key_hash, window_start, request_count),
       REFERENCES (key_hash, window_start, request_count)
  ON TABLE public.public_website_enquiry_rate_limits
  FROM eper_private_enquiry_runtime;

-- Allow the exact operations required by the application store.
GRANT INSERT (key_hash, window_start, request_count),
      SELECT (key_hash, window_start, request_count),
      UPDATE (request_count)
  ON TABLE public.public_website_enquiry_rate_limits
  TO eper_private_enquiry_runtime;

COMMIT;
