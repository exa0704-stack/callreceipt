// Unit tests for the extraction engine shipped in ../index.html
// (loaded via ./engine.mjs — see that file for how/why).
//
// Adapted from the original kit test (callreceipt/tests/extract.test.mjs),
// which imported src/lib/extract.js; here the same 23 tests run against the
// engine embedded in the deployed page: 3 unit cases + 20 gold scenarios
// from scenarios_ko.json (flags + case number, plus summary/script smoke).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { extract, parseDeadline, addBusinessDays, normalizeCaseNumber, englishSummary, followUpScript, addFollowUpCall, normalizeReceipt, makeTapReceipt, complaintDraft } from './engine.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const scenarios = JSON.parse(readFileSync(join(here, 'scenarios_ko.json'), 'utf8'));
assert.equal(scenarios.length, 20, 'expected 20 gold scenarios');

test('영업일 계산: 주말·공휴일 건너뜀', () => {
  assert.equal(addBusinessDays('2027-01-04', 5), '2027-01-11');
  assert.equal(addBusinessDays('2026-12-31', 1), '2027-01-04'); // 1/1 공휴일 + 주말
});
test('기한 표현 파싱', () => {
  const c = '2027-01-04';
  assert.equal(parseDeadline('이번 주 수요일까지', c).due, '2027-01-06');
  assert.equal(parseDeadline('다음 주 월요일에', c).due, '2027-01-11');
  assert.equal(parseDeadline('이틀 안에', c).due, '2027-01-06');
  assert.equal(parseDeadline('5일 안에', c).due, '2027-01-09');
  assert.deepEqual(parseDeadline('칠에서 십 영업일', c), { due: '2027-01-18', dueFrom: '2027-01-13', kind: 'range' });
  assert.equal(parseDeadline('최대한 빨리', c), null);
});
test('상대 날짜: 다음날/익일/글피 (실사용 사례)', () => {
  const c = '2027-01-04';
  assert.equal(parseDeadline('확인해서 다음날까지 연락을 드리겠습니다', c).due, '2027-01-05');
  assert.equal(parseDeadline('다음 날까지 연락드리겠습니다', c).due, '2027-01-05');
  assert.equal(parseDeadline('익일까지 회신드리겠습니다', c).due, '2027-01-05');
  assert.equal(parseDeadline('내일까지', c).due, '2027-01-05');
  assert.equal(parseDeadline('모레까지', c).due, '2027-01-06');
  assert.equal(parseDeadline('글피까지', c).due, '2027-01-07');
  assert.equal(parseDeadline('다다음날까지', c).due, '2027-01-07');
  const r = extract([{text:'확인해서 다음날까지 연락을 드리겠습니다.'}], {callDate:c});
  assert.ok(!r.flags.includes('NO_DEADLINE'), JSON.stringify(r.flags));
});
test('약속 연기: 그 다음 주 월요일 (실사용 사례)', () => {
  const c = '2027-01-04'; // 월요일
  assert.equal(parseDeadline('다음 주 화요일까지 환불 처리해드리겠습니다', c).due, '2027-01-12');
  assert.equal(parseDeadline('그 다음 주 월요일로 연기하겠습니다', c).due, '2027-01-18');
  assert.equal(parseDeadline('다다음 주 월요일로 미루겠습니다', c).due, '2027-01-18');
  const lines = [
    '홈쇼핑으로 옷을 구입했는데 사이즈가 맞지 않아 환불 요청합니다.',
    '다음 주 화요일까지 환불 처리해드리겠습니다.',
    '환불 처리가 되지 않았습니다.',
    '카드사 환불 처리가 지연되었습니다. 그 다음 주 월요일로 연기하겠습니다.',
  ];
  const r = extract(lines.map((text) => ({ text })), { callDate: c });
  assert.deepEqual(r.flags, ['PROMISE_CHANGED', 'NO_CASE_NUMBER']);
  assert.equal(r.promises.length, 2);
  assert.equal(r.promises[0].due, '2027-01-12');
  assert.equal(r.promises[0].status, 'superseded');
  assert.equal(r.promises[1].due, '2027-01-18');
  assert.equal(r.promises[1].status, 'final');
});
test('접수번호 정규화', () => {
  assert.equal(normalizeCaseNumber('엠피 공일공사 다시 삼삼팔일'), 'MP-0104-3381');
  assert.equal(normalizeCaseNumber('MP 0104-3381'), 'MP-0104-3381');
  assert.equal(normalizeCaseNumber('알려 주세요'), null);
});
for (const sc of scenarios) {
  test(`정답 대본 ${sc.id}`, () => {
    const r = extract(sc.turns.filter((t) => t[0] !== 'H').map((t) => ({ text: t[1] })), { callDate: sc.call_date });
    assert.deepEqual(r.flags, sc.gold.flags);
    assert.equal(r.caseNumber, sc.gold.case_number);
    assert.ok(englishSummary(r).length > 0);
    assert.ok(followUpScript(r, { callDate: sc.call_date, today: '2027-01-20' }).length > 0);
  });
}
test('B2 주제어 없는 한 문장 약속', () => {
  const r = extract([{ text: '내일까지 해 드리겠습니다.' }], { callDate: '2027-01-04' });
  assert.equal(r.promises.length, 1);
  assert.equal(r.promises[0].what, 'other');
  assert.equal(r.promises[0].due, '2027-01-05');
  assert.deepEqual(r.flags, ['NO_CASE_NUMBER']);
  const v = extract([{ text: '최대한 빨리 처리해 드리겠습니다.' }], { callDate: '2027-01-04' });
  assert.ok(v.flags.includes('NO_DEADLINE'));
});
test('G4 Google Calendar URL', async () => {
  const { googleCalendarUrl } = await import('./engine.mjs');
  const url = googleCalendarUrl({ what: 'refund', due: '2027-01-06', quote: '환불해 드리겠습니다' }, { caseNumber: 'MP-0104-1207' });
  assert.match(url, /^https:\/\/calendar\.google\.com\/calendar\/render\?/);
  assert.match(url, /20270107T090000/);
  assert.equal(googleCalendarUrl({ what: 'refund', due: null }), null);
});

