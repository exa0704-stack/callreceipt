// Backend core tests: share links (existing behavior) + seal chain (P1).
// Runs locally against a fake store; no AWS, no network. Clock is pinned
// (CR-1): "now" is fixed, so TTL and sealedAt assertions never rot.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createHandler, validateSealBody, normalizeHash, SEAL_DAYS } from "../backend/src/core.mjs";

const NOW = Date.parse("2026-12-22T05:32:07.000Z");
const hashOf = (s) => createHash("sha256").update(s).digest("hex");

function fakeStore() {
  const items = new Map();
  return {
    items,
    async get(pk) {
      return items.get(pk) ?? null;
    },
    async putIfAbsent(item) {
      if (items.has(item.pk)) return false;
      items.set(item.pk, item);
      return true;
    },
    async delete(pk) { items.delete(pk); },
  };
}
const setup = () => {
  const store = fakeStore();
  return { store, handler: createHandler({ store, now: () => NOW }) };
};
const call = async (handler, method, path, body, headers) => {
  const res = await handler({
    requestContext: { http: { method } },
    rawPath: path, headers,
    body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
  });
  return { status: res.statusCode, body: JSON.parse(res.body) };
};

test("seal: create returns sealId, hash, prev null, server sealedAt", async () => {
  const { handler, store } = setup();
  const h = hashOf("receipt-1");
  const r = await call(handler, "POST", "/seal", { hash: h, prev: null, v: 1 });
  assert.equal(r.status, 201);
  assert.equal(r.body.sealId, `seal_${h}`);
  assert.equal(r.body.hash, h);
  assert.equal(r.body.prev, null);
  assert.equal(r.body.sealedAt, "2026-12-22T05:32:07.000Z");
  const stored = store.items.get(`SEAL#${h}`);
  assert.equal(stored.ttl, Math.floor(NOW / 1000) + SEAL_DAYS * 86400);
  // Hash-only storage: no content fields ever.
  assert.deepEqual(Object.keys(stored).sort(), ["hash", "pk", "prev", "sealId", "sealedAt", "ttl"]);
});

test("seal: idempotent, first seal wins even with different prev", async () => {
  const { handler } = setup();
  const h = hashOf("receipt-1");
  const other = hashOf("other");
  const first = await call(handler, "POST", "/seal", { hash: h, prev: null, v: 1 });
  const again = await call(handler, "POST", "/seal", { hash: h, prev: `seal_${other}`, v: 1 });
  assert.equal(again.status, 200);
  assert.deepEqual(again.body, first.body);
});

test("seal: chain links prev and GET returns newest to oldest", async () => {
  const { handler } = setup();
  const h1 = hashOf("v1"), h2 = hashOf("v2"), h3 = hashOf("v3");
  await call(handler, "POST", "/seal", { hash: h1, prev: null, v: 1 });
  await call(handler, "POST", "/seal", { hash: h2, prev: `seal_${h1}`, v: 1 });
  await call(handler, "POST", "/seal", { hash: h3, prev: h2, v: 1 }); // bare hash prev also accepted
  const r = await call(handler, "GET", `/seal/${h3}`);
  assert.equal(r.status, 200);
  assert.equal(r.body.chainComplete, true);
  assert.deepEqual(r.body.chain.map((s) => s.hash), [h3, h2, h1]);
  assert.equal(r.body.seal.hash, h3);
  const byId = await call(handler, "GET", `/seal/seal_${h2}`);
  assert.equal(byId.status, 200);
  assert.deepEqual(byId.body.chain.map((s) => s.hash), [h2, h1]);
});

test("seal: missing prev target gives chainComplete false, not an error", async () => {
  const { handler } = setup();
  const h = hashOf("orphan");
  await call(handler, "POST", "/seal", { hash: h, prev: hashOf("never-sealed"), v: 1 });
  const r = await call(handler, "GET", `/seal/${h}`);
  assert.equal(r.status, 200);
  assert.equal(r.body.chainComplete, false);
  assert.equal(r.body.chain.length, 1);
});

test("seal: validation rejects bad hash, bad prev, self prev, wrong v, extra fields", async () => {
  const { handler } = setup();
  const h = hashOf("x");
  for (const bad of [
    { hash: "xyz", prev: null, v: 1 },
    { hash: h.slice(0, 63), prev: null, v: 1 },
    { hash: h, prev: "nope", v: 1 },
    { hash: h, prev: h, v: 1 },
    { hash: h, prev: null, v: 2 },
    { hash: h, prev: null },
    { hash: h, prev: null, v: 1, receipt: { company: "smuggled" } },
    { hash: h, prev: null, v: 1, note: "content" },
  ]) {
    const r = await call(handler, "POST", "/seal", bad);
    assert.equal(r.status, 400, JSON.stringify(bad));
  }
  assert.equal((await call(handler, "POST", "/seal", "not json")).status, 400);
  assert.equal((await call(handler, "GET", "/seal/notahash")).status, 400);
  assert.equal((await call(handler, "GET", `/seal/${hashOf("absent")}`)).status, 404);
});

