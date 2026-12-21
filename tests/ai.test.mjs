// v6 on-device AI: evidence gate, fake Chrome models, Whisper fallback.
// No real model is downloaded in tests.
import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { indexHtml, extract, parseAiGate, mergeAiSuggestions, numberedSentences, aiWeakReceipt, withTimeout } from './engine.mjs';

const C = '2026-12-15';
const VERSION = indexHtml.match(/"build_version":"Version ([0-9.]+)"/)[1];
const TEXT = [
  '환불이 아직 안 들어왔어요.',
  '담당 부서에서 확인한 뒤 다음 주 화요일까지 환불을 마치도록 하겠습니다.',
  '접수번호는 CS-20418입니다.',
].join('\n');
const SENTENCES = numberedSentences(TEXT);

test('gate: valid sentence numbers, rules recompute date and case', () => {
  assert.equal(SENTENCES.length, 3);
  const gated = parseAiGate('{"promises":[{"i":1,"what":"refund"}],"case":[{"i":2}]}', SENTENCES, { callDate: C });
  assert.equal(gated.ok, true);
  assert.equal(gated.suggestions.length, 2);
  const promise = gated.suggestions.find((x) => x.kind === 'promise');
  assert.equal(promise.quote, SENTENCES[1]);
  assert.equal(promise.due, '2026-12-22');
  assert.equal(promise.aiSuggested, true);
  assert.equal(gated.suggestions.find((x) => x.kind === 'case').caseNumber, 'CS-20418');
});

test('gate: invented index and unknown topic are rejected', () => {
  const gated = parseAiGate({ promises: [{ i: 99, what: 'refund' }, { i: 1, what: 'lottery' }] }, SENTENCES, { callDate: C });
  assert.equal(gated.suggestions.length, 0);
  assert.deepEqual(gated.rejected.sort(), ['bad-index', 'bad-what']);
});

test('gate: a date field from the model rejects that item', () => {
  const gated = parseAiGate({ promises: [{ i: 1, what: 'refund', due: '2027-01-01' }] }, SENTENCES, { callDate: C });
  assert.equal(gated.suggestions.length, 0);
  assert.deepEqual(gated.rejected, ['unexpected-field']);
});

test('gate: broken JSON and wrong shape keep the rule result only', () => {
  for (const raw of ['not json', '[]', '{"promises":"soon"}', '{"extra":[]}']) {
    const gated = parseAiGate(raw, SENTENCES, { callDate: C });
    assert.equal(gated.suggestions.length, 0, raw);
  }
});

test('gate: case suggestion needs a case number in that sentence', () => {
  const gated = parseAiGate({ case: [{ i: 0 }] }, SENTENCES, { callDate: C });
  assert.equal(gated.suggestions.length, 0);
  assert.deepEqual(gated.rejected, ['no-case-in-sentence']);
});

test('gate: conflict with the rule receipt is flagged for confirmation', () => {
  const base = extract([{ text: '다음 주 월요일까지 환불 처리해드리겠습니다.' }], { callDate: C });
  const gated = parseAiGate({ promises: [{ i: 1, what: 'refund' }] }, SENTENCES, { callDate: C, baseReceipt: base });
  assert.equal(gated.suggestions[0].conflict, true);
  assert.equal(gated.suggestions[0].due, '2026-12-22');
});

test('merge: confirmed suggestion joins the receipt, flags recomputed', () => {
  const base = extract([{ text: '환불이 아직 안 들어왔어요.' }], { callDate: C });
  assert.equal(base.promises.length, 0);
  const gated = parseAiGate({ promises: [{ i: 1, what: 'refund' }], case: [{ i: 2 }] }, SENTENCES, { callDate: C, baseReceipt: base });
  const merged = mergeAiSuggestions(base, gated.suggestions, { callDate: C });
  assert.equal(merged.promises.length, 1);
  assert.equal(merged.promises[0].due, '2026-12-22');
  assert.equal(merged.promises[0].source, 'ai');
  assert.equal(merged.caseNumber, 'CS-20418');
  assert.ok(!merged.flags.includes('NO_CASE_NUMBER'));
  assert.ok(!merged.flags.includes('NO_DEADLINE'));
});