test('G2 재통화: 통화 간 약속 변경 + 타임라인 + 스크립트 인용', () => {
  const first = extract([{ text: '다음 주 화요일까지 환불 처리해드리겠습니다.' }], { callDate: '2026-12-15' });
  assert.equal(first.promises[0].due, '2026-12-22');
  assert.equal(first.calls.length, 1);
  const r = addFollowUpCall(first, { callDate: '2026-12-22', sentence: '그 다음 주 월요일로 연기하겠습니다.' });
  // topic-less follow-up inherits refund, so the change is judged across calls
  assert.deepEqual(r.flags, ['PROMISE_CHANGED', 'NO_CASE_NUMBER']);
  assert.equal(r.calls.length, 2);
  assert.deepEqual(r.calls.map((c) => c.callDate), ['2026-12-15', '2026-12-22']);
  assert.equal(r.promises[0].status, 'superseded');
  assert.equal(r.promises[0].callIndex, 1);
  assert.equal(r.promises[1].status, 'final');
  assert.equal(r.promises[1].what, 'refund');
  assert.equal(r.promises[1].callIndex, 2);
  assert.equal(r.promises[1].due, '2027-01-04');
  const script = followUpScript(r, { callDate: '2026-12-15', today: '2027-01-05' });
  assert.match(script, /2026-12-15 통화에서는 "다음 주 화요일까지 환불 처리해드리겠습니다\."라고 안내받았습니다\./);
  assert.match(script, /2026-12-22 통화에서는 "그 다음 주 월요일로 연기하겠습니다\."라고 다시 안내받았습니다\./);
  assert.match(englishSummary(r).join('\n'), /Call 2 \(2026-12-22\)/);
  // original receipt is not mutated
  assert.equal(first.calls.length, 1);
  assert.equal(first.promises.length, 1);
});
test('G2 구 공유 형식: calls 없는 영수증도 정규화·재통화 가능', () => {
  const old = {
    callDate: '2026-12-15', caseNumber: null, requests: [],
    promises: [{ what: 'refund', due: '2026-12-22', dueFrom: null, conditional: false, status: 'final', quote: '다음 주 화요일까지 환불 처리해드리겠습니다.' }],
    flags: ['NO_CASE_NUMBER'],
  };
  const n = normalizeReceipt(old, old.callDate);
  assert.equal(n.calls.length, 1);
  assert.equal(n.calls[0].callDate, '2026-12-15');
  assert.equal(n.promises[0].callIndex, 1);
  assert.deepEqual(n.flags, ['NO_CASE_NUMBER']);
  const r = addFollowUpCall(old, { callDate: '2026-12-23', sentence: '다음 주 월요일로 연기하겠습니다.' });
  assert.equal(r.calls.length, 2);
  assert.ok(r.flags.includes('PROMISE_CHANGED'), JSON.stringify(r.flags));
  assert.throws(() => addFollowUpCall(old, { callDate: '', sentence: '연기하겠습니다.' }));
  const refusedOld = { ...old, flags: ['REFUSED', 'NO_CASE_NUMBER'] };
  assert.deepEqual(normalizeReceipt(refusedOld, old.callDate).flags, ['REFUSED', 'NO_CASE_NUMBER']);
});

