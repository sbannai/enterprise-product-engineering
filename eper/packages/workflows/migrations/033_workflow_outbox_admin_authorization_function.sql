-- Move workflow outbox administrator authorization behind a dedicated
-- SECURITY DEFINER entry point. The authenticated admin LOGIN receives
-- EXECUTE only; authorization tables remain inaccessible directly.
BEGIN;

DO $roles$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_catalog.pg_roles
    WHERE rolname = 'eper_workflow_outbox_admin_access'
  ) THEN
    RAISE EXCEPTION 'EPER_WORKFLOW_OUTBOX_ADMIN_ACCESS_ROLE_REQUIRED';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_catalog.pg_roles
    WHERE rolname = 'eper_workflow_outbox_admin_definer'
  ) THEN
    CREATE ROLE eper_workflow_outbox_admin_definer
      NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE
      NOINHERIT NOREPLICATION NOBYPASSRLS;
  END IF;

  IF EXISTS (
    SELECT 1
      FROM pg_catalog.pg_auth_members AS m
      JOIN pg_catalog.pg_roles AS granted_role
        ON granted_role.oid = m.roleid
      JOIN pg_catalog.pg_roles AS member_role
        ON member_role.oid = m.member
     WHERE granted_role.rolname = 'eper_workflow_outbox_admin_definer'
        OR member_role.rolname = 'eper_workflow_outbox_admin_definer'
  ) THEN
    RAISE EXCEPTION 'EPER_WORKFLOW_OUTBOX_ADMIN_DEFINER_ROLE_MEMBERSHIP_MUST_BE_EMPTY';
  END IF;
  IF EXISTS (
    SELECT 1
      FROM pg_catalog.pg_shdepend AS dependency
     WHERE dependency.refclassid = 'pg_catalog.pg_authid'::regclass
       AND dependency.refobjid = (
         SELECT oid
           FROM pg_catalog.pg_roles
          WHERE rolname = 'eper_workflow_outbox_admin_definer'
       )
       AND dependency.deptype = 'o'
       AND NOT (
         dependency.classid = 'pg_catalog.pg_proc'::regclass
         AND dependency.objid = COALESCE(
           pg_catalog.to_regprocedure(
             'public.eper_assert_workflow_outbox_admin_authorized(character varying, character varying, character varying)'
           )::oid,
           0::oid
         )
       )
  ) THEN
    RAISE EXCEPTION 'EPER_WORKFLOW_OUTBOX_ADMIN_DEFINER_OWNS_UNEXPECTED_OBJECTS';
  END IF;

END
$roles$;

ALTER ROLE eper_workflow_outbox_admin_definer
  NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE
  NOINHERIT NOREPLICATION NOBYPASSRLS;

GRANT USAGE ON SCHEMA public
  TO eper_workflow_outbox_admin_definer;

-- The definer can inspect only the authorization columns needed.
GRANT SELECT (tenant_id, application_id, assignment_status)
  ON public.eper_tenant_application_assignment
  TO eper_workflow_outbox_admin_definer;

GRANT UPDATE (version)
  ON public.eper_tenant_application_assignment
  TO eper_workflow_outbox_admin_definer;

GRANT SELECT (tenant_id, application_id, actor_id, assignment_status)
  ON public.eper_actor_application_assignment
  TO eper_workflow_outbox_admin_definer;

GRANT UPDATE (version)
  ON public.eper_actor_application_assignment
  TO eper_workflow_outbox_admin_definer;

GRANT SELECT (
  tenant_id, application_id, actor_id, role_id, assignment_status
) ON public.eper_workflow_actor_role_assignment
  TO eper_workflow_outbox_admin_definer;

GRANT UPDATE (version)
  ON public.eper_workflow_actor_role_assignment
  TO eper_workflow_outbox_admin_definer;

GRANT SELECT (
  tenant_id, application_id, role_id, role_status, permissions
) ON public.eper_workflow_role_definition
  TO eper_workflow_outbox_admin_definer;

GRANT UPDATE (version)
  ON public.eper_workflow_role_definition
  TO eper_workflow_outbox_admin_definer;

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
     OR p_tenant_id !~ '^[A-Za-z0-9][A-Za-z0-9._-]{1,127}$'
     OR p_application_id IS NULL
     OR p_application_id !~ '^[A-Za-z0-9][A-Za-z0-9._-]{1,127}$'
     OR p_actor_id IS NULL
     OR p_actor_id !~ '^[A-Za-z0-9][A-Za-z0-9._-]{1,127}$' THEN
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

-- Transfer function ownership to the isolated non-login definer.
GRANT CREATE ON SCHEMA public
  TO eper_workflow_outbox_admin_definer;

ALTER FUNCTION public.eper_assert_workflow_outbox_admin_authorized(
  varchar, varchar, varchar
) OWNER TO eper_workflow_outbox_admin_definer;

REVOKE CREATE ON SCHEMA public
  FROM eper_workflow_outbox_admin_definer;

-- Revoke every direct authorization-table grant previously given to the
-- admin group. The definer retains only its own narrow column privileges.
REVOKE SELECT ON public.eper_tenant_application_assignment
  FROM eper_workflow_outbox_admin_access;
REVOKE SELECT (tenant_id, application_id, assignment_status)
  ON public.eper_tenant_application_assignment
  FROM eper_workflow_outbox_admin_access;
REVOKE UPDATE (version)
  ON public.eper_tenant_application_assignment
  FROM eper_workflow_outbox_admin_access;

REVOKE SELECT ON public.eper_actor_application_assignment
  FROM eper_workflow_outbox_admin_access;
REVOKE SELECT (tenant_id, application_id, actor_id, assignment_status)
  ON public.eper_actor_application_assignment
  FROM eper_workflow_outbox_admin_access;
REVOKE UPDATE (version)
  ON public.eper_actor_application_assignment
  FROM eper_workflow_outbox_admin_access;

REVOKE SELECT ON public.eper_workflow_actor_role_assignment
  FROM eper_workflow_outbox_admin_access;
REVOKE SELECT (
  tenant_id, application_id, actor_id, role_id, assignment_status
) ON public.eper_workflow_actor_role_assignment
  FROM eper_workflow_outbox_admin_access;
REVOKE UPDATE (version)
  ON public.eper_workflow_actor_role_assignment
  FROM eper_workflow_outbox_admin_access;

REVOKE SELECT ON public.eper_workflow_role_definition
  FROM eper_workflow_outbox_admin_access;
REVOKE SELECT (
  tenant_id, application_id, role_id, role_status, permissions
) ON public.eper_workflow_role_definition
  FROM eper_workflow_outbox_admin_access;
REVOKE UPDATE (version)
  ON public.eper_workflow_role_definition
  FROM eper_workflow_outbox_admin_access;

REVOKE ALL ON FUNCTION public.eper_assert_workflow_outbox_admin_authorized(
  varchar, varchar, varchar
) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.eper_assert_workflow_outbox_admin_authorized(
  varchar, varchar, varchar
) TO eper_workflow_outbox_admin_access;

COMMIT;
