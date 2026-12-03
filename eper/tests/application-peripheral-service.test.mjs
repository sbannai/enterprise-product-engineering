import assert from "node:assert/strict";
import test from "node:test";
import { ApplicationPeripheralService } from "../dist/packages/peripherals/application-peripheral-service.js";

const scope = {
  tenantId: "tenant-a", applicationId: "app-a", actorId: "operator-1",
  environment: "sandbox", correlationId: "corr-1",
};
const registration = (overrides = {}) => ({
  ...scope, peripheralId: "peripheral-1", kind: "barcode_scanner",
  displayName: "Front desk scanner", adapterKey: "synthetic.local",
  adapterVersion: "1.0.0", status: "CONFIGURED",
  configurationVersion: 1, version: 7, ...overrides,
});
const configuration = {
  adapterKey: "synthetic.local", adapterVersion: "1.0.0", settings: { mode: "test" },
};

function fixture({ connect = async () => {}, disconnect = async () => {}, noRegistration = false, noConfiguration = false, failDegradedPersist = false, initialStatus = "CONFIGURED", initialVersion = 7, authorize = async () => {}, dependencyIds = [], dependencyInventory = null, catalogueResolver = null } = {}) {
  const calls = [];
  let current = registration({ status: initialStatus, version: initialVersion });
  const config = configuration;
  const repository = {
    async register(input) { calls.push(["register", input]); return current; },
    async configure(input) { calls.push(["configure", input]); return current; },
    async get(input, id, permission) { calls.push(["get", id, permission]); return noRegistration ? null : current; },
    async getConfiguration(input, id, permission) { calls.push(["getConfiguration", id, permission]); return noConfiguration ? null : config; },
    async transition(input) {
      calls.push(["transition", input.nextStatus, input.expectedVersion, input.authorizationAction]);
      if (failDegradedPersist && input.nextStatus === "DEGRADED") throw new Error("database unavailable");
      current = registration({
        status: input.nextStatus,
        version: current.version + 1,
      });
      return current;
    },
  };
  const adapter = {
    async connect(context, suppliedConfig, signal) {
      calls.push(["connect", context, suppliedConfig, signal.aborted]);
      await connect();
    },
    async disconnect(context) { calls.push(["disconnect", context]); await disconnect(); },
    async invoke() { return { outcome: "SUCCEEDED" }; },
  };
  const adapters = {
    resolve(input) {
      calls.push(["resolve", input]);
      if (input.adapterKey !== "synthetic.local" || input.adapterVersion !== "1.0.0") {
        throw new Error("wrong adapter");
      }
      return adapter;
    },
    dependencyIds(input) { calls.push(["dependencyIds", input]); return dependencyIds; },
  };
  const capabilities = {
    async withPeripheralManagement(trustedScope, operation) {
      assert.equal(trustedScope.tenantId, scope.tenantId);
      assert.equal(trustedScope.applicationId, scope.applicationId);
      calls.push(["entitlement"]);
      return operation({ addonKey: "peripheral_management" });
    },
  };
  const authorizer = {
    async authorize(input) { calls.push(["authorize", input.action]); await authorize(input); },
  };
  return { service: new ApplicationPeripheralService(capabilities, repository, adapters, authorizer, dependencyInventory, catalogueResolver), calls };
}

test("role authorization denial blocks entitlement lookup and registration", async () => {
  const { service, calls } = fixture({
    authorize: async () => { throw new Error("EPER_PERIPHERAL_ACTION_FORBIDDEN"); },
  });
  await assert.rejects(
    service.register({ ...scope, kind: "barcode_scanner", displayName: "Front desk scanner" }),
    /EPER_PERIPHERAL_ACTION_FORBIDDEN/,
  );
  assert.deepEqual(calls.map(call => call[0]), ["authorize"]);
});

test("registration is entitlement-gated and never connects an adapter", async () => {
  const { service, calls } = fixture();
  await service.register({ ...scope, kind: "barcode_scanner", displayName: "Front desk scanner" });
  assert.equal(calls[0][0], "authorize");
  assert.equal(calls[0][1], "peripheral.register");
  assert.equal(calls[1][0], "entitlement");
  assert.equal(calls.some(call => call[0] === "connect"), false);
});

