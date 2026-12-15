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
import { extract, parseDeadline, addBusinessDays, normalizeCaseNumber, englishSummary, followUpScript } from './engine.mjs';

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
  assert.equal(r.promises[0].what, 'promise');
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
