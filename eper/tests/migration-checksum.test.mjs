import test from "node:test";
import assert from "node:assert/strict";
import {
  getMigrationChecksums,
  isMigrationChecksumCompatible,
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
