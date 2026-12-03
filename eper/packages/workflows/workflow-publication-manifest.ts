import { createHash } from "node:crypto";
import {
  WORKFLOW_CAPABILITY_CATALOGUE,
  WORKFLOW_CAPABILITY_CATALOGUE_VERSION,
} from "./workflow-capability-adapter.js";

export const WORKFLOW_PUBLICATION_MANIFEST_FORMAT_VERSION = 1;

export interface WorkflowPublicationManifest {
  formatVersion: number;
  capabilityCatalogueVersion: string;
  descriptorSetDigest: string;
  tenantId: string;
  applicationId: string;
  workflowId: string;
  definitionVersion: number;
  definitionDigest: string;
}

export interface WorkflowPublicationManifestIdentity {
  tenantId: string;
  applicationId: string;
  workflowId: string;
  definitionVersion: number;
  definitionDigest: string;
}

export interface CreatedWorkflowPublicationManifest {
  manifest: WorkflowPublicationManifest;
  manifestDigest: string;
}

function canonical(value: unknown): string {
  if (Array.isArray(value)) {
    return "[" + value.map(canonical).join(",") + "]";
  }

  if (value && typeof value === "object") {
    return "{" + Object.entries(value as Record<string, unknown>)
      .sort(([left], [right]) => left < right ? -1 : left > right ? 1 : 0)
      .map(([key, item]) => JSON.stringify(key) + ":" + canonical(item))
      .join(",") + "}";
  }

  return JSON.stringify(value) ?? "null";
}

function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

/**
 * Hashes the complete platform-owned descriptor set.
 * Descriptor order is normalized by typeId; nested array order is preserved.
 */
export function computeWorkflowCapabilityDescriptorSetDigest(): string {
  const descriptors = [...WORKFLOW_CAPABILITY_CATALOGUE]
    .sort((left, right) =>
      left.typeId < right.typeId ? -1 : left.typeId > right.typeId ? 1 : 0
    );

  return sha256(canonical(descriptors));
}

export function createWorkflowPublicationManifest(
  identity: WorkflowPublicationManifestIdentity,
  capabilityCatalogueVersion: string,
): CreatedWorkflowPublicationManifest {
  if (capabilityCatalogueVersion !== WORKFLOW_CAPABILITY_CATALOGUE_VERSION) {
    throw new Error("WORKFLOW_PUBLICATION_MANIFEST_UNSUPPORTED_CATALOGUE_VERSION");
  }

  if (!Number.isSafeInteger(identity.definitionVersion) || identity.definitionVersion < 1 ||
      !/^[a-f0-9]{64}$/.test(identity.definitionDigest)) {
    throw new Error("WORKFLOW_PUBLICATION_MANIFEST_INVALID_IDENTITY");
  }

  const manifest: WorkflowPublicationManifest = {
    formatVersion: WORKFLOW_PUBLICATION_MANIFEST_FORMAT_VERSION,
    capabilityCatalogueVersion,
    descriptorSetDigest: computeWorkflowCapabilityDescriptorSetDigest(),
    tenantId: identity.tenantId,
    applicationId: identity.applicationId,
    workflowId: identity.workflowId,
    definitionVersion: identity.definitionVersion,
    definitionDigest: identity.definitionDigest,
  };

  return {
    manifest,
    manifestDigest: sha256(canonical(manifest)),
  };
}

/**
 * Verifies the stored manifest against the local platform catalogue and
 * the expected immutable publication identity.
 */
export function verifyWorkflowPublicationManifest(
  value: unknown,
  manifestDigest: unknown,
  expected: WorkflowPublicationManifestIdentity,
): boolean {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
      typeof manifestDigest !== "string" || !/^[a-f0-9]{64}$/.test(manifestDigest)) {
    return false;
  }

  const manifest = value as Record<string, unknown>;
  const expectedKeys = [
    "formatVersion",
    "capabilityCatalogueVersion",
    "descriptorSetDigest",
    "tenantId",
    "applicationId",
    "workflowId",
    "definitionVersion",
    "definitionDigest",
  ].sort();

  if (Object.keys(manifest).sort().join("|") !== expectedKeys.join("|")) {
    return false;
  }

  if (manifest.formatVersion !== WORKFLOW_PUBLICATION_MANIFEST_FORMAT_VERSION ||
      manifest.capabilityCatalogueVersion !== WORKFLOW_CAPABILITY_CATALOGUE_VERSION ||
      manifest.descriptorSetDigest !== computeWorkflowCapabilityDescriptorSetDigest() ||
      manifest.tenantId !== expected.tenantId ||
      manifest.applicationId !== expected.applicationId ||
      manifest.workflowId !== expected.workflowId ||
      manifest.definitionVersion !== expected.definitionVersion ||
      manifest.definitionDigest !== expected.definitionDigest) {
    return false;
  }

  return sha256(canonical(manifest)) === manifestDigest;
}
