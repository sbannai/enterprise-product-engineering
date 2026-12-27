import test from "node:test";
import assert from "node:assert/strict";
import {
  chmodSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  resolvePrivateEnquiryConfiguration,
} from "../dist/packages/private-enquiry/private-enquiry-config-resolver.js";

test("production with feature enabled rejects successfully decrypted disabled configuration", async () => {
  const directory = mkdtempSync(join(tmpdir(), "eper-private-enquiry-resolver-"));

  try {
    const configPath = join(directory, "private-enquiry.enc.json");
    const sopsPath = join(directory, "sops");
    const disabledConfiguration = JSON.stringify({
      enquiry: {
        enabled: false,
        email: { enabled: false, destination: "" },
        whatsapp: {
          enabled: false,
          destination: "",
          provider: "meta-cloud-api",
          phoneNumberId: "",
          accessToken: "",
          appSecret: "",
          verifyToken: "",
        },
        security: {
          rateLimitEnabled: true,
          rateLimitHmacKey: "",
          honeypotEnabled: true,
        },
      },
    });

    writeFileSync(configPath, "test-encrypted-payload");
    writeFileSync(
      sopsPath,
      `#!/bin/sh\nprintf '%s' '${disabledConfiguration}'\n`,
      { mode: 0o700 },
    );
    chmodSync(sopsPath, 0o700);

    await assert.rejects(
      () => resolvePrivateEnquiryConfiguration({
        environment: {
          NODE_ENV: "production",
          EPER_PRIVATE_ENQUIRY_ENABLED: "true",
          EPER_PRIVATE_ENQUIRY_CONFIG_FILE: configPath,
          SOPS_AGE_KEY: "test-only-placeholder",
          PATH: `${directory}:${process.env.PATH ?? ""}`,
        },
        localConfigPath: configPath,
      }),
      { message: "PRIVATE_ENQUIRY_PRODUCTION_CONFIG_DISABLED" },
    );
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("production with feature gate off returns disabled config without requiring SOPS or age", async () => {
  const result = await resolvePrivateEnquiryConfiguration({
    environment: {
      NODE_ENV: "production",
      EPER_PRIVATE_ENQUIRY_ENABLED: "false",
    },
  });

  assert.equal(result.enquiry.enabled, false);
  assert.equal(result.enquiry.email.enabled, false);
  assert.equal(result.enquiry.whatsapp.enabled, false);
});

test("production with feature gate absent remains disabled", async () => {
  const result = await resolvePrivateEnquiryConfiguration({
    environment: { NODE_ENV: "production" },
  });

  assert.equal(result.enquiry.enabled, false);
});

test("production with feature enabled rejects a missing encrypted configuration file", async () => {
  await assert.rejects(
    () => resolvePrivateEnquiryConfiguration({
      environment: {
        NODE_ENV: "production",
        EPER_PRIVATE_ENQUIRY_ENABLED: "true",
      },
      localConfigPath: "config/__private-enquiry-test-file-must-not-exist__.enc.json",
    }),
    { message: "PRIVATE_ENQUIRY_CONFIG_FILE_REQUIRED" },
  );
});

test("production with feature enabled rejects missing age identity", async () => {
  await assert.rejects(
    () => resolvePrivateEnquiryConfiguration({
      environment: {
        NODE_ENV: "production",
        EPER_PRIVATE_ENQUIRY_ENABLED: "true",
        EPER_PRIVATE_ENQUIRY_CONFIG_FILE: "config/private-enquiry.enc.json",
      },
    }),
    { message: "PRIVATE_ENQUIRY_CONFIG_DECRYPTION_KEY_REQUIRED" },
  );
});

test("local environment with missing encrypted file retains safe disabled fallback", async () => {
  const result = await resolvePrivateEnquiryConfiguration({
    environment: {
      NODE_ENV: "development",
    },
    localConfigPath: "config/__private-enquiry-test-file-must-not-exist__.enc.json",
  });

  assert.equal(result.enquiry.enabled, false);
  assert.equal(result.enquiry.email.enabled, false);
});
