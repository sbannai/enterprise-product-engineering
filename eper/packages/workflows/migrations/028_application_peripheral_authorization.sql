-- Transaction-bound authorization for application peripheral operations.
-- The runtime role receives EXECUTE only; workflow authorization tables remain
-- inaccessible directly to the peripheral runtime connection.
BEGIN;

DO $roles$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_catalog.pg_roles
    WHERE rolname = 'eper_application_peripheral_access'
  ) THEN
    RAISE EXCEPTION 'EPER_APPLICATION_PERIPHERAL_ACCESS_ROLE_REQUIRED';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_catalog.pg_roles
    WHERE rolname = 'eper_application_peripheral_authorization_definer'
  ) THEN
    CREATE ROLE eper_application_peripheral_authorization_definer
      NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT
      NOREPLICATION NOBYPASSRLS;
  END IF;

  IF EXISTS (
    SELECT 1
      FROM pg_catalog.pg_auth_members AS m
      JOIN pg_catalog.pg_roles AS granted_role
        ON granted_role.oid = m.roleid
      JOIN pg_catalog.pg_roles AS member_role
        ON member_role.oid = m.member
     WHERE granted_role.rolname = 'eper_application_peripheral_authorization_definer'
        OR member_role.rolname = 'eper_application_peripheral_authorization_definer'
  ) THEN
    RAISE EXCEPTION 'EPER_PERIPHERAL_AUTHORIZATION_DEFINER_ROLE_MEMBERSHIP_MUST_BE_EMPTY';
  END IF;
END
$roles$;

ALTER ROLE eper_application_peripheral_authorization_definer
  NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT
  NOREPLICATION NOBYPASSRLS;

GRANT USAGE ON SCHEMA public
  TO eper_application_peripheral_authorization_definer;

-- Column-level reads plus a narrow version update privilege permit row locks
-- without granting the definer authority to modify authorization data.
GRANT SELECT (tenant_id, application_id, assignment_status)
  ON public.eper_tenant_application_assignment
  TO eper_application_peripheral_authorization_definer;
GRANT UPDATE (version)
  ON public.eper_tenant_application_assignment
  TO eper_application_peripheral_authorization_definer;

GRANT SELECT (tenant_id, application_id, actor_id, assignment_status)
  ON public.eper_actor_application_assignment
  TO eper_application_peripheral_authorization_definer;
GRANT UPDATE (version)
  ON public.eper_actor_application_assignment
  TO eper_application_peripheral_authorization_definer;

GRANT SELECT (tenant_id, application_id, actor_id, role_id, assignment_status)
  ON public.eper_workflow_actor_role_assignment
  TO eper_application_peripheral_authorization_definer;
GRANT UPDATE (version)
  ON public.eper_workflow_actor_role_assignment
  TO eper_application_peripheral_authorization_definer;

GRANT SELECT (tenant_id, application_id, role_id, role_status, permissions)
  ON public.eper_workflow_role_definition
  TO eper_application_peripheral_authorization_definer;
GRANT UPDATE (version)
  ON public.eper_workflow_role_definition
  TO eper_application_peripheral_authorization_definer;

