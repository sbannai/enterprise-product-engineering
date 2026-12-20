import test from "node:test";
import assert from "node:assert/strict";
import { validateCapabilityLiveDatabase } from "./capability-live-db-guard.mjs";

const safeEnv = {
  EPER_CAPABILITY_TEST_ALLOW_MUTATIONS: "1",
  EPER_CAPABILITY_TEST_DATABASE_URL:
    "postgres://cap_test:placeholder@127.0.0.1:5432/eper_capability_test",
};

test("accepts an explicitly opted-in dedicated loopback database", () => {
  const result = validateCapabilityLiveDatabase(safeEnv);
  assert.equal(result.databaseName, "eper_capability_test");
  assert.equal(result.connectionString, safeEnv.EPER_CAPABILITY_TEST_DATABASE_URL);
});

test("accepts IPv6 loopback", () => {
  const result = validateCapabilityLiveDatabase({
    ...safeEnv,
    EPER_CAPABILITY_TEST_DATABASE_URL:
      "postgres://cap_test:placeholder@[::1]:5432/eper_capability_test",
  });
  assert.equal(result.databaseName, "eper_capability_test");
});

test("requires explicit mutation opt-in", () => {
  assert.throws(() => validateCapabilityLiveDatabase({
    ...safeEnv, EPER_CAPABILITY_TEST_ALLOW_MUTATIONS: "",
  }), /CAPABILITY_LIVE_MUTATION_OPT_IN_REQUIRED/);
});

test("requires a dedicated database URL", () => {
  assert.throws(() => validateCapabilityLiveDatabase({
    EPER_CAPABILITY_TEST_ALLOW_MUTATIONS: "1",
  }), /CAPABILITY_LIVE_TEST_DATABASE_URL_REQUIRED/);
});

test("rejects general EPER databases", () => {
  assert.throws(() => validateCapabilityLiveDatabase({
    ...safeEnv,
    EPER_CAPABILITY_TEST_DATABASE_URL: "postgres://cap_test:placeholder@127.0.0.1:5432/eper",
  }), /CAPABILITY_LIVE_TEST_DATABASE_NOT_DEDICATED/);
});

test("rejects remote database hosts", () => {
  assert.throws(() => validateCapabilityLiveDatabase({
    ...safeEnv,
    EPER_CAPABILITY_TEST_DATABASE_URL: "postgres://cap_test:placeholder@db.example.test:5432/eper_capability_test",
  }), /CAPABILITY_LIVE_TEST_DATABASE_HOST_NOT_LOOPBACK/);
});

test("rejects query overrides and fragments", () => {
  for (const suffix of ["?host=203.0.113.8", "#remote"]) {
    assert.throws(() => validateCapabilityLiveDatabase({
      ...safeEnv,
      EPER_CAPABILITY_TEST_DATABASE_URL: safeEnv.EPER_CAPABILITY_TEST_DATABASE_URL + suffix,
    }), /CAPABILITY_LIVE_TEST_DATABASE_URL_OPTIONS_UNSUPPORTED/);
  }
});

test("rejects non-PostgreSQL protocols", () => {
  assert.throws(() => validateCapabilityLiveDatabase({
    ...safeEnv,
    EPER_CAPABILITY_TEST_DATABASE_URL: "https://127.0.0.1/eper_capability_test",
  }), /CAPABILITY_LIVE_TEST_DATABASE_PROTOCOL_INVALID/);
});

test("rejects malformed database names", () => {
  assert.throws(() => validateCapabilityLiveDatabase({
    ...safeEnv,
    EPER_CAPABILITY_TEST_DATABASE_URL: "postgres://cap_test:placeholder@127.0.0.1:5432/",
  }), /CAPABILITY_LIVE_TEST_DATABASE_NAME_INVALID/);
});
