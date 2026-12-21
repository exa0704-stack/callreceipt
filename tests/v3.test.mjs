import test from 'node:test';import assert from 'node:assert/strict';
import {parseDeadline,extractCaseNumber,maskSensitive,parseSms,makeTapReceipt,applySmsToReceipt,resolveReceipt,addFollowUpCall,normalizeReceipt,receiptState,dDayLabel,sortReceipts,calendarOrder,extract} from './engine.mjs';
import {JSDOM} from 'jsdom';import {indexHtml} from './engine.mjs';
const C='2026-12-15';
// Pin the clock so relative dates never depend on the run date.
function pinClock(window,iso='2026-12-15'){const Real=window.Date;const fixed=Real.parse(iso+'T12:00:00Z');window.Date=class extends Real{constructor(...a){super(...(a.length?a:[fixed]));}static now(){return fixed;}};}

const cases=[
 ['2026.12.18','2026-12-18'],['2026-12-18','2026-12-18'],['2026/12/18','2026-12-18'],
 ['12/18까지','2026-12-18'],['12.18까지','2026-12-18'],['12/18(금)까지','2026-12-18'],
 ['3영업일 이내','2026-12-18'],['영업일 기준 3일','2026-12-18'],['말일','2026-12-31'],
 ['이번 달 말','2026-12-31'],['다음 달 5일','2027-01-05'],['열흘','2026-12-25'],
 ['보름','2026-12-30'],['2주 이내','2026-12-29'],['5일 후','2026-12-20']];
