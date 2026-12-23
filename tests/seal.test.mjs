// Seal chain: canonical JSON, nonce, hash-only POST, prev reseal, verify.
import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { webcrypto } from 'node:crypto';
import { indexHtml } from './engine.mjs';

function pinClock(window, iso = '2026-12-15') {
  const Real = window.Date; const fixed = Real.parse(iso + 'T12:00:00Z');
  window.Date = class extends Real { constructor(...a) { super(...(a.length ? a : [fixed])); } static now() { return fixed; } };
}
function makeDom(fetchImpl, iso = '2026-12-15') {
  return new JSDOM(indexHtml, {
    url: 'https://callreceipt.example/?lang=en', runScripts: 'dangerously',
    beforeParse(window) {
      pinClock(window, iso);
      Object.defineProperty(window, 'crypto', { value: webcrypto });
      window.fetch = fetchImpl;
    },
  });
}
const tick = () => new Promise((r) => setTimeout(r, 30));
// Seal is async (crypto digest + fetch). A fixed 30ms wait flaked under load:
// the complaint draft was built before seals[] was filled. Poll instead.
async function waitFor(fn, ms = 5000) {
  const end = Date.now() + ms;
  while (Date.now() < end) { if (fn()) return; await tick(); }
  throw new Error('waitFor timed out');
}
function tapReceipt(doc) {
  doc.querySelector('[data-go="q1"]').click();
  doc.querySelector('[data-v4what="refund"]').click();
  doc.querySelector('[data-v4when="tomorrow"]').click();
  doc.getElementById('v4-case-no').click();
}

test('seal: POST sends only hash/prev/v, badge and chain show', async () => {
  const calls = [];
  const dom = makeDom(async (url, opts) => {
    calls.push({ url, body: JSON.parse(opts.body) });
    return { ok: true, status: 200, json: async () => ({ sealId: 'seal_' + calls[0].body.hash, hash: calls[0].body.hash, prev: null, sealedAt: '2026-12-15T03:00:00.000Z' }) };
  });
  const doc = dom.window.document;
  tapReceipt(doc);
  assert.match(doc.querySelector('[data-screen="receipt"]').textContent, /Seal with AWS/);
  assert.match(doc.querySelector('[data-screen="receipt"]').textContent, /not legal advice/);
  doc.getElementById('v4-seal').click();
  await waitFor(() => calls.length === 1 && /Sealed by AWS/.test(doc.getElementById('seal-box').textContent));
  assert.match(calls[0].url, /\/seal$/);
  assert.deepEqual(Object.keys(calls[0].body).sort(), ['hash', 'prev', 'v']);
  assert.match(calls[0].body.hash, /^[0-9a-f]{64}$/);
  assert.equal(calls[0].body.prev, null);
  assert.doesNotMatch(JSON.stringify(calls[0].body), /refund|sealNonce/);
  assert.match(doc.getElementById('seal-box').textContent, /Sealed by AWS Dec 15, .*\(UTC 03:00\)/);
  assert.match(doc.getElementById('seal-box').textContent, /Seal chain/);
  const saved = JSON.parse(dom.window.localStorage.getItem('cr-receipts'));
  assert.match(saved[0].receipt.sealNonce, /^[0-9a-f]{32}$/);
  assert.equal(saved[0].receipt.seals.length, 1);
  dom.window.close();
});

test('seal: postponement reseal sends prev sealId', async () => {
  const calls = [];
  const dom = makeDom(async (url, opts) => {
    const body = JSON.parse(opts.body); calls.push(body);
    return { ok: true, status: 200, json: async () => ({ sealId: 'seal_' + body.hash, hash: body.hash, prev: body.prev, sealedAt: '2026-12-15T03:00:00.000Z' }) };
  });
  const doc = dom.window.document;
  tapReceipt(doc);
  doc.getElementById('v4-seal').click();
  await waitFor(() => calls.length === 1);
  doc.querySelector('[data-go="more"]').click();
  doc.getElementById('v4-postponed').click();
  doc.querySelector('[data-v4when="7bd"]').click();
  await waitFor(() => /Seal this change/.test(doc.getElementById('v4-seal').textContent));
  assert.match(doc.getElementById('v4-seal').textContent, /Seal this change/);
  doc.getElementById('v4-seal').click();
  await waitFor(() => calls.length === 2);
  assert.equal(calls[1].prev, 'seal_' + calls[0].hash);
  assert.notEqual(calls[1].hash, calls[0].hash);
  dom.window.close();
});