test('merge chronology: an earlier AI sentence does not become the final promise', () => {
  const text = [
    '오늘 중으로 해결해 볼게요.',
    '환불 이번 주 수요일까지 받을 수 있을까요?',
    '5영업일 정도 걸릴 수 있습니다.',
  ].join('\n');
  const sentences = numberedSentences(text);
  const base = extract(sentences.map((t) => ({ text: t })), { callDate: '2027-01-04' });
  assert.equal(base.promises[0].due, '2027-01-11');
  assert.equal(base.promises[0].sentenceIndex, 2);
  assert.ok(base.flags.includes('DEADLINE_MISMATCH'));
  const gated = parseAiGate({ promises: [{ i: 0, what: 'refund' }] }, sentences,
    { callDate: '2027-01-04', baseReceipt: base });
  const merged = mergeAiSuggestions(base, gated.suggestions, { callDate: '2027-01-04' });
  assert.deepEqual(merged.promises.map((x) => x.sentenceIndex), [0, 2]);
  assert.equal(merged.promises[0].due, '2027-01-04');
  assert.equal(merged.promises[0].status, 'superseded');
  assert.equal(merged.promises[1].due, '2027-01-11');
  assert.equal(merged.promises[1].status, 'final');
  assert.ok(merged.flags.includes('DEADLINE_MISMATCH'));
  assert.ok(merged.flags.includes('PROMISE_CHANGED'));
});

test('weak receipt detection for showing the AI button', () => {
  assert.equal(aiWeakReceipt({ promises: [] }, 3), true);
  assert.equal(aiWeakReceipt({ promises: [{ what: 'other', status: 'final' }] }, 3), true);
  assert.equal(aiWeakReceipt({ promises: [{ what: 'refund', status: 'final', due: '2026-12-22' }] }, 3), false);
  assert.equal(aiWeakReceipt({ promises: [{ what: 'refund', status: 'final', due: null }] }, 3), true);
  assert.equal(aiWeakReceipt({ promises: [{ what: 'refund', status: 'final', due: '2026-12-22' }] }, 15), true);
});

test('timeout: a slow model answer is abandoned', async () => {
  await assert.rejects(withTimeout(new Promise(() => {}), 20), /timeout/);
  assert.equal(await withTimeout(Promise.resolve('ok'), 1000), 'ok');
});

// Pin the clock: relative deadlines ("next Tuesday") must not depend on
// the day the suite happens to run. 2026-12-15 is a Tuesday, so
// "다음 주 화요일" is 2026-12-22 on every run date.
function pinClock(window, iso = '2026-12-15') {
  const Real = window.Date;
  const fixed = Real.parse(iso + 'T12:00:00Z');
  window.Date = class extends Real {
    constructor(...a) { super(...(a.length ? a : [fixed])); }
    static now() { return fixed; }
  };
}
function domWith(lang, fakes) {
  return new JSDOM(indexHtml, {
    url: `https://x.example/?lang=${lang}`,
    runScripts: 'dangerously',
    beforeParse(window) { pinClock(window); Object.assign(window, fakes); },
  });
}
const tick = () => new Promise((r) => setTimeout(r, 30));

test('AI-1 unsupported: no translation or AI buttons anywhere', () => {
  const d = domWith('en', {});
  const doc = d.window.document;
  doc.getElementById('v4-sms-new').click();
  doc.getElementById('v4-sms').value = '[민트페이] 환불 요청이 접수되었습니다. 처리예정일: 2026.12.18 접수번호: 20261215-00347';
  doc.getElementById('v4-sms-go').click();
  assert.equal(doc.querySelector('[data-translate-quote]'), null);
  assert.equal(doc.getElementById('v4-ai-find').hidden, true);
  assert.equal(doc.getElementById('script-translate'), null);
  d.window.close();
});