for(const [txt,due] of cases)test('WP1 날짜 '+txt,()=>assert.equal(parseDeadline(txt,C).due,due));
test('WP1 영업일 범위',()=>assert.deepEqual(parseDeadline('영업일 기준 3~5일 이내',C),{due:'2026-12-22',dueFrom:'2026-12-18',kind:'range'}));
test('WP1 공휴일 12/25 건너뜀',()=>assert.equal(parseDeadline('8영업일 이내',C).due,'2026-12-28'));
test('WP1 접수번호 일반화',()=>{assert.equal(extractCaseNumber('상담번호 : CS2612150081'),'CS2612150081');assert.equal(extractCaseNumber('신청번호 A-55120'),'A-55120');});
test('WP1 other 주제어 없음',()=>{const r=extract([{text:'내일까지 해 드리겠습니다.'}],{callDate:C});assert.equal(r.promises[0].what,'other');assert.equal(r.promises[0].source,'transcript');});
const S={
S1:`[Web발신]\n[민트페이] 고객님의 환불 요청이 접수되었습니다.\n접수번호: 20261215-00347\n처리예정일: 2026.12.18\n문의 1588-0000`,
S2:`[홈앤마켓] 상담 접수 안내\n■ 상담번호 : CS2612150081\n■ 처리 내용 : 미수령 배송 조회\n■ 회신 예정 : 영업일 기준 3~5일 이내\n※ 본 메시지는 발신 전용입니다.`,
S3:`[민트페이] 송금 오류 확인증 발급 신청 완료. 12/17(목)까지 등록하신 이메일로 발송됩니다. 신청번호 A-55120`,
S4:`[가상카드] 요청하신 이용내역서는 7영업일 이내 우편 발송 예정입니다.`,
S5:`[민트페이] 소액결제 차단 관련 문의가 접수되었습니다. 확인 후 순차적으로 안내드리겠습니다. 접수번호 B7731`,
S6:`[Web발신] [민트페이] 홍길동 고객님, 환불 계좌 확인이 필요합니다. 아래 링크에서 입력해 주세요 https://bit.ly/xxxx 접수번호 20261215-00999`,
S8:`[민트페이] 접수일 2026.12.15 / 처리예정일 2026.12.18 / 접수번호 20261215-00500`};
test('S1',()=>{const r=parseSms(S.S1,{receivedDate:C});assert.equal(r.company,'민트페이');assert.equal(r.what,'refund');assert.equal(r.due,'2026-12-18');assert.equal(r.caseNumber,'20261215-00347');assert.deepEqual(r.flags,[]);});
test('S2',()=>{const r=parseSms(S.S2,{receivedDate:C});assert.equal(r.what,'callback');assert.equal(r.dueFrom,'2026-12-18');assert.equal(r.due,'2026-12-22');assert.equal(r.caseNumber,'CS2612150081');});
test('S3',()=>{const r=parseSms(S.S3,{receivedDate:C});assert.equal(r.what,'transfer_proof');assert.equal(r.due,'2026-12-17');assert.equal(r.caseNumber,'A-55120');});
test('S4',()=>{const r=parseSms(S.S4,{receivedDate:C});assert.equal(r.what,'card_history');assert.equal(r.due,'2026-12-24');assert.deepEqual(r.flags,['NO_CASE_NUMBER']);});
test('S5',()=>{const r=parseSms(S.S5,{receivedDate:C});assert.equal(r.what,'block_reason');assert.equal(r.due,null);assert.deepEqual(r.flags,['NO_DEADLINE']);assert.equal(r.caseNumber,'B7731');});
test('S6 링크경고 마스킹 네트워크없음',()=>{let fetched=0;const old=globalThis.fetch;globalThis.fetch=()=>{fetched++;};const r=parseSms(S.S6,{receivedDate:C});globalThis.fetch=old;assert.equal(fetched,0);assert.equal(r.linkWarning,true);assert.doesNotMatch(r.quote,/홍길동/);assert.deepEqual(r.flags,['NO_DEADLINE']);});
test('S7 문자 대조 WRITTEN_DIFFERS',()=>{const tap=makeTapReceipt({what:'refund',due:'2026-12-16',callDate:C});const sms=parseSms(S.S1.replace('2026.12.18','2026.12.22'),{receivedDate:C});const r=applySmsToReceipt(tap,sms,{receivedDate:C});assert.equal(r.promises[0].status,'superseded');assert.equal(r.promises[1].due,'2026-12-22');assert.equal(r.promises[1].note,'WRITTEN_DIFFERS');assert.ok(r.flags.includes('PROMISE_CHANGED'));assert.ok(!r.flags.includes('NO_CASE_NUMBER'));});
test('S8 접수일 무시',()=>assert.equal(parseSms(S.S8,{receivedDate:C}).due,'2026-12-18'));
test('S9 완료 문자 resolved',()=>{const tap=makeTapReceipt({what:'refund',due:'2026-12-18',caseNumber:'20261215-00347',callDate:C});const sms=parseSms('[민트페이] 환불이 완료되었습니다.',{receivedDate:C});const r=applySmsToReceipt(tap,sms,{receivedDate:C});assert.equal(r.status,'resolved');});
test('마스킹 전화/계좌',()=>{assert.doesNotMatch(maskSensitive('010-1234-5678 1234567890123'),/1234/);});
for(const [name,opts,flag] of [
 ['날짜없음',{what:'refund',due:null,caseNumber:'A1234'},'NO_DEADLINE'],
 ['접수없음',{what:'refund',due:'2026-12-16'},'NO_CASE_NUMBER'],
 ['원한날짜보다늦음',{what:'refund',due:'2026-12-22',wantedBy:'2026-12-18',caseNumber:'A1234'},'DEADLINE_MISMATCH']])
 test('WP2 3탭 '+name,()=>assert.ok(makeTapReceipt({...opts,callDate:C}).flags.includes(flag)));
