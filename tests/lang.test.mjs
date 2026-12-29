// v5 language separation: dictionary, every screen in both languages,
// original-text labels, and source checks for the deleted legacy screen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { JSDOM } from 'jsdom';
import { indexHtml, extract, parseSms } from './engine.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dict = JSON.parse(indexHtml.match(/const I18N=(\{[\s\S]*?\});\n/)[1]);

// Pin the clock so relative dates never depend on the run date.
function pinClock(window,iso='2026-12-15'){const Real=window.Date;const fixed=Real.parse(iso+'T12:00:00Z');window.Date=class extends Real{constructor(...a){super(...(a.length?a:[fixed]));}static now(){return fixed;}};}
function makeDom(lang, hash = '') {
  return new JSDOM(indexHtml, {
    url: `https://x.example/?lang=${lang}${hash}`,
    runScripts: 'dangerously',
    beforeParse(window) { pinClock(window); },
  });
}
function tapReceipt(doc) {
  doc.querySelector('[data-go="q1"]').click();
  doc.querySelector('[data-v4what="refund"]').click();
  doc.querySelector('[data-v4when="tomorrow"]').click();
  doc.getElementById('v4-case-no').click();
  doc.querySelector('[data-screen="receipt"] [data-go="home"]').click();
  doc.querySelector('[data-go="list"]').click();
}
function visibleText(dom, screenName) {
  const { document } = dom.window;
  for (const s of document.querySelectorAll('.v4-screen')) {
    s.classList.toggle('on', s.dataset.screen === screenName);
  }
  const roots = [
    document.querySelector('.v4-top'),
    document.querySelector(`[data-screen="${screenName}"]`),
    document.querySelector('footer'),
  ];
  const parts = [document.title, document.getElementById('meta-desc').content];
  for (const rootEl of roots) {
    const walker = document.createTreeWalker(rootEl, dom.window.NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      if (node.parentElement.closest('[data-original],script,style,noscript')) continue;
      parts.push(node.textContent);
    }
    for (const el of rootEl.querySelectorAll('[placeholder],[aria-label]')) {
      if (el.closest('[data-original]')) continue;
      if (el.placeholder) parts.push(el.placeholder);
      const aria = el.getAttribute('aria-label');
      if (aria) parts.push(aria);
    }
  }
  return parts.join('\n');
}
const SCREENS = ['home', 'q1', 'q2', 'q3', 'receipt', 'evidence', 'sms', 'demo', 'advanced', 'call', 'verify', 'list', 'more'];
function audit(dom, lang) {
  const problems = [];
  for (const screen of SCREENS) {
    const text = visibleText(dom, screen);
    if (lang === 'ko') {
      const cleaned = text.replace(/CallReceipt|English|Google|Apple|MB|Labs|commit|local|\bCS\b|\bAI\b|\bAWS\b|\bSKT\b|\bKT\b|\bLG\b/g, '');
      const latin = cleaned.match(/[A-Za-z]{2,}/g);
      if (latin) problems.push(`${screen}: ${[...new Set(latin)].join(', ')}`);
    } else {
      const cleaned = text.replace(/한국어/g, '');
      if (/[가-힣]/.test(cleaned)) problems.push(`${screen}: Hangul outside original text`);
    }
  }
  return problems;
}

test('lang dictionary: same keys, ko has no English words, en has no Hangul', () => {
  assert.deepEqual(Object.keys(dict.ko).sort(), Object.keys(dict.en).sort());
  for (const [key, value] of Object.entries(dict.ko)) {
    const cleaned = value.replace(/CallReceipt|English|Google|Apple|MB|Labs|commit|local|\bCS\b|\bAI\b|\bAWS\b|\bSKT\b|\bKT\b|\bLG\b/g, '');
    assert.doesNotMatch(cleaned, /[A-Za-z]{2,}/, `ko.${key}: ${value}`);
  }
  for (const [key, value] of Object.entries(dict.en)) {
    assert.doesNotMatch(value, /[가-힣]/, `en.${key}: ${value}`);
  }
});

for (const lang of ['ko', 'en']) {
  test(`lang screens: every screen is ${lang} only`, () => {
    const dom = makeDom(lang);
    tapReceipt(dom.window.document);
    assert.deepEqual(audit(dom, lang), []);
    dom.window.close();
  });
  test(`lang switch: every screen becomes ${lang}`, () => {
    const dom = makeDom(lang === 'ko' ? 'en' : 'ko');
    const doc = dom.window.document;
    tapReceipt(doc);
    doc.querySelector(`[data-lang="${lang}"]`).click();
    assert.equal(doc.documentElement.lang, lang);
    assert.deepEqual(audit(dom, lang), []);
    dom.window.close();
  });
}

