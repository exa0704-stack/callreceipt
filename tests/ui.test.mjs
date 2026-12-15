// End-to-end UI tests: load the shipped ../index.html in jsdom, drive it
// exactly like a user (pick a demo scenario -> press "Make my receipt"),
// then read the flags and case number back out of the rendered receipt and
// compare them with the gold values in scenarios_ko.json. 20 scenarios.
//
// No network: the page is loaded without a ?r= share id, so the optional
// share-link fetch never fires, and jsdom does not load external resources.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { JSDOM } from 'jsdom';
import { indexHtml } from './engine.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const scenarios = JSON.parse(readFileSync(join(here, 'scenarios_ko.json'), 'utf8'));
assert.equal(scenarios.length, 20, 'expected 20 gold scenarios');

function runScenarioInUi(id) {
  const dom = new JSDOM(indexHtml, {
    url: 'https://callreceipt.example/',
    runScripts: 'dangerously',
  });
  const { document } = dom.window;
  document.getElementById('tab-demo').click();
  const sel = document.getElementById('scenario');
  assert.equal(sel.options.length, 20, 'demo scenario dropdown should list 20 scenarios');
  sel.value = id;
  sel.dispatchEvent(new dom.window.Event('change'));
  document.getElementById('run').click();

  const result = document.getElementById('result');
  // Flags render as plain sentences. The code stays in a data attribute
  // for tests and must not be visible text. A clean receipt renders a
  // single `.flag.ok` box saying "No mismatch." instead.
  const flags = [...result.querySelectorAll('.flag:not(.ok)')].map((b) => b.dataset.flag);
  assert.doesNotMatch(result.textContent, /NO_DEADLINE|CONDITIONAL|PROMISE_CHANGED|DEADLINE_MISMATCH|REFUSED|NO_CASE_NUMBER/);
  if (flags.length === 0) {
    assert.match(result.textContent, /No mismatch\./, 'flagless receipt should say "No mismatch."');
  }
  const caseMatch = result.textContent.match(/Case number ([A-Z]{2}-\d{4}-\d{4}|none given)/);
  assert.ok(caseMatch, `receipt should show a case number, got: ${result.textContent.slice(0, 200)}`);
  const caseNumber = caseMatch[1] === 'none given' ? null : caseMatch[1];
  dom.window.close();
  return { flags, caseNumber };
}

for (const sc of scenarios) {
  test(`UI 시나리오 ${sc.id}: flags + case number`, () => {
    const { flags, caseNumber } = runScenarioInUi(sc.id);
    assert.deepEqual(flags, sc.gold.flags);
    assert.equal(caseNumber, sc.gold.case_number);
  });
}

test('UI: demo dropdown labels have no undefined', () => {
  const dom = new JSDOM(indexHtml, { url: 'https://callreceipt.example/', runScripts: 'dangerously' });
  const labels = [...dom.window.document.getElementById('scenario').options].map(o => o.textContent);
  assert.equal(labels.length, 20);
  for (const label of labels) assert.doesNotMatch(label, /undefined/);
  dom.window.close();
});

test('UI: Quick receipt is first tab, one sentence makes receipt + hangup card + Google Calendar', () => {
  const dom = new JSDOM(indexHtml, { url: 'https://callreceipt.example/', runScripts: 'dangerously' });
  const { document } = dom.window;
  const tabs = [...document.querySelectorAll('.tabs button')].map(b => b.id);
  assert.equal(tabs[0], 'tab-quick');
  assert.equal(document.querySelectorAll('#quick-examples button').length, 3);
  document.getElementById('quick-promise').value = '내일까지 해 드리겠습니다.';
  document.getElementById('calldate').value = '2027-01-04';
  document.getElementById('run').click();
  const result = document.getElementById('result').textContent;
  assert.match(result, /No case number yet/);
  assert.doesNotMatch(result, /No date was promised/);
  assert.match(document.getElementById('hangup').textContent, /접수번호와 처리 예정일/);
  assert.match(document.getElementById('google-cal').href, /calendar\.google\.com\/calendar\/render/);
  // vague example flags NO_DEADLINE and disables calendar
  document.querySelectorAll('#quick-examples button')[2].click();
  assert.match(document.getElementById('result').textContent, /No date was promised/);
  assert.equal(document.getElementById('google-cal').getAttribute('aria-disabled'), 'true');
  dom.window.close();
});