test('3탭 영수증(quote null): 요약과 스크립트에 null 없음', () => {
  let r = makeTapReceipt({ what: 'refund', due: '2026-12-16', wantedBy: '2026-12-16', callDate: '2026-12-15' });
  assert.equal(r.promises[0].quote, null);
  assert.doesNotMatch(followUpScript(r, { callDate: '2026-12-15', today: '2026-12-20' }), /null/);
  r = addFollowUpCall(r, { callDate: '2026-12-22', sentence: '그 다음 주 월요일로 연기하겠습니다.' });
  assert.doesNotMatch(englishSummary(r).join('\n'), /null/);
  assert.doesNotMatch(followUpScript(r, { callDate: '2026-12-15', today: '2026-12-23' }), /null/);
});

test('민원 초안: 한국 금융=금융감독원, 날짜·인용·변경·접수번호 없음 경고', () => {
  let r = extract([{ text: '이번 주 금요일까지 환불해 드리겠습니다.' }], { callDate: '2026-12-14' });
  r.company = '신한카드'; r.companyCountry = 'kr';
  r = addFollowUpCall(r, { callDate: '2026-12-21', sentence: '다음 주 월요일로 연기하겠습니다.' });
  const draft = complaintDraft(r, { callDate: '2026-12-14', today: '2026-12-29', lang: 'ko' });
  assert.match(draft, /금융감독원 제출용/);
  assert.doesNotMatch(draft, /1372/);
  assert.match(draft, /회사: 신한카드/);
  assert.match(draft, /첫 통화 날짜: 2026-12-14/);
  assert.match(draft, /이번 주 금요일까지 환불해 드리겠습니다/);
  assert.match(draft, /2026-12-18/);
  assert.match(draft, /약속이 처음 안내에서 1차례 바뀌었습니다/);
  assert.match(draft, /환불을 2026-12-18까지/);
  assert.doesNotMatch(draft, /을\(를\)/);
  assert.match(draft, /접수번호를 받지 못했습니다/);
  assert.doesNotMatch(draft, /null|undefined/);
  const us = makeTapReceipt({ what: 'refund', due: '2026-12-23', callDate: '2026-12-20', company: 'Chase', companyCountry: 'us', caseNumber: 'CS-20418' });
  const en = complaintDraft(us, { callDate: '2026-12-20', today: '2026-12-27', lang: 'en' });
  assert.match(en, /CFPB/);
  assert.match(en, /Company: Chase/);
  assert.match(en, /Case number: CS-20418/);
  assert.match(en, /2026-12-23/);
  const noCase = complaintDraft(makeTapReceipt({ what: 'callback', due: null, callDate: '2026-12-20', company: 'Chase', companyCountry: 'us' }),
    { callDate: '2026-12-20', today: '2026-12-27', lang: 'en' });
  assert.match(noCase, /no case number was provided/i);
  assert.match(noCase, /no exact date/i);
});

test('English case number: "number is X" patterns never extract the word number', () => {
  const cases = [
    ['Your case number is 48213.', '48213'],
    ['Your reference number is AB12345.', 'AB12345'],
    ['Your ticket number is 7781.', '7781'],
    ['Case number: CD-9988', 'CD-9988'],
    ['Your confirmation number is XY-2026-88.', 'XY-2026-88'],
    ['Your case number is CD-9988.', 'CD-9988'],
  ];
  for (const [text, want] of cases) {
    const r = extract([{ text }], { callDate: '2026-12-20' });
    assert.equal(r.caseNumber, want, text);
  }
});

