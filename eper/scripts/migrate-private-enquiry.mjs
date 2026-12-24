#!/usr/bin/env node
import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const here = dirname(fileURLToPath(import.meta.url));
const migrationDirectory = join(
  here,
  "..",
  "packages",
  "private-enquiry",
  "migrations",
);
const migrationNamePattern = /^\\d{3}_[a-z0-9_]+\\.sql$/;
const ledgerTable = "public.private_enquiry_schema_migrations";
const lockName = "eper:private-enquiry-schema-migrations";

export function getMigrationChecksum(sql) {
  return createHash("sha256").update(sql, "utf8").digest("hex");
}

export function isMigrationChecksumValid(recordedChecksum, currentChecksum) {
  return (
    typeof recordedChecksum === "string" &&
    /^[a-f0-9]{64}$/.test(recordedChecksum.trim()) &&
    recordedChecksum.trim() === currentChecksum
  );
}

export async function runMigrations(connectionString, options = {}) {
  if (typeof connectionString !== "string" || !connectionString.trim()) {
    throw new Error("EPER_PRIVATE_ENQUIRY_DATABASE_URL_REQUIRED");
  }

  const directory = resolve(options.directory ?? migrationDirectory);
  const names = (await readdir(directory))
    .filter((name) => migrationNamePattern.test(name))
    .sort();

  if (names.length === 0) {
    throw new Error("EPER_PRIVATE_ENQUIRY_MIGRATIONS_NOT_FOUND");
  }

  const require = createRequire(import.meta.url);
  const { Client } = require("pg");
  const client = new Client({
    connectionString,
    application_name: options.applicationName ?? "eper-private-enquiry-migrations",
    connectionTimeoutMillis: 5_000,
  });

  let lockAcquired = false;
  try {
    await client.connect();
    await client.query("SELECT pg_advisory_lock(hashtext($1))", [lockName]);
    lockAcquired = true;

    await client.query(`
      CREATE TABLE IF NOT EXISTS ${ledgerTable} (
        migration_name TEXT PRIMARY KEY,
        sha256 CHAR(64) NOT NULL
          CHECK (sha256 ~ '^[a-f0-9]{64}$'),
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    for (const name of names) {
      const sql = await readFile(join(directory, name), "utf8");
      const checksum = getMigrationChecksum(sql);
      const prior = await client.query(
        `SELECT sha256 FROM ${ledgerTable} WHERE migration_name = $1`,
        [name],
      );

      if (prior.rowCount > 0) {
        if (!isMigrationChecksumValid(prior.rows[0].sha256, checksum)) {
          throw new Error(
            `EPER_PRIVATE_ENQUIRY_MIGRATION_CHECKSUM_MISMATCH:${name}`,
          );
        }
        process.stdout.write(`PRIVATE_ENQUIRY_MIGRATION_ALREADY_APPLIED:${name}\\n`);
        continue;
      }

      await client.query("BEGIN");
      try {
        await client.query(sql);
        await client.query(
          `INSERT INTO ${ledgerTable} (migration_name, sha256)
           VALUES ($1, $2)`,
          [name, checksum],
        );
        await client.query("COMMIT");
        process.stdout.write(`PRIVATE_ENQUIRY_MIGRATION_APPLIED:${name}\\n`);
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      }
    }
  } finally {
    if (lockAcquired) {
      try {
        await client.query("SELECT pg_advisory_unlock(hashtext($1))", [lockName]);
      } catch {
        // Closing the connection also releases the session-level advisory lock.
      }
    }
    await client.end().catch(() => {});
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const connectionString = process.env.EPER_PRIVATE_ENQUIRY_DATABASE_URL?.trim();
  if (!connectionString) {
    console.error("EPER_PRIVATE_ENQUIRY_DATABASE_URL_REQUIRED");
    process.exitCode = 1;
  } else {
    try {
      await runMigrations(connectionString);
    } catch (error) {
      const code =
        error instanceof Error && /^EPER_PRIVATE_ENQUIRY_[A-Z0-9_:]+$/.test(error.message)
          ? error.message
          : "EPER_PRIVATE_ENQUIRY_MIGRATION_FAILED";
      console.error(code);
      process.exitCode = 1;
    }
  }
}