CREATE OR REPLACE FUNCTION public.eper_assert_application_peripheral_authorized(
  p_tenant_id varchar,
  p_application_id varchar,
  p_actor_id varchar,
  p_permission text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
SET row_security = on
AS $function$
DECLARE
  v_assignment_status text;
  v_role_status text;
  v_role_id varchar(128);
  v_permissions jsonb;
  v_allowed boolean := false;
BEGIN
  IF p_tenant_id IS NULL
     OR p_tenant_id !~ '^[A-Za-z0-9][A-Za-z0-9._-]{1,127}$'
     OR p_application_id IS NULL
     OR p_application_id !~ '^[A-Za-z0-9][A-Za-z0-9._-]{1,127}$'
     OR p_actor_id IS NULL
     OR p_actor_id !~ '^[A-Za-z0-9][A-Za-z0-9._-]{1,127}$' THEN
    RAISE EXCEPTION 'EPER_PERIPHERAL_AUTHORIZATION_SCOPE_INVALID';
  END IF;

  IF p_permission IS NULL OR p_permission NOT IN (
    'peripheral.register',
    'peripheral.configure',
    'peripheral.read',
    'peripheral.activate',
    'peripheral.suspend'
  ) THEN
    RAISE EXCEPTION 'EPER_PERIPHERAL_AUTHORIZATION_PERMISSION_INVALID';
  END IF;

  -- session_user remains the authenticated LOGIN across SET LOCAL ROLE and
  -- SECURITY DEFINER execution. Caller-controlled GUCs do not establish trust.
  IF NOT pg_catalog.pg_has_role(
    session_user, 'eper_application_peripheral_access', 'MEMBER'
  ) THEN
    RAISE EXCEPTION 'EPER_PERIPHERAL_AUTHORIZATION_DATABASE_ROLE_DENIED';
  END IF;

  PERFORM pg_catalog.set_config('eper.tenant_id', p_tenant_id, true);
  PERFORM pg_catalog.set_config('eper.application_id', p_application_id, true);

  IF p_permission = 'peripheral.read' THEN
    -- Read-only repository transactions cannot take row locks.
    SELECT EXISTS (
      SELECT 1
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
         AND rd.permissions ? p_permission
    ) INTO v_allowed;
  ELSE
    -- Find a role actually assigned to this actor. This initial lookup is
    -- revalidated under row locks below before authorization is accepted.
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
       AND rd.permissions ? p_permission
     ORDER BY r.role_id
     LIMIT 1;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'EPER_PERIPHERAL_ACTION_FORBIDDEN';
    END IF;

    -- Match the workflow assignment mutation lock order and revalidate every
    -- row after locking it. Locks remain held through the peripheral write.
    SELECT assignment_status
      INTO v_assignment_status
      FROM public.eper_tenant_application_assignment
     WHERE tenant_id = p_tenant_id
       AND application_id = p_application_id
     FOR SHARE;

    IF NOT FOUND OR v_assignment_status <> 'active' THEN
      RAISE EXCEPTION 'EPER_PERIPHERAL_ACTION_FORBIDDEN';
    END IF;

    SELECT role_status, permissions
      INTO v_role_status, v_permissions
      FROM public.eper_workflow_role_definition
     WHERE tenant_id = p_tenant_id
       AND application_id = p_application_id
       AND role_id = v_role_id
     FOR SHARE;

    IF NOT FOUND OR v_role_status <> 'active'
       OR NOT (v_permissions ? p_permission) THEN
      RAISE EXCEPTION 'EPER_PERIPHERAL_ACTION_FORBIDDEN';
    END IF;

    SELECT assignment_status
      INTO v_assignment_status
      FROM public.eper_actor_application_assignment
     WHERE tenant_id = p_tenant_id
       AND application_id = p_application_id
       AND actor_id = p_actor_id
     FOR SHARE;

    IF NOT FOUND OR v_assignment_status <> 'active' THEN
      RAISE EXCEPTION 'EPER_PERIPHERAL_ACTION_FORBIDDEN';
    END IF;

    SELECT assignment_status
      INTO v_assignment_status
      FROM public.eper_workflow_actor_role_assignment
     WHERE tenant_id = p_tenant_id
       AND application_id = p_application_id
       AND actor_id = p_actor_id
       AND role_id = v_role_id
     FOR SHARE;

    IF NOT FOUND OR v_assignment_status <> 'active' THEN
      RAISE EXCEPTION 'EPER_PERIPHERAL_ACTION_FORBIDDEN';
    END IF;

    v_allowed := true;
  END IF;

  IF NOT v_allowed THEN
    RAISE EXCEPTION 'EPER_PERIPHERAL_ACTION_FORBIDDEN';
  END IF;
END
$function$;

GRANT CREATE ON SCHEMA public
  TO eper_application_peripheral_authorization_definer;

ALTER FUNCTION public.eper_assert_application_peripheral_authorized(
  varchar, varchar, varchar, text
) OWNER TO eper_application_peripheral_authorization_definer;

REVOKE CREATE ON SCHEMA public
  FROM eper_application_peripheral_authorization_definer;

REVOKE ALL ON FUNCTION public.eper_assert_application_peripheral_authorized(
  varchar, varchar, varchar, text
) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.eper_assert_application_peripheral_authorized(
  varchar, varchar, varchar, text
) TO eper_application_peripheral_access;

COMMIT;
