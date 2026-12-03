import test from "node:test";
import assert from "node:assert/strict";
import {
  computeWorkflowCapabilityDescriptorSetDigest,
  createWorkflowPublicationManifest,
  verifyWorkflowPublicationManifest,
} from "../dist/packages/workflows/workflow-publication-manifest.js";

const identity = {
  tenantId: "tenant-01",
  applicationId: "application-01",
  workflowId: "leave-workflow",
  definitionVersion: 3,
  definitionDigest: "a".repeat(64),
};

test("descriptor-set digest is deterministic and SHA-256 formatted", () => {
  const first = computeWorkflowCapabilityDescriptorSetDigest();
  const second = computeWorkflowCapabilityDescriptorSetDigest();

  assert.equal(first, second);
  assert.match(first, /^[a-f0-9]{64}$/);
});

test("creates a manifest bound to the complete publication identity", () => {
  const created = createWorkflowPublicationManifest(identity, "1.0.0");

  assert.deepEqual(created.manifest, {
    formatVersion: 1,
    capabilityCatalogueVersion: "1.0.0",
    descriptorSetDigest: computeWorkflowCapabilityDescriptorSetDigest(),
    ...identity,
  });
  assert.match(created.manifestDigest, /^[a-f0-9]{64}$/);
});

test("verifies a valid publication manifest", () => {
  const created = createWorkflowPublicationManifest(identity, "1.0.0");

  assert.equal(
    verifyWorkflowPublicationManifest(
      created.manifest,
      created.manifestDigest,
      identity,
    ),
    true,
  );
});

test("rejects a manifest whose content has been tampered with", () => {
  const created = createWorkflowPublicationManifest(identity, "1.0.0");
  const tampered = {
    ...created.manifest,
    workflowId: "different-workflow",
  };

  assert.equal(
    verifyWorkflowPublicationManifest(tampered, created.manifestDigest, identity),
    false,
  );
});

test("rejects a manifest digest that does not match its content", () => {
  const created = createWorkflowPublicationManifest(identity, "1.0.0");

  assert.equal(
    verifyWorkflowPublicationManifest(
      created.manifest,
      "b".repeat(64),
      identity,
    ),
    false,
  );
});

test("rejects a manifest bound to a different publication identity", () => {
  const created = createWorkflowPublicationManifest(identity, "1.0.0");

  assert.equal(
    verifyWorkflowPublicationManifest(
      created.manifest,
      created.manifestDigest,
      { ...identity, tenantId: "another-tenant" },
    ),
    false,
  );
});

test("rejects unsupported catalogue versions", () => {
  assert.throws(
    () => createWorkflowPublicationManifest(identity, "2.0.0"),
    /WORKFLOW_PUBLICATION_MANIFEST_UNSUPPORTED_CATALOGUE_VERSION/,
  );
});

test("rejects malformed manifest input", () => {
  assert.equal(
    verifyWorkflowPublicationManifest(null, "a".repeat(64), identity),
    false,
  );

  assert.equal(
    verifyWorkflowPublicationManifest({}, "invalid-digest", identity),
    false,
  );
});

test("rejects unexpected properties and incorrectly typed manifest fields", () => {
  const created = createWorkflowPublicationManifest(identity, "1.0.0");

  assert.equal(
    verifyWorkflowPublicationManifest(
      { ...created.manifest, unexpected: true },
      created.manifestDigest,
      identity,
    ),
    false,
  );

  assert.equal(
    verifyWorkflowPublicationManifest(
      { ...created.manifest, formatVersion: { version: 1 } },
      created.manifestDigest,
      identity,
    ),
    false,
  );
});
