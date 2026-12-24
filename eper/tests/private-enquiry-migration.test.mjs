import test from "node:test";
import assert from "node:assert/strict";
import {
  getMigrationChecksum,
  isMigrationChecksumValid,
} from "../scripts/migrate-private-enquiry.mjs";

test("private-enquiry migration checksum is deterministic SHA-256", () => {
  const sql = "CREATE TABLE example (id integer);\n";
  const checksum = getMigrationChecksum(sql);

  assert.match(checksum, /^[a-f0-9]{64}$/);
  assert.equal(getMigrationChecksum(sql), checksum);
});

test("private-enquiry migration checksum rejects changed SQL", () => {
  const original = "CREATE TABLE example (id integer);\n";
  const changed = "CREATE TABLE example (id bigint);\n";
  const recorded = getMigrationChecksum(original);

  assert.equal(
    isMigrationChecksumValid(recorded, getMigrationChecksum(original)),
    true,
  );
  assert.equal(
    isMigrationChecksumValid(recorded, getMigrationChecksum(changed)),
    false,
  );
});

test("private-enquiry migration checksum rejects malformed ledger values", () => {
  const current = getMigrationChecksum("SELECT 1;\n");

  assert.equal(isMigrationChecksumValid(null, current), false);
  assert.equal(isMigrationChecksumValid("not-a-checksum", current), false);
  assert.equal(isMigrationChecksumValid("a".repeat(64), current), false);
});