test('WP2 3탭 정상',()=>assert.deepEqual(makeTapReceipt({what:'callback',due:'2026-12-16',caseNumber:'A1234',callDate:C}).flags,[]));
test('WP6 사례B 두통화',()=>{let r=makeTapReceipt({what:'refund',due:'2026-12-22',callDate:C});r=addFollowUpCall(r,{callDate:'2026-12-22',sentence:'그 다음 주 월요일로 연기하겠습니다.'});assert.ok(r.flags.includes('PROMISE_CHANGED'));assert.equal(r.calls.length,2);});
test('WP6 resolved 버튼',()=>assert.equal(resolveReceipt(makeTapReceipt({what:'refund',due:C,callDate:C})).status,'resolved'));
test('호환 v1',()=>{const r=normalizeReceipt({callDate:C,caseNumber:null,requests:[],promises:[{what:'refund',due:'2026-12-22',quote:'x',status:'final'}],flags:['NO_CASE_NUMBER']},C);assert.equal(r.v,2);assert.equal(r.calls.length,1);});
test('호환 v2 calls만',()=>{const r=normalizeReceipt({v:2,company:'MintPay',status:'open',calls:[{id:'c1',date:C,callDate:C,sources:['tap'],requests:[],promises:[{what:'refund',due:'2026-12-22',quote:null,status:'final',source:'tap'}],caseNumber:'A1234'}],flags:[]},C);assert.equal(r.promises[0].due,'2026-12-22');assert.equal(r.caseNumber,'A1234');});
test('WP8 상태 Dday 정렬',()=>{const a=makeTapReceipt({what:'refund',due:'2026-12-14',callDate:C});const b=makeTapReceipt({what:'refund',due:'2026-12-20',callDate:C});assert.equal(receiptState(a,C),'Overdue');assert.equal(dDayLabel(b,C),'D-5');assert.equal(sortReceipts([b,a],C)[0],a);});
test('WP7 캘린더 순서',()=>{assert.deepEqual(calendarOrder('Android'),'google,ics'.split(','));assert.deepEqual(calendarOrder('iPhone'),'ics,google'.split(','));});
test('UI WP2 첫화면 네 번 탭',()=>{const dom=new JSDOM(indexHtml,{url:'https://x.example/?lang=en',runScripts:'dangerously',beforeParse:pinClock});const d=dom.window.document;assert.match(d.querySelector('[data-screen="home"]').textContent,/three quick questions/);d.querySelector('[data-go="q1"]').click();d.querySelector('[data-v4what="refund"]').click();d.querySelector('[data-v4when="tomorrow"]').click();d.getElementById('v4-case-no').click();assert.match(d.getElementById('v4-result').textContent,/No case number yet/);dom.window.close();});
test('UI WP3 문자 붙여넣기',()=>{const dom=new JSDOM(indexHtml,{url:'https://x.example/?lang=ko',runScripts:'dangerously',beforeParse:pinClock});const d=dom.window.document;d.getElementById('v4-sms-new').click();d.getElementById('v4-sms').value=S.S1;d.getElementById('v4-sms-go').click();assert.match(d.getElementById('v4-result').textContent,/20261215-00347/);dom.window.close();});
test('UI WP4 PC 시뮬레이션',()=>{const dom=new JSDOM(indexHtml,{url:'https://x.example/?lang=en',runScripts:'dangerously',beforeParse:pinClock});const d=dom.window.document;d.querySelector('[data-go="call"]').click();d.getElementById('v4-phone').value='1588-0000';d.getElementById('v4-call-go').click();assert.match(d.getElementById('call-out').textContent,/Continue as finished/);dom.window.close();});
test('UI WP8 목록 저장 삭제',()=>{const dom=new JSDOM(indexHtml,{url:'https://x.example/?lang=en',runScripts:'dangerously',beforeParse:pinClock});const d=dom.window.document;d.querySelector('[data-go="q1"]').click();d.querySelector('[data-v4what="refund"]').click();d.querySelector('[data-v4when="tomorrow"]').click();d.getElementById('v4-case-no').click();d.querySelector('[data-screen="receipt"] [data-go="home"]').click();assert.equal(d.getElementById('v4-count').textContent,'1');d.querySelector('[data-go="list"]').click();assert.match(d.getElementById('v4-list').textContent,/Delete/);d.querySelector('[data-del]').click();assert.match(d.getElementById('v4-list').textContent,/No saved receipts/);dom.window.close();});
