export function validateCapabilityLiveDatabase(env = process.env) {
  const connectionString = env.EPER_CAPABILITY_TEST_DATABASE_URL?.trim();

  if (env.EPER_CAPABILITY_TEST_ALLOW_MUTATIONS !== "1") {
    throw new Error("CAPABILITY_LIVE_MUTATION_OPT_IN_REQUIRED");
  }
  if (!connectionString) {
    throw new Error("CAPABILITY_LIVE_TEST_DATABASE_URL_REQUIRED");
  }

  let parsed;
  try {
    parsed = new URL(connectionString);
  } catch {
    throw new Error("CAPABILITY_LIVE_TEST_DATABASE_URL_INVALID");
  }

  if (!["postgres:", "postgresql:"].includes(parsed.protocol)) {
    throw new Error("CAPABILITY_LIVE_TEST_DATABASE_PROTOCOL_INVALID");
  }
  if (parsed.search || parsed.hash) {
    throw new Error("CAPABILITY_LIVE_TEST_DATABASE_URL_OPTIONS_UNSUPPORTED");
  }
  if (!new Set(["localhost", "127.0.0.1", "::1", "[::1]"]).has(parsed.hostname)) {
    throw new Error("CAPABILITY_LIVE_TEST_DATABASE_HOST_NOT_LOOPBACK");
  }

  let databaseName;
  try {
    databaseName = decodeURIComponent(parsed.pathname.slice(1));
  } catch {
    throw new Error("CAPABILITY_LIVE_TEST_DATABASE_NAME_INVALID");
  }
  if (!databaseName || /[\\/]/.test(databaseName)) {
    throw new Error("CAPABILITY_LIVE_TEST_DATABASE_NAME_INVALID");
  }
  if (!databaseName.endsWith("_capability_test")) {
    throw new Error("CAPABILITY_LIVE_TEST_DATABASE_NOT_DEDICATED");
  }

  return { connectionString, databaseName };
}
