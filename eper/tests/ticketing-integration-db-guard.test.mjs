import test from "node:test";
import assert from "node:assert/strict";
import { validateTicketingIntegrationDatabase } from "./ticketing-integration-db-guard.mjs";

const safeEnv = {
  EPER_TICKETING_TEST_ALLOW_MUTATIONS: "1",
  EPER_TICKETING_TEST_DATABASE_URL:
    "postgres://ticket_test:placeholder@127.0.0.1:5432/eper_ticketing_test",
};

test("accepts an explicitly opted-in dedicated loopback database", () => {
  const result = validateTicketingIntegrationDatabase(safeEnv);
  assert.equal(result.databaseName, "eper_ticketing_test");
});

test("accepts an explicitly opted-in IPv6 loopback database", () => {
  const result = validateTicketingIntegrationDatabase({
    ...safeEnv,
    EPER_TICKETING_TEST_DATABASE_URL:
      "postgres://ticket_test:placeholder@[::1]:5432/eper_ticketing_test",
  });
  assert.equal(result.databaseName, "eper_ticketing_test");
});

test("rejects missing mutation opt-in", () => {
  assert.throws(
    () => validateTicketingIntegrationDatabase({
      ...safeEnv,
      EPER_TICKETING_TEST_ALLOW_MUTATIONS: "",
    }),
    /TICKETING_INTEGRATION_MUTATION_OPT_IN_REQUIRED/,
  );
});

test("rejects missing dedicated database URL", () => {
  assert.throws(
    () => validateTicketingIntegrationDatabase({
      EPER_TICKETING_TEST_ALLOW_MUTATIONS: "1",
    }),
    /TICKETING_TEST_DATABASE_URL_REQUIRED/,
  );
});

test("rejects general EPER test databases", () => {
  assert.throws(
    () => validateTicketingIntegrationDatabase({
      ...safeEnv,
      EPER_TICKETING_TEST_DATABASE_URL:
        "postgres://user:secret@127.0.0.1:5432/eper_test_local",
    }),
    /TICKETING_TEST_DATABASE_NOT_DEDICATED/,
  );
});

test("rejects remote database hosts", () => {
  assert.throws(
    () => validateTicketingIntegrationDatabase({
      ...safeEnv,
      EPER_TICKETING_TEST_DATABASE_URL:
        "postgres://user:secret@db.example.test:5432/eper_ticketing_test",
    }),
    /TICKETING_TEST_DATABASE_HOST_NOT_LOOPBACK/,
  );
});

test("rejects query overrides and fragments", () => {
  for (const suffix of ["?host=203.0.113.8", "#remote"]) {
    assert.throws(
      () => validateTicketingIntegrationDatabase({
        ...safeEnv,
        EPER_TICKETING_TEST_DATABASE_URL:
          safeEnv.EPER_TICKETING_TEST_DATABASE_URL + suffix,
      }),
      /TICKETING_TEST_DATABASE_URL_OPTIONS_UNSUPPORTED/,
    );
  }
});

test("rejects non-PostgreSQL protocols", () => {
  assert.throws(
    () => validateTicketingIntegrationDatabase({
      ...safeEnv,
      EPER_TICKETING_TEST_DATABASE_URL:
        "https://127.0.0.1/eper_ticketing_test",
    }),
    /TICKETING_TEST_DATABASE_PROTOCOL_INVALID/,
  );
});
