// First-user SIMULATION (not a real user): fresh jsdom context per page,
// empty storage, no prior state. Walks the demo shop -> export -> v9 paste
// path exactly as a first visitor would, by clicking the real buttons.
// Module imports are inlined from the same shared files the pages import,
// because jsdom does not load ES module graphs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { JSDOM } from 'jsdom';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = p => readFileSync(join(root, p), 'utf8');
function sharedBundle() {
  return ['shared/engine.mjs', 'shared/sealer.mjs', 'shared/demo-scenarios.mjs']
    .map(p => read(p).replace(/^export\s+/gm, '')).join('\n');
}
function freshPage(htmlPath, url) {
  const html = read(htmlPath);
  const script = html.match(/<script type="module">([\s\S]*?)<\/script>/)[1]
    .replace(/^import[\s\S]*?;\s*$/gm, '');
  const dom = new JSDOM(html.replace(/<script type="module">[\s\S]*?<\/script>/, ''),
    { url, runScripts: 'dangerously' });
  assert.equal(dom.window.localStorage.length, 0, 'clean context: empty storage');
  Object.defineProperty(dom.window, 'crypto', { value: globalThis.crypto });
  dom.window.eval(sharedBundle() + '\n' + script);
  return dom;
}
const waitFor = async (fn, label) => {
  for (let i = 0; i < 100; i++) { if (fn()) return; await new Promise(r => setTimeout(r, 20)); }
  assert.fail('timed out waiting for ' + label);
};

test('SIMULATION first user: demo D2 -> export -> paste -> flags and seal', async () => {
  const shop = freshPage('demo/shop/index.html', 'https://example.test/demo/shop/');
  const d = shop.window.document;
  assert.match(d.body.textContent, /Synthetic demo shop/);
  assert.equal(d.getElementById('export').disabled, true, 'export disabled before scenario');
  d.querySelector('[data-d="D2"]').click();
  assert.match(d.getElementById('chat').textContent, /human_agent/);
  assert.match(d.getElementById('flags').textContent, /BOT_HUMAN_CONFLICT/);
  assert.match(d.getElementById('flags').textContent, /MM-20418/);
  d.getElementById('export').click();
  const exported = d.getElementById('out').textContent;
  const parsed = JSON.parse(exported);
  assert.equal(parsed.turns.length, 3);
  shop.window.close();

  const paste = freshPage('v9/index.html', 'https://example.test/v9/');
  const p = paste.window.document;
  p.getElementById('in').value = exported;
  p.getElementById('go').click();
  await waitFor(() => p.getElementById('out').textContent.includes('seal_'), 'seal output');
  const out = JSON.parse(p.getElementById('out').textContent);
  assert.ok(out.flags.includes('BOT_HUMAN_CONFLICT'));
  assert.equal(out.caseNumber, 'MM-20418');
  assert.match(out.sealId, /^seal_[0-9a-f]{64}$/);
  assert.ok(out.flagText.length >= 1);
  paste.window.close();
});

test('SIMULATION first user: D1 and D3 flags on the demo page', () => {
  const shop = freshPage('demo/shop/index.html', 'https://example.test/demo/shop/');
  const d = shop.window.document;
  d.querySelector('[data-d="D1"]').click();
  assert.match(d.getElementById('flags').textContent, /BOT_ONLY/);
  d.querySelector('[data-d="D3"]').click();
  assert.match(d.getElementById('flags').textContent, /BOT_NO_COMMITMENT/);
  shop.window.close();
});

test('SIMULATION first user: paste page default example works, bad JSON errors plainly', async () => {
  const paste = freshPage('v9/index.html', 'https://example.test/v9/');
  const p = paste.window.document;
  p.getElementById('go').click();
  await waitFor(() => p.getElementById('out').textContent.includes('seal_'), 'default seal');
  assert.match(p.getElementById('out').textContent, /BOT_HUMAN_CONFLICT/);
  p.getElementById('in').value = 'not json {';
  p.getElementById('go').click();
  await waitFor(() => /Could not read/.test(p.getElementById('out').textContent), 'error message');
  paste.window.close();
});
