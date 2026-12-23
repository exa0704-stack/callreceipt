// Integration tests: demo -> MCP -> seal/verify/due/complaint/delete,
// paste fallback equivalence, Lambda handler wrapper. Local only, in-memory
// store. This is not a deployed-environment or real-user test.
import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeReceipt } from '../shared/engine.mjs';
import { sealRecord, verifySeal } from '../shared/sealer.mjs';
import { demoExport } from '../shared/demo-scenarios.mjs';
import { createMcp, hashToken } from '../backend/src/mcp.mjs';

const FIXED = Date.parse('2026-12-22T00:00:00Z'); // Tuesday
async function setup() {
  const th = await hashToken('integration-token');
  const mcp = createMcp({ tokenHashes: new Map([[th, 'owner1']]), now: () => FIXED });
  const call = async (name, args = {}) => {
    const r = await mcp.handle({ headers: { authorization: 'Bearer integration-token' },
      body: { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } } });
    assert.equal(r.status, 200, name);
    assert.ok(!r.body.error, `${name}: ${JSON.stringify(r.body.error)}`);
    return r.body.result.structuredContent;
  };
  return { mcp, call };
}

for (const [id, flag] of [['D1', 'BOT_ONLY'], ['D2', 'BOT_HUMAN_CONFLICT'], ['D3', 'BOT_NO_COMMITMENT']]) {
  test(`integration demo ${id} -> receipt, flags, seal, verify`, async () => {
    const { call } = await setup();
    const created = await call('create_receipt', { ...demoExport(id), idempotencyKey: id });
    assert.ok(created.flags.includes(flag), `${id} flags ${created.flags}`);
    assert.match(created.sealId, /^seal_[0-9a-f]{64}$/);
    const got = await call('get_receipt', { id: created.id });
    assert.equal(got.sealId, created.sealId);
    assert.equal(got.turns.length, demoExport(id).turns.length);
    const v = await call('verify', { hash: created.sealId.slice(5) });
    assert.equal(v.match, true);
    assert.equal(v.sealedAt, '2026-12-22T00:00:00.000Z');
  });
}

test('integration D2 case number, complaint, due date computed, overdue later', async () => {
  const { call } = await setup();
  const created = await call('create_receipt', { ...demoExport('D2'), idempotencyKey: 'd2due' });
  assert.equal(created.caseNumber, 'MM-20418');
  const draft = await call('draft_complaint', { id: created.id });
  assert.match(draft.draft, /MM-20418/);
  assert.match(draft.draft, /seal_/);
  const due = await call('list_due', { today: '2026-12-22' });
  assert.equal(due.due.length, 1);
  // Human promise: 7 business days from Tue 2026-12-22 -> 2026-12-31.
  const human = due.due[0].promises.find(p => p.speaker === 'human_agent');
  assert.equal(human.dueAt, '2026-12-31');
  assert.equal(due.due[0].overdue, false);
  const later = await call('list_due', { today: '2027-01-05' });
  assert.equal(later.due[0].overdue, true);
});

test('integration attach_payment keeps earlier flags and adds refund flag', async () => {
  const { call } = await setup();
  const created = await call('create_receipt', {
    channel: 'chatbot', capture: 'verbatim', blocked: false,
    counterpart: { name: 'MintMart (demo)', kind: 'shop' },
    agent: { name: 'assistant', disclosedAI: false },
    turns: [
      { speaker: 'bot', text: 'Your refund will arrive by 2026-12-16.' },
    ],
    idempotencyKey: 'pay1',
  });
  assert.ok(created.flags.includes('BOT_ONLY'));
  assert.ok(created.flags.includes('AI_NOT_DISCLOSED'));
  const pay = await call('attach_payment', { receiptId: created.id, status: 'approved', source: 'agent', today: '2026-12-22' });
  assert.ok(pay.flags.includes('REFUND_NOT_REFLECTED'), pay.flags.join(','));
  assert.ok(pay.flags.includes('BOT_ONLY'), 'earlier flags must survive attach_payment');
  assert.ok(pay.flags.includes('AI_NOT_DISCLOSED'), 'earlier flags must survive attach_payment');
});

test('integration delete removes content, seal still verifies, complaint then fails', async () => {
  const { mcp, call } = await setup();
  const created = await call('create_receipt', { ...demoExport('D1'), idempotencyKey: 'del1' });
  const del = await call('delete_receipt', { id: created.id });
  assert.equal(del.deleted, true);
  const after = await call('get_receipt', { id: created.id });
  assert.equal(after.deleted, true);
  assert.equal(after.turns, undefined);
  assert.equal((await call('verify', { hash: created.sealId.slice(5) })).match, true);
  const r = await mcp.handle({ headers: { authorization: 'Bearer integration-token' },
    body: { jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'draft_complaint', arguments: { id: created.id } } } });
  assert.ok(r.body.error, 'complaint on deleted receipt must error');
});

test('integration paste fallback analysis matches MCP analysis for same JSON', async () => {
  const { call } = await setup();
  const input = demoExport('D2');
  const local = analyzeReceipt(input);
  const seal = await sealRecord(local, { serverTime: '2026-12-22T00:00:00.000Z' });
  assert.equal(await verifySeal(local, seal), true);
  assert.equal(await verifySeal({ ...local, turns: local.turns.slice(0, 2) }, seal), false);
  const created = await call('create_receipt', { ...input, idempotencyKey: 'paste1' });
  assert.deepEqual([...created.flags].sort(), [...local.flags].sort());
  assert.equal(created.caseNumber, local.caseNumber);
  assert.equal(created.evidenceGrade, local.evidenceGrade);
});

test('integration chained second receipt links prev seal', async () => {
  const { call } = await setup();
  const first = await call('create_receipt', { ...demoExport('D1'), idempotencyKey: 'c1' });
  const second = await call('create_receipt', { ...demoExport('D2'), prev: first.sealId, idempotencyKey: 'c2' });
  const v = await call('verify', { hash: second.sealId.slice(5) });
  assert.equal(v.prev, first.sealId);
});

test('integration invalid create_receipt is rejected, unknown tool named', async () => {
  const { mcp } = await setup();
  const bad = await mcp.handle({ headers: { authorization: 'Bearer integration-token' },
    body: { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'create_receipt', arguments: { channel: 'chatbot' } } } });
  assert.ok(bad.body.error, 'missing capture/turns must error');
  const unknown = await mcp.handle({ headers: { authorization: 'Bearer integration-token' },
    body: { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'nope', arguments: {} } } });
  assert.match(unknown.body.error.message, /unknown tool/);
});

test('integration Lambda handler wrapper: auth, size cap, round trip', async () => {
  const th = await hashToken('handler-token');
  process.env.MCP_TOKEN_HASHES = JSON.stringify({ [th]: 'owner1' });
  const { handler } = await import('../backend/src/mcp-handler.mjs?integration=1');
  const ev = (body, headers = {}) => ({ headers, body: typeof body === 'string' ? body : JSON.stringify(body), isBase64Encoded: false });
  assert.equal((await handler(ev({ method: 'ping' }))).statusCode, 401);
  const ok = await handler(ev(
    { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'create_receipt', arguments: { ...demoExport('D3'), idempotencyKey: 'h1' } } },
    { Authorization: 'Bearer handler-token' }));
  assert.equal(ok.statusCode, 200);
  const out = JSON.parse(ok.body).result.structuredContent;
  assert.ok(out.flags.includes('BOT_NO_COMMITMENT'));
  const big = await handler(ev('x'.repeat(70000), { Authorization: 'Bearer handler-token' }));
  assert.equal(big.statusCode, 413);
});
