#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const here = dirname(fileURLToPath(import.meta.url));
const connectionString = process.env.EPER_PRIVATE_ENQUIRY_DATABASE_URL?.trim();
if (!connectionString) {
  console.error("EPER_PRIVATE_ENQUIRY_DATABASE_URL_REQUIRED");
  process.exitCode = 1;
} else {
  const require = createRequire(import.meta.url);
  const { Client } = require("pg");
  const client = new Client({
    connectionString,
    application_name: "eper-private-enquiry-migrations",
    connectionTimeoutMillis: 5000,
  });
  try {
    await client.connect();
    await client.query("SELECT pg_advisory_lock(hashtext('eper:private-enquiry-schema-migrations'))");
    const sql = await readFile(join(here, "..", "packages", "private-enquiry", "migrations", "001_public_website_enquiries.sql"), "utf8");
    await client.query("BEGIN");
    try {
      await client.query(sql);
      await client.query("COMMIT");
      process.stdout.write("PRIVATE_ENQUIRY_MIGRATION_APPLIED\n");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    }
  } catch {
    console.error("PRIVATE_ENQUIRY_MIGRATION_FAILED");
    process.exitCode = 1;
  } finally {
    try {
      await client.query("SELECT pg_advisory_unlock(hashtext('eper:private-enquiry-schema-migrations'))");
    } catch {}
    await client.end().catch(() => {});
  }
}