test('AI-1 fake Translator and LanguageDetector: quote translation works', async () => {
  const calls = [];
  const d = domWith('en', {
    Translator: {
      availability: async () => 'available',
      create: async (opts) => {
        calls.push(opts);
        return { translate: async (text) => 'Translated: ' + text, destroy() {} };
      },
    },
    LanguageDetector: {
      availability: async () => 'available',
      create: async () => ({
        detect: async () => [{ detectedLanguage: 'ko', confidence: 0.99 }],
        destroy() {},
      }),
    },
  });
  const doc = d.window.document;
  assert.equal(await d.window.__crAI.detectTextLanguage('환불해 주세요'), 'ko');
  doc.getElementById('v4-sms-new').click();
  doc.getElementById('v4-sms').value = '[민트페이] 환불 요청이 접수되었습니다. 처리예정일: 2026.12.18 접수번호: 20261215-00347';
  doc.getElementById('v4-sms').dispatchEvent(new d.window.Event('change'));
  await tick();
  assert.equal(doc.getElementById('detected-lang').hidden, false);
  doc.getElementById('v4-sms-go').click();
  const btn = doc.querySelector('[data-translate-quote]');
  assert.ok(btn, 'translation button shown when Translator exists');
  await tick();
  assert.equal(btn.hidden, false, 'available Translator unhides the button');
  assert.equal(doc.getElementById('script-translate'), null, 'English script needs no translation button');
  btn.click();
  await tick();
  assert.match(doc.getElementById('v4-result').textContent, /Machine translation on this device/);
  assert.equal(calls[0].sourceLanguage, 'ko');
  assert.equal(calls[0].targetLanguage, 'en');
  d.window.close();
});

test('AI-2 fake LanguageModel: suggestion needs one tap to join', async () => {
  const d = domWith('ko', {
    LanguageModel: {
      availability: async () => 'available',
      create: async () => ({
        prompt: async () => '{"promises":[{"i":1,"what":"refund"}],"case":[{"i":2}]}',
        destroy() {},
      }),
    },
  });
  const doc = d.window.document;
  doc.querySelector('[data-go="demo"]').click();
  doc.querySelector('[data-go="advanced"]').click();
  doc.getElementById('v4-transcript').value = TEXT;
  doc.getElementById('v4-advanced-go').click();
  const aiBtn = doc.getElementById('v4-ai-find');
  await tick();
  assert.equal(aiBtn.hidden, false, 'weak rule result shows the AI button');
  aiBtn.click();
  await tick();
  const out = doc.getElementById('ai-out');
  assert.match(out.textContent, /AI 제안/);
  assert.match(out.textContent, /맞아요/);
  const before = JSON.parse(d.window.localStorage.getItem('cr-receipts'));
  assert.ok(!before[before.length - 1].receipt.promises.some((p) => p.source === 'ai'));
  out.querySelector('[data-ai-confirm]').click();
  await tick();
  assert.match(doc.getElementById('v4-result').textContent, /AI 제안/);
  const after = JSON.parse(d.window.localStorage.getItem('cr-receipts'));
  assert.ok(after[after.length - 1].receipt.promises.some((p) => p.source === 'ai' && p.due === '2026-12-22'));
  d.window.close();
});

test('AI-2 fake model with invented facts: nothing is added', async () => {
  const d = domWith('ko', {
    LanguageModel: {
      availability: async () => 'available',
      create: async () => ({
        prompt: async () => '{"promises":[{"i":42,"what":"refund","due":"2027-01-01"}]}',
        destroy() {},
      }),
    },
  });
  const doc = d.window.document;
  doc.querySelector('[data-go="demo"]').click();
  doc.querySelector('[data-go="advanced"]').click();
  doc.getElementById('v4-transcript').value = TEXT;
  doc.getElementById('v4-advanced-go').click();
  await tick();
  doc.getElementById('v4-ai-find').click();
  await tick();
  assert.match(doc.getElementById('ai-out').textContent, /새로 찾은 약속이 없어요/);
  assert.doesNotMatch(doc.getElementById('v4-result').textContent, /2027/);
  d.window.close();
});

