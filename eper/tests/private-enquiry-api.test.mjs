import test from "node:test";
import assert from "node:assert/strict";
import { createAppServer } from "../dist/apps/api/server.js";

const HMAC_KEY = "test-only-private-enquiry-hmac-key-32";

const validForm = new URLSearchParams({
  name: "A Visitor",
  email: "visitor@example.com",
  organisation: "Example Ltd",
  phone: "+91 9000000000",
  subject: "Application enquiry",
  message: "We would like to discuss an application.",
});

async function withServer(options, run) {
  const server = createAppServer(options);
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });

  const address = server.address();
  assert.ok(address && typeof address === "object");

  try {
    await run(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  }
}

function fakeStore({ allowed = true } = {}) {
  const calls = { rateLimit: [], enquiries: [] };

  return {
    calls,
    store: {
      async consumeRateLimit(...args) {
        calls.rateLimit.push(args);
        return allowed;
      },
      async create(enquiry) {
        calls.enquiries.push(enquiry);
      },
    },
  };
}

test("valid public enquiry is rate-limited, stored and redirected", async () => {
  const previousKey = process.env.EPER_PRIVATE_ENQUIRY_RATE_LIMIT_HMAC_KEY;
  process.env.EPER_PRIVATE_ENQUIRY_RATE_LIMIT_HMAC_KEY = HMAC_KEY;

  const fake = fakeStore();

  try {
    await withServer({ publicEnquiryStore: fake.store }, async (base) => {
      const response = await fetch(`${base}/api/public/enquiries`, {
        method: "POST",
        headers: {
          "content-type": "application/x-www-form-urlencoded",
          "x-forwarded-for": "203.0.113.99",
        },
        body: validForm,
        redirect: "manual",
      });

      assert.equal(response.status, 303);
      assert.equal(
        response.headers.get("location"),
        "/website/contact?submitted=1",
      );
      assert.equal(response.headers.get("cache-control"), "no-store");
      assert.equal(fake.calls.rateLimit.length, 1);
      assert.equal(fake.calls.rateLimit[0][2], 5);
      assert.equal(fake.calls.enquiries.length, 1);
      assert.equal(fake.calls.enquiries[0].email, "visitor@example.com");
      assert.equal(fake.calls.enquiries[0].name, "A Visitor");
    });
  } finally {
    if (previousKey === undefined) {
      delete process.env.EPER_PRIVATE_ENQUIRY_RATE_LIMIT_HMAC_KEY;
    } else {
      process.env.EPER_PRIVATE_ENQUIRY_RATE_LIMIT_HMAC_KEY = previousKey;
    }
  }
});

test("missing rate-limit HMAC key fails closed without storing enquiry", async () => {
  const previousKey = process.env.EPER_PRIVATE_ENQUIRY_RATE_LIMIT_HMAC_KEY;
  delete process.env.EPER_PRIVATE_ENQUIRY_RATE_LIMIT_HMAC_KEY;

  const fake = fakeStore();

  try {
    await withServer({ publicEnquiryStore: fake.store }, async (base) => {
      const response = await fetch(`${base}/api/public/enquiries`, {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: validForm,
      });

      assert.equal(response.status, 503);
      assert.deepEqual(await response.json(), {
        error: "public_enquiry_unavailable",
      });
      assert.equal(fake.calls.rateLimit.length, 0);
      assert.equal(fake.calls.enquiries.length, 0);
    });
  } finally {
    if (previousKey !== undefined) {
      process.env.EPER_PRIVATE_ENQUIRY_RATE_LIMIT_HMAC_KEY = previousKey;
    }
  }
});

test("rate-limit denial returns 429 and does not store enquiry", async () => {
  const previousKey = process.env.EPER_PRIVATE_ENQUIRY_RATE_LIMIT_HMAC_KEY;
  process.env.EPER_PRIVATE_ENQUIRY_RATE_LIMIT_HMAC_KEY = HMAC_KEY;

  const fake = fakeStore({ allowed: false });

  try {
    await withServer({ publicEnquiryStore: fake.store }, async (base) => {
      const response = await fetch(`${base}/api/public/enquiries`, {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: validForm,
      });

      assert.equal(response.status, 429);
      assert.deepEqual(await response.json(), {
        error: "public_enquiry_rate_limited",
      });
      assert.equal(fake.calls.rateLimit.length, 1);
      assert.equal(fake.calls.enquiries.length, 0);
    });
  } finally {
    if (previousKey === undefined) {
      delete process.env.EPER_PRIVATE_ENQUIRY_RATE_LIMIT_HMAC_KEY;
    } else {
      process.env.EPER_PRIVATE_ENQUIRY_RATE_LIMIT_HMAC_KEY = previousKey;
    }
  }
});

test("unsupported content type returns 415", async () => {
  const previousKey = process.env.EPER_PRIVATE_ENQUIRY_RATE_LIMIT_HMAC_KEY;
  process.env.EPER_PRIVATE_ENQUIRY_RATE_LIMIT_HMAC_KEY = HMAC_KEY;

  const fake = fakeStore();

  try {
    await withServer({ publicEnquiryStore: fake.store }, async (base) => {
      const response = await fetch(`${base}/api/public/enquiries`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "A Visitor" }),
      });

      assert.equal(response.status, 415);
      assert.equal(fake.calls.rateLimit.length, 0);
      assert.equal(fake.calls.enquiries.length, 0);
    });
  } finally {
    if (previousKey === undefined) {
      delete process.env.EPER_PRIVATE_ENQUIRY_RATE_LIMIT_HMAC_KEY;
    } else {
      process.env.EPER_PRIVATE_ENQUIRY_RATE_LIMIT_HMAC_KEY = previousKey;
    }
  }
});

