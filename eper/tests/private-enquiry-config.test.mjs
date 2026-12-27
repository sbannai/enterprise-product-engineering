import test from "node:test";
import assert from "node:assert/strict";
import { validatePrivateEnquiryConfiguration } from "../dist/packages/private-enquiry/private-enquiry-config.js";

const validDisabledConfiguration = {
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
    security: { rateLimitEnabled: true, rateLimitHmacKey: "", honeypotEnabled: true },
  },
};

test("private enquiry configuration accepts disabled channels without credentials", () => {
  const result = validatePrivateEnquiryConfiguration(validDisabledConfiguration);
  assert.equal(result.enquiry.enabled, false);
  assert.equal(result.enquiry.email.enabled, false);
  assert.equal(result.enquiry.whatsapp.enabled, false);
  assert.equal(result.enquiry.security.rateLimitEnabled, true);
});

test("private enquiry configuration rejects enabled email without a destination", () => {
  const invalid = structuredClone(validDisabledConfiguration);
  invalid.enquiry.email.enabled = true;
  assert.throws(
    () => validatePrivateEnquiryConfiguration(invalid),
    { message: "PRIVATE_ENQUIRY_CONFIG_INVALID:email_destination_required" },
  );
});

test("private enquiry configuration rejects enabled WhatsApp without credentials", () => {
  const invalid = structuredClone(validDisabledConfiguration);
  invalid.enquiry.whatsapp.enabled = true;
  assert.throws(
    () => validatePrivateEnquiryConfiguration(invalid),
    { message: "PRIVATE_ENQUIRY_CONFIG_INVALID:whatsapp_credentials_required" },
  );
});

test("private enquiry configuration rejects unsupported providers", () => {
  const invalid = structuredClone(validDisabledConfiguration);
  invalid.enquiry.whatsapp.provider = "twilio";
  assert.throws(
    () => validatePrivateEnquiryConfiguration(invalid),
    { message: "PRIVATE_ENQUIRY_CONFIG_INVALID:whatsapp.provider" },
  );
});
