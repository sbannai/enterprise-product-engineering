#!/usr/bin/env node
import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const here = dirname(fileURLToPath(import.meta.url));
const migrationDirectory = join(here, "..", "packages", "payments", "migrations");
const connectionString = process.env.EPER_PAYMENT_DATABASE_URL ?? process.env.DATABASE_URL ?? "";

// Normalize SQL line endings without changing newline bytes inside quoted
// values or identifiers. Existing LF and CRLF ledger digests remain valid
// where line endings are only formatting differences.
function normalizeSqlLineEndings(sql) {
  let normalized = "";
  let index = 0;

  while (index < sql.length) {
    if (sql.startsWith("--", index)) {
      normalized += "--";
      index += 2;
      while (index < sql.length && sql[index] !== "\n" && sql[index] !== "\r") {
        normalized += sql[index++];
      }
      continue;
    }

    if (sql.startsWith("/*", index)) {
      let depth = 1;
      normalized += "/*";
      index += 2;
      while (index < sql.length && depth > 0) {
        if (sql.startsWith("/*", index)) {
          normalized += "/*";
          index += 2;
          depth += 1;
        } else if (sql.startsWith("*/", index)) {
          normalized += "*/";
          index += 2;
          depth -= 1;
        } else if (sql[index] === "\r" || sql[index] === "\n") {
          if (sql[index] === "\r" && sql[index + 1] === "\n") index += 1;
          normalized += "\r\n";
          index += 1;
        } else {
          normalized += sql[index++];
        }
      }
      continue;
    }

    const previousChar = index > 0 ? sql[index - 1] : "";
    const dollarQuoteCanStart =
      !previousChar || !/[A-Za-z0-9_$]/.test(previousChar);

    const dollarDelimiter = dollarQuoteCanStart
      ? sql.slice(index).match(/^\$([A-Za-z_][A-Za-z0-9_]*|)\$/)?.[0]
      : undefined;
    if (dollarDelimiter) {
      const closingIndex = sql.indexOf(dollarDelimiter, index + dollarDelimiter.length);
      if (closingIndex === -1) {
        normalized += sql.slice(index);
        break;
      }
      const end = closingIndex + dollarDelimiter.length;
      normalized += sql.slice(index, end);
      index = end;
      continue;
    }

    if (sql[index] === "'" || sql[index] === '"') {
      const quote = sql[index];
      const escapeString =
        quote === "'" && /(?:^|[^A-Za-z0-9_$])[eE]$/.test(normalized);
      normalized += sql[index++];

      while (index < sql.length) {
        const char = sql[index];
        normalized += char;
        index += 1;

        if (escapeString && char === "\\" && index < sql.length) {
          normalized += sql[index++];
          continue;
        }

        if (char === quote) {
          if (sql[index] === quote) {
            normalized += sql[index++];
          } else {
            break;
          }
        }
      }
      continue;
    }

    if (sql[index] === "\r" || sql[index] === "\n") {
      if (sql[index] === "\r" && sql[index + 1] === "\n") index += 1;
      normalized += "\r\n";
      index += 1;
      continue;
    }

    normalized += sql[index++];
  }

  return normalized;
}

export function getMigrationChecksums(sql) {
  const rawSha256 = createHash("sha256").update(sql, "utf8").digest("hex");
  const legacyCanonicalSql = sql.replace(/\r\n|\n|\r/g, "\r\n");
  const legacyCanonicalSha256 = createHash("sha256")
    .update(legacyCanonicalSql, "utf8")
    .digest("hex");
  const canonicalSql = normalizeSqlLineEndings(sql);
  const canonicalSha256 = createHash("sha256")
    .update(canonicalSql, "utf8")
    .digest("hex");

  return { rawSha256, legacyCanonicalSha256, canonicalSha256 };
}

export function isMigrationChecksumCompatible(recordedSha256, checksums) {
  const recorded = recordedSha256.trim();

  return (
    recorded === checksums.rawSha256 ||
    recorded === checksums.legacyCanonicalSha256 ||
    recorded === checksums.canonicalSha256
  );
}

const migrationFamilies = {
  payments: join(here, "..", "packages", "payments", "migrations"),
  audit: join(here, "..", "packages", "audit", "migrations"),
  identity: join(here, "..", "packages", "identity", "migrations"),
  ticketing: join(here, "..", "packages", "ticketing", "migrations"),
  campaign_scheduler: join(here, "..", "packages", "campaign-scheduler", "migrations"),
  capabilities: join(here, "..", "packages", "capabilities", "migrations"),
  application_data: join(here, "..", "packages", "application-data", "migrations"),
  workflows: join(here, "..", "packages", "workflows", "migrations"),
};

const baselinePath = join(here, "migration-checksums.baseline.json");
const migrationNamePattern = /^\d{3}_[a-z0-9_]+\.sql$/;

