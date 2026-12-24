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

test("all field maximum lengths are accepted and maximum plus one is rejected", () => {
  const atLimits = {
    name: "n".repeat(120),
    email: `${"x".repeat(250)}@a.b`,
    organisation: "o".repeat(160),
    phone: "1".repeat(40),
    subject: "s".repeat(160),
    message: "m".repeat(5000),
  };

  assert.equal(validatePublicEnquiry(atLimits).ok, true);

  for (const [field, maximum] of Object.entries({
    name: 120,
    email: 254,
    organisation: 160,
    phone: 40,
    subject: 160,
    message: 5000,
  })) {
    assert.equal(
      validatePublicEnquiry({
        ...valid,
        [field]: field === "email"
          ? `${"x".repeat(251)}@a.b`
          : "x".repeat(maximum + 1),
      }).ok,
      false,
      `${field} should reject maximum plus one`,
    );
  }
});

test("valid fields are trimmed and omitted optional fields become null", () => {
  const result = validatePublicEnquiry({
    name: "  A Visitor  ",
    email: "  visitor@example.com  ",
    subject: "  Application enquiry  ",
    message: "  Please contact us.  ",
  });

  assert.deepEqual(result, {
    ok: true,
    value: {
      name: "A Visitor",
      email: "visitor@example.com",
      organisation: null,
      phone: null,
      subject: "Application enquiry",
      message: "Please contact us.",
    },
  });
});

test("whitespace-only required and supplied optional fields are rejected", () => {
  for (const field of ["name", "email", "subject", "message", "organisation", "phone"]) {
    assert.equal(
      validatePublicEnquiry({ ...valid, [field]: "   " }).ok,
      false,
      `${field} should reject whitespace-only input`,
    );
  }
});

test("empty optional fields are normalized to null", () => {
  const result = validatePublicEnquiry({
    ...valid,
    organisation: "",
    phone: "",
  });

  assert.equal(result.ok, true);
  assert.equal(result.value.organisation, null);
  assert.equal(result.value.phone, null);
});

test("non-object inputs and non-string field values are rejected", () => {
  for (const value of [null, [], "text", 42, { ...valid, name: 123 }]) {
    assert.equal(validatePublicEnquiry(value).ok, false);
  }
});

test("invalid enquiry does not call the persistence store", async () => {
  let createCalled = false;

  const result = await recordPublicEnquiry(
    { ...valid, email: "invalid" },
    { create: async () => { createCalled = true; } },
    () => "must-not-be-created",
  );

  assert.deepEqual(result, { ok: false });
  assert.equal(createCalled, false);
});