test('lang title, meta and placeholders follow the language', () => {
  const ko = makeDom('ko');
  assert.equal(ko.window.document.title, 'CallReceipt, 통화 약속 영수증');
  assert.match(ko.window.document.getElementById('meta-desc').content, /기기 안에서만/);
  assert.equal(ko.window.document.getElementById('v4-company').placeholder, '예) 민트페이');
  assert.equal(ko.window.document.getElementById('v4-phone').placeholder, '예) 1588-0000');
  ko.window.close();
  const en = makeDom('en');
  assert.equal(en.window.document.title, 'CallReceipt: a receipt for every promise on the call');
  assert.equal(en.window.document.getElementById('v4-company').placeholder, 'e.g. Chase');
  assert.equal(en.window.document.getElementById('v4-phone').placeholder, 'e.g. 1-800-555-0100');
  en.window.close();
});

test('lang original: Korean text on the English screen is labelled', () => {
  const dom = makeDom('en');
  const doc = dom.window.document;
  doc.getElementById('v4-sms-new').click();
  doc.getElementById('v4-sms').value = '[민트페이] 환불 요청이 접수되었습니다. 처리예정일: 2026.12.18 접수번호: 20261215-00347';
  doc.getElementById('v4-sms-go').click();
  const out = doc.getElementById('v4-result').textContent;
  assert.match(out, /Company: 민트페이 \(as written\)/);
  assert.match(out, /Original \(Korean\):/);
  dom.window.close();
});

test('lang original: English text on the Korean screen is labelled', () => {
  const dom = makeDom('ko');
  const doc = dom.window.document;
  doc.getElementById('v4-sms-new').click();
  doc.getElementById('v4-sms').value = '[MintPay] Your refund request has been received. Case #CS-20418. Expected completion: Dec 18.';
  doc.getElementById('v4-sms-go').click();
  const out = doc.getElementById('v4-result').textContent;
  assert.match(out, /회사: MintPay \(입력한 대로\)/);
  assert.match(out, /원문:/);
  assert.match(out, /통화 영수증/);
  dom.window.close();
});

test('lang demo: English screen shows Korean original with translation', () => {
  const dom = makeDom('en');
  const doc = dom.window.document;
  doc.querySelector('[data-go="demo"]').click();
  assert.equal(doc.getElementById('v4-show-en').checked, true);
  doc.getElementById('v4-scenario').value = 'refund_A';
  doc.getElementById('v4-demo-go').click();
  const out = doc.getElementById('v4-result').textContent + doc.getElementById('transcript-box').textContent;
  assert.match(out, /Original \(Korean\):/);
  assert.match(out, /Translation:/);
  assert.match(out, /process the refund to the card/i);
  dom.window.close();
});

test('lang demo: Korean screen stays Korean by default', () => {
  const dom = makeDom('ko');
  const doc = dom.window.document;
  doc.querySelector('[data-go="demo"]').click();
  assert.equal(doc.getElementById('v4-show-en').checked, false);
  assert.match(doc.querySelector('[data-screen="demo"]').textContent, /영어 번역 함께 보기/);
  doc.getElementById('v4-scenario').value = 'refund_A';
  doc.getElementById('v4-demo-go').click();
  const out = doc.getElementById('v4-result').textContent + doc.getElementById('transcript-box').textContent;
  assert.match(out, /원문:/);
  assert.doesNotMatch(out, /Translation:|process the refund to the card/i);
  dom.window.close();
});

test('lang source: legacy screen and mixed phrases are gone', () => {
  assert.doesNotMatch(indexHtml, /legacy-wrap|Refund · 환불|Q1 · What will they do\?|3 taps|quick-promise/);
  assert.doesNotMatch(indexHtml, /Lambda|DynamoDB|AI API/);
  const dom = makeDom('ko');
  assert.equal(dom.window.document.getElementById('legacy-wrap'), null);
  assert.equal((dom.window.document.body.textContent.match(/CallReceipt/g) || []).length >= 1, true);
  assert.equal(dom.window.document.querySelectorAll('.v4-top strong').length, 1);
  dom.window.close();
});