test('availability unavailable: AI and translation buttons stay hidden', async () => {
  const d = domWith('en', {
    Translator: {
      availability: async () => 'unavailable',
      create: async () => { throw new Error('must not create'); },
    },
    LanguageModel: {
      availability: async () => 'unavailable',
      create: async () => { throw new Error('must not create'); },
    },
  });
  const doc = d.window.document;
  doc.getElementById('v4-sms-new').click();
  doc.getElementById('v4-sms').value = '[민트페이] 환불 요청이 접수되었습니다. 최대한 빨리 처리하겠습니다.';
  doc.getElementById('v4-sms-go').click();
  await tick();
  assert.equal(doc.querySelector('[data-translate-quote]'), null);
  assert.equal(doc.getElementById('script-translate'), null);
  assert.equal(doc.getElementById('v4-ai-find').hidden, true);
  d.window.close();
});

test('availability downloadable: buttons show, download waits for a tap', async () => {
  let created = 0;
  const d = domWith('en', {
    Translator: {
      availability: async () => 'downloadable',
      create: async () => { created++; return { translate: async (t) => t, destroy() {} }; },
    },
    LanguageModel: {
      availability: async () => 'downloadable',
      create: async () => { created++; return { prompt: async () => '{}', destroy() {} }; },
    },
  });
  const doc = d.window.document;
  doc.getElementById('v4-sms-new').click();
  doc.getElementById('v4-sms').value = '[민트페이] 환불 요청이 접수되었습니다. 최대한 빨리 처리하겠습니다.';
  doc.getElementById('v4-sms-go').click();
  await tick();
  const btn = doc.querySelector('[data-translate-quote]');
  assert.ok(btn && btn.hidden === false);
  assert.equal(doc.getElementById('script-translate'), null, 'English script needs no translation button');
  assert.equal(doc.getElementById('v4-ai-find').hidden, false);
  assert.equal(created, 0, 'availability checks must not download a model');
  d.window.close();
});

