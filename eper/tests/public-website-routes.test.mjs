import test from "node:test";
import assert from "node:assert/strict";
import { isPublicWebsiteRequest, renderPublicWebsiteHtml } from "../dist/apps/api/website/public-website.js";

test("recognises every registered public website page", () => {
  for (const pathname of [
    "/website",
    "/website/platform",
    "/website/capabilities",
    "/website/how-it-works",
    "/website/use-cases",
    "/website/security-governance",
    "/website/resources",
    "/website/contact",
  ]) {
    assert.equal(isPublicWebsiteRequest({ url: pathname }), true, pathname);
    assert.match(renderPublicWebsiteHtml(pathname), /<!doctype html>/i);
  }
});

test("does not claim unknown website paths", () => {
  for (const pathname of ["/website/health", "/website/not-a-page", "/website/contact/extra"]) {
    assert.equal(isPublicWebsiteRequest({ url: pathname }), false, pathname);
    assert.throws(() => renderPublicWebsiteHtml(pathname), {
      name: "RangeError",
      message: `Unknown public website route: ${pathname}`,
    });
  }
});

test("does not claim paths outside the public website", () => {
  assert.equal(isPublicWebsiteRequest({ url: "/health" }), false);
  assert.equal(isPublicWebsiteRequest({ url: "/api/health" }), false);
});
