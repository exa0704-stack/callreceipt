// First-user SIMULATION (not a real user): fresh jsdom context, empty
// storage, first entry into the v8 app page. Walks demo, one sentence,
// and SMS paste by clicking the real buttons. v9 demo-shop simulation
// lives on the v9 branch.
import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { indexHtml } from './engine.mjs';

function freshPage(lang = 'en') {
  const dom = new JSDOM(indexHtml, {
    url: `https://callreceipt.example/?lang=${lang}`,
    runScripts: 'dangerously',
    beforeParse(window) {
      const Real = window.Date;
      const fixed = Real.parse('2026-12-23T12:00:00Z');
      window.Date = class extends Real {
        constructor(...a) { super(...(a.length ? a : [fixed])); }
        static now() { return fixed; }
      };
    },
  });
  assert.equal(dom.window.localStorage.length, 0, 'clean context: empty storage');
  return dom;
}

test('SIMULATION first user: first entry demo path renders receipt', () => {
  const dom = freshPage();
  const d = dom.window.document;
  assert.ok(d.querySelector('[data-go="demo"]'), 'demo entry visible');
  d.querySelector('[data-go="demo"]').click();
  assert.equal(d.getElementById('v4-scenario').options.length, 26);
  d.getElementById('v4-demo-go').click();
  assert.match(d.getElementById('v4-result').textContent, /Case number/);
  dom.window.close();
});

test('SIMULATION first user: one vague sentence flags missing date or case', () => {
  const dom = freshPage();
  const d = dom.window.document;
  d.querySelector('[data-go="evidence"]').click();
  d.getElementById('v4-sentence').value = 'We will process it soon.';
  d.getElementById('v4-sentence-go').click();
  assert.match(d.getElementById('v4-result').textContent, /No date was promised|No case number/);
  dom.window.close();
});

test('SIMULATION first user: SMS paste reads company and case', () => {
  const dom = freshPage();
  const d = dom.window.document;
  d.querySelector('[data-go="sms"]').click();
  d.getElementById('v4-sms').value =
    'Chase: We will refund within 5 business days if the merchant confirms. Your case number is 48213.';
  d.getElementById('v4-sms-go').click();
  assert.match(d.body.textContent, /48213/);
  assert.match(d.body.textContent, /Chase/);
  dom.window.close();
});

test('SIMULATION P0 home: English AI flow, field badge, demo folded', () => {
  const dom = freshPage('en');
  const d = dom.window.document;
  const home = d.querySelector('[data-screen="home"]');
  assert.match(home.textContent, /Your AI assistant called support/);
  assert.match(home.textContent, /28 answered chats, 0 case numbers issued/);
  assert.doesNotMatch(home.textContent, /30 answered chats/);
  assert.match(home.textContent, /Not real calls\. A seal proves timing, not truth\./);
  assert.match(home.textContent, /AWS seals the time/);
  const primary = home.querySelector('[data-go="q1"]');
  const chips = d.getElementById('preset-chips');
  assert.ok(primary.compareDocumentPosition(chips) & dom.window.Node.DOCUMENT_POSITION_FOLLOWING,
    'record button comes before company chips');
  const fold = d.getElementById('demo-fold');
  assert.equal(fold.open, false, 'synthetic examples start folded');
  assert.ok(fold.querySelector('[data-go="demo"]'), 'demo entry lives inside the fold');
  dom.window.close();
});

test('SIMULATION P0 home: Korean badge states the same limits', () => {
  const dom = freshPage('ko');
  const home = dom.window.document.querySelector('[data-screen="home"]');
  assert.match(home.textContent, /AI 비서가 고객센터와 통화했나요/);
  assert.match(home.textContent, /답변 28건, 접수번호 0건/);
  assert.doesNotMatch(home.textContent, /답변 30건/);
  assert.match(home.textContent, /실통화가 아니에요/);
  dom.window.close();
});

test('SIMULATION P0 folded demo still opens and stays labeled synthetic', () => {
  const dom = freshPage('en');
  const d = dom.window.document;
  d.querySelector('[data-go="demo"]').click();
  assert.ok(d.querySelector('[data-screen="demo"]').classList.contains('on'));
  assert.match(d.querySelector('[data-screen="demo"]').textContent, /synthetic example\. It is not a real call/);
  dom.window.close();
});