test('AI-3 recording screen: notice, editable text, manual fallback path', () => {
  const d = domWith('ko', {});
  const doc = d.window.document;
  const home = doc.querySelector('[data-screen="home"]');
  assert.match(home.textContent, /녹음 파일로 만들기 \(실험\)/);
  doc.querySelector('[data-go="recording"]').click();
  const screen = doc.querySelector('[data-screen="recording"]');
  assert.equal(screen.classList.contains('on'), true);
  assert.match(screen.textContent, /모델 파일\(약 77~146MB/);
  assert.match(screen.textContent, /녹음은 이 기기 밖으로 나가지 않아요/);
  assert.match(screen.textContent, /날짜와 번호를 꼭 확인하세요/);
  assert.equal(doc.getElementById('rec-file').accept, 'audio/*');
  // No file chosen: stays on the screen with guidance, nothing breaks.
  doc.getElementById('rec-start').click();
  assert.match(doc.getElementById('rec-status').textContent, /파일을 고른 뒤/);
  // Editable transcript fallback still makes a receipt.
  doc.getElementById('rec-text').value = '다음 주 화요일까지 환불 처리해드리겠습니다.';
  doc.getElementById('rec-make').click();
  assert.equal(doc.querySelector('[data-screen="receipt"]').classList.contains('on'), true);
  assert.match(doc.getElementById('v4-result').textContent, /환불/);
  d.window.close();
});

test('AI-3 worker source: Transformers.js Whisper from Hugging Face, no upload', () => {
  const d = domWith('en', {});
  const src = d.window.__crAI.WHISPER_WORKER_SOURCE;
  assert.match(src, /@huggingface\/transformers/);
  assert.match(src, /onnx-community\/whisper-base/);
  assert.match(src, /allowLocalModels = false/);
  assert.match(src, /webgpu/);
  assert.match(src, /wasm/);
  assert.match(src, /chunk_length_s: 30/);
  assert.match(src, /stride_length_s: 5/);
  assert.match(src, /device === 'webgpu' \? 'fp16' : 'q8'/);
  assert.match(src, /loadTranscriber\('wasm'\)/);
  assert.doesNotMatch(src, /fetch\(|XMLHttpRequest|sendBeacon/);
  d.window.close();
});

test('footer states the honest AI boundary in both languages', () => {
  const ko = domWith('ko', {});
  assert.match(ko.window.document.querySelector('footer').textContent,
    /서버 AI는 쓰지 않아요\. AI는 이 기기 안에서만 동작하고, 결과는 규칙으로 다시 확인해요/);
  assert.ok(ko.window.document.querySelector('footer').textContent.includes(`버전 ${VERSION}`));
  ko.window.close();
  const en = domWith('en', {});
  assert.match(en.window.document.querySelector('footer').textContent,
    /No server AI is used\. AI runs only on this device, and rules check every result/);
  assert.ok(en.window.document.querySelector('footer').textContent.includes(`Version ${VERSION}`));
  en.window.close();
});

test('AI-2 English sentences skip ko->en translation, Korean uses it', async () => {
  const mk = () => {
    const calls = { translatorCreate: [], modelLangs: [] };
    const d = domWith('en', {
      Translator: {
        availability: async () => 'available',
        create: async (opts) => { calls.translatorCreate.push(opts); return { translate: async (t) => 'EN: ' + t, destroy() {} }; },
      },
      LanguageModel: {
        availability: async (opts) => (opts.expectedInputs[0].languages[0] === 'en' ? 'available' : 'unavailable'),
        create: async (opts) => {
          calls.modelLangs.push(opts.expectedInputs[0].languages[0]);
          return { prompt: async () => '{"promises":[{"i":0,"what":"refund"}]}', destroy() {} };
        },
      },
    });
    return { d, calls };
  };
  const en = mk();
  await en.d.window.__crAI.promptAiForSentences(['We will process your refund by Friday.', 'Your case number is CD-9988.']);
  assert.equal(en.calls.translatorCreate.length, 0, 'English must not create a ko->en translator');
  assert.deepEqual(en.calls.modelLangs, ['en']);
  en.d.window.close();
  const ko = mk();
  await ko.d.window.__crAI.promptAiForSentences(['다음 주 금요일까지 환불 처리해드리겠습니다.', '접수번호는 CD-9988입니다.']);
  assert.equal(ko.calls.translatorCreate.length, 2, 'Korean sentences are translated when ko input is unavailable');
  assert.ok(ko.calls.translatorCreate.every((o) => o.sourceLanguage === 'ko' && o.targetLanguage === 'en'));
  assert.deepEqual(ko.calls.modelLangs, ['en']);
  ko.d.window.close();
});

test('AI-3 Whisper language follows screen language, size disclosed', () => {
  const en = domWith('en', {});
  const src = en.window.__crAI.WHISPER_WORKER_SOURCE;
  assert.match(src, /transcribe\(event\.data\.audio, event\.data\.language\)/);
  assert.match(src, /language === 'english' \? 'english' : 'korean'/);
  assert.doesNotMatch(src, /language: 'korean'/);
  const enScreen = en.window.document.querySelector('[data-screen="recording"]').textContent;
  assert.match(enScreen, /Transcribes in English/);
  assert.match(enScreen, /77-146 MB/);
  assert.match(enScreen, /English recognition/);
  assert.doesNotMatch(enScreen, /Korean recognition/);
  en.window.close();
  const ko = domWith('ko', {});
  const koScreen = ko.window.document.querySelector('[data-screen="recording"]').textContent;
  assert.match(koScreen, /한국어로 인식/);
  assert.match(koScreen, /77~146MB/);
  ko.window.close();
  assert.match(indexHtml, /S\.lang==='en'\?'english':'korean'/);
});

test('share and calendar notes state the honest limits in both languages', () => {
  const en = domWith('en', {});
  const enMore = en.window.document.querySelector('[data-screen="more"]').textContent;
  assert.match(enMore, /quotes and case number on a server for 30 days/);
  assert.match(enMore, /Apple Calendar may create a duplicate/);
  assert.match(enMore, /real iPhone is still unconfirmed/);
  en.window.close();
  const ko = domWith('ko', {});
  const koMore = ko.window.document.querySelector('[data-screen="more"]').textContent;
  assert.match(koMore, /인용문과 접수번호가 서버에 30일간 저장/);
  assert.match(koMore, /Apple 캘린더는 중복 일정을 만들 수 있어요/);
  assert.match(koMore, /실제 아이폰에서 갱신·취소가 되는지는 아직 확인하지 못했/);
  ko.window.close();
});
