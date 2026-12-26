-- Align authorization scope validation with the application identifier contract.
-- CREATE OR REPLACE preserves the existing function owner and ACL.
BEGIN;

CREATE OR REPLACE FUNCTION public.eper_assert_workflow_outbox_admin_authorized(
  p_tenant_id varchar,
  p_application_id varchar,
  p_actor_id varchar
)
RETURNS varchar(128)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
SET row_security = on
AS $function$
DECLARE
  v_role_id varchar(128);
BEGIN
  IF p_tenant_id IS NULL
     OR p_tenant_id !~ '^[A-Za-z0-9._-]{2,128}$'
     OR p_application_id IS NULL
     OR p_application_id !~ '^[A-Za-z0-9._-]{2,128}$'
     OR p_actor_id IS NULL
     OR p_actor_id !~ '^[A-Za-z0-9._-]{2,128}$' THEN
    RAISE EXCEPTION 'EPER_WORKFLOW_OUTBOX_ADMIN_AUTHORIZATION_SCOPE_INVALID';
  END IF;

  -- Use the authenticated database LOGIN, never a caller-controlled GUC,
  -- to establish membership in the dedicated outbox admin access group.
  IF NOT pg_catalog.pg_has_role(
    session_user, 'eper_workflow_outbox_admin_access', 'MEMBER'
  ) THEN
    RAISE EXCEPTION 'EPER_WORKFLOW_OUTBOX_ADMIN_DATABASE_ROLE_DENIED';
  END IF;

  -- These transaction-local values activate the existing forced RLS
  -- policies on workflow actor-role assignments and role definitions.
  PERFORM pg_catalog.set_config('eper.tenant_id', p_tenant_id, true);
  PERFORM pg_catalog.set_config('eper.application_id', p_application_id, true);

  -- Locate a role actually assigned to the authenticated application actor.
  -- Lock and revalidate all four rows; locks remain held until the caller's
  -- transaction completes, preventing authorization changes mid-operation.
  SELECT r.role_id
    INTO v_role_id
    FROM public.eper_workflow_actor_role_assignment AS r
    JOIN public.eper_actor_application_assignment AS aa
      ON aa.tenant_id = r.tenant_id
     AND aa.application_id = r.application_id
     AND aa.actor_id = r.actor_id
     AND aa.assignment_status = 'active'
    JOIN public.eper_tenant_application_assignment AS ta
      ON ta.tenant_id = r.tenant_id
     AND ta.application_id = r.application_id
     AND ta.assignment_status = 'active'
    JOIN public.eper_workflow_role_definition AS rd
      ON rd.tenant_id = r.tenant_id
     AND rd.application_id = r.application_id
     AND rd.role_id = r.role_id
     AND rd.role_status = 'active'
   WHERE r.tenant_id = p_tenant_id
     AND r.application_id = p_application_id
     AND r.actor_id = p_actor_id
     AND r.assignment_status = 'active'
     AND rd.permissions ? 'workflow:admin'
   ORDER BY r.role_id
   LIMIT 1
   FOR SHARE OF r, aa, ta, rd;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'EPER_WORKFLOW_OUTBOX_ADMIN_PERMISSION_DENIED';
  END IF;

  RETURN v_role_id;
END
$function$;

COMMIT;
