import test from "node:test";
import assert from "node:assert/strict";
import { recordPublicEnquiry, validatePublicEnquiry } from "../dist/packages/private-enquiry/private-enquiry-service.js";

const valid = {
  name: "A Visitor",
  email: "visitor@example.com",
  organisation: "Example Ltd",
  phone: "+91 9000000000",
  subject: "Application enquiry",
  message: "We would like to discuss an application.",
};

test("valid enquiry is normalized and persisted through the store contract", async () => {
  let saved;
  const result = await recordPublicEnquiry(valid, { create: async (value) => { saved = value; } },
    () => "enq_test_1", () => new Date("2026-12-24T00:00:00.000Z"));
  assert.deepEqual(result, { ok: true, enquiryId: "enq_test_1" });
  assert.equal(saved.email, valid.email);
  assert.equal(saved.status, undefined);
  assert.equal(saved.createdAt, "2026-12-24T00:00:00.000Z");
});

test("invalid email and oversized message are rejected", () => {
  assert.equal(validatePublicEnquiry({ ...valid, email: "bad" }).ok, false);
  assert.equal(validatePublicEnquiry({ ...valid, message: "x".repeat(5001) }).ok, false);
});

test("honeypot submissions are rejected", () => {
  assert.equal(validatePublicEnquiry({ ...valid, website: "bot-filled" }).ok, false);
});

test("missing required fields are rejected", () => {
  assert.equal(validatePublicEnquiry({ name: "Only name" }).ok, false);
});
