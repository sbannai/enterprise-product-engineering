import assert from "node:assert/strict";
import test from "node:test";
import { chmod, mkdtemp, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import {
  assertNodeExecutableVersion,
  CUSTOMER_ASSET_SCAN_CHILD_NODE_EXECUTABLE,
  CUSTOMER_ASSET_SCAN_CHILD_NODE_VERSION,
  CUSTOMER_ASSET_SCAN_CHILD_RUNTIME_PREFLIGHT_TIMEOUT_MS,
} from "../dist/packages/assets/customer-asset-scan-child-runtime-preflight.js";

async function createExecutable(t, body) {
  const directory = await mkdtemp(join(tmpdir(), "eper-node-preflight-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const executable = join(directory, "node-probe");
  await writeFile(executable, `#!/bin/sh\n${body}\n`, "utf8");
  await chmod(executable, 0o700);
  return executable;
}

test("production scanner child runtime is fixed to Node 24.22.2 at the dedicated image path", () => {
  assert.equal(CUSTOMER_ASSET_SCAN_CHILD_NODE_EXECUTABLE, "/opt/eper/node24/bin/node");
  assert.equal(CUSTOMER_ASSET_SCAN_CHILD_NODE_VERSION, "v24.22.2");
  assert.equal(CUSTOMER_ASSET_SCAN_CHILD_RUNTIME_PREFLIGHT_TIMEOUT_MS, 5_000);
});

test("runtime preflight accepts the exact expected Node version", async t => {
  const executable = await createExecutable(t, "printf 'v24.22.2\\n'");
  await assertNodeExecutableVersion(executable, "v24.22.2", 1_000);
});

test("runtime preflight fails closed when the executable is missing", async t => {
  const directory = await mkdtemp(join(tmpdir(), "eper-node-preflight-missing-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  await assert.rejects(
    assertNodeExecutableVersion(join(directory, "missing-node"), "v24.22.2", 1_000),
    /SCANNER_CHILD_RUNTIME_EXECUTABLE_UNAVAILABLE/,
  );
});

test("runtime preflight rejects a different Node version", async t => {
  const executable = await createExecutable(t, "printf 'v24.22.1\\n'");
  await assert.rejects(
    assertNodeExecutableVersion(executable, "v24.22.2", 1_000),
    /SCANNER_CHILD_RUNTIME_VERSION_MISMATCH/,
  );
});

test("runtime preflight rejects a non-zero version probe exit", async t => {
  const executable = await createExecutable(t, "printf 'v24.22.2\\n'; exit 7");
  await assert.rejects(
    assertNodeExecutableVersion(executable, "v24.22.2", 1_000),
    /SCANNER_CHILD_RUNTIME_PREFLIGHT_FAILED/,
  );
});

test("runtime preflight terminates a version probe that exceeds its deadline", async t => {
  const executable = await createExecutable(t, "exec /usr/bin/sleep 10");
  await assert.rejects(
    assertNodeExecutableVersion(executable, "v24.22.2", 100),
    /SCANNER_CHILD_RUNTIME_PREFLIGHT_TIMEOUT/,
  );
});

test("runtime preflight rejects excessive version-probe output", async t => {
  const executable = await createExecutable(t, "printf '%130s' x");
  await assert.rejects(
    assertNodeExecutableVersion(executable, "v24.22.2", 1_000),
    /SCANNER_CHILD_RUNTIME_PREFLIGHT_OUTPUT_INVALID/,
  );
});
