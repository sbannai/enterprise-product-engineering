import test from "node:test";
import assert from "node:assert/strict";
import { createAppServer } from "../dist/apps/api/server.js";

test("single-call client assets API returns tenant/application-scoped asset metadata", async () => {
  const keys = [
    "EPER_CUSTOMER_ASSETS_API_ENABLED",
    "EPER_CUSTOMER_ACCESS_IDENTITIES_JSON",
    "EPER_CUSTOMER_WORKSPACE_MODULES_JSON",
    "EPER_CUSTOMER_APPLICATION_ASSIGNMENTS_JSON",
    "EPER_CUSTOMER_APPLICATION_ASSETS_JSON",
  ];
  const previous = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
  const tokenA = "client-assets-tenant-a-token-000000000000000001";
  const tokenB = "client-assets-tenant-b-token-000000000000000002";
  process.env.EPER_CUSTOMER_ASSETS_API_ENABLED = "true";
  process.env.EPER_CUSTOMER_ACCESS_IDENTITIES_JSON = JSON.stringify({
    [tokenA]: { tenantId: "tenant-a", actorId: "actor-a", roleKey: "customer-admin", applicationIds: ["app-a", "app-c", "app-empty"] },
    [tokenB]: { tenantId: "tenant-b", actorId: "actor-b", roleKey: "customer-admin", applicationIds: ["app-b"] },
  });
  process.env.EPER_CUSTOMER_WORKSPACE_MODULES_JSON = JSON.stringify({
    "tenant-a": ["client-assets"],
    "tenant-b": [],
  });
  process.env.EPER_CUSTOMER_APPLICATION_ASSIGNMENTS_JSON = JSON.stringify({
    "tenant-a": ["app-a", "app-c", "app-empty"],
    "tenant-b": ["app-b"],
  });
  process.env.EPER_CUSTOMER_APPLICATION_ASSETS_JSON = JSON.stringify({
    "tenant-a": {
      "app-a": [
        { id: "doc-1", name: "Project brief.pdf", type: "document", mimeType: "application/pdf", sizeBytes: 2048, tags: ["brief"], accessReference: "blobref:opaque-1", internalSecret: "must-not-leak" },
        { id: "vid-1", name: "Demo.mp4", type: "video", accessReference: "blobref:opaque-2" },
      ],
      "app-c": [{ id: "img-1", name: "Brand mark.png", type: "image", accessReference: "blobref:opaque-3" }],
      "app-empty": [],
    },
    "tenant-b": { "app-b": [{ id: "private-1", name: "Private.pdf", type: "document", accessReference: "blobref:private" }] },
  });
  const server = createAppServer();
  try {
    await new Promise((resolve, reject) => {
      server.once("error", reject);
      server.listen(0, "127.0.0.1", resolve);
    });
    const address = server.address();
    assert.ok(address && typeof address === "object");
    const base = "http://127.0.0.1:" + address.port;
    const endpoint = base + "/customer/assets";
    const legacyMethodNotAllowed = await fetch(endpoint, {
      method: "POST",
      headers: { accept: "application/vnd.eper.v1+json; q=0" },
    });
    assert.equal(legacyMethodNotAllowed.status, 405);
    assert.equal(legacyMethodNotAllowed.headers.get("allow"), "GET");
    assert.equal(await legacyMethodNotAllowed.text(), "", "q=0 must preserve the legacy bodyless 405 response");
    assert.equal((await fetch(endpoint)).status, 401);
    const response = await fetch(endpoint, { headers: { authorization: "Bearer " + tokenA } });
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.total, 3);
    assert.equal(body.nextCursor, null);
    assert.deepEqual(body.assets.map((asset) => asset.id), ["doc-1", "vid-1", "img-1"]);
    assert.deepEqual(body.assets.map((asset) => asset.applicationId), ["app-a", "app-a", "app-c"]);
    assert.equal(body.applicationCount, 2);
    const versionedResponse = await fetch(endpoint + "?all=true", {
      headers: { authorization: "Bearer " + tokenA, accept: "application/vnd.eper.v1+json", "x-correlation-id": "assets-contract-001" },
    });
    assert.equal(versionedResponse.status, 200);
    assert.equal(versionedResponse.headers.get("x-request-id"), "assets-contract-001");
    const versionedBody = await versionedResponse.json();
    assert.equal(versionedBody.success, true);
    assert.deepEqual(versionedBody.data.assets.map((asset) => asset.id), ["doc-1", "vid-1", "img-1"]);
    assert.equal(versionedBody.meta.requestId, "assets-contract-001");
    const versionedInvalidCursor = await fetch(endpoint + "?cursor=-1", {
      headers: { authorization: "Bearer " + tokenA, accept: "application/vnd.eper.v1+json" },
    });
    assert.equal(versionedInvalidCursor.status, 400);
    const versionedError = await versionedInvalidCursor.json();
    assert.equal(versionedError.success, false);
    assert.equal(versionedError.error.code, "INVALID_CURSOR");
    assert.equal(typeof versionedError.error.message, "string");
    const fullManifestResponse = await fetch(endpoint + "?all=true", { headers: { authorization: "Bearer " + tokenA } });
    assert.equal(fullManifestResponse.status, 200);
    const fullManifest = await fullManifestResponse.json();
    assert.equal(fullManifest.assets.length, fullManifest.total);
    assert.equal(fullManifest.nextCursor, null, "all=true returns the complete manifest in one request");
    assert.deepEqual(fullManifest.assets.map((asset) => asset.id), ["doc-1", "vid-1", "img-1"]);
    const conflictingPagination = await fetch(endpoint + "?all=true&cursor=0", { headers: { authorization: "Bearer " + tokenA } });
    assert.equal(conflictingPagination.status, 400, "full-manifest mode cannot silently mix with pagination");
    assert.equal("accessReference" in body.assets[0], false, "storage references must remain server-side until authorized download is implemented");
    assert.equal("internalSecret" in body.assets[0], false);
    assert.equal(body.assets.some((asset) => asset.id === "private-1"), false, "assets from other tenants must never be included");
    const otherTenant = await fetch(endpoint, { headers: { authorization: "Bearer " + tokenB } });
    assert.equal(otherTenant.status, 403);
    const invalidCursor = await fetch(endpoint + "?cursor=-1", { headers: { authorization: "Bearer " + tokenA } });
    assert.equal(invalidCursor.status, 400);
    process.env.EPER_CUSTOMER_APPLICATION_ASSIGNMENTS_JSON = JSON.stringify({ "tenant-a": ["app-a", "app-c"], "tenant-b": ["app-b"] });
    process.env.EPER_CUSTOMER_APPLICATION_ASSETS_JSON = JSON.stringify({
      "tenant-a": {
        "app-a": Array.from({ length: 10000 }, (_, index) => ({
          id: "asset-" + index, name: "Asset " + index, type: "document", accessReference: "blobref:" + index,
        })),
        "app-c": [{ id: "asset-overflow", name: "Overflow asset", type: "document", accessReference: "blobref:overflow" }],
      },
      "tenant-b": { "app-b": [] },
    });
    const paginatedOversizedManifest = await fetch(endpoint, { headers: { authorization: "Bearer " + tokenA } });
    assert.equal(paginatedOversizedManifest.status, 200, "paginated access remains available for large asset collections");
    const firstPage = await paginatedOversizedManifest.json();
    assert.equal(firstPage.assets.length, 100);
    assert.equal(firstPage.nextCursor, "100");
    const oversizedManifest = await fetch(endpoint + "?all=true", { headers: { authorization: "Bearer " + tokenA } });
    assert.equal(oversizedManifest.status, 413, "oversized full manifests fail safely instead of returning an unbounded response");
    process.env.EPER_CUSTOMER_WORKSPACE_MODULES_JSON = JSON.stringify({ "tenant-a": ["help-center"] });
    const disabled = await fetch(endpoint, { headers: { authorization: "Bearer " + tokenA } });
    assert.equal(disabled.status, 403);
    assert.deepEqual(await disabled.json(), { error: "customer_assets_not_enabled" });
  } finally {
    await new Promise((resolve) => server.close(resolve));
    for (const key of keys) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
  }
});