test("activation resolves exact configured adapter and connects only after durable ACTIVE transition", async () => {
  const { service, calls } = fixture();
  const result = await service.activate({ ...scope, peripheralId: "peripheral-1", expectedVersion: 7 });
  assert.equal(result.status, "ACTIVE");
  const transition = calls.findIndex(call => call[0] === "transition");
  const connect = calls.findIndex(call => call[0] === "connect");
  assert.ok(transition >= 0 && connect > transition);
  assert.deepEqual(calls.find(call => call[0] === "resolve")[1], {
    adapterKey: "synthetic.local", adapterVersion: "1.0.0", kind: "barcode_scanner",
  });
  assert.equal(calls[transition][2], 7);
  assert.equal(calls[transition][3], "peripheral.activate");
  assert.deepEqual(calls.filter(call => call[0] === "get" || call[0] === "getConfiguration")
    .map(call => [call[0], call[2]]), [
    ["get", "peripheral.activate"],
    ["getConfiguration", "peripheral.activate"],
  ]);
});

test("failed adapter connection attempts to persist DEGRADED using the new row version", async () => {
  const { service, calls } = fixture({ connect: async () => { throw new Error("offline"); } });
  await assert.rejects(
    service.activate({ ...scope, peripheralId: "peripheral-1", expectedVersion: 7 }),
    /EPER_PERIPHERAL_ADAPTER_CONNECT_FAILED/,
  );
  const transitions = calls.filter(call => call[0] === "transition");
  assert.deepEqual(transitions.map(call => [call[1], call[2], call[3]]), [
    ["ACTIVE", 7, "peripheral.activate"],
    ["DEGRADED", 8, "peripheral.activate"],
  ]);
});

test("failed DEGRADED persistence is surfaced instead of hiding a stale ACTIVE state", async () => {
  const { service } = fixture({
    connect: async () => { throw new Error("adapter offline"); },
    failDegradedPersist: true,
  });
  await assert.rejects(
    service.activate({ ...scope, peripheralId: "peripheral-1", expectedVersion: 7 }),
    error => error instanceof AggregateError &&
      error.message === "EPER_PERIPHERAL_ADAPTER_CONNECT_AND_DEGRADED_STATE_PERSIST_FAILED" &&
      error.errors.length === 2,
  );
});

test("suspension persists the inactive state and disconnects the configured adapter", async () => {
  const { service, calls } = fixture({ initialStatus: "ACTIVE" });
  const result = await service.suspend({ ...scope, peripheralId: "peripheral-1", expectedVersion: 7 });
  assert.equal(result.status, "SUSPENDED");
  const transitions = calls.map((call, index) => ({ call, index })).filter(x => x.call[0] === "transition");
  const disconnect = calls.findIndex(call => call[0] === "disconnect");
  assert.deepEqual(transitions.map(x => [x.call[1], x.call[2], x.call[3]]), [
    ["DISCONNECTING", 7, "peripheral.suspend"],
    ["SUSPENDED", 8, "peripheral.suspend"],
  ]);
  assert.ok(disconnect > transitions[0].index && disconnect < transitions[1].index);
  assert.deepEqual(calls.filter(call => call[0] === "get" || call[0] === "getConfiguration")
    .map(call => [call[0], call[2]]), [
    ["get", "peripheral.suspend"],
    ["getConfiguration", "peripheral.suspend"],
  ]);
});

test("failed adapter disconnect remains visibly DISCONNECTING and is not reported as suspended", async () => {
  const { service, calls } = fixture({
    initialStatus: "ACTIVE",
    disconnect: async () => { throw new Error("device still connected"); },
  });
  await assert.rejects(
    service.suspend({ ...scope, peripheralId: "peripheral-1", expectedVersion: 7 }),
    /EPER_PERIPHERAL_ADAPTER_DISCONNECT_FAILED_RECONCILIATION_REQUIRED/,
  );
  const transitions = calls.filter(call => call[0] === "transition");
  assert.deepEqual(transitions.map(call => [call[1], call[3]]), [["DISCONNECTING", "peripheral.suspend"]]);
});

