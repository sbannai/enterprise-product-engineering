import test from "node:test";
import assert from "node:assert/strict";
import {
  getMigrationChecksums,
  isMigrationChecksumCompatible,
  assertMigrationBaseline,
} from "../scripts/migrate-payments.mjs";

test("migration checksums are stable across LF and CRLF line endings", () => {
  const lf = "CREATE TABLE example (id INTEGER);\nINSERT INTO example VALUES (1);\n";
  const crlf = lf.replace(/\n/g, "\r\n");

  const lfChecksums = getMigrationChecksums(lf);
  const crlfChecksums = getMigrationChecksums(crlf);

  assert.notEqual(lfChecksums.rawSha256, crlfChecksums.rawSha256);
  assert.equal(lfChecksums.canonicalSha256, crlfChecksums.canonicalSha256);
});

test("canonical migration checksum still detects SQL content changes", () => {
  const original = "CREATE TABLE example (id INTEGER);\n";
  const changed = "CREATE TABLE example (id BIGINT);\n";

  assert.notEqual(
    getMigrationChecksums(original).canonicalSha256,
    getMigrationChecksums(changed).canonicalSha256
  );
});

test("canonical migration checksum handles mixed line endings", () => {
  const lf = "SELECT 1;\nSELECT 2;\n";
  const mixed = "SELECT 1;\r\nSELECT 2;\n";
  const crlf = "SELECT 1;\r\nSELECT 2;\r\n";

  assert.equal(
    getMigrationChecksums(lf).canonicalSha256,
    getMigrationChecksums(mixed).canonicalSha256
  );
  assert.equal(
    getMigrationChecksums(mixed).canonicalSha256,
    getMigrationChecksums(crlf).canonicalSha256
  );
});

test("line endings inside single-quoted SQL values remain checksum-significant", () => {
  const lf = "INSERT INTO example VALUES ('first line\nsecond line');\n";
  const crlf = lf.replace(/\n/g, "\r\n");
  const changed = "INSERT INTO example VALUES ('first line\nchanged line');\n";

  assert.notEqual(
    getMigrationChecksums(lf).canonicalSha256,
    getMigrationChecksums(crlf).canonicalSha256
  );
  assert.notEqual(
    getMigrationChecksums(lf).canonicalSha256,
    getMigrationChecksums(changed).canonicalSha256
  );
});

test("line endings inside dollar-quoted SQL bodies remain checksum-significant", () => {
  const lf = "DO $body$BEGIN\n  PERFORM 1;\nEND$body$;\n";
  const crlf = lf.replace(/\n/g, "\r\n");

  assert.notEqual(
    getMigrationChecksums(lf).canonicalSha256,
    getMigrationChecksums(crlf).canonicalSha256
  );
});

test("quote characters inside SQL comments do not affect line-ending normalization", () => {
  const lf = `-- comment with ' and " quotes\nSELECT 1;\n`;
  const crlf = lf.replace(/\n/g, "\r\n");

  assert.equal(
    getMigrationChecksums(lf).canonicalSha256,
    getMigrationChecksums(crlf).canonicalSha256
  );
});

test("existing raw migration checksum remains compatible", () => {
  const sql = "CREATE TABLE example (id INTEGER);\n";
  const checksums = getMigrationChecksums(sql);
  assert.equal(isMigrationChecksumCompatible(checksums.rawSha256, checksums), true);
});

test("existing canonical migration checksum remains compatible", () => {
  const sql = "CREATE TABLE example (id INTEGER);\n";
  const checksums = getMigrationChecksums(sql);
  assert.equal(isMigrationChecksumCompatible(checksums.canonicalSha256, checksums), true);
});

test("legacy whole-file canonical checksum remains compatible", () => {
  const sql = "CREATE TABLE example (id INTEGER);\\n";
  const checksums = getMigrationChecksums(sql);

  assert.equal(
    isMigrationChecksumCompatible(checksums.legacyCanonicalSha256, checksums),
    true
  );
});

test("canonical checksum is accepted for a non-payment migration", () => {
  const sql = "CREATE TABLE eper_audit_events (id INTEGER);\n";
  const checksums = getMigrationChecksums(sql);
  assert.equal(isMigrationChecksumCompatible(checksums.canonicalSha256, checksums), true);
});

test("genuine SQL content changes are rejected", () => {
  const original = getMigrationChecksums("CREATE TABLE example (id INTEGER);\n");
  const changed = getMigrationChecksums("CREATE TABLE example (id BIGINT);\n");
  assert.equal(isMigrationChecksumCompatible(original.canonicalSha256, changed), false);
});

test("dollar quote markers inside identifiers do not disable line-ending normalization", () => {
  const lf = "SELECT foo$tag$;\nSELECT 1;\n";
  const crlf = lf.replace(/\n/g, "\r\n");

  assert.equal(
    getMigrationChecksums(lf).canonicalSha256,
    getMigrationChecksums(crlf).canonicalSha256
  );
});


function createBaselineFixture() {
  const hash = "a".repeat(64);
  return {
    family: "payments",
    names: ["001_example.sql"],
    checksums: { "001_example.sql": hash },
    baseline: {
      version: 1,
      algorithm: "eper-sql-aware-sha256-v1",
      status: "approved",
      approval: { approved: true },
      entries: {
        payments: { "001_example.sql": hash },
      },
    },
  };
}

test("baseline validation accepts an approved matching migration set", () => {
  const fixture = createBaselineFixture();
  assert.deepEqual(
    assertMigrationBaseline(fixture),
    ["001_example.sql"]
  );
});

test("baseline validation rejects changed migration SQL", () => {
  const fixture = createBaselineFixture();
  fixture.checksums["001_example.sql"] = "b".repeat(64);

  assert.throws(
    () => assertMigrationBaseline(fixture),
    /EPER_MIGRATION_BASELINE_CHECKSUM_MISMATCH:payments:001_example.sql/
  );
});

test("baseline validation rejects a missing migration file", () => {
  const fixture = createBaselineFixture();
  fixture.names = [];

  assert.throws(
    () => assertMigrationBaseline(fixture),
    /EPER_MIGRATION_BASELINE_FILE_SET_MISMATCH:payments/
  );
});

test("baseline validation rejects an unexpected migration file", () => {
  const fixture = createBaselineFixture();
  fixture.names.push("002_unexpected.sql");
  fixture.checksums["002_unexpected.sql"] = "c".repeat(64);

  assert.throws(
    () => assertMigrationBaseline(fixture),
    /EPER_MIGRATION_BASELINE_FILE_SET_MISMATCH:payments/
  );
});

test("baseline validation rejects an unapproved baseline", () => {
  const fixture = createBaselineFixture();
  fixture.baseline.status = "candidate-requires-review";
  fixture.baseline.approval.approved = false;

  assert.throws(
    () => assertMigrationBaseline(fixture),
    /EPER_MIGRATION_BASELINE_INVALID/
  );
});
