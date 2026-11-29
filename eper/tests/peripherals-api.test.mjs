import test from "node:test";
import assert from "node:assert/strict";
import { createAppServer } from "../dist/apps/api/server.js";

test("application peripheral API is disabled by default", async () => {
  const previous = process.env.EPER_APPLICATION_PERIPHERAL_API_ENABLED;
  delete process.env.EPER_APPLICATION_PERIPHERAL_API_ENABLED;
  const server = createAppServer();
  try {
    await new Promise((resolve, reject) => {
      server.once("error", reject);
      server.listen(0, "127.0.0.1", resolve);
    });
    const address = server.address();
    assert.ok(address && typeof address === "object");
    const response = await fetch(
      "http://127.0.0.1:" + address.port + "/customer/applications/application-a/peripherals",
    );
    assert.equal(response.status, 404);
    assert.deepEqual(await response.json(), { error: "not_found" });
  } finally {
    await new Promise(resolve => server.close(resolve));
    if (previous === undefined) delete process.env.EPER_APPLICATION_PERIPHERAL_API_ENABLED;
    else process.env.EPER_APPLICATION_PERIPHERAL_API_ENABLED = previous;
  }
});

test("enabled peripheral API refuses startup without durable identity and audit stores", () => {
  const keys = [
    "EPER_APPLICATION_PERIPHERAL_API_ENABLED",
    "EPER_CUSTOMER_IDENTITY_PERSISTENCE",
    "EPER_CUSTOMER_ACTOR_ASSIGNMENT_PERSISTENCE",
    "EPER_AUDIT_PERSISTENCE",
  ];
  const previous = Object.fromEntries(keys.map(key => [key, process.env[key]]));
  process.env.EPER_APPLICATION_PERIPHERAL_API_ENABLED = "true";
  process.env.EPER_CUSTOMER_IDENTITY_PERSISTENCE = "postgres";
  process.env.EPER_CUSTOMER_ACTOR_ASSIGNMENT_PERSISTENCE = "postgres";
  process.env.EPER_AUDIT_PERSISTENCE = "postgres";
  try {
    assert.throws(
      () => createAppServer(),
      /CUSTOMER_IDENTITY_SESSION_STORE_REQUIRED_IN_POSTGRES_MODE/,
    );
  } finally {
    for (const key of keys) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
  }
});