test("a DISCONNECTING peripheral retries adapter shutdown without repeating the state transition", async () => {
  const { service, calls } = fixture({ initialStatus: "DISCONNECTING" });
  const result = await service.suspend({ ...scope, peripheralId: "peripheral-1", expectedVersion: 7 });
  assert.equal(result.status, "SUSPENDED");
  const transitions = calls.filter(call => call[0] === "transition");
  assert.deepEqual(transitions.map(call => [call[1], call[2], call[3]]), [
    ["SUSPENDED", 7, "peripheral.suspend"],
  ]);
  assert.equal(calls.filter(call => call[0] === "disconnect").length, 1);
});

test("stale DISCONNECTING retry is rejected before adapter I/O", async () => {
  const { service, calls } = fixture({ initialStatus: "DISCONNECTING" });
  await assert.rejects(
    service.suspend({ ...scope, peripheralId: "peripheral-1", expectedVersion: 6 }),
    /EPER_PERIPHERAL_VERSION_CONFLICT/,
  );
  assert.equal(calls.some(call => call[0] === "disconnect"), false);
});

test("missing registration and missing configuration fail closed without adapter resolution", async () => {
  const missingRegistration = fixture({ noRegistration: true });
  await assert.rejects(
    missingRegistration.service.activate({ ...scope, peripheralId: "peripheral-1", expectedVersion: 7 }),
    /EPER_PERIPHERAL_NOT_FOUND/,
  );
  assert.equal(missingRegistration.calls.some(call => call[0] === "resolve"), false);

  const missingConfiguration = fixture({ noConfiguration: true });
  await assert.rejects(
    missingConfiguration.service.activate({ ...scope, peripheralId: "peripheral-1", expectedVersion: 7 }),
    /EPER_PERIPHERAL_CONFIGURATION_REQUIRED/,
  );
  assert.equal(missingConfiguration.calls.some(call => call[0] === "resolve"), false);
});


test("activation fails closed when adapter dependency declaration is absent", async () => {
  const { service, calls } = fixture({ dependencyIds: null });
  await assert.rejects(
    service.activate({ ...scope, peripheralId: "peripheral-1", expectedVersion: 7 }),
    /EPER_PERIPHERAL_DEPENDENCY_DECLARATION_REQUIRED/,
  );
  assert.equal(calls.some(call => call[0] === "transition"), false);
  assert.equal(calls.some(call => call[0] === "connect"), false);
});

test("explicitly dependency-free adapter declaration permits activation without inventory", async () => {
  const { service, calls } = fixture({ dependencyIds: [] });
  const result = await service.activate({ ...scope, peripheralId: "peripheral-1", expectedVersion: 7 });
  assert.equal(result.status, "ACTIVE");
  assert.equal(calls.some(call => call[0] === "transition"), true);
  assert.equal(calls.some(call => call[0] === "connect"), true);
});

test("persisted vendor cutoff blocks activation before ACTIVE persistence and hardware I/O", async () => {
  const policy = {
    dependencyId:"vendor.scanner.sdk",vendor:"Vendor",componentKind:"sdk",
    supportedVersions:{minimum:"1.0.0"},requiredMinimumVersion:"2.0.0",
    supportState:"supported",mandatoryUpdate:true,effectiveAt:"2026-01-01T00:00:00.000Z",
    downgradePolicy:"allowed",
    notice:{verification:"verified",source:"vendor bulletin",reference:"NOTICE-22",recordedAt:"2025-12-01T00:00:00.000Z"},
    policyStatus:"active",version:2,
  };
  const installation = {
    dependencyId:"vendor.scanner.sdk",installationId:"install-1",scopeType:"device",
    scopeId:"peripheral-1",installedVersion:"1.4.0",operatingSystem:"Linux",
    runtime:"node",installationStatus:"observed",version:1,
  };
  const inventory = {
    async get(scope,id) { assert.deepEqual(scope,{tenantId:"tenant-a",applicationId:"app-a"}); return id===policy.dependencyId?policy:null; },
    async listInstallations(scope) { assert.deepEqual(scope,{tenantId:"tenant-a",applicationId:"app-a"}); return [installation]; },
  };
  const {service,calls}=fixture({dependencyIds:[policy.dependencyId],dependencyInventory:inventory});
  await assert.rejects(
    service.activate({...scope,peripheralId:"peripheral-1",expectedVersion:7}),
    /EPER_PERIPHERAL_DEPENDENCY_BLOCKED:vendor\.scanner\.sdk:blocked_at_cutoff/,
  );
  assert.equal(calls.some(call=>call[0]==="transition"),false);
  assert.equal(calls.some(call=>call[0]==="connect"),false);
});

