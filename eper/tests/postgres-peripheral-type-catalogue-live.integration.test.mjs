import test from "node:test";
import assert from "node:assert/strict";
import pg from "pg";
import { randomUUID } from "node:crypto";
import { PostgresPeripheralTypeCatalogueRepository } from "../dist/packages/peripherals/postgres-peripheral-type-catalogue-repository.js";
import { PostgresPeripheralTypeCatalogueResolver } from "../dist/packages/peripherals/postgres-peripheral-type-catalogue-resolver.js";

const { Pool } = pg;

const enabled = process.env.EPER_PERIPHERAL_CATALOGUE_LIVE_TESTS === "1";
const writerPassword = process.env.EPER_PERIPHERAL_TYPE_CATALOGUE_DB_PASSWORD;
const readerPassword = process.env.EPER_PERIPHERAL_TYPE_CATALOGUE_READ_DB_PASSWORD;

test("live PostgreSQL peripheral catalogue lifecycle, resolver visibility and events",
  { skip: !enabled || !writerPassword || !readerPassword },
  async t => {
    const common = {
      host: "127.0.0.1",
      port: 5433,
      database: "eper_test",
      max: 2,
      connectionTimeoutMillis: 5000,
    };

    const writerPool = new Pool({
      ...common,
      user: "eper_peripheral_type_catalogue_login",
      password: writerPassword,
      application_name: "eper-f023-catalogue-live-writer",
    });

    const readerPool = new Pool({
      ...common,
      user: "eper_peripheral_type_catalogue_read_login",
      password: readerPassword,
      application_name: "eper-f023-catalogue-live-reader",
    });

    const suffix = randomUUID().replaceAll("-", "");
    const typeKey = `eper.live.${suffix}`;
    const actorId = "eper-f023-live-test";
    const context = version => ({
      actorId,
      correlationId: `f023-${suffix}-${version}`,
      environment: "sandbox",
    });

    const repository = new PostgresPeripheralTypeCatalogueRepository(writerPool);
    const resolver = new PostgresPeripheralTypeCatalogueResolver(readerPool);

    const schema = {
      type: "object",
      properties: {
        enabled: { type: "boolean" },
        endpoint: { type: "string", minLength: 1 },
      },
      required: ["enabled"],
      additionalProperties: false,
    };

    try {
      t.diagnostic(`Disposable catalogue fixture: ${typeKey}`);

      await t.test("create persists version 1 as DRAFT", async () => {
        const created = await repository.create({
          ...context("create"),
          typeKey,
          displayName: `F023 live fixture ${suffix}`,
          adapterKey: "eper.test.adapter",
          adapterVersion: "1.0.0",
          configurationSchema: schema,
          compatibility: { test: true },
        });

        assert.equal(created.typeKey, typeKey);
        assert.equal(created.schemaVersion, 1);
        assert.equal(created.lifecycleStatus, "ACTIVE");
        assert.equal(created.schemaStatus, "DRAFT");

        assert.equal(
          await resolver.withPublishedSchema(typeKey, 1, async value => value),
          null,
          "draft schema must not be visible to the resolver",
        );
      });

      await t.test("publish version 1 makes it resolver-visible", async () => {
        const published = await repository.publish({
          ...context("publish-v1"),
          typeKey,
          schemaVersion: 1,
        });

        assert.equal(published.schemaStatus, "PUBLISHED");

        const resolved = await resolver.withPublishedSchema(
          typeKey, 1, async value => value,
        );

        assert.ok(resolved);
        assert.equal(resolved.typeKey, typeKey);
        assert.equal(Number(resolved.schemaVersion), 1);
        assert.equal(resolved.adapterKey, "eper.test.adapter");
      });

      await t.test("version 2 remains DRAFT until published", async () => {
        const draft = await repository.createSchemaVersion({
          ...context("draft-v2"),
          typeKey,
          adapterKey: "eper.test.adapter",
          adapterVersion: "1.0.1",
          configurationSchema: schema,
          compatibility: { test: true, revision: 2 },
        });

        assert.equal(draft.schemaVersion, 2);
        assert.equal(draft.schemaStatus, "DRAFT");

        assert.equal(
          await resolver.withPublishedSchema(typeKey, 2, async value => value),
          null,
        );

        assert.ok(
          await resolver.withPublishedSchema(typeKey, 1, async value => value),
          "version 1 remains published while version 2 is a draft",
        );
      });

      await t.test("publishing version 2 deprecates version 1", async () => {
        const published = await repository.publish({
          ...context("publish-v2"),
          typeKey,
          schemaVersion: 2,
        });

        assert.equal(published.schemaVersion, 2);
        assert.equal(published.schemaStatus, "PUBLISHED");

        assert.equal(
          await resolver.withPublishedSchema(typeKey, 1, async value => value),
          null,
          "previous version must no longer resolve",
        );

        assert.ok(
          await resolver.withPublishedSchema(typeKey, 2, async value => value),
          "new published version must resolve",
        );
      });

      await t.test("deprecation is terminal and removes resolver visibility", async () => {
        const deprecated = await repository.deprecate({
          ...context("deprecate"),
          typeKey,
        });

        assert.equal(deprecated.lifecycleStatus, "DEPRECATED");
        assert.equal(deprecated.schemaStatus, "DEPRECATED");

        assert.equal(
          await resolver.withPublishedSchema(typeKey, 2, async value => value),
          null,
        );

        await assert.rejects(
          repository.publish({
            ...context("republish"),
            typeKey,
            schemaVersion: 2,
          }),
          /PERIPHERAL_CATALOGUE_TYPE_DEPRECATED_TERMINAL/,
        );

        const persisted = await repository.get(typeKey);
        assert.equal(persisted.lifecycleStatus, "DEPRECATED");
        assert.equal(persisted.schemaStatus, "DEPRECATED");
      });

      await t.test("five append-only catalogue events are persisted", async () => {
        const client = await writerPool.connect();
        try {
          await client.query("BEGIN");
          await client.query("SET LOCAL ROLE eper_peripheral_type_catalogue_access");
          await client.query(
            "SELECT set_config('eper.platform_admin','true',true)",
          );

          const result = await client.query(
            `SELECT event_type, schema_version
               FROM eper_peripheral_type_catalogue_events
              WHERE type_key = $1
              ORDER BY occurred_at, event_id`,
            [typeKey],
          );

          assert.equal(result.rows.length, 5);
          assert.deepEqual(
            result.rows.map(row => row.event_type).sort(),
            [
              "TYPE_CREATED",
              "SCHEMA_PUBLISHED",
              "SCHEMA_DRAFTED",
              "SCHEMA_PUBLISHED",
              "TYPE_DEPRECATED",
            ].sort(),
          );

          await client.query("ROLLBACK");
        } catch (error) {
          await client.query("ROLLBACK").catch(() => {});
          throw error;
        } finally {
          client.release();
        }
      });
    } finally {
      await Promise.all([writerPool.end(), readerPool.end()]);
    }
  });
