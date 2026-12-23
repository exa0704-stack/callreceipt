// Integration tests (v8 main): SMS parse -> share payload -> backend core
// share create/read/delete, seal chain create/read, complaint draft.
// Local only, in-memory store. Not a deployed or real-user test.
// v9 MCP integration tests live on the v9 branch.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { parseSms, sharePayload, complaintDraft } from './engine.mjs';
import { createHandler } from '../backend/src/core.mjs';

const NOW = Date.parse('2026-12-23T00:00:00Z');
const hashOf = s => createHash('sha256').update(s).digest('hex');
function setup() {
  const items = new Map();
  const store = { items,
    async get(pk) { return items.get(pk) ?? null; },
    async putIfAbsent(item) { if (items.has(item.pk)) return false; items.set(item.pk, item); return true; },
    async delete(pk) { items.delete(pk); } };
  const handler = createHandler({ store, now: () => NOW });
  const call = async (method, path, body, headers) => {
    const res = await handler({ requestContext: { http: { method } }, rawPath: path, headers,
      body: body === undefined ? undefined : JSON.stringify(body) });
    return { status: res.statusCode, body: JSON.parse(res.body) };
  };
  return { store, call };
}
const sms = () => parseSms('Chase: We will refund within 5 business days if the merchant confirms. Your case number is 48213.', { receivedDate: '2026-12-23' });

test('integration SMS parse gives company, case, conditional flag', () => {
  const r = sms();
  assert.equal(r.company, 'Chase');
  assert.equal(r.caseNumber, '48213');
  assert.ok(r.flags.includes('CONDITIONAL'), r.flags.join(','));
});

test('integration share payload carries no seal secrets into backend', async () => {
  const { call, store } = setup();
  const payload = sharePayload({ ...sms(), sealNonce: 'secret', seals: [{ sealId: 'x' }], id: 'local1' }, '2026-12-23');
  assert.ok(!JSON.stringify(payload).includes('secret'));
  const created = await call('POST', '/share', payload);
  assert.equal(created.status, 201);
  assert.ok(created.body.shareId && created.body.deleteToken);
  assert.ok(!JSON.stringify([...store.items.values()]).includes('secret'));
});

test('integration share read returns receipt, wrong delete token 404', async () => {
  const { call } = setup();
  const created = await call('POST', '/share', sharePayload(sms(), '2026-12-23'));
  const got = await call('GET', `/share/${created.body.shareId}`);
  assert.equal(got.status, 200);
  assert.equal(got.body.receipt.caseNumber, '48213');
  const bad = await call('DELETE', `/share/${created.body.shareId}`, undefined, { 'x-delete-token': 'A'.repeat(40) });
  assert.equal(bad.status, 404);
});

test('integration share delete with token, then read 404', async () => {
  const { call } = setup();
  const created = await call('POST', '/share', sharePayload(sms(), '2026-12-23'));
  const del = await call('DELETE', `/share/${created.body.shareId}`, undefined, { 'x-delete-token': created.body.deleteToken });
  assert.equal(del.status, 200);
  assert.equal((await call('GET', `/share/${created.body.shareId}`)).status, 404);
});

test('integration seal create and read back with server time', async () => {
  const { call } = setup();
  const h = hashOf('receipt-a');
  const created = await call('POST', '/seal', { hash: h, prev: null, v: 1 });
  assert.equal(created.status, 201);
  assert.equal(created.body.sealedAt, '2026-12-23T00:00:00.000Z');
  const got = await call('GET', `/seal/${h}`);
  assert.equal(got.status, 200);
  assert.equal(got.body.chainComplete, true);
});

test('integration chained seal links prev, chain lists both', async () => {
  const { call } = setup();
  const h1 = hashOf('receipt-a'), h2 = hashOf('receipt-b');
  await call('POST', '/seal', { hash: h1, prev: null, v: 1 });
  await call('POST', '/seal', { hash: h2, prev: `seal_${h1}`, v: 1 });
  const got = await call('GET', `/seal/${h2}`);
  assert.equal(got.body.chain[0].prev, `seal_${h1}`);
  assert.equal(got.body.chain.length, 2);
  assert.equal(got.body.chainComplete, true);
});

test('integration broken prev reports chain incomplete', async () => {
  const { call } = setup();
  const h = hashOf('receipt-c');
  await call('POST', '/seal', { hash: h, prev: `seal_${hashOf('missing')}`, v: 1 });
  assert.equal((await call('GET', `/seal/${h}`)).body.chainComplete, false);
});

test('integration bad seal hash and content smuggling rejected 400', async () => {
  const { call } = setup();
  assert.equal((await call('POST', '/seal', { hash: 'zz', prev: null, v: 1 })).status, 400);
  assert.equal((await call('POST', '/seal', { hash: hashOf('x'), prev: null, v: 1, quote: 'text' })).status, 400);
});

test('integration complaint draft includes seal chain and verify address', () => {
  const r = { ...sms(), seals: [
    { sealId: 'seal_' + 'a'.repeat(64), sealedAt: '2026-12-23T00:00:00.000Z' },
    { sealId: 'seal_' + 'b'.repeat(64), sealedAt: '2026-12-24T00:00:00.000Z' }] };
  const draft = complaintDraft(r, { today: '2027-01-05', lang: 'en' });
  const text = typeof draft === 'string' ? draft : JSON.stringify(draft);
  assert.match(text, /48213/);
  assert.match(text, /callreceipt-sealed\.json/);
  assert.match(text, /#verify/);
});

test('integration oversized share body rejected, unknown route 404', async () => {
  const { call } = setup();
  const big = await call('POST', '/share', { receipt: { quote: 'x'.repeat(30000) } });
  assert.ok([400, 413].includes(big.status), String(big.status));
  assert.equal((await call('GET', '/nope')).status, 404);
});