test('lang source: no lookbehind, sentence splitting still works', () => {
  assert.doesNotMatch(indexHtml, /\(\?<[=!]/);
  const r = extract(
    [{ text: '확인해서 다음날까지 연락을 드리겠습니다 접수번호는 엠피 공일공사 다시 일이공칠입니다' }],
    { callDate: '2026-12-15' },
  );
  assert.equal(r.promises[0].due, '2026-12-16');
  assert.equal(r.caseNumber, 'MP-0104-1207');
});

test('lang build footer, noscript and load fallback', () => {
  assert.match(indexHtml, /<noscript>[\s\S]*up-to-date browser[\s\S]*최신 브라우저로 열어 주세요/);
  assert.match(indexHtml, /<html lang="en">/);
  const dom = makeDom('en');
  assert.equal(dom.window.__crReady, true);
  assert.equal(dom.window.document.getElementById('load-fallback').hidden, true);
  assert.ok(dom.window.document.querySelector('footer').textContent.includes(`Version ${indexHtml.match(/"build_version":"Version ([0-9.]+)"/)[1]} · 2026-12-22`));
  assert.match(dom.window.document.querySelector('footer').textContent, /Demo video/); assert.doesNotMatch(dom.window.document.querySelector('footer').textContent, /v6\.2/);
  dom.window.close();
  const ko = makeDom('ko');
  assert.ok(ko.window.document.querySelector('footer').textContent.includes(`버전 ${indexHtml.match(/"build_version":"Version ([0-9.]+)"/)[1]} · 2026-12-22`));
  assert.match(ko.window.document.querySelector('footer').textContent, /데모 영상/); assert.doesNotMatch(ko.window.document.querySelector('footer').textContent, /v6\.2/);
  ko.window.close();
});

function makeDomCustom(url, setup) {
  return new JSDOM(indexHtml, {
    url,
    runScripts: 'dangerously',
    beforeParse(window) {
      pinClock(window);
      Object.defineProperty(window.navigator, 'language', { value: 'ko-KR' });
      if (setup) setup(window);
    },
  });
}

test('lang default: English even on a Korean browser, choice and param win', () => {
  // No param, no explicit choice: English. The old auto-saved cr-lang is ignored.
  const fresh = makeDomCustom('https://x.example/', (w) => w.localStorage.setItem('cr-lang', 'ko'));
  assert.equal(fresh.window.document.documentElement.lang, 'en');
  assert.match(fresh.window.document.querySelector('[data-screen="home"]').textContent, /Your AI assistant called support/);
  assert.equal(fresh.window.localStorage.getItem('cr-lang-choice'), null, 'first load must not save a choice');
  // An explicit tap is saved as the choice.
  fresh.window.document.querySelector('[data-lang="ko"]').click();
  assert.equal(fresh.window.document.documentElement.lang, 'ko');
  assert.equal(fresh.window.localStorage.getItem('cr-lang-choice'), 'ko');
  fresh.window.close();

  const saved = makeDomCustom('https://x.example/', (w) => w.localStorage.setItem('cr-lang-choice', 'ko'));
  assert.equal(saved.window.document.documentElement.lang, 'ko');
  saved.window.close();

  const paramKo = makeDomCustom('https://x.example/?lang=ko', (w) => w.localStorage.setItem('cr-lang-choice', 'en'));
  assert.equal(paramKo.window.document.documentElement.lang, 'ko');
  paramKo.window.close();

  const paramEn = makeDomCustom('https://x.example/?lang=en', (w) => w.localStorage.setItem('cr-lang-choice', 'ko'));
  assert.equal(paramEn.window.document.documentElement.lang, 'en');
  paramEn.window.close();

  assert.doesNotMatch(indexHtml, /navigator\.language/);
});

test('lang cache header config for index.html', () => {
  const yml = readFileSync(join(root, 'customHttp.yml'), 'utf8');
  assert.match(yml, /customHeaders:/);
  assert.match(yml, /index\.html/);
  assert.match(yml, /Cache-Control/);
  assert.match(yml, /no-cache/);
});

test('deploy artifacts: only index.html and customHttp.yml', () => {
  const yml = readFileSync(join(root, 'amplify.yml'), 'utf8');
  assert.match(yml, /artifacts:/);
  assert.match(yml, /- index\.html/);
  assert.match(yml, /- customHttp\.yml/);
  assert.doesNotMatch(yml, /\*\*\/\*/);
  assert.doesNotMatch(yml, /tests|backend|docs/);
});

test('what labels: engine meanings in both languages, charge dispute separate', () => {
  assert.equal(dict.ko.transfer_proof, '송금 오류 확인증');
  assert.equal(dict.en.transfer_proof, 'Transfer error certificate');
  assert.equal(dict.ko.card_history, '결제·이용 내역');
  assert.equal(dict.en.card_history, 'Payment history');
  assert.equal(dict.ko.block_reason, '차단 사유');
  assert.equal(dict.en.block_reason, 'Reason for a block');
  assert.equal(dict.ko.charge_dispute, '결제 이의제기');
  assert.equal(dict.en.charge_dispute, 'Charge dispute');
  for (const lang of ['ko', 'en']) {
    const dom = makeDom(lang);
    const opts = [...dom.window.document.querySelectorAll('[data-v4what]')];
    assert.deepEqual(opts.map((b) => b.dataset.v4what),
      ['refund', 'charge_dispute', 'transfer_proof', 'card_history', 'block_reason', 'callback', 'other']);
    assert.equal(opts[1].textContent, dict[lang].charge_dispute);
    dom.window.close();
  }
  const ko = extract([{ text: '결제 이의제기 결과를 내일까지 알려 드리겠습니다.' }], { callDate: '2027-01-04' });
  assert.equal(ko.promises[0].what, 'charge_dispute');
  const en = parseSms('[Chase] Your charge dispute will be reviewed within 7 days. Ref CD-1234', { receivedDate: '2026-12-15' });
  assert.equal(en.what, 'charge_dispute');
  const koSms = parseSms('[민트페이] 결제 이의제기가 접수되었습니다. 처리예정일: 2026.12.18', { receivedDate: '2026-12-15' });
  assert.equal(koSms.what, 'charge_dispute');
});
