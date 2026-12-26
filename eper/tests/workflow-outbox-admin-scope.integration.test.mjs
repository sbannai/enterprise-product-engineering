import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";

const require = createRequire(import.meta.url);
const { Pool } = require("pg");

const connectionString =
  process.env.EPER_WORKFLOW_OUTBOX_ADMIN_DATABASE_URL;

test(
  "admin authorization accepts punctuation-leading identifiers allowed by API validation",
  { skip: !connectionString },
  async () => {
    const pool = new Pool({
      connectionString,
      max: 1,
      connectionTimeoutMillis: 5000,
      statement_timeout: 5000,
      application_name: "eper-workflow-outbox-admin-scope-contract-test",
    });

    try {
      const identity = await pool.query(
        "SELECT session_user AS login_role"
      );
      assert.equal(identity.rows[0].login_role, "eper_outbox_admin");

      for (const field of ["tenant_id", "application_id", "actor_id"]) {
        for (const identifier of [".a", "_a", "-a"]) {
          const scope = {
            tenant_id: "tenant-not-assigned",
            application_id: "application-not-assigned",
            actor_id: "actor-not-assigned",
          };

          scope[field] = identifier;

          await assert.rejects(
            pool.query(
              "SELECT public.eper_assert_workflow_outbox_admin_authorized($1::varchar, $2::varchar, $3::varchar)",
              [scope.tenant_id, scope.application_id, scope.actor_id],
            ),
            (error) => {
              assert.match(
                error.message,
                /EPER_WORKFLOW_OUTBOX_ADMIN_PERMISSION_DENIED/,
                field + "=" + identifier + " should reach authorization",
              );
              assert.doesNotMatch(
                error.message,
                /EPER_WORKFLOW_OUTBOX_ADMIN_AUTHORIZATION_SCOPE_INVALID/,
              );
              return true;
            },
          );
        }
      }
    } finally {
      await pool.end();
    }
  },
);