test("user-scoped dependency installation takes precedence over application default", async () => {
  const dependencyId="vendor.scanner.sdk";
  const policy={
    dependencyId,vendor:"Vendor",componentKind:"sdk",supportedVersions:{minimum:"1.0.0"},
    supportState:"supported",mandatoryUpdate:false,downgradePolicy:"allowed",
    notice:{verification:"not_provided",source:null,reference:null,recordedAt:null},
    policyStatus:"active",version:1,
  };
  const rows=[
    {dependencyId,installationId:"app",scopeType:"application",scopeId:"app-a",
      installedVersion:"1.2.0",operatingSystem:"Linux",runtime:"node",installationStatus:"observed",version:1},
    {dependencyId,installationId:"user",scopeType:"user",scopeId:"operator-1",
      installedVersion:"0.8.0",operatingSystem:"Linux",runtime:"node",installationStatus:"observed",version:1},
  ];
  const inventory={async get(){return policy;},async listInstallations(){return rows;}};
  const {service,calls}=fixture({dependencyIds:[dependencyId],dependencyInventory:inventory});
  await assert.rejects(
    service.activate({...scope,actorId:"operator-1",userId:"spoofed-user",peripheralId:"peripheral-1",expectedVersion:7}),
    /EPER_PERIPHERAL_DEPENDENCY_BLOCKED:vendor\.scanner\.sdk:upgrade_required/,
  );
  assert.equal(calls.some(call=>call[0]==="transition"),false);
  assert.equal(calls.some(call=>call[0]==="connect"),false);
});

test("persisted dependency activation fails closed for ambiguous installation scope", async () => {
  const policy = {
    dependencyId:"vendor.scanner.sdk",vendor:"Vendor",componentKind:"sdk",
    supportedVersions:{minimum:"1.0.0"},supportState:"supported",mandatoryUpdate:false,
    downgradePolicy:"allowed",
    notice:{verification:"not_provided",source:null,reference:null,recordedAt:null},
    policyStatus:"active",version:1,
  };
  const row = {dependencyId:policy.dependencyId,installationId:"i1",scopeType:"device",
    scopeId:"peripheral-1",installedVersion:"1.2.0",operatingSystem:"Linux",runtime:"node",
    installationStatus:"observed",version:1};
  const inventory = {async get(){return policy;},async listInstallations(){return [row,{...row,installationId:"i2"}];}};
  const {service,calls}=fixture({dependencyIds:[policy.dependencyId],dependencyInventory:inventory});
  await assert.rejects(service.activate({...scope,peripheralId:"peripheral-1",expectedVersion:7}),
    /EPER_PERIPHERAL_DEPENDENCY_INSTALLATION_AMBIGUOUS:vendor\.scanner\.sdk/);
  assert.equal(calls.some(call=>call[0]==="transition"),false);
  assert.equal(calls.some(call=>call[0]==="connect"),false);
});

test("persisted dependency activation fails closed when policy is missing or retired", async () => {
  const dependencyId="vendor.scanner.sdk";
  const inventoryMissing={async get(){return null;},async listInstallations(){return [];}};
  const missing=fixture({dependencyIds:[dependencyId],dependencyInventory:inventoryMissing});
  await assert.rejects(missing.service.activate({...scope,peripheralId:"peripheral-1",expectedVersion:7}),
    /EPER_PERIPHERAL_DEPENDENCY_POLICY_UNAVAILABLE:vendor\.scanner\.sdk/);
  assert.equal(missing.calls.some(call=>call[0]==="transition"),false);
  assert.equal(missing.calls.some(call=>call[0]==="connect"),false);

  const retiredPolicy={dependencyId,vendor:"Vendor",componentKind:"sdk",supportedVersions:{minimum:"1.0.0"},
    supportState:"supported",mandatoryUpdate:false,downgradePolicy:"allowed",
    notice:{verification:"not_provided",source:null,reference:null,recordedAt:null},policyStatus:"retired",version:3};
  const retired=fixture({dependencyIds:[dependencyId],dependencyInventory:{
    async get(){return retiredPolicy;},async listInstallations(){return [];}
  }});
  await assert.rejects(retired.service.activate({...scope,peripheralId:"peripheral-1",expectedVersion:7}),
    /EPER_PERIPHERAL_DEPENDENCY_POLICY_UNAVAILABLE:vendor\.scanner\.sdk/);
  assert.equal(retired.calls.some(call=>call[0]==="transition"),false);
  assert.equal(retired.calls.some(call=>call[0]==="connect"),false);
});