test("missing enquiry store returns 503", async () => {
  await withServer({}, async (base) => {
    const response = await fetch(`${base}/api/public/enquiries`, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: validForm,
    });

    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), {
      error: "public_enquiry_unavailable",
    });
  });
});

test("duplicate form fields return 400 without storing enquiry", async () => {
  const previousKey = process.env.EPER_PRIVATE_ENQUIRY_RATE_LIMIT_HMAC_KEY;
  process.env.EPER_PRIVATE_ENQUIRY_RATE_LIMIT_HMAC_KEY = HMAC_KEY;
  const fake = fakeStore();

  try {
    await withServer({ publicEnquiryStore: fake.store }, async (base) => {
      const body = new URLSearchParams(validForm);
      body.append("email", "second@example.com");

      const response = await fetch(`${base}/api/public/enquiries`, {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body,
      });

      assert.equal(response.status, 400);
      assert.equal(fake.calls.enquiries.length, 0);
    });
  } finally {
    if (previousKey === undefined) delete process.env.EPER_PRIVATE_ENQUIRY_RATE_LIMIT_HMAC_KEY;
    else process.env.EPER_PRIVATE_ENQUIRY_RATE_LIMIT_HMAC_KEY = previousKey;
  }
});

test("honeypot submission returns 400 without storing enquiry", async () => {
  const previousKey = process.env.EPER_PRIVATE_ENQUIRY_RATE_LIMIT_HMAC_KEY;
  process.env.EPER_PRIVATE_ENQUIRY_RATE_LIMIT_HMAC_KEY = HMAC_KEY;
  const fake = fakeStore();

  try {
    await withServer({ publicEnquiryStore: fake.store }, async (base) => {
      const body = new URLSearchParams(validForm);
      body.set("website", "bot-filled");

      const response = await fetch(`${base}/api/public/enquiries`, {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body,
      });

      assert.equal(response.status, 400);
      assert.equal(fake.calls.enquiries.length, 0);
    });
  } finally {
    if (previousKey === undefined) delete process.env.EPER_PRIVATE_ENQUIRY_RATE_LIMIT_HMAC_KEY;
    else process.env.EPER_PRIVATE_ENQUIRY_RATE_LIMIT_HMAC_KEY = previousKey;
  }
});

test("oversized form body returns 413 without storing enquiry", async () => {
  const previousKey = process.env.EPER_PRIVATE_ENQUIRY_RATE_LIMIT_HMAC_KEY;
  process.env.EPER_PRIVATE_ENQUIRY_RATE_LIMIT_HMAC_KEY = HMAC_KEY;
  const fake = fakeStore();

  try {
    await withServer({ publicEnquiryStore: fake.store }, async (base) => {
      const body = new URLSearchParams({
        ...Object.fromEntries(validForm),
        message: "x".repeat(17 * 1024),
      });

      const response = await fetch(`${base}/api/public/enquiries`, {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body,
      });

      assert.equal(response.status, 413);
      assert.equal(fake.calls.enquiries.length, 0);
    });
  } finally {
    if (previousKey === undefined) delete process.env.EPER_PRIVATE_ENQUIRY_RATE_LIMIT_HMAC_KEY;
    else process.env.EPER_PRIVATE_ENQUIRY_RATE_LIMIT_HMAC_KEY = previousKey;
  }
});

test("unknown form fields return 400 without storing enquiry", async () => {
  const previousKey = process.env.EPER_PRIVATE_ENQUIRY_RATE_LIMIT_HMAC_KEY;
  process.env.EPER_PRIVATE_ENQUIRY_RATE_LIMIT_HMAC_KEY = HMAC_KEY;
  const fake = fakeStore();

  try {
    await withServer({ publicEnquiryStore: fake.store }, async (base) => {
      const body = new URLSearchParams(validForm);
      body.set("unexpected", "must-not-be-accepted");

      const response = await fetch(`${base}/api/public/enquiries`, {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body,
      });

      assert.equal(response.status, 400);
      assert.equal(fake.calls.enquiries.length, 0);
    });
  } finally {
    if (previousKey === undefined) delete process.env.EPER_PRIVATE_ENQUIRY_RATE_LIMIT_HMAC_KEY;
    else process.env.EPER_PRIVATE_ENQUIRY_RATE_LIMIT_HMAC_KEY = previousKey;
  }
});

test("invalid submissions consume a rate-limit slot but are not stored", async () => {
  const previousKey = process.env.EPER_PRIVATE_ENQUIRY_RATE_LIMIT_HMAC_KEY;
  process.env.EPER_PRIVATE_ENQUIRY_RATE_LIMIT_HMAC_KEY = HMAC_KEY;
  const fake = fakeStore();

  try {
    await withServer({ publicEnquiryStore: fake.store }, async (base) => {
      const body = new URLSearchParams(validForm);
      body.set("email", "not-an-email");

      const response = await fetch(`${base}/api/public/enquiries`, {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body,
      });

      assert.equal(response.status, 400);
      assert.equal(fake.calls.rateLimit.length, 1);
      assert.equal(fake.calls.enquiries.length, 0);
    });
  } finally {
    if (previousKey === undefined) delete process.env.EPER_PRIVATE_ENQUIRY_RATE_LIMIT_HMAC_KEY;
    else process.env.EPER_PRIVATE_ENQUIRY_RATE_LIMIT_HMAC_KEY = previousKey;
  }
});
