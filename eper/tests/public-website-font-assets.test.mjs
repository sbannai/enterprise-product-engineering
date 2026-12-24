import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { createAppServer } from "../dist/apps/api/server.js";

const servers = [];

afterEach(async () => {
  await Promise.all(servers.splice(0).map((server) => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  })));
});

async function startServer() {
  const server = createAppServer();
  servers.push(server);
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  assert.ok(address && typeof address === "object");
  return `http://127.0.0.1:${address.port}`;
}

const fontPaths = [
  "/assets/fonts/inter-latin-400-normal.woff2",
  "/assets/fonts/inter-latin-600-normal.woff2",
  "/assets/fonts/inter-latin-700-normal.woff2",
];

for (const path of fontPaths) {
  test(`serves ${path} as a cacheable same-origin WOFF2 asset`, async () => {
    const response = await fetch(`${await startServer()}${path}`);
    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-type") ?? "", /^font\/woff2\b/);
    assert.match(response.headers.get("cache-control") ?? "", /immutable/);
    assert.equal(response.headers.get("x-content-type-options"), "nosniff");
    assert.ok(Number(response.headers.get("content-length")) > 0);
    assert.ok((await response.arrayBuffer()).byteLength > 0);
  });
}

test("supports HEAD requests for font assets without returning a body", async () => {
  const response = await fetch(`${await startServer()}${fontPaths[0]}`, { method: "HEAD" });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("content-type"), "font/woff2");
  assert.equal((await response.arrayBuffer()).byteLength, 0);
  assert.ok(Number(response.headers.get("content-length")) > 0);
});

test("rejects unsupported methods for font assets", async () => {
  const response = await fetch(`${await startServer()}${fontPaths[0]}`, { method: "POST" });
  assert.equal(response.status, 405);
  assert.equal(response.headers.get("allow"), "GET, HEAD");
});

test("allows same-origin fonts in the public website content security policy", async () => {
  const response = await fetch(`${await startServer()}/website/contact`);
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-security-policy") ?? "", /font-src 'self'/);
});
