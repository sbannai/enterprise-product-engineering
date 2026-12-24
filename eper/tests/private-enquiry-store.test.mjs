import test from "node:test";
import assert from "node:assert/strict";
import { PostgresPublicEnquiryStore } from "../dist/packages/private-enquiry/postgres-public-enquiry-store.js";

test("rate limit uses an atomic PostgreSQL upsert and returns allowed while under the limit", async () => {
  let call;
  const store = new PostgresPublicEnquiryStore({
    connect: async () => ({
      query: async (...args) => {
        call = args;
        return { rowCount: 1, rows: [{ request_count: 3 }] };
      },
      release: () => {},
    }),
  });
  const windowStart = new Date("2026-12-24T00:00:00.000Z");
  assert.equal(await store.consumeRateLimit("a".repeat(64), windowStart, 5), true);
  assert.match(call[0], /ON CONFLICT \(key_hash, window_start\)/);
  assert.match(call[0], /WHERE public_website_enquiry_rate_limits\.request_count < \$3/);
  assert.deepEqual(call[1], ["a".repeat(64), windowStart.toISOString(), 5]);
  assert.doesNotMatch(call[0], /\bDELETE\b|\bTRUNCATE\b/i);
});

test("rate limit returns denied when the atomic upsert affects no row", async () => {
  const store = new PostgresPublicEnquiryStore({
    connect: async () => ({
      query: async () => ({ rowCount: 0, rows: [] }),
      release: () => {},
    }),
  });
  assert.equal(await store.consumeRateLimit("b".repeat(64), new Date(), 5), false);
});

test("runtime rate-limit operations never perform retention cleanup", async () => {
  const calls = [];
  const store = new PostgresPublicEnquiryStore({
    connect: async () => ({
      query: async (sql) => {
        calls.push(sql);
        return { rowCount: 1, rows: [{ request_count: 1 }] };
      },
      release: () => {},
    }),
  });

  for (let i = 0; i < 150; i += 1) {
    assert.equal(
      await store.consumeRateLimit("c".repeat(64), new Date(), 5),
      true,
    );
  }

  assert.equal(calls.length, 150);
  assert.ok(calls.every((sql) => /INSERT INTO public_website_enquiry_rate_limits/i.test(sql)));
  assert.ok(calls.every((sql) => !/\bDELETE\b|\bTRUNCATE\b/i.test(sql)));
});