test("peripheral API rejects missing browser identity before reaching the service", async () => {
  const keys = [
    "EPER_APPLICATION_PERIPHERAL_API_ENABLED",
    "EPER_CUSTOMER_IDENTITY_PERSISTENCE",
    "EPER_CUSTOMER_ACTOR_ASSIGNMENT_PERSISTENCE",
    "EPER_AUDIT_PERSISTENCE",
    "EPER_CUSTOMER_OIDC_ENABLED",
  ];
  const previous = Object.fromEntries(keys.map(key => [key, process.env[key]]));
  for (const key of keys) process.env[key] = ({
    EPER_APPLICATION_PERIPHERAL_API_ENABLED: "true",
    EPER_CUSTOMER_IDENTITY_PERSISTENCE: "postgres",
    EPER_CUSTOMER_ACTOR_ASSIGNMENT_PERSISTENCE: "postgres",
    EPER_AUDIT_PERSISTENCE: "postgres",
    EPER_CUSTOMER_OIDC_ENABLED: "true",
  })[key];
  let serviceCalls = 0;
  const server = createAppServer({
    customerIdentitySessionStore: { async resolveSession() { return null; } },
    tenantApplicationAssignmentStore: { async listActive() { return ["application-01"]; } },
    actorApplicationAssignmentStore: { async isAssigned() { return true; } },
    workflowActorRoleAssignmentStore: {},
    peripheralService: { async list() { serviceCalls++; return []; } },
    customerOidcPublicOrigin: "https://customer.example.test",
    customerCsrfSecret: "c".repeat(48),
  });
  try {
    await new Promise((resolve, reject) => {
      server.once("error", reject);
      server.listen(0, "127.0.0.1", resolve);
    });
    const address = server.address();
    assert.ok(address && typeof address === "object");
    const response = await fetch(
      "http://127.0.0.1:" + address.port + "/customer/applications/application-01/peripherals",
      { headers: { cookie: "__Host-eper_session=" + "t".repeat(43) } },
    );
    assert.equal(response.status, 401);
    assert.equal(serviceCalls, 0);
  } finally {
    await new Promise(resolve => server.close(resolve));
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});

test("peripheral API rejects revoked actor assignment and never calls the service", async () => {
  const keys = [
    "EPER_APPLICATION_PERIPHERAL_API_ENABLED",
    "EPER_CUSTOMER_IDENTITY_PERSISTENCE",
    "EPER_CUSTOMER_ACTOR_ASSIGNMENT_PERSISTENCE",
    "EPER_AUDIT_PERSISTENCE",
    "EPER_CUSTOMER_OIDC_ENABLED",
  ];
  const previous = Object.fromEntries(keys.map(key => [key, process.env[key]]));
  Object.assign(process.env, {
    EPER_APPLICATION_PERIPHERAL_API_ENABLED: "true",
    EPER_CUSTOMER_IDENTITY_PERSISTENCE: "postgres",
    EPER_CUSTOMER_ACTOR_ASSIGNMENT_PERSISTENCE: "postgres",
    EPER_AUDIT_PERSISTENCE: "postgres",
    EPER_CUSTOMER_OIDC_ENABLED: "true",
  });
  let serviceCalls = 0;
  const server = createAppServer({
    customerIdentitySessionStore: { async resolveSession() {
      return { tenantId: "tenant-01", actorId: "actor-01", issuer: "https://idp.example.test",
        subject: "subject-01", createdAt: "2026-01-01T00:00:00.000Z",
        lastSeenAt: "2026-01-01T00:00:00.000Z", idleExpiresAt: "2027-01-01T00:00:00.000Z",
        absoluteExpiresAt: "2027-01-01T00:00:00.000Z" };
    } },
    tenantApplicationAssignmentStore: { async listActive() { return ["application-01"]; } },
    actorApplicationAssignmentStore: { async isAssigned() { return false; } },
    workflowActorRoleAssignmentStore: {},
    peripheralService: { async list() { serviceCalls++; return []; } },
    customerOidcPublicOrigin: "https://customer.example.test",
    customerCsrfSecret: "c".repeat(48),
  });
  try {
    await new Promise((resolve, reject) => {
      server.once("error", reject);
      server.listen(0, "127.0.0.1", resolve);
    });
    const address = server.address();
    assert.ok(address && typeof address === "object");
    const response = await fetch(
      "http://127.0.0.1:" + address.port + "/customer/applications/application-01/peripherals",
      { headers: { cookie: "__Host-eper_session=" + "t".repeat(43) } },
    );
    assert.equal(response.status, 401);
    assert.equal(serviceCalls, 0);
  } finally {
    await new Promise(resolve => server.close(resolve));
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});


test("peripheral API derives dependency scope only from authenticated identity and route application", async () => {
  const keys = [
    "EPER_APPLICATION_PERIPHERAL_API_ENABLED",
    "EPER_CUSTOMER_IDENTITY_PERSISTENCE",
    "EPER_CUSTOMER_ACTOR_ASSIGNMENT_PERSISTENCE",
    "EPER_AUDIT_PERSISTENCE",
    "EPER_CUSTOMER_OIDC_ENABLED",
  ];
  const previous = Object.fromEntries(keys.map(key => [key, process.env[key]]));
  Object.assign(process.env, {
    EPER_APPLICATION_PERIPHERAL_API_ENABLED: "true",
    EPER_CUSTOMER_IDENTITY_PERSISTENCE: "postgres",
    EPER_CUSTOMER_ACTOR_ASSIGNMENT_PERSISTENCE: "postgres",
    EPER_AUDIT_PERSISTENCE: "postgres",
    EPER_CUSTOMER_OIDC_ENABLED: "true",
  });
  let receivedScope;
  const server = createAppServer({
    customerIdentitySessionStore: { async resolveSession() {
      return { tenantId: "tenant-01", actorId: "actor-01", issuer: "https://idp.example.test",
        subject: "subject-01", createdAt: "2026-01-01T00:00:00.000Z",
        lastSeenAt: "2026-01-01T00:00:00.000Z", idleExpiresAt: "2027-01-01T00:00:00.000Z",
        absoluteExpiresAt: "2027-01-01T00:00:00.000Z" };
    } },
    tenantApplicationAssignmentStore: { async listActive() { return ["application-01"]; } },
    actorApplicationAssignmentStore: { async isAssigned() { return true; } },
    workflowActorRoleAssignmentStore: {},
    peripheralService: { async list(scope) { receivedScope = scope; return []; } },
    customerOidcPublicOrigin: "https://customer.example.test",
    customerCsrfSecret: "c".repeat(48),
  });
  try {
    await new Promise((resolve, reject) => {
      server.once("error", reject);
      server.listen(0, "127.0.0.1", resolve);
    });
    const address = server.address();
    assert.ok(address && typeof address === "object");
    const response = await fetch(
      "http://127.0.0.1:" + address.port + "/customer/applications/application-01/peripherals",
      { headers: { cookie: "__Host-eper_session=" + "t".repeat(43) } },
    );
    assert.equal(response.status, 200);
    assert.deepEqual(receivedScope, {
      tenantId: "tenant-01",
      applicationId: "application-01",
      actorId: "actor-01",
      environment: "sandbox",
      correlationId: receivedScope.correlationId,
    });
    assert.equal(typeof receivedScope.correlationId, "string");
    assert.equal("workstationId" in receivedScope, false);
    assert.equal("gatewayId" in receivedScope, false);
  } finally {
    await new Promise(resolve => server.close(resolve));
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});

const {
  CUSTOMER_SESSION_COOKIE,
  CUSTOMER_CSRF_COOKIE,
  createCustomerCsrfToken,
} = await import("../dist/packages/identity/customer-browser-security.js");

async function startPeripheralMutationTestServer(t, peripheralService) {
  const keys = [
    "EPER_APPLICATION_PERIPHERAL_API_ENABLED",
    "EPER_CUSTOMER_IDENTITY_PERSISTENCE",
    "EPER_CUSTOMER_ACTOR_ASSIGNMENT_PERSISTENCE",
    "EPER_AUDIT_PERSISTENCE",
    "EPER_CUSTOMER_OIDC_ENABLED",
  ];
  const previous = Object.fromEntries(keys.map(key => [key, process.env[key]]));
  Object.assign(process.env, {
    EPER_APPLICATION_PERIPHERAL_API_ENABLED: "true",
    EPER_CUSTOMER_IDENTITY_PERSISTENCE: "postgres",
    EPER_CUSTOMER_ACTOR_ASSIGNMENT_PERSISTENCE: "postgres",
    EPER_AUDIT_PERSISTENCE: "postgres",
    EPER_CUSTOMER_OIDC_ENABLED: "true",
  });

  const sessionToken = "t".repeat(43);
  const csrfSecret = "c".repeat(48);
  const csrfToken = createCustomerCsrfToken(sessionToken, csrfSecret);

  const server = createAppServer({
    customerIdentitySessionStore: {
      async resolveSession() {
        return {
          tenantId: "tenant-01",
          actorId: "actor-01",
          issuer: "https://idp.example.test",
          subject: "subject-01",
          createdAt: "2026-01-01T00:00:00.000Z",
          lastSeenAt: "2026-01-01T00:00:00.000Z",
          idleExpiresAt: "2027-01-01T00:00:00.000Z",
          absoluteExpiresAt: "2027-01-01T00:00:00.000Z",
        };
      },
    },
    tenantApplicationAssignmentStore: {
      async listActive() { return ["application-01"]; },
    },
    actorApplicationAssignmentStore: {
      async isAssigned() { return true; },
    },
    workflowActorRoleAssignmentStore: {},
    peripheralService,
    customerOidcPublicOrigin: "https://customer.example.test",
    customerCsrfSecret: csrfSecret,
  });

  try {
    await new Promise((resolve, reject) => {
      server.once("error", reject);
      server.listen(0, "127.0.0.1", resolve);
    });
  } catch (error) {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    throw error;
  }

  t.after(async () => {
    await new Promise((resolve, reject) => {
      server.close(error => error ? reject(error) : resolve());
    });
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });

  const address = server.address();
  assert.ok(address && typeof address === "object");

  return {
    url: "http://127.0.0.1:" + address.port,
    sessionToken,
    csrfToken,
    headers: {
      origin: "https://customer.example.test",
      cookie:
        CUSTOMER_SESSION_COOKIE + "=" + sessionToken + "; " +
        CUSTOMER_CSRF_COOKIE + "=" + csrfToken,
      "x-csrf-token": csrfToken,
      "content-type": "application/json",
    },
  };
}

test("peripheral API accepts all authenticated mutations using trusted identity scope", async t => {
  const calls = [];
  const peripheralService = Object.fromEntries(
    ["register", "configure", "activate", "suspend"].map(method => [
      method,
      async input => {
        calls.push({ method, input });
        return { peripheralId: input.peripheralId ?? "peripheral-01" };
      },
    ]),
  );

  const context = await startPeripheralMutationTestServer(t, peripheralService);
  const requests = [
    {
      method: "register",
      path: "/customer/applications/application-01/peripherals",
      body: {
        kind: "barcode_scanner",
        displayName: "Warehouse scanner",
        peripheralId: "peripheral-01",
      },
      status: 201,
    },
    {
      method: "configure",
      path: "/customer/applications/application-01/peripherals/peripheral-01/configure",
      body: {
        expectedVersion: 1,
        catalogueTypeKey: "scanner.generic",
        catalogueSchemaVersion: 1,
        configuration: {
          adapterKey: "generic-usb",
          adapterVersion: "1.0.0",
          settings: {},
        },
      },
      status: 200,
    },
    {
      method: "activate",
      path: "/customer/applications/application-01/peripherals/peripheral-01/activate",
      body: { expectedVersion: 1 },
      status: 200,
    },
    {
      method: "suspend",
      path: "/customer/applications/application-01/peripherals/peripheral-01/suspend",
      body: { expectedVersion: 1 },
      status: 200,
    },
  ];

  for (const request of requests) {
    const response = await fetch(context.url + request.path, {
      method: "POST",
      headers: context.headers,
      body: JSON.stringify(request.body),
    });
    assert.equal(response.status, request.status, request.method);
  }

  assert.deepEqual(calls.map(call => call.method), [
    "register", "configure", "activate", "suspend",
  ]);

  for (const { input } of calls) {
    assert.equal(input.tenantId, "tenant-01");
    assert.equal(input.applicationId, "application-01");
    assert.equal(input.actorId, "actor-01");
    assert.equal(input.environment, "sandbox");
    assert.equal(typeof input.correlationId, "string");
  }
});

test("peripheral API rejects missing CSRF token and untrusted Origin before mutations", async t => {
  let serviceCalls = 0;
  const peripheralService = {
    async register() {
      serviceCalls++;
      return { peripheralId: "peripheral-01" };
    },
  };
  const context = await startPeripheralMutationTestServer(t, peripheralService);
  const path = "/customer/applications/application-01/peripherals";
  const body = JSON.stringify({
    kind: "barcode_scanner",
    displayName: "Warehouse scanner",
  });

  const missingTokenHeaders = { ...context.headers };
  delete missingTokenHeaders["x-csrf-token"];

  const missingTokenResponse = await fetch(context.url + path, {
    method: "POST",
    headers: missingTokenHeaders,
    body,
  });
  assert.equal(missingTokenResponse.status, 403);

  const badOriginResponse = await fetch(context.url + path, {
    method: "POST",
    headers: {
      ...context.headers,
      origin: "https://attacker.example.test",
    },
    body,
  });
  assert.equal(badOriginResponse.status, 403);
  assert.equal(serviceCalls, 0);
});

test("peripheral API rejects forged tenant, actor and application fields in mutation bodies", async t => {
  let serviceCalls = 0;
  const peripheralService = Object.fromEntries(
    ["register", "configure", "activate", "suspend"].map(method => [
      method,
      async () => {
        serviceCalls++;
        return { peripheralId: "peripheral-01" };
      },
    ]),
  );

  const context = await startPeripheralMutationTestServer(t, peripheralService);
  const requests = [
    {
      path: "/customer/applications/application-01/peripherals",
      body: {
        kind: "barcode_scanner",
        displayName: "Warehouse scanner",
        tenantId: "tenant-forged",
      },
    },
    {
      path: "/customer/applications/application-01/peripherals/peripheral-01/configure",
      body: {
        expectedVersion: 1,
        catalogueTypeKey: "scanner.generic",
        catalogueSchemaVersion: 1,
        configuration: {
          adapterKey: "generic-usb",
          adapterVersion: "1.0.0",
          settings: {},
        },
        actorId: "actor-forged",
      },
    },
    {
      path: "/customer/applications/application-01/peripherals/peripheral-01/activate",
      body: { expectedVersion: 1, applicationId: "application-forged" },
    },
    {
      path: "/customer/applications/application-01/peripherals/peripheral-01/suspend",
      body: { expectedVersion: 1, tenantId: "tenant-forged", actorId: "actor-forged" },
    },
  ];

  for (const request of requests) {
    const response = await fetch(context.url + request.path, {
      method: "POST",
      headers: context.headers,
      body: JSON.stringify(request.body),
    });
    assert.equal(response.status, 400);
  }

  assert.equal(serviceCalls, 0);
});