const configureInput = {
  ...scope,
  peripheralId: "peripheral-1",
  expectedVersion: 7,
  catalogueTypeKey: "barcode.scanner",
  catalogueSchemaVersion: 2,
  configuration,
};

const publishedSchema = {
  typeKey: "barcode.scanner",
  schemaVersion: 2,
  adapterKey: "synthetic.local",
  adapterVersion: "1.0.0",
  configurationSchema: {
    type: "object",
    properties: { mode: { type: "string" } },
    required: ["mode"],
    additionalProperties: false,
  },
  compatibility: {},
};

const resolverFor = (result = publishedSchema) => ({
  async withPublishedSchema(typeKey, schemaVersion, operation) {
    assert.equal(typeKey, "barcode.scanner");
    assert.equal(schemaVersion, 2);
    return operation(result);
  },
});

test("configure authorization denial blocks entitlement lookup and persistence", async () => {
  const { service, calls } = fixture({
    authorize: async ({ action }) => {
      assert.equal(action, "peripheral.configure");
      throw new Error("EPER_PERIPHERAL_ACTION_FORBIDDEN");
    },
  });

  await assert.rejects(
    service.configure(configureInput),
    /EPER_PERIPHERAL_ACTION_FORBIDDEN/,
  );

  assert.deepEqual(calls.map(call => call[0]), ["authorize"]);
});

test("configure resolves published schema and persists its catalogue binding", async () => {
  const { service, calls } = fixture({ catalogueResolver: resolverFor() });

  await service.configure(configureInput);

  const persisted = calls.find(call => call[0] === "configure");
  assert.ok(persisted);
  assert.equal(persisted[1].catalogueTypeKey, "barcode.scanner");
  assert.equal(persisted[1].catalogueSchemaVersion, 2);
  assert.deepEqual(persisted[1].configuration, configuration);
});

test("configure fails closed when catalogue resolver is not configured", async () => {
  const { service, calls } = fixture();

  await assert.rejects(
    service.configure(configureInput),
    /EPER_PERIPHERAL_CATALOGUE_RESOLVER_NOT_CONFIGURED/,
  );
  assert.equal(calls.some(call => call[0] === "configure"), false);
});

test("configure rejects a schema that is not published", async () => {
  const { service, calls } = fixture({ catalogueResolver: resolverFor(null) });

  await assert.rejects(
    service.configure(configureInput),
    /EPER_PERIPHERAL_CATALOGUE_SCHEMA_NOT_PUBLISHED/,
  );
  assert.equal(calls.some(call => call[0] === "configure"), false);
});

test("configure rejects adapter identity that differs from the published schema", async () => {
  const { service, calls } = fixture({
    catalogueResolver: resolverFor({
      ...publishedSchema,
      adapterKey: "different.adapter",
    }),
  });

  await assert.rejects(
    service.configure(configureInput),
    /EPER_PERIPHERAL_CATALOGUE_ADAPTER_MISMATCH/,
  );
  assert.equal(calls.some(call => call[0] === "configure"), false);
});

test("configure rejects settings that violate the published schema", async () => {
  const { service, calls } = fixture({ catalogueResolver: resolverFor() });

  await assert.rejects(
    service.configure({
      ...configureInput,
      configuration: {
        ...configuration,
        settings: { mode: 42 },
      },
    }),
    /EPER_PERIPHERAL_CONFIGURATION_SCHEMA_VALIDATION_FAILED/,
  );
  assert.equal(calls.some(call => call[0] === "configure"), false);
});
