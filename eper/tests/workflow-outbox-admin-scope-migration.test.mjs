import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

test("workflow outbox admin scope migration matches application identifier contract", async () => {
  const sql = await readFile(
    new URL("../packages/workflows/migrations/034_workflow_outbox_admin_authorization_scope.sql", import.meta.url),
    "utf8",
  );

  assert.equal(
    sql.split("!~ '^[A-Za-z0-9._-]{2,128}$'").length - 1,
    3,
  );

  assert.ok(
    !sql.includes("!~ '^[A-Za-z0-9][A-Za-z0-9._-]{1,127}$'"),
  );

  assert.match(sql, /SECURITY\s+DEFINER/i);
  assert.match(sql, /SET\s+search_path\s*=\s*pg_catalog/i);
  assert.match(sql, /SET\s+row_security\s*=\s*on/i);
  assert.match(sql, /COMMIT;\s*$/i);
});