test('verify: exported receipt matches, tampered mismatches', async () => {
  let sealedHash = null;
  const dom = makeDom(async (url, opts) => {
    if (opts && opts.method === 'POST') {
      sealedHash = JSON.parse(opts.body).hash;
      return { ok: true, status: 200, json: async () => ({ sealId: 'seal_' + sealedHash, hash: sealedHash, prev: null, sealedAt: '2026-12-15T03:00:00.000Z' }) };
    }
    const hash = url.split('/seal/')[1];
    if (hash === sealedHash) return { ok: true, status: 200, json: async () => ({ seal: { sealId: 'seal_' + hash, hash, prev: null, sealedAt: '2026-12-15T03:00:00.000Z' }, chain: [], chainComplete: true }) };
    return { ok: false, status: 404, json: async () => ({}) };
  });
  const doc = dom.window.document;
  tapReceipt(doc);
  doc.getElementById('v4-seal').click();
  await waitFor(() => sealedHash);
  const exported = dom.window.__crAI.exportedReceipt();
  assert.ok(exported.receipt.sealNonce, 'nonce only in export');
  const ok = await dom.window.__crAI.verifyExported(exported);
  assert.equal(ok.match, true);
  const tampered = JSON.parse(JSON.stringify(exported));
  tampered.receipt.caseNumber = 'FAKE-1';
  const bad = await dom.window.__crAI.verifyExported(tampered);
  assert.equal(bad.match, false);
  // UI path
  doc.querySelector('[data-screen="receipt"] [data-go="home"]').click();
  doc.querySelector('[data-go="verify"]').click();
  doc.getElementById('verify-text').value = JSON.stringify(exported);
  doc.getElementById('verify-go').click();
  await waitFor(() => /Match/.test(doc.getElementById('verify-out').textContent));
  assert.match(doc.getElementById('verify-out').textContent, /Match/);
  dom.window.close();
});

test('network surface: fetch only to seal/share endpoints', () => {
  const fetches = [...indexHtml.matchAll(/fetch\(([^)]{0,80})/g)].map((m) => m[1]);
  assert.ok(fetches.length >= 3);
  for (const f of fetches) assert.match(f, /SHARE_API/);
  assert.doesNotMatch(indexHtml, /XMLHttpRequest|sendBeacon|huggingface|jsdelivr/i);
});

test('english demos: 6 synthetic, first on English screen, receipt works', async () => {
  const dom = makeDom(async () => { throw new Error('no network in demo'); });
  const doc = dom.window.document;
  assert.equal(dom.window.__crAI.EN_DEMOS.length, 6);
  assert.ok(dom.window.__crAI.EN_DEMOS.every((d) => d.synthetic));
  doc.querySelector('[data-go="demo"]').click();
  const sel = doc.getElementById('v4-scenario');
  assert.equal(sel.options[0].value, 'en_refund_friday');
  assert.match(sel.options[0].textContent, /synthetic/);
  doc.getElementById('v4-demo-go').click();
  await waitFor(() => /CS-12345/.test(doc.getElementById('v4-result').textContent));
  assert.match(doc.getElementById('v4-result').textContent, /CS-12345/);
  dom.window.close();
});

test('complaint draft includes seal chain summary', async () => {
  // Pin both sides of the deadline so this never depends on the run date:
  // receipt made 2026-12-15, due tomorrow (2026-12-16), complaint opened
  // after the due date on 2026-12-17.
  const dom = makeDom(async (url, opts) => {
    const body = JSON.parse(opts.body);
    return { ok: true, status: 200, json: async () => ({ sealId: 'seal_' + body.hash, hash: body.hash, prev: null, sealedAt: '2026-12-15T03:00:00.000Z' }) };
  }, '2026-12-15');
  const doc = dom.window.document;
  tapReceipt(doc);
  doc.getElementById('v4-seal').click();
  await waitFor(() => /Sealed by AWS/.test(doc.getElementById('seal-box').textContent));
  pinClock(dom.window, '2026-12-17');
  doc.querySelector('[data-go="more"]').click();
  doc.querySelector('[data-screen="more"] [data-go="receipt"]').click();
  doc.querySelector('[data-go="more"]').click();
  assert.equal(doc.getElementById('v4-complaint').hidden, false);
  doc.getElementById('v4-complaint').click();
  assert.equal(doc.getElementById('complaint-wrap').hidden, false);
  assert.match(doc.getElementById('complaint-preview').textContent, /promised date \(2026-12-16\) has passed/);
  assert.match(doc.getElementById('complaint-preview').textContent, /Sealed record 1: 2026-12-15.*seal seal_[0-9a-f]{7}/);
  dom.window.close();
});
