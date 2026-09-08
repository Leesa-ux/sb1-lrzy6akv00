import assert from "node:assert/strict";
import { test } from "node:test";
import { validateApplicationIdentity, validatePortfolio, suggestedCity } from "../pro-application-validation";
import { POST } from "../../app/api/pro/apply/route";

const identity = {
  first_name: "Lisa", last_name: "Test", email: "provider@example.com",
  phone: "+32 470 00 00 00", postal_code: "1000", city: "Brussel",
};

test("blank identity cannot pass; whitespace names and malformed contact details are rejected", () => {
  assert.equal(Object.keys(validateApplicationIdentity({})).length, 6);
  assert.ok(validateApplicationIdentity({ ...identity, first_name: "  " }).first_name);
  assert.ok(validateApplicationIdentity({ ...identity, email: "a@" }).email);
  assert.ok(validateApplicationIdentity({ ...identity, phone: "call me" }).phone);
  assert.ok(validateApplicationIdentity({ ...identity, postal_code: "abcd" }).postal_code);
});

test("manual locality spellings and an unmapped four-digit code do not fail exact matching", () => {
  assert.deepEqual(validateApplicationIdentity(identity), {});
  assert.deepEqual(validateApplicationIdentity({ ...identity, postal_code: "1234", city: "Localité saisie" }), {});
});

test("postcode edits update generated cities while preserving manual corrections", () => {
  assert.equal(suggestedCity("", "", "Bruxelles"), "Bruxelles");
  assert.equal(suggestedCity("Bruxelles", "Bruxelles", "Liège"), "Liège");
  assert.equal(suggestedCity("Brussel", "Bruxelles", "Liège"), "Brussel");
  assert.equal(suggestedCity("Liège", "Liège", ""), "");
});

test("portfolio accepts 1-3 images but rejects missing, excessive, empty, oversized or non-image files", () => {
  const photo = { size: 100, type: "image/jpeg" };
  assert.equal(validatePortfolio([photo]), undefined);
  assert.equal(validatePortfolio([photo, photo, photo]), undefined);
  for (const files of [[], [photo, photo, photo, photo], [{ ...photo, size: 0 }],
    [{ ...photo, size: 5 * 1024 * 1024 + 1 }], [{ ...photo, type: "text/html" }]]) {
    assert.ok(validatePortfolio(files));
  }
});

function request(overrides: Record<string, string> = {}, portfolio?: Blob | string) {
  const form = new FormData();
  for (const [name, value] of Object.entries({ ...identity,
    consent_missions: "true", consent_messages: "true", consent_phone: "true", ...overrides })) form.set(name, value);
  if (portfolio !== undefined) form.set("portfolio", portfolio);
  return new Request("http://localhost/api/pro/apply", { method: "POST", body: form });
}

test("API rejects incomplete identity before reaching Supabase or storage", async () => {
  const response = await POST(request({ first_name: "" }));
  assert.equal(response.status, 400);
  assert.ok((await response.json()).fields.first_name);
});

test("API rejects malformed multipart portfolio and oversized files before storage", async () => {
  assert.equal((await POST(request({}, "fake-file"))).status, 400);
  assert.equal((await POST(request({}, new Blob([new Uint8Array(5 * 1024 * 1024 + 1)], { type: "image/jpeg" })))).status, 400);
  assert.equal((await POST(request())).status, 400);
});
