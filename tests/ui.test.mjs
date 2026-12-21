// End-to-end UI tests through the v5 screens: demo example flow for the
// 20 gold scenarios, plus one-sentence, follow-up timeline, old share
// link, and no-null-quote checks. No legacy screen is involved.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { JSDOM } from 'jsdom';
import { indexHtml, followUpScript, promiseToIcs, googleCalendarUrl, makeTapReceipt } from './engine.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const scenarios = JSON.parse(readFileSync(join(here, 'scenarios_ko.json'), 'utf8'));
assert.equal(scenarios.length, 20, 'expected 20 gold scenarios');

// Pin the clock so relative dates never depend on the run date.
function pinClock(window,iso='2026-12-15'){const Real=window.Date;const fixed=Real.parse(iso+'T12:00:00Z');window.Date=class extends Real{constructor(...a){super(...(a.length?a:[fixed]));}static now(){return fixed;}};}
function makeDom(url='https://callreceipt.example/?lang=en', opts={}) {
  const { beforeParse, ...rest } = opts;
  return new JSDOM(indexHtml, { url, runScripts: 'dangerously', ...rest,
    beforeParse(window) { pinClock(window); if (beforeParse) beforeParse(window); } });
}
function runScenarioInUi(id) {
  const dom = makeDom();
  const { document } = dom.window;
  document.querySelector('[data-go="demo"]').click();
  const sel = document.getElementById('v4-scenario');
  assert.equal(sel.options.length, 26, 'demo dropdown: 6 English synthetic + 20 Korean scenarios');
  sel.value = id;
  document.getElementById('v4-demo-go').click();
  const result = document.getElementById('v4-result');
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

test('UI: demo dropdown labels have no undefined in either language', () => {
  for (const lang of ['en', 'ko']) {
    const dom = makeDom(`https://callreceipt.example/?lang=${lang}`);
    const labels = [...dom.window.document.getElementById('v4-scenario').options].map(o => o.textContent);
    assert.equal(labels.length, 26);
    for (const label of labels) assert.doesNotMatch(label, /undefined/);
    dom.window.close();
  }
});

test('UI: all 20 demo receipts show want and promised labels matching gold, both languages', () => {
  const labels = {
    ko: { refund: '환불', transfer_proof: '송금 오류 확인증', card_history: '결제·이용 내역', block_reason: '차단 사유', callback: '회신 전화' },
    en: { refund: 'Refund', transfer_proof: 'Transfer error certificate', card_history: 'Payment history', block_reason: 'Reason for a block', callback: 'Call back' },
  };
  const heads = { ko: ['내가 원한 것', '약속받은 것'], en: ['You asked', 'They promised'] };
  for (const lang of ['ko', 'en']) {
    for (const sc of scenarios) {
      const dom = makeDom(`https://callreceipt.example/?lang=${lang}`);
      const { document } = dom.window;
      document.querySelector('[data-go="demo"]').click();
      document.getElementById('v4-scenario').value = sc.id;
      document.getElementById('v4-demo-go').click();
      const out = document.getElementById('v4-result').textContent;
      assert.equal(sc.gold.requests[0].what, sc.case, `${sc.id} gold request key`);
      assert.ok(out.includes(`${heads[lang][0]} · ${labels[lang][sc.case]}`),
        `${lang} ${sc.id}: want label should be ${labels[lang][sc.case]}, got: ${out.slice(0, 300)}`);
      for (const what of new Set(sc.gold.promises.map((x) => x.what))) {
        assert.ok(out.includes(`${heads[lang][1]} · ${labels[lang][what]}`),
          `${lang} ${sc.id}: promised label should include ${labels[lang][what]}, got: ${out.slice(0, 400)}`);
      }
      if (lang === 'ko') assert.doesNotMatch(out, /내가 원한 것 · (결제 이의제기|계정·카드 문제|카드 정지)/, sc.id);
      dom.window.close();
    }
  }
});

test('UI: one sentence makes receipt + hangup guidance + Google Calendar', () => {
  const opened = [];
  const dom = makeDom('https://callreceipt.example/?lang=en#evidence', {
    beforeParse(window) { window.open = (url) => { opened.push(url); return null; }; },
  });
  const { document } = dom.window;
  document.getElementById('v4-sentence').value = '내일까지 해 드리겠습니다.';
  document.getElementById('v4-followup-date').value = '2027-01-04';
  document.getElementById('v4-sentence-go').click();
  const result = document.getElementById('v4-result').textContent;
  assert.match(result, /No case number yet/);
  assert.doesNotMatch(result, /No date was promised/);
  assert.match(result, /Call back now and ask for the case number/);
  document.querySelector('[data-go="more"]').click();
  document.getElementById('v4-google').click();
  assert.match(opened[0], /calendar\.google\.com\/calendar\/render/);
  dom.window.close();
  // vague sentence flags NO_DEADLINE and calendar creates a follow-up reminder
  const dom2 = makeDom('https://callreceipt.example/?lang=en#evidence',{beforeParse(window){window.URL.createObjectURL=()=>'blob:test';window.URL.revokeObjectURL=()=>{};}});
  const d2 = dom2.window.document;
  d2.getElementById('v4-sentence').value = '최대한 빨리 처리해 드리겠습니다.';
  d2.getElementById('v4-followup-date').value = '2027-01-04';
  d2.getElementById('v4-sentence-go').click();
  assert.match(d2.getElementById('v4-result').textContent, /No date was promised/);
  d2.getElementById('v4-remind').click();
  assert.match(d2.getElementById('receipt-out').textContent, /calendar file is ready/i);
  dom2.window.close();
});

test('UI G2: 재통화 추가, 타임라인 Call 1/2 + PROMISE_CHANGED + 스크립트', () => {
  const dom = makeDom('https://callreceipt.example/?lang=en#evidence');
  const { document } = dom.window;
  document.getElementById('v4-sentence').value = '다음 주 화요일까지 환불 처리해드리겠습니다.';
  document.getElementById('v4-followup-date').value = '2026-12-15';
  document.getElementById('v4-sentence-go').click();
  assert.doesNotMatch(document.getElementById('v4-result').textContent, /TIMELINE/);
  document.querySelector('[data-go="evidence"]').click();
  document.getElementById('v4-sentence').value = '그 다음 주 월요일로 연기하겠습니다.';
  document.getElementById('v4-followup-date').value = '2026-12-22';
  document.getElementById('v4-sentence-go').click();
  const result = document.getElementById('v4-result').textContent;
  assert.match(result, /TIMELINE/);
  assert.match(result, /Call 1 · 2026-12-15/);
  assert.match(result, /Call 2 · 2026-12-22/);
  assert.match(result, /The promise changed/);
  assert.match(document.getElementById('script-preview').textContent, /On 2026-12-15, I was told/);
  assert.match(document.getElementById('script-preview').textContent, /On 2026-12-22, I was told/);
  dom.window.close();
});

test('UI G2: 구 공유 링크(calls 없음) 렌더 + 재통화 추가 가능', async () => {
  const oldReceipt = {
    callDate: '2026-12-15', caseNumber: null, requests: [],
    promises: [{ what: 'refund', due: '2026-12-22', dueFrom: null, conditional: false, status: 'final', quote: '다음 주 화요일까지 환불 처리해드리겠습니다.' }],
    flags: ['NO_CASE_NUMBER'],
  };
  const dom = makeDom('https://callreceipt.example/?lang=en&r=oldsharelink123456', {
    beforeParse(window) {
      window.fetch = () => Promise.resolve({
        ok: true,
        json: async () => ({ receipt: oldReceipt, expiresAt: 1799882070 }),
      });
    },
  });
  await new Promise((resolve) => setTimeout(resolve, 50));
  const { document } = dom.window;
  assert.match(document.getElementById('v4-result').textContent, /Shared receipt/);
  assert.match(document.getElementById('v4-result').textContent, /Original \(Korean\): “다음 주 화요일까지 환불/);
  document.querySelector('[data-go="evidence"]').click();
  document.getElementById('v4-sentence').value = '다음 주 월요일로 연기하겠습니다.';
  document.getElementById('v4-followup-date').value = '2026-12-23';
  document.getElementById('v4-sentence-go').click();
  assert.match(document.getElementById('v4-result').textContent, /Call 2 · 2026-12-23/);
  assert.match(document.getElementById('v4-result').textContent, /The promise changed/);
  dom.window.close();
});

test('UI: tap receipt has no null quote, timeline included', () => {
  const dom = makeDom();
  const { document } = dom.window;
  document.querySelector('[data-go="q1"]').click();
  document.querySelector('[data-v4what="refund"]').click();
  document.querySelector('[data-v4when="tomorrow"]').click();
  document.getElementById('v4-case-no').click();
  document.getElementById('wanted-btn').click();
  document.getElementById('wanted-date').value = '2026-12-16'; // pinned today + 1
  document.getElementById('wanted-apply').click();
  let result = document.getElementById('v4-result').textContent;
  assert.match(result, /They promised/);
  assert.doesNotMatch(result, /null|“”/);
  assert.doesNotMatch(document.getElementById('script-preview').textContent, /null/);
  document.querySelector('[data-go="evidence"]').click();
  document.getElementById('v4-sentence').value = '그 다음 주 월요일로 연기하겠습니다.';
  document.getElementById('v4-followup-date').value = '2026-12-22';
  document.getElementById('v4-sentence-go').click();
  result = document.getElementById('v4-result').textContent;
  assert.match(result, /TIMELINE/);
  assert.doesNotMatch(result, /null|“”/);
  assert.doesNotMatch(document.getElementById('script-preview').textContent, /null/);
  dom.window.close();
});

test('UI: demo WHAT_KO/WHAT_EN labels in script and calendar titles', () => {
  const labels = {
    ko: { refund: '환불', transfer_proof: '송금 오류 확인증', card_history: '결제·이용 내역', block_reason: '차단 사유', callback: '회신 전화' },
    en: { refund: 'Refund', transfer_proof: 'Transfer error certificate', card_history: 'Payment history', block_reason: 'Reason for a block', callback: 'Call back' },
  };
  const whats = new Set(scenarios.flatMap((sc) => sc.gold.promises.map((x) => x.what)));
  for (const what of whats) {
    const r = makeTapReceipt({ what, due: '2026-12-18', callDate: '2026-12-14', company: 'Chase', companyCountry: 'us' });
    assert.ok(followUpScript(r, { callDate: '2026-12-14', today: '2026-12-21', lang: 'ko' }).includes(labels.ko[what]),
      `ko script label for ${what}`);
    assert.ok(followUpScript(r, { callDate: '2026-12-14', today: '2026-12-21', lang: 'en' }).toLowerCase().includes(labels.en[what].toLowerCase()),
      `en script label for ${what}`);
    assert.ok(promiseToIcs(r.promises[0], { receipt: r, company: 'Chase' }).toLowerCase().includes(labels.en[what].toLowerCase()),
      `ics summary label for ${what}`);
    assert.ok(decodeURIComponent(googleCalendarUrl(r.promises[0], { company: 'Chase' }).replaceAll('+', ' ')).toLowerCase().includes(labels.en[what].toLowerCase()),
      `google title label for ${what}`);
  }
});

test('UI: complaint draft from More, copy button, no network', async () => {
  const copied = [];
  const dom = makeDom('https://callreceipt.example/?lang=ko', {
    beforeParse(window) {
      window.fetch = () => { throw new Error('network must not be used'); };
      Object.defineProperty(window.navigator, 'clipboard', { value: { writeText: async (x) => copied.push(x) } });
    },
  });
  const { document } = dom.window;
  document.getElementById('preset-more').click();
  document.querySelector('[data-preset="신한카드"]').click();
  document.querySelector('[data-go="q1"]').click();
  document.querySelector('[data-v4what="refund"]').click();
  document.querySelector('[data-v4when="nodate"]').click();
  document.getElementById('v4-case-no').click();
  document.querySelector('[data-go="more"]').click();
  assert.equal(document.getElementById('complaint-wrap').hidden, true);
  document.getElementById('v4-complaint').click();
  assert.equal(document.getElementById('complaint-wrap').hidden, false);
  const draft = document.getElementById('complaint-preview').textContent;
  assert.match(draft, /금융감독원/);
  assert.match(draft, /신한카드/);
  assert.match(draft, /접수번호를 받지 못했습니다/);
  document.getElementById('v4-complaint-copy').click();
  await new Promise((r) => setTimeout(r, 50));
  assert.equal(copied[0], draft);
  dom.window.close();
});

test('UI: complaint button hidden before due date, shown when no date; English preset company name', () => {
  const dom = makeDom('https://callreceipt.example/?lang=en');
  const { document } = dom.window;
  document.getElementById('preset-other').click();
  document.querySelector('[data-preset="쿠팡"]').click();
  assert.equal(document.getElementById('v4-company').value, 'Coupang');
  document.querySelector('[data-go="q1"]').click();
  document.querySelector('[data-v4what="refund"]').click();
  document.querySelector('[data-v4when="7bd"]').click();
  document.getElementById('v4-case-no').click();
  assert.match(document.getElementById('v4-result').textContent, /Coupang/);
  assert.doesNotMatch(document.getElementById('v4-result').textContent, /쿠팡/);
  document.querySelector('[data-go="more"]').click();
  assert.equal(document.getElementById('v4-complaint').hidden, true);
  dom.window.close();
});