test("seal: uppercase hash normalized to lowercase", async () => {
  const { handler } = setup();
  const h = hashOf("upper");
  const r = await call(handler, "POST", "/seal", { hash: h.toUpperCase(), prev: null, v: 1 });
  assert.equal(r.status, 201);
  assert.equal(r.body.hash, h);
  assert.equal(normalizeHash(`seal_${h.toUpperCase()}`), h);
  assert.equal(validateSealBody({ hash: h, v: 1 }).prev, null);
});

test("seal: body over 1KB is 413 before parsing", async () => {
  const { handler } = setup();
  const big = JSON.stringify({ hash: hashOf("x"), prev: null, v: 1, pad: "a".repeat(2000) });
  assert.equal((await call(handler, "POST", "/seal", big)).status, 413);
});

test("seal: expired seal reads as not found", async () => {
  const store = fakeStore();
  const h = hashOf("old");
  store.items.set(`SEAL#${h}`, { pk: `SEAL#${h}`, sealId: `seal_${h}`, hash: h, prev: null, sealedAt: "2025-01-01T00:00:00.000Z", ttl: Math.floor(NOW / 1000) - 1 });
  const handler = createHandler({ store, now: () => NOW });
  assert.equal((await call(handler, "GET", `/seal/${h}`)).status, 404);
});

test("share: existing create and read still work", async () => {
  const { handler } = setup();
  const created = await call(handler, "POST", "/share", {
    receipt: { callDate: "2026-12-20", company: "Coupang", caseNumber: "MP-1", requests: [], promises: [], flags: ["NO_DEADLINE"] },
  });
  assert.equal(created.status, 201);
  assert.ok(created.body.shareId.length >= 16);
  const read = await call(handler, "GET", `/share/${created.body.shareId}`);
  assert.equal(read.status, 200);
  assert.equal(read.body.receipt.company, "Coupang");
  assert.equal(read.body.receipt.caseNumber, "MP-1");
  assert.equal((await call(handler, "GET", "/share/AAAAAAAAAAAAAAAA")).status, 404);
  assert.equal((await call(handler, "POST", "/share", { receipt: { company: "no date" } })).status, 400);
});

test("unknown routes and methods are 404", async () => {
  const { handler } = setup();
  assert.equal((await call(handler, "DELETE", "/seal")).status, 404);
  assert.equal((await call(handler, "GET", "/")).status, 404);
});

test("share delete: owner token deletes, hash only stored, then GET 404", async () => {
  const { handler, store } = setup();
  const c = await call(handler, "POST", "/share", { receipt: { callDate: "2026-12-20", company: "X", requests: [], promises: [], flags: [] } });
  assert.ok(c.body.deleteToken.length >= 32);
  const stored = store.items.get(`SHARE#${c.body.shareId}`);
  assert.ok(!JSON.stringify(stored).includes(c.body.deleteToken));
  assert.match(stored.deleteTokenHash, /^[0-9a-f]{64}$/);
  const del = await call(handler, "DELETE", `/share/${c.body.shareId}`, undefined, { "x-delete-token": c.body.deleteToken });
  assert.equal(del.status, 200); assert.equal(del.body.deleted, true);
  assert.equal((await call(handler, "GET", `/share/${c.body.shareId}`)).status, 404);
});
test("share delete: wrong or missing token is 404 and share survives", async () => {
  const { handler } = setup();
  const c = await call(handler, "POST", "/share", { receipt: { callDate: "2026-12-20", requests: [], promises: [], flags: [] } });
  assert.equal((await call(handler, "DELETE", `/share/${c.body.shareId}`)).status, 404);
  assert.equal((await call(handler, "DELETE", `/share/${c.body.shareId}`, undefined, { "x-delete-token": "A".repeat(43) })).status, 404);
  assert.equal((await call(handler, "GET", `/share/${c.body.shareId}`)).status, 200);
});
test("share delete: legacy share without token hash cannot be deleted by guessing", async () => {
  const { handler, store } = setup();
  store.items.set("SHARE#AAAAAAAAAAAAAAAA", { pk: "SHARE#AAAAAAAAAAAAAAAA", data: "{}", ttl: Math.floor(NOW/1000)+9999 });
  assert.equal((await call(handler, "DELETE", "/share/AAAAAAAAAAAAAAAA", undefined, { authorization: "Bearer " + "B".repeat(43) })).status, 404);
  assert.ok(store.items.has("SHARE#AAAAAAAAAAAAAAAA"));
});
