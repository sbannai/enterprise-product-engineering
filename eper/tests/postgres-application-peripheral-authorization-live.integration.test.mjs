import test from "node:test";
import assert from "node:assert/strict";
import pg from "pg";
import { randomUUID } from "node:crypto";
import { isIP } from "node:net";

const { Pool } = pg;

const enabled =
  process.env.EPER_APPLICATION_PERIPHERAL_AUTHORIZATION_LIVE_TESTS === "1";

const runtimeUrl =
  process.env.EPER_APPLICATION_PERIPHERAL_DATABASE_URL;

const fixtureUrl =
  process.env.EPER_APPLICATION_PERIPHERAL_FIXTURE_DATABASE_URL;

const runtimeRole = "eper_application_peripheral_access";
const runtimeLogin = "eper_application_peripheral_login";

const permissions = [
  "peripheral.register",
  "peripheral.configure",
  "peripheral.read",
  "peripheral.activate",
  "peripheral.suspend",
];

function validateLocalUrl(value, variable, expectedUser) {
  if (!value) throw new Error(`${variable}_REQUIRED`);

  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${variable}_INVALID`);
  }

  if (
    !["postgres:", "postgresql:"].includes(url.protocol) ||
    url.hostname !== "127.0.0.1" ||
    url.port !== "5432" ||
    url.pathname !== "/eper_test_local" ||
    url.search ||
    url.hash ||
    decodeURIComponent(url.username) !== expectedUser ||
    !url.password
  ) {
    throw new Error(
      `${variable}_MUST_TARGET_APPROVED_LOCAL_TEST_DATABASE`,
    );
  }

  return value;
}

async function readIdentity(pool) {
  const result = await pool.query(`
    SELECT
      current_database() AS database_name,
      session_user AS session_login,
      host(inet_server_addr()) AS server_address,
      inet_server_port() AS server_port,
      pg_is_in_recovery() AS is_replica
  `);

  const identity = result.rows[0];

  assert.equal(identity.database_name, "eper_test_local");

  assert.notEqual(isIP(identity.server_address), 0);
  assert.equal(identity.server_port, 5432);
  assert.equal(identity.is_replica, false);

  return identity;
}

async function assertRuntimeRole(pool) {
  const result = await pool.query(`
    SELECT
      current_user,
      session_user,
      pg_has_role(
        session_user,
        $1::name,
        'MEMBER'
      ) AS is_member,
      pg_has_role(
        session_user,
        $1::name,
        'SET'
      ) AS can_set_role,
      has_function_privilege(
        session_user,
        'public.eper_assert_application_peripheral_authorized(varchar,varchar,varchar,text)',
        'EXECUTE'
      ) AS can_execute_without_set_role,
      r.rolcanlogin AS can_login,
      r.rolinherit AS inherits_role,
      r.rolsuper AS is_superuser,
      r.rolbypassrls AS bypass_rls,
      EXISTS (
        SELECT 1
          FROM pg_class c
          JOIN pg_namespace n ON n.oid = c.relnamespace
         WHERE n.nspname = 'public'
           AND c.relname = ANY($2::text[])
           AND pg_has_role(session_user, c.relowner, 'MEMBER')
      ) AS owns_protected_tables
    FROM pg_roles r
    WHERE r.rolname = session_user
  `, [
    runtimeRole,
    [
      "eper_tenant_application_assignment",
      "eper_actor_application_assignment",
      "eper_workflow_actor_role_assignment",
      "eper_workflow_role_definition",
    ],
  ]);

  assert.deepEqual(result.rows[0], {
    current_user: runtimeLogin,
    session_user: runtimeLogin,
    is_member: true,
    can_set_role: true,
    can_execute_without_set_role: false,
    can_login: true,
    inherits_role: false,
    is_superuser: false,
    bypass_rls: false,
    owns_protected_tables: false,
  });
}

async function invokeAuthorization(
  pool,
  scope,
  permission,
  { readOnly = false, setRole = true } = {},
) {
  const client = await pool.connect();

  try {
    await client.query(readOnly ? "BEGIN READ ONLY" : "BEGIN");

    if (setRole) {
      await client.query(`SET LOCAL ROLE ${runtimeRole}`);
    }

    await client.query(
      `SELECT public.eper_assert_application_peripheral_authorized(
        $1, $2, $3, $4
      )`,
      [
        scope.tenantId,
        scope.applicationId,
        scope.actorId,
        permission,
      ],
    );

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

async function expectForbidden(pool, scope, permission) {
  await assert.rejects(
    invokeAuthorization(pool, scope, permission),
    error => error.message.includes("EPER_PERIPHERAL_ACTION_FORBIDDEN"),
  );
}

test(
  "F-023 live PostgreSQL application peripheral authorization",
  { skip: !enabled },
  async t => {
    const runtimeConnectionString = validateLocalUrl(
      runtimeUrl,
      "EPER_APPLICATION_PERIPHERAL_DATABASE_URL",
      runtimeLogin,
    );

    const fixtureConnectionString = validateLocalUrl(
      fixtureUrl,
      "EPER_APPLICATION_PERIPHERAL_FIXTURE_DATABASE_URL",
      "eper",
    );

    const runtimePool = new Pool({
      connectionString: runtimeConnectionString,
      max: 2,
      connectionTimeoutMillis: 5000,
      application_name: "eper-f023-authorization-runtime-test",
    });

    const fixturePool = new Pool({
      connectionString: fixtureConnectionString,
      max: 2,
      connectionTimeoutMillis: 5000,
      application_name: "eper-f023-authorization-fixture-test",
    });

    const suffix = randomUUID().replaceAll("-", "");

    const scope = {
      tenantId: `f023-${suffix}`,
      applicationId: `f023-app-${suffix}`,
      actorId: `f023-actor-${suffix}`,
      roleId: `f023-role-${suffix}`,
    };

    const auditActor = "f023-live-integration-test";

    let fixtureSetupStarted = false;

    let primaryError = null;
    try {
      const runtimeIdentity = await readIdentity(runtimePool);
      const fixtureIdentity = await readIdentity(fixturePool);

      assert.deepEqual(
        fixtureIdentity,
        {
          ...runtimeIdentity,
          session_login: "eper",
        },
        "runtime and fixture connections must use the same local database",
      );

      await assertRuntimeRole(runtimePool);

      fixtureSetupStarted = true;

      await fixturePool.query(`
        INSERT INTO public.eper_tenant_application_assignment (
          tenant_id, application_id, assignment_status,
          assigned_by, updated_by
        )
        VALUES ($1, $2, 'active', $3, $3)
      `, [scope.tenantId, scope.applicationId, auditActor]);

      await fixturePool.query(`
        INSERT INTO public.eper_actor_application_assignment (
          tenant_id, actor_id, application_id, assignment_status,
          assigned_by, updated_by
        )
        VALUES ($1, $2, $3, 'active', $4, $4)
      `, [
        scope.tenantId,
        scope.actorId,
        scope.applicationId,
        auditActor,
      ]);

      await fixturePool.query(`
        INSERT INTO public.eper_workflow_role_definition (
          tenant_id, application_id, role_id, name,
          description, permissions, role_status,
          created_by, updated_by
        )
        VALUES ($1, $2, $3, $4, $5, $6::jsonb, 'active', $7, $7)
      `, [
        scope.tenantId,
        scope.applicationId,
        scope.roleId,
        "F-023 live authorization fixture",
        "Disposable integration-test role",
        JSON.stringify(permissions),
        auditActor,
      ]);

      await fixturePool.query(`
        INSERT INTO public.eper_workflow_actor_role_assignment (
          tenant_id, application_id, actor_id, role_id,
          assignment_status, assigned_by, updated_by
        )
        VALUES ($1, $2, $3, $4, 'active', $5, $5)
      `, [
        scope.tenantId,
        scope.applicationId,
        scope.actorId,
        scope.roleId,
        auditActor,
      ]);

      t.diagnostic(
        `Disposable F-023 fixture: ${scope.tenantId}`,
      );

      await t.test("direct function execution without SET ROLE is denied", async () => {
        await assert.rejects(
          invokeAuthorization(
            runtimePool,
            scope,
            "peripheral.register",
            { setRole: false },
          ),
          error => error.code === "42501",
        );
      });

      await t.test("all five assigned peripheral permissions are allowed", async () => {
        for (const permission of permissions) {
          await invokeAuthorization(runtimePool, scope, permission, {
            readOnly: permission === "peripheral.read",
          });
        }
      });

      await t.test("read authorization works in a read-only transaction", async () => {
        await invokeAuthorization(
          runtimePool,
          scope,
          "peripheral.read",
          { readOnly: true },
        );
      });

      await t.test("unassigned actor is denied", async () => {
        await expectForbidden(
          runtimePool,
          {
            ...scope,
            actorId: `f023-unassigned-${suffix}`,
          },
          "peripheral.register",
        );
      });

      await t.test("permission missing from assigned role is denied", async () => {
        await fixturePool.query(`
          UPDATE public.eper_workflow_role_definition
             SET permissions = $4::jsonb,
                 version = version + 1,
                 updated_at = now(),
                 updated_by = $5
           WHERE tenant_id = $1
             AND application_id = $2
             AND role_id = $3
        `, [
          scope.tenantId,
          scope.applicationId,
          scope.roleId,
          JSON.stringify(permissions.filter(
            permission => permission !== "peripheral.configure",
          )),
          auditActor,
        ]);

        try {
          await expectForbidden(
            runtimePool,
            scope,
            "peripheral.configure",
          );
        } finally {
          await fixturePool.query(`
            UPDATE public.eper_workflow_role_definition
               SET permissions = $4::jsonb,
                   version = version + 1,
                   updated_at = now(),
                   updated_by = $5
             WHERE tenant_id = $1
               AND application_id = $2
               AND role_id = $3
          `, [
            scope.tenantId,
            scope.applicationId,
            scope.roleId,
            JSON.stringify(permissions),
            auditActor,
          ]);
        }
      });

      await t.test("revoked tenant application assignment is denied", async () => {
        await fixturePool.query(`
          UPDATE public.eper_tenant_application_assignment
             SET assignment_status = 'revoked',
                 revoked_at = now(),
                 revoked_by = $3,
                 updated_at = now(),
                 updated_by = $3
           WHERE tenant_id = $1 AND application_id = $2
        `, [scope.tenantId, scope.applicationId, auditActor]);

        try {
          await expectForbidden(
            runtimePool,
            scope,
            "peripheral.register",
          );
        } finally {
          await fixturePool.query(`
            UPDATE public.eper_tenant_application_assignment
               SET assignment_status = 'active',
                   revoked_at = NULL,
                   revoked_by = NULL,
                   updated_at = now(),
                   updated_by = $3
             WHERE tenant_id = $1 AND application_id = $2
          `, [scope.tenantId, scope.applicationId, auditActor]);
        }
      });

      await t.test("revoked actor application assignment is denied", async () => {
        await fixturePool.query(`
          UPDATE public.eper_actor_application_assignment
             SET assignment_status = 'revoked',
                 revoked_at = now(),
                 revoked_by = $4,
                 updated_at = now(),
                 updated_by = $4
           WHERE tenant_id = $1
             AND actor_id = $2
             AND application_id = $3
        `, [
          scope.tenantId,
          scope.actorId,
          scope.applicationId,
          auditActor,
        ]);

        try {
          await expectForbidden(
            runtimePool,
            scope,
            "peripheral.register",
          );
        } finally {
          await fixturePool.query(`
            UPDATE public.eper_actor_application_assignment
               SET assignment_status = 'active',
                   revoked_at = NULL,
                   revoked_by = NULL,
                   updated_at = now(),
                   updated_by = $4
             WHERE tenant_id = $1
               AND actor_id = $2
               AND application_id = $3
          `, [
            scope.tenantId,
            scope.actorId,
            scope.applicationId,
            auditActor,
          ]);
        }
      });

      await t.test("revoked actor role assignment is denied", async () => {
        await fixturePool.query(`
          UPDATE public.eper_workflow_actor_role_assignment
             SET assignment_status = 'revoked',
                 revoked_at = now(),
                 revoked_by = $5,
                 updated_at = now(),
                 updated_by = $5
           WHERE tenant_id = $1
             AND application_id = $2
             AND actor_id = $3
             AND role_id = $4
        `, [
          scope.tenantId,
          scope.applicationId,
          scope.actorId,
          scope.roleId,
          auditActor,
        ]);

        try {
          await expectForbidden(
            runtimePool,
            scope,
            "peripheral.register",
          );
        } finally {
          await fixturePool.query(`
            UPDATE public.eper_workflow_actor_role_assignment
               SET assignment_status = 'active',
                   revoked_at = NULL,
                   revoked_by = NULL,
                   updated_at = now(),
                   updated_by = $5
             WHERE tenant_id = $1
               AND application_id = $2
               AND actor_id = $3
               AND role_id = $4
          `, [
            scope.tenantId,
            scope.applicationId,
            scope.actorId,
            scope.roleId,
            auditActor,
          ]);
        }
      });

      await t.test("disabled workflow role is denied", async () => {
        await fixturePool.query(`
          UPDATE public.eper_workflow_role_definition
             SET role_status = 'disabled',
                 version = version + 1,
                 updated_at = now(),
                 updated_by = $4
           WHERE tenant_id = $1
             AND application_id = $2
             AND role_id = $3
        `, [
          scope.tenantId,
          scope.applicationId,
          scope.roleId,
          auditActor,
        ]);

        try {
          await expectForbidden(
            runtimePool,
            scope,
            "peripheral.register",
          );
        } finally {
          await fixturePool.query(`
            UPDATE public.eper_workflow_role_definition
               SET role_status = 'active',
                   version = version + 1,
                   updated_at = now(),
                   updated_by = $4
             WHERE tenant_id = $1
               AND application_id = $2
               AND role_id = $3
          `, [
            scope.tenantId,
            scope.applicationId,
            scope.roleId,
            auditActor,
          ]);
        }
      });

      await t.test("invalid scope and permission are rejected", async () => {
        await assert.rejects(
          invokeAuthorization(
            runtimePool,
            { ...scope, tenantId: "invalid tenant" },
            "peripheral.register",
          ),
          error => error.message.includes(
            "EPER_PERIPHERAL_AUTHORIZATION_SCOPE_INVALID",
          ),
        );

        await assert.rejects(
          invokeAuthorization(
            runtimePool,
            scope,
            "peripheral.delete",
          ),
          error => error.message.includes(
            "EPER_PERIPHERAL_AUTHORIZATION_PERMISSION_INVALID",
          ),
        );
      });
    } catch (error) {
      primaryError = error;
      throw error;
    } finally {
      const cleanupErrors = [];

      try {
        if (fixtureSetupStarted) {
          const cleanupSteps = [
            {
              sql: `DELETE FROM public.eper_workflow_actor_role_assignment
                     WHERE tenant_id = $1 AND application_id = $2
                       AND actor_id = $3 AND role_id = $4`,
              values: [scope.tenantId, scope.applicationId, scope.actorId, scope.roleId],
            },
            {
              sql: `DELETE FROM public.eper_workflow_role_definition
                     WHERE tenant_id = $1 AND application_id = $2 AND role_id = $3`,
              values: [scope.tenantId, scope.applicationId, scope.roleId],
            },
            {
              sql: `DELETE FROM public.eper_actor_application_assignment
                     WHERE tenant_id = $1 AND actor_id = $2 AND application_id = $3`,
              values: [scope.tenantId, scope.actorId, scope.applicationId],
            },
            {
              sql: `DELETE FROM public.eper_tenant_application_assignment
                     WHERE tenant_id = $1 AND application_id = $2`,
              values: [scope.tenantId, scope.applicationId],
            },
          ];

          for (const step of cleanupSteps) {
            try {
              await fixturePool.query(step.sql, step.values);
            } catch (error) {
              cleanupErrors.push(error);
            }
          }
        }
      } finally {
        const closeResults = await Promise.allSettled([
          runtimePool.end(),
          fixturePool.end(),
        ]);

        for (const result of closeResults) {
          if (result.status === "rejected") {
            cleanupErrors.push(result.reason);
          }
        }
      }

      if (cleanupErrors.length > 0) {
        if (primaryError) {
          primaryError.cleanupErrors = cleanupErrors;
        } else {
          throw new AggregateError(
            cleanupErrors,
            "F-023 live-test fixture cleanup failed",
          );
        }
      }
    }
  },
);