test("asset download rechecks tenant/application access and requires an audited short-lived HTTPS URL", async () => {
  const keys = ["EPER_CUSTOMER_ASSETS_API_ENABLED", "EPER_CUSTOMER_ACCESS_IDENTITIES_JSON", "EPER_CUSTOMER_WORKSPACE_MODULES_JSON", "EPER_CUSTOMER_APPLICATION_ASSIGNMENTS_JSON", "EPER_CUSTOMER_APPLICATION_ASSETS_JSON", "EPER_ASSET_STORAGE_ALLOWED_HOSTS_JSON"];
  const previous = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
  const tokenA = "client-assets-download-tenant-a-token-000000000000";
  const tokenB = "client-assets-download-tenant-b-token-000000000000";
  process.env.EPER_CUSTOMER_ASSETS_API_ENABLED = "true";
  process.env.EPER_ASSET_STORAGE_ALLOWED_HOSTS_JSON = JSON.stringify(["storage.example.test"]);
  process.env.EPER_CUSTOMER_ACCESS_IDENTITIES_JSON = JSON.stringify({
    [tokenA]: { tenantId: "tenant-a", actorId: "actor-a", roleKey: "customer-admin", applicationIds: ["app-a", "app-c", "app-empty"] },
    [tokenB]: { tenantId: "tenant-b", actorId: "actor-b", roleKey: "customer-admin", applicationIds: ["app-b"] },
  });
  process.env.EPER_CUSTOMER_WORKSPACE_MODULES_JSON = JSON.stringify({ "tenant-a": ["client-assets"], "tenant-b": ["client-assets"] });
  process.env.EPER_CUSTOMER_APPLICATION_ASSIGNMENTS_JSON = JSON.stringify({ "tenant-a": ["app-a"], "tenant-b": ["app-b"] });
  process.env.EPER_CUSTOMER_APPLICATION_ASSETS_JSON = JSON.stringify({
    "tenant-a": { "app-a": [{ id: "doc-1", name: "Project brief.pdf", type: "document", mimeType: "application/pdf", accessReference: "blobref:private-a" }] },
    "tenant-b": { "app-b": [{ id: "doc-1", name: "Other tenant.pdf", type: "document", accessReference: "blobref:private-b" }] },
  });
  const audit = [];
  const expectedCorrelationId = "asset-download-regression-001";
  let markAuditStarted;
  const auditStarted = new Promise((resolve) => { markAuditStarted = resolve; });
  let releaseAudit;
  const auditGate = new Promise((resolve) => { releaseAudit = resolve; });
  const server = createAppServer({
    assetStoragePort: {
      invoke: async (input, correlationId) => {
        assert.equal(input.tenantId, "tenant-a");
        assert.equal(input.accessReference, "blobref:private-a");
        assert.equal(correlationId, expectedCorrelationId);
        return { success: true, value: { url: "https://storage.example.test/signed?token=short-lived", expiresAt: new Date(Date.now() + 60_000).toISOString() } };
      },
    },
    assetAuditWriter: async (record) => {
      if (record.outcome === "success") { markAuditStarted(); await auditGate; }
      audit.push(record);
    },
  });
  try {
    await new Promise((resolve, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", resolve); });
    const address = server.address();
    assert.ok(address && typeof address === "object");
    const base = "http://127.0.0.1:" + address.port;
    let responseSettled = false;
    const pendingResponse = fetch(base + "/customer/applications/app-a/assets/doc-1/download", { headers: { authorization: "Bearer " + tokenA, "x-correlation-id": expectedCorrelationId } });
    pendingResponse.then(() => { responseSettled = true; });
    await auditStarted;
    assert.equal(responseSettled, false, "download response must wait for durable audit completion");
    releaseAudit();
    const ok = await pendingResponse;
    assert.equal(ok.status, 200);
    const body = await ok.json();
    assert.equal(body.downloadUrl, "https://storage.example.test/signed?token=short-lived");
    assert.equal(body.fileName, "Project brief.pdf");
    assert.equal("accessReference" in body, false);
    assert.equal(audit[0].outcome, "success");
    assert.equal(audit[0].tenantId, "tenant-a");
    assert.equal(audit[0].requestId, expectedCorrelationId);
    assert.equal(ok.headers.get("x-request-id"), expectedCorrelationId);
    const denied = await fetch(base + "/customer/applications/app-b/assets/doc-1/download", { headers: { authorization: "Bearer " + tokenA, "x-correlation-id": "asset-download-denied-002" } });
    assert.equal(denied.status, 404);
    assert.equal(audit[1].outcome, "denied");
    assert.equal(audit[1].tenantId, "tenant-a");
    assert.equal(audit[1].requestId, "asset-download-denied-002");
  } finally {
    await new Promise((resolve) => server.close(resolve));
    for (const key of keys) { if (previous[key] === undefined) delete process.env[key]; else process.env[key] = previous[key]; }
  }
});

test("asset download records failure when no storage provider is configured", async () => {
  const keys = ["EPER_CUSTOMER_ASSETS_API_ENABLED", "EPER_CUSTOMER_ACCESS_IDENTITIES_JSON", "EPER_CUSTOMER_WORKSPACE_MODULES_JSON", "EPER_CUSTOMER_APPLICATION_ASSIGNMENTS_JSON", "EPER_CUSTOMER_APPLICATION_ASSETS_JSON"];
  const previous = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
  const credential = "client-assets-provider-missing-token-1234567890";
  process.env.EPER_CUSTOMER_ASSETS_API_ENABLED = "true";
  process.env.EPER_CUSTOMER_ACCESS_IDENTITIES_JSON = JSON.stringify({
    [credential]: { tenantId: "tenant-a", actorId: "actor-a", roleKey: "customer", applicationIds: ["app-a"] },
  });
  process.env.EPER_CUSTOMER_WORKSPACE_MODULES_JSON = JSON.stringify({ "tenant-a": ["client-assets"] });
  process.env.EPER_CUSTOMER_APPLICATION_ASSIGNMENTS_JSON = JSON.stringify({ "tenant-a": ["app-a"] });
  process.env.EPER_CUSTOMER_APPLICATION_ASSETS_JSON = JSON.stringify({
    "tenant-a": { "app-a": [{ id: "doc-1", name: "Project brief.pdf", type: "document", accessReference: "blobref:private-a" }] },
  });
  const audit = [];
  const server = createAppServer({ assetAuditWriter: async (record) => { audit.push(record); } });
  try {
    await new Promise((resolve, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", resolve); });
    const address = server.address();
    assert.ok(address && typeof address === "object");
    const response = await fetch("http://127.0.0.1:" + address.port + "/customer/applications/app-a/assets/doc-1/download", {
      headers: { authorization: "Bearer " + credential },
    });
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), { error: "asset_storage_provider_unavailable" });
    assert.equal(audit.length, 1);
    assert.equal(audit[0].outcome, "failure");
    assert.equal(audit[0].tenantId, "tenant-a");
    assert.equal(audit[0].assetId, "doc-1");
  } finally {
    await new Promise((resolve) => server.close(resolve));
    for (const key of keys) { if (previous[key] === undefined) delete process.env[key]; else process.env[key] = previous[key]; }
  }
});

test("asset download fails closed when durable audit persistence fails", async () => {
  const keys = ["EPER_CUSTOMER_ASSETS_API_ENABLED", "EPER_CUSTOMER_ACCESS_IDENTITIES_JSON", "EPER_CUSTOMER_WORKSPACE_MODULES_JSON", "EPER_CUSTOMER_APPLICATION_ASSIGNMENTS_JSON", "EPER_CUSTOMER_APPLICATION_ASSETS_JSON", "EPER_ASSET_STORAGE_ALLOWED_HOSTS_JSON"];
  const previous = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
  const credential = "client-assets-audit-failure-token-1234567890";
  process.env.EPER_CUSTOMER_ASSETS_API_ENABLED = "true";
  process.env.EPER_ASSET_STORAGE_ALLOWED_HOSTS_JSON = JSON.stringify(["storage.example.test"]);
  process.env.EPER_CUSTOMER_ACCESS_IDENTITIES_JSON = JSON.stringify({ [credential]: { tenantId: "tenant-a", actorId: "actor-a", roleKey: "customer", applicationIds: ["app-a"] } });
  process.env.EPER_CUSTOMER_WORKSPACE_MODULES_JSON = JSON.stringify({ "tenant-a": ["client-assets"] });
  process.env.EPER_CUSTOMER_APPLICATION_ASSIGNMENTS_JSON = JSON.stringify({ "tenant-a": ["app-a"] });
  process.env.EPER_CUSTOMER_APPLICATION_ASSETS_JSON = JSON.stringify({ "tenant-a": { "app-a": [{ id: "doc-1", name: "Project brief.pdf", type: "document", accessReference: "blobref:private-a" }] } });
  let providerCalls = 0;
  const server = createAppServer({
    assetStoragePort: { invoke: async () => { providerCalls += 1; return { success: true, value: { url: "https://storage.example.test/signed?token=must-not-leak", expiresAt: new Date(Date.now() + 60_000).toISOString() } }; } },
    assetAuditWriter: async () => { throw new Error("durable audit store unavailable"); },
  });
  try {
    await new Promise((resolve, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", resolve); });
    const address = server.address();
    assert.ok(address && typeof address === "object");
    const response = await fetch("http://127.0.0.1:" + address.port + "/customer/applications/app-a/assets/doc-1/download", { headers: { authorization: "Bearer " + credential } });
    assert.equal(response.status, 503);
    const body = await response.text();
    assert.equal(body.includes("must-not-leak"), false);
    assert.equal(body.includes("downloadUrl"), false);
    assert.equal(providerCalls, 1);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    for (const key of keys) { if (previous[key] === undefined) delete process.env[key]; else process.env[key] = previous[key]; }
  }
});
test("asset download rejects unsafe or overlong provider URLs and audits the failure", async () => {
  const keys = ["EPER_CUSTOMER_ASSETS_API_ENABLED", "EPER_CUSTOMER_ACCESS_IDENTITIES_JSON", "EPER_CUSTOMER_WORKSPACE_MODULES_JSON", "EPER_CUSTOMER_APPLICATION_ASSIGNMENTS_JSON", "EPER_CUSTOMER_APPLICATION_ASSETS_JSON"];
  const previous = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
  const credential = "client-assets-invalid-provider-token-123456789";
  process.env.EPER_CUSTOMER_ASSETS_API_ENABLED = "true";
  process.env.EPER_CUSTOMER_ACCESS_IDENTITIES_JSON = JSON.stringify({ [credential]: { tenantId: "tenant-a", actorId: "actor-a", roleKey: "customer", applicationIds: ["app-a"] } });
  process.env.EPER_CUSTOMER_WORKSPACE_MODULES_JSON = JSON.stringify({ "tenant-a": ["client-assets"] });
  process.env.EPER_CUSTOMER_APPLICATION_ASSIGNMENTS_JSON = JSON.stringify({ "tenant-a": ["app-a"] });
  process.env.EPER_CUSTOMER_APPLICATION_ASSETS_JSON = JSON.stringify({ "tenant-a": { "app-a": [{ id: "doc-1", name: "Project brief.pdf", type: "document", accessReference: "blobref:private-a" }] } });
  try {
    for (const descriptor of [
      { url: "http://storage.example.test/file", expiresAt: new Date(Date.now() + 60_000).toISOString() },
      { url: "https://storage.example.test/file", expiresAt: new Date(Date.now() + 30 * 60_000).toISOString() },
      { url: "https://untrusted.example.test/file", expiresAt: new Date(Date.now() + 60_000).toISOString() },
      { url: "https://user:pass@storage.example.test/file", expiresAt: new Date(Date.now() + 60_000).toISOString() },
    ]) {
      const audit = [];
      const server = createAppServer({
        assetDownloadResolver: async () => descriptor,
        assetAuditWriter: async (record) => { audit.push(record); },
      });
      try {
        await new Promise((resolve, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", resolve); });
        const address = server.address();
        assert.ok(address && typeof address === "object");
        const response = await fetch("http://127.0.0.1:" + address.port + "/customer/applications/app-a/assets/doc-1/download", {
          headers: { authorization: "Bearer " + credential },
        });
        assert.equal(response.status, 503);
        assert.deepEqual(await response.json(), { error: "asset_storage_provider_unavailable" });
        assert.equal(audit.length, 1);
        assert.equal(audit[0].outcome, "failure");
      } finally {
        await new Promise((resolve) => server.close(resolve));
      }
    }
  } finally {
    for (const key of keys) { if (previous[key] === undefined) delete process.env[key]; else process.env[key] = previous[key]; }
  }
});

test("customer assets intersect durable tenant ownership with actor application membership", async () => {
  const keys=["EPER_CUSTOMER_ASSETS_API_ENABLED","EPER_CUSTOMER_ACCESS_IDENTITIES_JSON","EPER_CUSTOMER_WORKSPACE_MODULES_JSON","EPER_CUSTOMER_APPLICATION_ASSIGNMENTS_JSON","EPER_CUSTOMER_APPLICATION_ASSETS_JSON"];
  const previous=Object.fromEntries(keys.map(key=>[key,process.env[key]]));
  const token="durable-assets-actor-token-000000000000001";
  process.env.EPER_CUSTOMER_ASSETS_API_ENABLED="true";
  process.env.EPER_CUSTOMER_ACCESS_IDENTITIES_JSON=JSON.stringify({[token]:{tenantId:"tenant-a",actorId:"actor-a",roleKey:"customer",applicationIds:["app-a"]}});
  process.env.EPER_CUSTOMER_WORKSPACE_MODULES_JSON=JSON.stringify({"tenant-a":["client-assets"]});
  delete process.env.EPER_CUSTOMER_APPLICATION_ASSIGNMENTS_JSON;
  process.env.EPER_CUSTOMER_APPLICATION_ASSETS_JSON=JSON.stringify({"tenant-a":{
    "app-owned-and-allowed":[{id:"visible",name:"Visible.pdf",type:"document",accessReference:"blobref:visible"}],
    "app-owned-but-not-allowed":[{id:"hidden",name:"Hidden.pdf",type:"document",accessReference:"blobref:hidden"}]
  }});
  const tenantStore={async listActive(tenantId){assert.equal(tenantId,"tenant-a");return ["app-owned-and-allowed","app-owned-but-not-allowed"];}};
  const actorStore={async listActive(tenantId,actorId){assert.equal(tenantId,"tenant-a");assert.equal(actorId,"actor-a");return ["app-owned-and-allowed"];}};
  const server=createAppServer({tenantApplicationAssignmentStore:tenantStore,actorApplicationAssignmentStore:actorStore});
  try{
    await new Promise((resolve,reject)=>{server.once("error",reject);server.listen(0,"127.0.0.1",resolve);});
    const address=server.address();assert.ok(address&&typeof address==="object");
    const response=await fetch("http://127.0.0.1:"+address.port+"/customer/assets",{headers:{authorization:"Bearer "+token}});
    assert.equal(response.status,200);
    const body=await response.json();
    assert.deepEqual(body.assets.map(asset=>asset.id),["visible"]);
  }finally{
    await new Promise(resolve=>server.close(resolve));
    for(const key of keys){if(previous[key]===undefined)delete process.env[key];else process.env[key]=previous[key];}
  }
});


test("PostgreSQL customer asset manifest uses repository records and never falls back to JSON", async () => {
  const keys = [
    "EPER_CUSTOMER_ASSETS_API_ENABLED",
    "EPER_CUSTOMER_ASSET_UPLOAD_API_ENABLED",
    "EPER_CUSTOMER_ASSET_METADATA_API_ENABLED",
    "EPER_CUSTOMER_ACCESS_IDENTITIES_JSON",
    "EPER_CUSTOMER_WORKSPACE_MODULES_JSON",
    "EPER_CUSTOMER_APPLICATION_ASSIGNMENTS_JSON",
    "EPER_CUSTOMER_APPLICATION_ASSETS_JSON",
  ];
  const previous = Object.fromEntries(keys.map(key => [key, process.env[key]]));
  const token = "postgres-manifest-regression-token-00000001";
  const calls = [];

  process.env.EPER_CUSTOMER_ASSETS_API_ENABLED = "true";
  process.env.EPER_CUSTOMER_ASSET_METADATA_API_ENABLED = "true";
  process.env.EPER_CUSTOMER_ACCESS_IDENTITIES_JSON = JSON.stringify({
    [token]: {
      tenantId: "tenant-a",
      actorId: "actor-a",
      roleKey: "customer",
      applicationIds: ["app-a"],
    },
  });
  process.env.EPER_CUSTOMER_WORKSPACE_MODULES_JSON = JSON.stringify({
    "tenant-a": ["client-assets"],
  });
  process.env.EPER_CUSTOMER_APPLICATION_ASSIGNMENTS_JSON = JSON.stringify({
    "tenant-a": ["app-a", "app-b"],
  });

  // Invalid JSON proves PostgreSQL mode does not parse the legacy manifest.
  process.env.EPER_CUSTOMER_APPLICATION_ASSETS_JSON = "{invalid-json";

  const repository = {
    async listForApplication(tenantId, applicationId) {
      calls.push({ tenantId, applicationId });
      return [{
        tenantId,
        assetId: "pg-asset-1",
        scope: "application_restricted",
        ownerApplicationId: applicationId,
        displayName: "PostgreSQL brief",
        originalFileName: "brief.pdf",
        mediaCategory: "document",
        mimeType: "application/pdf",
        fileExtension: "pdf",
        sizeBytes: 2048,
        checksumSha256: null,
        storageAdapterKey: "private-adapter",
        uploadStatus: "available",
        scanStatus: "clean",
        lifecycleStatus: "active",
        version: 1,
        createdBy: "actor-a",
        createdAt: "2026-12-17T00:00:00.000Z",
      }];
    },
  };

  const server = createAppServer({ customerAssetRepository: repository });

  try {
    await new Promise((resolve, reject) => {
      server.once("error", reject);
      server.listen(0, "127.0.0.1", resolve);
    });

    const address = server.address();
    assert.ok(address && typeof address === "object");

    const response = await fetch(`http://127.0.0.1:${address.port}/customer/assets`, {
      headers: { authorization: "Bearer " + token },
    });

    assert.equal(response.status, 200);
    const body = await response.json();

    assert.deepEqual(calls, [{ tenantId: "tenant-a", applicationId: "app-a" }]);
    assert.equal(body.total, 1);
    assert.equal(body.applicationCount, 1);
    assert.deepEqual(body.assets, [{
      id: "pg-asset-1",
      applicationId: "app-a",
      name: "PostgreSQL brief",
      type: "document",
      mimeType: "application/pdf",
      sizeBytes: 2048,
    }]);
    assert.equal("storageAdapterKey" in body.assets[0], false);
    assert.equal("originalFileName" in body.assets[0], false);
  } finally {
    await new Promise(resolve => server.close(resolve));
    for (const key of keys) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
  }
});


async function requestPostgresManifest(repository, path = "/customer/assets") {
  const keys = [
    "EPER_CUSTOMER_ASSETS_API_ENABLED",
    "EPER_CUSTOMER_ASSET_UPLOAD_API_ENABLED",
    "EPER_CUSTOMER_ASSET_METADATA_API_ENABLED",
    "EPER_CUSTOMER_ACCESS_IDENTITIES_JSON",
    "EPER_CUSTOMER_WORKSPACE_MODULES_JSON",
    "EPER_CUSTOMER_APPLICATION_ASSIGNMENTS_JSON",
    "EPER_CUSTOMER_APPLICATION_ASSETS_JSON",
  ];
  const previous = Object.fromEntries(keys.map(key => [key, process.env[key]]));
  const token = "postgres-manifest-edge-case-token-00000001";

  process.env.EPER_CUSTOMER_ASSETS_API_ENABLED = "true";
  process.env.EPER_CUSTOMER_ASSET_UPLOAD_API_ENABLED = "false";
  process.env.EPER_CUSTOMER_ASSET_METADATA_API_ENABLED = "true";
  process.env.EPER_CUSTOMER_ACCESS_IDENTITIES_JSON = JSON.stringify({
    [token]: {
      tenantId: "tenant-a",
      actorId: "actor-a",
      roleKey: "customer",
      applicationIds: ["app-a"],
    },
  });
  process.env.EPER_CUSTOMER_WORKSPACE_MODULES_JSON = JSON.stringify({
    "tenant-a": ["client-assets"],
  });
  process.env.EPER_CUSTOMER_APPLICATION_ASSIGNMENTS_JSON = JSON.stringify({
    "tenant-a": ["app-a"],
  });

  // PostgreSQL mode must work without the legacy JSON manifest variable.
  delete process.env.EPER_CUSTOMER_APPLICATION_ASSETS_JSON;

  const server = createAppServer({ customerAssetRepository: repository });

  try {
    await new Promise((resolve, reject) => {
      server.once("error", reject);
      server.listen(0, "127.0.0.1", resolve);
    });

    const address = server.address();
    assert.ok(address && typeof address === "object");

    const response = await fetch(`http://127.0.0.1:${address.port}${path}`, {
      headers: { authorization: "Bearer " + token },
    });

    return {
      status: response.status,
      body: await response.json(),
    };
  } finally {
    await new Promise(resolve => server.close(resolve));
    for (const key of keys) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
  }
}

test("PostgreSQL manifest returns 503 when repository access fails", async () => {
  const result = await requestPostgresManifest({
    async listForApplication() {
      throw new Error("simulated repository failure");
    },
  });

  assert.equal(result.status, 503);
  assert.deepEqual(result.body, { error: "customer_assets_unavailable" });
});

test("PostgreSQL manifest returns a valid empty result without JSON fallback", async () => {
  const result = await requestPostgresManifest({
    async listForApplication() {
      return [];
    },
  });

  assert.equal(result.status, 200);
  assert.deepEqual(result.body, {
    assets: [],
    total: 0,
    applicationCount: 0,
    nextCursor: null,
  });
});

test("PostgreSQL manifest preserves pagination and all=true response semantics", async () => {
  const records = Array.from({ length: 101 }, (_, index) => ({
    tenantId: "tenant-a",
    assetId: `pg-page-asset-${index + 1}`,
    scope: "application_restricted",
    ownerApplicationId: "app-a",
    displayName: `Document ${index + 1}`,
    originalFileName: `document-${index + 1}.pdf`,
    mediaCategory: "document",
    mimeType: "application/pdf",
    fileExtension: "pdf",
    sizeBytes: 1024,
    checksumSha256: null,
    storageAdapterKey: "private-adapter",
    uploadStatus: "available",
    scanStatus: "clean",
    lifecycleStatus: "active",
    version: 1,
    createdBy: "actor-a",
    createdAt: "2026-12-17T00:00:00.000Z",
  }));

  const repository = {
    async listForApplication() {
      return records;
    },
  };

  const firstPage = await requestPostgresManifest(repository);
  assert.equal(firstPage.status, 200);
  assert.equal(firstPage.body.assets.length, 100);
  assert.equal(firstPage.body.total, 101);
  assert.equal(firstPage.body.applicationCount, 1);
  assert.equal(firstPage.body.nextCursor, "100");

  const secondPage = await requestPostgresManifest(repository, "/customer/assets?cursor=100");
  assert.equal(secondPage.status, 200);
  assert.equal(secondPage.body.assets.length, 1);
  assert.equal(secondPage.body.assets[0].id, "pg-page-asset-101");
  assert.equal(secondPage.body.nextCursor, null);

  const complete = await requestPostgresManifest(repository, "/customer/assets?all=true");
  assert.equal(complete.status, 200);
  assert.equal(complete.body.assets.length, 101);
  assert.equal(complete.body.total, 101);
  assert.equal(complete.body.nextCursor, null);

  const conflictingPagination = await requestPostgresManifest(
    repository,
    "/customer/assets?all=true&cursor=0",
  );
  assert.equal(conflictingPagination.status, 400);
  assert.deepEqual(conflictingPagination.body, {
    error: "cursor_not_allowed_with_all",
  });
});

test("asset downloads enforce durable tenant ownership and actor membership without environment allowlists", async () => {
  const keys = ["EPER_CUSTOMER_ASSETS_API_ENABLED", "EPER_CUSTOMER_ACCESS_IDENTITIES_JSON",
    "EPER_CUSTOMER_WORKSPACE_MODULES_JSON", "EPER_CUSTOMER_APPLICATION_ASSIGNMENTS_JSON",
    "EPER_CUSTOMER_APPLICATION_ASSETS_JSON", "EPER_ASSET_STORAGE_ALLOWED_HOSTS_JSON"];
  const previous = Object.fromEntries(keys.map(key => [key, process.env[key]]));
  const token = "durable-asset-download-authorization-token-0001";
  process.env.EPER_CUSTOMER_ASSETS_API_ENABLED = "true";
  process.env.EPER_ASSET_STORAGE_ALLOWED_HOSTS_JSON = JSON.stringify(["storage.example.test"]);
  process.env.EPER_CUSTOMER_ACCESS_IDENTITIES_JSON = JSON.stringify({
    [token]: { tenantId: "tenant-a", actorId: "actor-a", roleKey: "customer" },
  });
  process.env.EPER_CUSTOMER_WORKSPACE_MODULES_JSON = JSON.stringify({ "tenant-a": ["client-assets"] });
  delete process.env.EPER_CUSTOMER_APPLICATION_ASSIGNMENTS_JSON;
  process.env.EPER_CUSTOMER_APPLICATION_ASSETS_JSON = JSON.stringify({
    "tenant-a": { "app-a": [{ id: "doc-a", name: "Brief.pdf", type: "document", accessReference: "blobref:private-a" }] },
  });
  const tenantStore = { async listActive(tenantId) { assert.equal(tenantId, "tenant-a"); return ["app-a"]; } };
  const actorStore = { async isAssigned(tenantId, actorId, applicationId) {
    assert.deepEqual([tenantId, actorId, applicationId], ["tenant-a", "actor-a", "app-a"]);
    return true;
  } };
  let resolverCalls = 0;
  const server = createAppServer({
    tenantApplicationAssignmentStore: tenantStore,
    actorApplicationAssignmentStore: actorStore,
    assetDownloadResolver: async () => {
      resolverCalls += 1;
      return { url: "https://storage.example.test/signed-download", expiresAt: new Date(Date.now() + 60_000).toISOString() };
    },
    assetAuditWriter: async () => {},
  });
  try {
    await new Promise((resolve, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", resolve); });
    const address = server.address(); assert.ok(address && typeof address === "object");
    const response = await fetch("http://127.0.0.1:" + address.port + "/customer/applications/app-a/assets/doc-a/download",
      { headers: { authorization: "Bearer " + token } });
    assert.equal(response.status, 200);
    assert.equal(resolverCalls, 1);
    const deniedStore = { async isAssigned() { return false; } };
    const deniedServer = createAppServer({
      tenantApplicationAssignmentStore: tenantStore,
      actorApplicationAssignmentStore: deniedStore,
      assetDownloadResolver: async () => { resolverCalls += 1; return { url: "https://storage.example.test/should-not-run", expiresAt: new Date(Date.now() + 60_000).toISOString() }; },
      assetAuditWriter: async () => {},
    });
    try {
      await new Promise((resolve, reject) => { deniedServer.once("error", reject); deniedServer.listen(0, "127.0.0.1", resolve); });
      const deniedAddress = deniedServer.address(); assert.ok(deniedAddress && typeof deniedAddress === "object");
      const denied = await fetch("http://127.0.0.1:" + deniedAddress.port + "/customer/applications/app-a/assets/doc-a/download",
        { headers: { authorization: "Bearer " + token } });
      // Keep asset existence non-disclosing: unauthorized application/actor access is 404.
      assert.equal(denied.status, 404);
      assert.deepEqual(await denied.json(), { error: "asset_not_found" });
      assert.equal(resolverCalls, 1, "storage provider must not be called for an unauthorized actor");
    } finally { await new Promise(resolve => deniedServer.close(resolve)); }
  } finally {
    await new Promise(resolve => server.close(resolve));
    for (const key of keys) { if (previous[key] === undefined) delete process.env[key]; else process.env[key] = previous[key]; }
  }
});



test("PostgreSQL asset downloads use the completed upload-session reference and never fall back to JSON", async () => {
  const keys = ["EPER_CUSTOMER_ASSETS_API_ENABLED", "EPER_CUSTOMER_ASSET_UPLOAD_API_ENABLED", "EPER_CUSTOMER_ASSET_METADATA_API_ENABLED",
    "EPER_CUSTOMER_ACCESS_IDENTITIES_JSON", "EPER_CUSTOMER_WORKSPACE_MODULES_JSON",
    "EPER_CUSTOMER_APPLICATION_ASSIGNMENTS_JSON", "EPER_CUSTOMER_APPLICATION_ASSETS_JSON",
    "EPER_ASSET_STORAGE_ALLOWED_HOSTS_JSON"];
  const previous = Object.fromEntries(keys.map(key => [key, process.env[key]]));
  const token = "postgres-asset-download-lookup-token-00000001";
  process.env.EPER_CUSTOMER_ASSETS_API_ENABLED = "true";
  process.env.EPER_CUSTOMER_ASSET_METADATA_API_ENABLED = "true";
  process.env.EPER_ASSET_STORAGE_ALLOWED_HOSTS_JSON = JSON.stringify(["storage.example.test"]);
  process.env.EPER_CUSTOMER_ACCESS_IDENTITIES_JSON = JSON.stringify({
    [token]: { tenantId: "tenant-a", actorId: "actor-a", roleKey: "customer", applicationIds: ["app-a"] },
  });
  process.env.EPER_CUSTOMER_WORKSPACE_MODULES_JSON = JSON.stringify({ "tenant-a": ["client-assets"] });
  process.env.EPER_CUSTOMER_APPLICATION_ASSIGNMENTS_JSON = JSON.stringify({ "tenant-a": ["app-a"] });
  // This legacy entry deliberately contains the metadata placeholder, never a usable object reference.
  process.env.EPER_CUSTOMER_APPLICATION_ASSETS_JSON = JSON.stringify({
    "tenant-a": { "app-a": [
      { id: "asset-clean", name: "Brief.pdf", mimeType: "application/pdf", accessReference: "pending:metadata-placeholder" },
      { id: "asset-missing", name: "Missing.pdf", accessReference: "pending:must-not-fallback" },
      { id: "asset-error", name: "Error.pdf", accessReference: "pending:must-not-reach-resolver" },
    ] },
  });
  const lookups = [];
  const resolverReferences = [];
  const audit = [];
  const server = createAppServer({
    customerAssetRepository: {
      async getDownloadAsset(tenantId, applicationId, assetId) {
        lookups.push([tenantId, applicationId, assetId]);
        if (assetId === "asset-error") throw new Error("synthetic PostgreSQL lookup failure");
        return assetId === "asset-clean"
          ? { accessReference: "provider-upload-session-object-ref", fileName: "Brief.pdf", mimeType: "application/pdf" }
          : null;
      },
    },
    assetDownloadResolver: async input => {
      resolverReferences.push(input.accessReference);
      return { url: "https://storage.example.test/signed-download", expiresAt: new Date(Date.now() + 60_000).toISOString() };
    },
    assetAuditWriter: async record => { audit.push(record); },
  });
  try {
    await new Promise((resolve, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", resolve); });
    const address = server.address();
    assert.ok(address && typeof address === "object");
    const base = "http://127.0.0.1:" + address.port;
    const ok = await fetch(base + "/customer/applications/app-a/assets/asset-clean/download", {
      headers: { authorization: "Bearer " + token },
    });
    assert.equal(ok.status, 200);
    assert.equal((await ok.json()).fileName, "Brief.pdf");
    assert.deepEqual(resolverReferences, ["provider-upload-session-object-ref"]);
    const missing = await fetch(base + "/customer/applications/app-a/assets/asset-missing/download", {
      headers: { authorization: "Bearer " + token },
    });
    assert.equal(missing.status, 404);
    assert.deepEqual(resolverReferences, ["provider-upload-session-object-ref"],
      "a missing PostgreSQL row must not reach the resolver via the legacy placeholder");
    assert.deepEqual(lookups, [
      ["tenant-a", "app-a", "asset-clean"],
      ["tenant-a", "app-a", "asset-missing"],
    ]);
    const failedLookup = await fetch(base + "/customer/applications/app-a/assets/asset-error/download", {
      headers: { authorization: "Bearer " + token },
    });
    assert.equal(failedLookup.status, 503);
    assert.deepEqual(resolverReferences, ["provider-upload-session-object-ref"],
      "a PostgreSQL repository error must fail closed before the download resolver");
    assert.deepEqual(lookups, [
      ["tenant-a", "app-a", "asset-clean"],
      ["tenant-a", "app-a", "asset-missing"],
      ["tenant-a", "app-a", "asset-error"],
    ]);
    assert.deepEqual(audit.map(record => record.outcome), ["success", "denied", "failure"]);
  } finally {
    await new Promise(resolve => server.close(resolve));
    for (const key of keys) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
  }
});
