-- EPER private website enquiry rate-limit retention.
-- Execute daily using the dedicated maintenance database credential.
-- Never execute using the application runtime role.

BEGIN;

DELETE FROM public.public_website_enquiry_rate_limits
WHERE window_start < now() - interval '24 hours';

COMMIT;
