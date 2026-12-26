import test from "node:test";
import assert from "node:assert/strict";
import pg from "pg";

const connectionString = process.env.EPER_WORKFLOW_OUTBOX_ADMIN_DATABASE_URL;

test("dedicated workflow outbox admin login has only the approved database privileges", {
  skip: !connectionString,
}, async () => {
  const pool = new pg.Pool({
    connectionString,
    max: 1,
    connectionTimeoutMillis: 5000,
    application_name: "eper-workflow-outbox-admin-privilege-test",
  });

  try {
    const result = await pool.query(`
      SELECT
        current_user AS login_role,
        role.rolcanlogin,
        role.rolinherit,
        role.rolsuper,
        role.rolcreatedb,
        role.rolcreaterole,
        role.rolreplication,
        role.rolbypassrls,
        pg_has_role(current_user, 'eper_workflow_outbox_admin_access', 'member') AS member,
        NOT EXISTS (
          SELECT 1
            FROM pg_catalog.pg_auth_members AS m
            JOIN pg_catalog.pg_roles AS granted_role ON granted_role.oid = m.roleid
            JOIN pg_catalog.pg_roles AS member_role ON member_role.oid = m.member
           WHERE member_role.rolname = current_user
             AND granted_role.rolname <> 'eper_workflow_outbox_admin_access'
        ) AS login_memberships_only_admin_access,
        (
          SELECT NOT group_role.rolcanlogin
             AND NOT group_role.rolsuper
             AND NOT group_role.rolcreatedb
             AND NOT group_role.rolcreaterole
             AND NOT group_role.rolinherit
             AND NOT group_role.rolreplication
             AND NOT group_role.rolbypassrls
          FROM pg_roles AS group_role
          WHERE group_role.rolname = 'eper_workflow_outbox_admin_access'
        ) AS group_role_restricted,

        has_table_privilege(current_user, 'public.eper_workflow_outbox_events', 'SELECT') AS events_select,
        has_table_privilege(current_user, 'public.eper_workflow_outbox_delivery', 'SELECT') AS delivery_select,
        has_table_privilege(current_user, 'public.eper_workflow_outbox_delivery', 'UPDATE') AS delivery_table_update,
        has_column_privilege(current_user, 'public.eper_workflow_outbox_delivery', 'delivery_status', 'UPDATE') AS delivery_status_update,
        has_column_privilege(current_user, 'public.eper_workflow_outbox_delivery', 'attempts', 'UPDATE') AS attempts_update,
        has_column_privilege(current_user, 'public.eper_workflow_outbox_delivery', 'claim_generation', 'UPDATE') AS claim_generation_update,

        has_table_privilege(current_user, 'public.eper_workflow_outbox_replay_audit', 'SELECT') AS replay_select,
        has_table_privilege(current_user, 'public.eper_workflow_outbox_replay_audit', 'INSERT') AS replay_insert,
        has_table_privilege(current_user, 'public.eper_workflow_outbox_replay_audit', 'DELETE') AS replay_delete,

        has_table_privilege(current_user, 'public.eper_workflow_outbox_reconciliation_audit', 'SELECT') AS reconciliation_select,
        has_table_privilege(current_user, 'public.eper_workflow_outbox_reconciliation_audit', 'INSERT') AS reconciliation_insert,
        has_table_privilege(current_user, 'public.eper_workflow_outbox_reconciliation_audit', 'DELETE') AS reconciliation_delete,

        has_function_privilege(
          current_user,
          'public.eper_assert_workflow_outbox_admin_authorized(character varying, character varying, character varying)',
          'EXECUTE'
        ) AS authorization_function_execute,

        (
          SELECT pg_catalog.pg_get_userbyid(p.proowner)
          FROM pg_catalog.pg_proc AS p
          WHERE p.oid = 'public.eper_assert_workflow_outbox_admin_authorized(character varying, character varying, character varying)'::regprocedure
        ) AS authorization_function_owner,
        (
          SELECT p.prosecdef
             AND p.proconfig @> ARRAY['search_path=pg_catalog', 'row_security=on']::text[]
            FROM pg_catalog.pg_proc AS p
           WHERE p.oid = 'public.eper_assert_workflow_outbox_admin_authorized(character varying, character varying, character varying)'::regprocedure
        ) AS authorization_function_security_valid,

        (
          SELECT NOT d.rolcanlogin
             AND NOT d.rolsuper
             AND NOT d.rolcreatedb
             AND NOT d.rolcreaterole
             AND NOT d.rolinherit
             AND NOT d.rolreplication
             AND NOT d.rolbypassrls
          FROM pg_catalog.pg_roles AS d
          WHERE d.rolname = 'eper_workflow_outbox_admin_definer'
        ) AS definer_role_restricted,

        NOT EXISTS (
          SELECT 1
          FROM pg_catalog.pg_auth_members AS m
          JOIN pg_catalog.pg_roles AS granted_role
            ON granted_role.oid = m.roleid
          JOIN pg_catalog.pg_roles AS member_role
            ON member_role.oid = m.member
          WHERE granted_role.rolname = 'eper_workflow_outbox_admin_definer'
             OR member_role.rolname = 'eper_workflow_outbox_admin_definer'
        ) AS definer_role_no_membership,

        has_table_privilege(current_user, 'public.eper_actor_application_assignment', 'SELECT') AS actor_assignment_table_select,
        has_table_privilege(current_user, 'public.eper_actor_application_assignment', 'UPDATE') AS actor_assignment_table_update,
        has_table_privilege(current_user, 'public.eper_actor_application_assignment', 'INSERT') AS actor_assignment_insert,
        has_table_privilege(current_user, 'public.eper_actor_application_assignment', 'DELETE') AS actor_assignment_delete,
        has_table_privilege(current_user, 'public.eper_actor_application_assignment', 'TRUNCATE') AS actor_assignment_truncate,
        has_any_column_privilege(current_user, 'public.eper_actor_application_assignment', 'SELECT') AS actor_assignment_any_select,
        has_any_column_privilege(current_user, 'public.eper_actor_application_assignment', 'UPDATE') AS actor_assignment_any_update,
        has_any_column_privilege(current_user, 'public.eper_actor_application_assignment', 'INSERT') AS actor_assignment_any_insert,

        has_table_privilege(current_user, 'public.eper_tenant_application_assignment', 'SELECT') AS tenant_assignment_table_select,
        has_table_privilege(current_user, 'public.eper_tenant_application_assignment', 'UPDATE') AS tenant_assignment_table_update,
        has_table_privilege(current_user, 'public.eper_tenant_application_assignment', 'INSERT') AS tenant_assignment_insert,
        has_table_privilege(current_user, 'public.eper_tenant_application_assignment', 'DELETE') AS tenant_assignment_delete,
        has_table_privilege(current_user, 'public.eper_tenant_application_assignment', 'TRUNCATE') AS tenant_assignment_truncate,
        has_any_column_privilege(current_user, 'public.eper_tenant_application_assignment', 'SELECT') AS tenant_assignment_any_select,
        has_any_column_privilege(current_user, 'public.eper_tenant_application_assignment', 'UPDATE') AS tenant_assignment_any_update,
        has_any_column_privilege(current_user, 'public.eper_tenant_application_assignment', 'INSERT') AS tenant_assignment_any_insert,

        has_table_privilege(current_user, 'public.eper_workflow_actor_role_assignment', 'SELECT') AS workflow_actor_role_table_select,
        has_table_privilege(current_user, 'public.eper_workflow_actor_role_assignment', 'UPDATE') AS workflow_actor_role_table_update,
        has_table_privilege(current_user, 'public.eper_workflow_actor_role_assignment', 'INSERT') AS workflow_actor_role_insert,
        has_table_privilege(current_user, 'public.eper_workflow_actor_role_assignment', 'DELETE') AS workflow_actor_role_delete,
        has_table_privilege(current_user, 'public.eper_workflow_actor_role_assignment', 'TRUNCATE') AS workflow_actor_role_truncate,
        has_any_column_privilege(current_user, 'public.eper_workflow_actor_role_assignment', 'SELECT') AS workflow_actor_role_any_select,
        has_any_column_privilege(current_user, 'public.eper_workflow_actor_role_assignment', 'UPDATE') AS workflow_actor_role_any_update,
        has_any_column_privilege(current_user, 'public.eper_workflow_actor_role_assignment', 'INSERT') AS workflow_actor_role_any_insert,

        has_table_privilege(current_user, 'public.eper_workflow_role_definition', 'SELECT') AS workflow_role_definition_table_select,
        has_table_privilege(current_user, 'public.eper_workflow_role_definition', 'UPDATE') AS workflow_role_definition_table_update,
        has_table_privilege(current_user, 'public.eper_workflow_role_definition', 'INSERT') AS workflow_role_definition_insert,
        has_table_privilege(current_user, 'public.eper_workflow_role_definition', 'DELETE') AS workflow_role_definition_delete,
        has_table_privilege(current_user, 'public.eper_workflow_role_definition', 'TRUNCATE') AS workflow_role_definition_truncate,
        has_any_column_privilege(current_user, 'public.eper_workflow_role_definition', 'SELECT') AS workflow_role_definition_any_select,
        has_any_column_privilege(current_user, 'public.eper_workflow_role_definition', 'UPDATE') AS workflow_role_definition_any_update,
        has_any_column_privilege(current_user, 'public.eper_workflow_role_definition', 'INSERT') AS workflow_role_definition_any_insert,

        has_table_privilege(current_user, 'public.eper_audit_events', 'INSERT') AS audit_events_insert,
        has_table_privilege(current_user, 'public.eper_audit_events', 'UPDATE') AS audit_events_update,
        has_table_privilege(current_user, 'public.eper_audit_chain_head', 'SELECT') AS audit_chain_select,
        has_table_privilege(current_user, 'public.eper_audit_chain_head', 'UPDATE') AS audit_chain_table_update,
        has_column_privilege(current_user, 'public.eper_audit_chain_head', 'last_event_hash', 'UPDATE') AS audit_chain_hash_update,

        NOT EXISTS (
          SELECT 1
          FROM pg_class AS relation
          JOIN pg_namespace AS namespace ON namespace.oid = relation.relnamespace
          WHERE namespace.nspname = 'public'
            AND relation.relname = ANY($1::text[])
            AND pg_get_userbyid(relation.relowner) = current_user
        ) AS owns_no_protected_tables
      FROM pg_roles AS role
      WHERE role.rolname = current_user
    `, [[
      "eper_workflow_outbox_events",
      "eper_workflow_outbox_delivery",
      "eper_workflow_outbox_replay_audit",
      "eper_workflow_outbox_reconciliation_audit",
      "eper_actor_application_assignment",
      "eper_tenant_application_assignment",
      "eper_workflow_actor_role_assignment",
      "eper_workflow_role_definition",
      "eper_audit_events",
      "eper_audit_chain_head",
    ]]);

    assert.equal(result.rowCount, 1);
    const row = result.rows[0];

    assert.equal(row.login_role, "eper_outbox_admin");
    assert.equal(row.rolcanlogin, true);
    assert.equal(row.rolinherit, true);
    assert.equal(row.rolsuper, false);
    assert.equal(row.rolcreatedb, false);
    assert.equal(row.rolcreaterole, false);
    assert.equal(row.rolreplication, false);
    assert.equal(row.rolbypassrls, false);
    assert.equal(row.member, true);
    assert.equal(row.login_memberships_only_admin_access, true);
    assert.equal(row.group_role_restricted, true);
    assert.equal(row.owns_no_protected_tables, true);

    assert.equal(row.events_select, true);
    assert.equal(row.delivery_select, true);
    assert.equal(row.delivery_table_update, false);
    assert.equal(row.delivery_status_update, true);
    assert.equal(row.attempts_update, false);
    assert.equal(row.claim_generation_update, false);

    assert.equal(row.replay_select, true);
    assert.equal(row.replay_insert, true);
    assert.equal(row.replay_delete, false);
    assert.equal(row.reconciliation_select, true);
    assert.equal(row.reconciliation_insert, true);
    assert.equal(row.reconciliation_delete, false);

    assert.equal(row.authorization_function_execute, true);
    assert.equal(
      row.authorization_function_owner,
      "eper_workflow_outbox_admin_definer"
    );
    assert.equal(row.definer_role_restricted, true);
    assert.equal(row.definer_role_no_membership, true);
    assert.equal(row.authorization_function_security_valid, true);

    const protectedAssignmentTables = [
      "actor_assignment",
      "tenant_assignment",
      "workflow_actor_role",
      "workflow_role_definition",
    ];

    for (const prefix of protectedAssignmentTables) {
      assert.equal(row[`${prefix}_table_select`], false, `${prefix}: table SELECT`);
      assert.equal(row[`${prefix}_table_update`], false, `${prefix}: table UPDATE`);
      assert.equal(row[`${prefix}_any_select`], false, `${prefix}: column SELECT`);
      assert.equal(row[`${prefix}_any_update`], false, `${prefix}: column UPDATE`);
      assert.equal(row[`${prefix}_any_insert`], false, `${prefix}: column INSERT`);
      assert.equal(row[`${prefix}_insert`], false, `${prefix}: INSERT`);
      assert.equal(row[`${prefix}_delete`], false, `${prefix}: DELETE`);
      assert.equal(row[`${prefix}_truncate`], false, `${prefix}: TRUNCATE`);
    }

    assert.equal(row.audit_events_insert, true);
    assert.equal(row.audit_events_update, false);
    assert.equal(row.audit_chain_select, true);
    assert.equal(row.audit_chain_table_update, false);
    assert.equal(row.audit_chain_hash_update, true);
  } finally {
    await pool.end();
  }
});