export function assertMigrationBaseline({ family, names, checksums, baseline }) {
  if (
    baseline?.version !== 1 ||
    baseline?.algorithm !== "eper-sql-aware-sha256-v1" ||
    baseline?.status !== "approved" ||
    baseline?.approval?.approved !== true
  ) {
    throw new Error("EPER_MIGRATION_BASELINE_INVALID");
  }

  const entries = baseline.entries?.[family];
  if (!entries || typeof entries !== "object" || Array.isArray(entries)) {
    throw new Error(`EPER_MIGRATION_BASELINE_FAMILY_INVALID:${family}`);
  }

  const actualNames = [...names].sort();
  const expectedNames = Object.keys(entries).sort();

  if (
    actualNames.length !== expectedNames.length ||
    actualNames.some((name, index) => name !== expectedNames[index])
  ) {
    throw new Error(`EPER_MIGRATION_BASELINE_FILE_SET_MISMATCH:${family}`);
  }

  for (const name of expectedNames) {
    const expectedHash = entries[name];
    const actualHash = checksums[name];

    if (
      typeof expectedHash !== "string" ||
      !/^[a-f0-9]{64}$/.test(expectedHash) ||
      typeof actualHash !== "string" ||
      actualHash !== expectedHash
    ) {
      throw new Error(`EPER_MIGRATION_BASELINE_CHECKSUM_MISMATCH:${family}:${name}`);
    }
  }

  return actualNames;
}

export async function validateMigrationBaseline(directory) {
  const resolvedDirectory = resolve(directory);
  const family = Object.entries(migrationFamilies).find(
    ([, canonicalDirectory]) => resolve(canonicalDirectory) === resolvedDirectory,
  )?.[0];

  // Temporary directories used by integration tests deliberately retain
  // the runner's ledger-only behavior.
  if (!family) return null;

  const baseline = JSON.parse(await readFile(baselinePath, "utf8"));
  const names = (await readdir(resolvedDirectory))
    .filter((name) => migrationNamePattern.test(name))
    .sort();

  if (names.length === 0) {
    throw new Error("EPER_PAYMENT_MIGRATIONS_NOT_FOUND");
  }

  const checksums = {};
  for (const name of names) {
    const sql = await readFile(join(resolvedDirectory, name), "utf8");
    checksums[name] = getMigrationChecksums(sql).canonicalSha256;
  }

  return assertMigrationBaseline({ family, names, checksums, baseline });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!connectionString.trim()) {
    console.error("EPER_PAYMENT_DATABASE_URL_REQUIRED");
    process.exitCode = 1;
  } else {
    await runMigrations(connectionString);
  }
}

export async function runMigrations(connectionString, options = {}) {
  const directory = resolve(options.directory ?? migrationDirectory);

  // Validate canonical production migration files before opening a database
  // connection or consulting the applied-migration ledger.
  const baselineNames = await validateMigrationBaseline(directory);

  const require = createRequire(import.meta.url);
  const { Client } = require("pg");
  const client = new Client({
    connectionString,
    application_name: options.applicationName ?? "eper-payment-migrations",
    connectionTimeoutMillis: 5_000,
  });
  const lockName = options.lockName ?? "eper:payment-schema-migrations";
  const ledgerTable = options.ledgerTable ?? "eper_payment_schema_migrations";
  if (!/^[a-z_][a-z0-9_]*$/.test(ledgerTable)) throw new Error("EPER_MIGRATION_LEDGER_TABLE_INVALID");
  let lockAcquired = false;

  try {
    await client.connect();
    await client.query("SELECT pg_advisory_lock(hashtext($1))", [lockName]);
    lockAcquired = true;
    await client.query(`
      CREATE TABLE IF NOT EXISTS ${ledgerTable} (
        migration_name TEXT PRIMARY KEY,
        sha256 CHAR(64) NOT NULL,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    const names = baselineNames ?? (await readdir(directory))
      .filter((name) => migrationNamePattern.test(name))
      .sort();

    if (names.length === 0) throw new Error("EPER_PAYMENT_MIGRATIONS_NOT_FOUND");

    for (const name of names) {
      const sql = await readFile(join(directory, name), "utf8");
      const checksums = getMigrationChecksums(sql);
      const { rawSha256, canonicalSha256 } = checksums;
      const prior = await client.query(
        `SELECT sha256 FROM ${ledgerTable} WHERE migration_name = $1`,
        [name],
      );

      if (prior.rowCount) {
        const recordedSha256 = prior.rows[0].sha256.trim();
        if (!isMigrationChecksumCompatible(recordedSha256, checksums)) {
          throw new Error(`EPER_PAYMENT_MIGRATION_CHECKSUM_MISMATCH:${name}`);
        }
        continue;
      }

      // Migration files retain their standalone BEGIN/COMMIT wrappers for direct
      // psql use. Strip only those outer wrappers so schema changes and the ledger
      // insert commit atomically when run through this deploy-time runner.
      const body = sql
        .replace(/(^|\n)\s*BEGIN\s*;?/i, "$1")
        .replace(/\s*COMMIT\s*;?\s*$/i, "");

      await client.query("BEGIN");
      try {
        await client.query(body);
        await client.query(
          `INSERT INTO ${ledgerTable} (migration_name, sha256) VALUES ($1, $2)`,
          [name, canonicalSha256],
        );
        await client.query("COMMIT");
        console.log(`applied ${name}`);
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
        // Closing the session releases the advisory lock even if unlock fails.
      }
    }
    await client.end();
  }
}