test('UI G2: 재통화 추가 -> 타임라인 Call 1/2 + PROMISE_CHANGED + 스크립트', () => {
  const dom = new JSDOM(indexHtml, { url: 'https://callreceipt.example/', runScripts: 'dangerously' });
  const { document } = dom.window;
  document.getElementById('quick-promise').value = '다음 주 화요일까지 환불 처리해드리겠습니다.';
  document.getElementById('calldate').value = '2026-12-15';
  document.getElementById('run').click();
  assert.doesNotMatch(document.getElementById('result').textContent, /TIMELINE/);
  document.getElementById('followup-call-btn').click();
  assert.equal(document.getElementById('followup-form').hidden, false);
  document.getElementById('followup-date').value = '2026-12-22';
  document.getElementById('followup-sentence').value = '그 다음 주 월요일로 연기하겠습니다.';
  document.getElementById('followup-add').click();
  const result = document.getElementById('result').textContent;
  assert.match(result, /TIMELINE/);
  assert.match(result, /Call 1 · 2026-12-15/);
  assert.match(result, /Call 2 · 2026-12-22/);
  assert.match(result, /The promise changed/);
  assert.match(document.getElementById('followup').textContent, /2026-12-15 통화에서는/);
  assert.match(document.getElementById('followup').textContent, /2026-12-22 통화에서는/);
  assert.equal(document.getElementById('followup-form').hidden, true);
  dom.window.close();
});

test('UI G2: 구 공유 링크(calls 없음) 렌더 + 재통화 추가 가능', async () => {
  const oldReceipt = {
    callDate: '2026-12-15', caseNumber: null, requests: [],
    promises: [{ what: 'refund', due: '2026-12-22', dueFrom: null, conditional: false, status: 'final', quote: '다음 주 화요일까지 환불 처리해드리겠습니다.' }],
    flags: ['NO_CASE_NUMBER'],
  };
  const dom = new JSDOM(indexHtml, {
    url: 'https://callreceipt.example/?r=oldsharelink123456',
    runScripts: 'dangerously',
    beforeParse(window) {
      window.fetch = () => Promise.resolve({
        ok: true,
        json: async () => ({ receipt: oldReceipt, expiresAt: 1799882070 }),
      });
    },
  });
  await new Promise((resolve) => setTimeout(resolve, 30));
  const { document } = dom.window;
  assert.match(document.getElementById('result').textContent, /Shared receipt/);
  assert.match(document.getElementById('result').textContent, /다음 주 화요일까지 환불/);
  document.getElementById('followup-call-btn').click();
  document.getElementById('followup-date').value = '2026-12-23';
  document.getElementById('followup-sentence').value = '다음 주 월요일로 연기하겠습니다.';
  document.getElementById('followup-add').click();
  assert.match(document.getElementById('result').textContent, /Call 2 · 2026-12-23/);
  assert.match(document.getElementById('result').textContent, /The promise changed/);
  dom.window.close();
});

test('UI: 3탭 영수증에 null 인용구 없음 (타임라인 포함)', () => {
  const dom = new JSDOM(indexHtml, { url: 'https://callreceipt.example/', runScripts: 'dangerously' });
  const { document } = dom.window;
  document.querySelector('#quick-wanted-row button[data-wanted="tomorrow"]').click();
  document.querySelector('#tap-when button[data-when="tomorrow"]').click();
  let result = document.getElementById('result').textContent;
  assert.match(result, /They promised/);
  assert.doesNotMatch(result, /null|“”/);
  assert.doesNotMatch(document.getElementById('followup').textContent, /null/);
  document.getElementById('followup-call-btn').click();
  document.getElementById('followup-date').value = '2026-12-22';
  document.getElementById('followup-sentence').value = '그 다음 주 월요일로 연기하겠습니다.';
  document.getElementById('followup-add').click();
  result = document.getElementById('result').textContent;
  assert.match(result, /TIMELINE/);
  assert.doesNotMatch(result, /null|“”/);
  assert.doesNotMatch(document.getElementById('followup').textContent, /null/);
  dom.window.close();
});