test('민원 초안 기관: 회사 종류별 (FCC/FTC/1372/통신분쟁조정위원회) + 조사', () => {
  const mk = (company, country, lang) => complaintDraft(
    makeTapReceipt({ what: 'callback', due: null, callDate: '2026-12-20', company, companyCountry: country }),
    { callDate: '2026-12-20', today: '2026-12-27', lang });
  assert.match(mk('T-Mobile', 'us', 'en'), /for the FCC/);
  assert.doesNotMatch(mk('T-Mobile', 'us', 'en'), /CFPB/);
  assert.match(mk('Amazon', 'us', 'en'), /FTC or your state attorney general/);
  assert.match(mk('쿠팡', 'kr', 'ko'), /1372 소비자상담센터 제출용/);
  assert.doesNotMatch(mk('쿠팡', 'kr', 'ko'), /금융감독원/);
  const telecom = complaintDraft(
    { ...makeTapReceipt({ what: 'refund', due: null, callDate: '2026-12-20', company: '어떤통신사', companyCountry: 'kr' }), companyCategory: 'telecom' },
    { callDate: '2026-12-20', today: '2026-12-27', lang: 'ko' });
  assert.match(telecom, /통신분쟁조정위원회 제출용/);
  const callback = complaintDraft(
    makeTapReceipt({ what: 'callback', due: '2026-12-23', callDate: '2026-12-20', company: '쿠팡', companyCountry: 'kr' }),
    { callDate: '2026-12-20', today: '2026-12-27', lang: 'ko' });
  assert.match(callback, /회신 전화를 2026-12-23까지/);
});


test('민원 초안: 회사 모르면 요청 종류로 기관, 거절 사실 포함', () => {
  const unknown = (what, lang = 'ko') => complaintDraft(
    makeTapReceipt({ what, due: null, callDate: '2026-12-20' }),
    { callDate: '2026-12-20', today: '2026-12-27', lang });
  for (const what of ['transfer_proof', 'card_history', 'charge_dispute', 'block_reason']) {
    assert.match(unknown(what), /금융감독원 제출용/, what);
    assert.doesNotMatch(unknown(what), /1372/, what);
  }
  for (const what of ['refund', 'callback']) assert.match(unknown(what), /1372 소비자상담센터 제출용/, what);
  assert.match(unknown('charge_dispute', 'en'), /for the CFPB/);
  assert.match(unknown('refund', 'en'), /FTC or your state attorney general/);
  // known shop company stays general even for a finance-type request
  const coupang = complaintDraft(
    makeTapReceipt({ what: 'transfer_proof', due: null, callDate: '2026-12-20', company: '쿠팡', companyCountry: 'kr' }),
    { callDate: '2026-12-20', today: '2026-12-27', lang: 'ko' });
  assert.match(coupang, /1372 소비자상담센터 제출용/);
  // Korean telecom preset company routes to the dispute committee
  for (const company of ['SKT', 'KT', 'LG U+']) {
    const d = complaintDraft(
      makeTapReceipt({ what: 'refund', due: null, callDate: '2026-12-20', company, companyCountry: 'kr' }),
      { callDate: '2026-12-20', today: '2026-12-27', lang: 'ko' });
    assert.match(d, /통신분쟁조정위원회 제출용/, company);
  }
  const refused = extract([
    { text: '송금 오류 확인증을 종이 서류로 우편 받을 수 있을까요?' },
    { text: '죄송하지만 우편 발송은 불가합니다.' },
    { text: '대신 전자 확인증을 오늘 중으로 이메일로 보내 드리겠습니다.' },
  ], { callDate: '2026-12-20' });
  assert.ok(refused.flags.includes('REFUSED'));
  const ko = complaintDraft(refused, { callDate: '2026-12-20', today: '2026-12-27', lang: 'ko' });
  assert.match(ko, /금융감독원 제출용/);
  assert.match(ko, /통화에서 요청 일부를 거절당했습니다/);
  assert.match(ko, /우편 발송은 불가합니다/);
  const en = complaintDraft(refused, { callDate: '2026-12-20', today: '2026-12-27', lang: 'en' });
  assert.match(en, /Part of my request was refused on the call/);
  const flagOnly = complaintDraft(
    { ...makeTapReceipt({ what: 'refund', due: null, callDate: '2026-12-20' }), flags: ['REFUSED'], refusals: [] },
    { callDate: '2026-12-20', today: '2026-12-27', lang: 'ko' });
  assert.match(flagOnly, /통화에서 요청 일부를 거절당했습니다/);
});
