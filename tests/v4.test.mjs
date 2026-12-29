import test from 'node:test';import assert from 'node:assert/strict';import {JSDOM} from 'jsdom';
import {indexHtml,parseSms,parseDeadline,extract} from './engine.mjs';
const C='2026-12-15';
const EN=[
 ['Hi, your refund request has been received. Case #CS-20418. Expected completion: Dec 18.',{what:'refund',due:'2026-12-18',caseNumber:'CS-20418'}],
 ['[MintPay] Your statement will be sent within 3 business days. Reference ST-7781',{what:'card_history',due:'2026-12-18',caseNumber:'ST-7781'}],
 ['[MintPay] We will call you back by Friday. Ticket CB-1024',{what:'callback',due:'2026-12-18',caseNumber:'CB-1024'}],
 ['[MintPay] Your transfer certificate will be issued in 7 days. Ref TC-5512',{what:'transfer_proof',due:'2026-12-22',caseNumber:'TC-5512'}],
 ['[MintPay] Your refund has been completed. Case #CS-20418',{what:'refund',due:null,caseNumber:'CS-20418',resolved:true}],
];
EN.forEach(([txt,want],i)=>test('English SMS '+(i+1),()=>{const r=parseSms(txt,{receivedDate:C});assert.equal(r.what,want.what);assert.equal(r.due,want.due);assert.equal(r.caseNumber,want.caseNumber);if(want.resolved)assert.equal(r.resolved,true);}));
for(const [txt,due] of [['by tomorrow','2026-12-16'],['today','2026-12-15'],['December 18','2026-12-18'],['12/18','2026-12-18'],['end of the month','2026-12-31'],['3 to 5 business days','2026-12-22']])
 test('English deadline '+txt,()=>assert.equal(parseDeadline(txt,C).due,due));
test('English vague promise flagged',()=>{const r=extract([{text:'We will process your refund as soon as possible.'}],{callDate:C});assert.ok(r.flags.includes('NO_DEADLINE'));assert.equal(r.promises[0].what,'refund');});
// Pin the clock so relative dates never depend on the run date.
function pinClock(window,iso='2026-12-15'){const Real=window.Date;const fixed=Real.parse(iso+'T12:00:00Z');window.Date=class extends Real{constructor(...a){super(...(a.length?a:[fixed]));}static now(){return fixed;}};}
function dom(url='https://x.example/?lang=en'){return new JSDOM(indexHtml,{url,runScripts:'dangerously',beforeParse:pinClock});}
test('i18n keys match',()=>{const m=indexHtml.match(/const I18N=(\{[\s\S]*?\});\n/);const dict=JSON.parse(m[1]);assert.deepEqual(Object.keys(dict.ko).sort(),Object.keys(dict.en).sort());});
test('lang param ko',()=>{const d=dom('https://x.example/?lang=ko');assert.equal(d.window.document.documentElement.lang,'ko');assert.match(d.window.document.body.textContent,/AI 비서가 고객센터/);d.window.close();});
test('lang toggle en to ko',()=>{const d=dom();d.window.document.querySelector('[data-lang="ko"]').click();assert.match(d.window.document.querySelector('[data-screen="home"]').textContent,/약속 기록하기/);d.window.close();});
test('home controls <=8 and no receipt actions visible',()=>{const d=dom();const home=d.window.document.querySelector('[data-screen="home"]');
 assert.ok([...home.querySelectorAll('button,input,select,textarea,a')].filter(x=>!x.classList.contains('preset-chip')&&!x.closest('details:not([open])')).length<=8);
 assert.equal(d.window.document.querySelector('[data-screen="receipt"]').classList.contains('on'),false);d.window.close();});
test('each screen controls bounded (seal/export/complaint)',()=>{const d=dom();for(const s of d.window.document.querySelectorAll('.v4-screen'))assert.ok([...s.querySelectorAll('button,input,select,textarea,a')].filter(x=>!x.classList.contains('preset-chip')&&!x.closest('details:not([open])')).length<=(s.dataset.screen==='more'?12:s.dataset.screen==='receipt'?10:8),s.dataset.screen);d.window.close();});
test('three questions to receipt',()=>{const d=dom();const doc=d.window.document;doc.querySelector('[data-go="q1"]').click();doc.querySelector('[data-v4what="refund"]').click();
 doc.querySelector('[data-v4when="tomorrow"]').click();doc.getElementById('v4-case-no').click();
 assert.equal(doc.querySelector('[data-screen="receipt"]').classList.contains('on'),true);assert.match(doc.getElementById('v4-status').textContent,/Refund/);d.window.close();});
test('hash back screen',async()=>{const d=dom();const doc=d.window.document;doc.querySelector('[data-go="q1"]').click();assert.equal(d.window.location.hash,'#q1');
 d.window.history.back();await new Promise(r=>setTimeout(r,600));assert.equal(doc.querySelector('[data-screen="home"]').classList.contains('on'),true);d.window.close();});
test('360 overflow guard css',()=>{assert.match(indexHtml,/overflow-x:hidden/);assert.match(indexHtml,/#app\{max-width:480px/);assert.match(indexHtml,/box-sizing:border-box/);});
test('buttons min 44 css',()=>assert.match(indexHtml,/button\{[^}]*min-height:44px/));
test('english sms through shell',()=>{const d=dom();const doc=d.window.document;doc.querySelector('[data-go="sms"]').click();doc.getElementById('v4-sms').value=EN[0][0];doc.getElementById('v4-sms-go').click();
 assert.match(doc.getElementById('v4-result').textContent,/CS-20418/);d.window.close();});
test('demo synthetic label',()=>{const d=dom();assert.match(d.window.document.querySelector('[data-screen="demo"]').textContent,/synthetic/i);d.window.close();});

// Fresh-visitor regressions (P0): nothing is prefilled, auto-run or saved
// before the visitor does anything, and the text path starts clean.
test('fresh visitor: no saved receipt, no prefill, no receipt yet',()=>{
 const d=dom();const doc=d.window.document;
 assert.equal(doc.getElementById('v4-count').textContent,'0');
 assert.equal(d.window.localStorage.getItem('cr-receipts'),null);
 assert.equal(doc.getElementById('quick-promise'),null);assert.equal(doc.getElementById('v4-sentence').value,'');
 assert.equal(doc.getElementById('v4-sms').value,'');
 assert.doesNotMatch(doc.getElementById('v4-result').textContent,/CALL RECEIPT|다음 주 화요일/);
 assert.equal(doc.getElementById('v4-result').textContent.trim(),'');
 d.window.close();});
test('fresh visitor English text: only the pasted promise, quote is one line',()=>{
 const d=dom();const doc=d.window.document;
 doc.getElementById('v4-sms-new').click();doc.getElementById('v4-sms').value=EN[0][0];
 doc.getElementById('v4-sms-go').click();
 const out=doc.getElementById('v4-result').textContent;
 assert.match(out,/CS-20418/);assert.match(out,/Expected completion: Dec 18/);
 assert.doesNotMatch(out,/다음 주 화요일|promise changed|NO_CASE_NUMBER|conditional promise/);
 const saved=JSON.parse(d.window.localStorage.getItem('cr-receipts'));
 assert.equal(saved.length,1);assert.equal(saved[0].receipt.promises.length,1);
 assert.equal(saved[0].receipt.promises[0].quote,'Expected completion: Dec 18.');
 d.window.close();});
test('fresh visitor vague English text: no-date warning stays',()=>{
 const d=dom();const doc=d.window.document;
 doc.getElementById('v4-sms-new').click();
 doc.getElementById('v4-sms').value='Your refund request has been received. We will process it as soon as possible. Case #CS-20418';
 doc.getElementById('v4-sms-go').click();
 const out=doc.getElementById('v4-result').textContent;
 assert.match(out,/No date was promised/);assert.doesNotMatch(out,/다음 주 화요일/);
 const saved=JSON.parse(d.window.localStorage.getItem('cr-receipts'));
 assert.equal(saved[0].receipt.promises[0].quote,'We will process it as soon as possible.');
 d.window.close();});
test('fresh visitor Korean text with link: warning on receipt, masked quote only',()=>{
 const d=dom('https://x.example/?lang=ko');const doc=d.window.document;
 doc.getElementById('v4-sms-new').click();
 doc.getElementById('v4-sms').value='[민트페이] 홍길동 고객님, 환불 계좌 확인이 필요합니다. 아래 링크에서 입력해 주세요 https://bit.ly/xxxx 접수번호 20261215-00999';
 doc.getElementById('v4-sms-go').click();
 assert.equal(doc.querySelector('[data-screen="receipt"]').classList.contains('on'),true);
 const warn=doc.querySelector('#v4-result .receipt-link-warn');
 assert.ok(warn);assert.match(warn.textContent,/링크가 있어요/);
 const saved=JSON.parse(d.window.localStorage.getItem('cr-receipts'));
 const quote=saved[0].receipt.promises[0].quote;
 assert.doesNotMatch(quote,/홍길동|bit\.ly|20261215-00999/);
 assert.doesNotMatch(doc.getElementById('v4-result').textContent,/bit\.ly/);
 d.window.close();});
test('Korean receipt card is Korean, plain flags, no conditional note when plain',()=>{
 const d=dom('https://x.example/?lang=ko');const doc=d.window.document;
 doc.querySelector('[data-go="q1"]').click();doc.querySelector('[data-v4what="refund"]').click();
 doc.querySelector('[data-v4when="tomorrow"]').click();doc.getElementById('v4-case-no').click();
 const out=doc.getElementById('v4-result').textContent;
 assert.match(out,/통화 영수증/);assert.match(out,/내가 원한 것/);
 assert.match(out,/원했던 날짜 없음/);assert.match(out,/약속받은 것 · 환불/);
 assert.match(out,/접수번호 없음/);assert.match(out,/접수번호가 없어요/);
 assert.doesNotMatch(out,/CALL RECEIPT|You asked|They promised|NO_CASE_NUMBER|conditional promise|조건이 붙은 약속/);
 d.window.close();});
test('conditional demo receipt shows the conditional note',()=>{
 const d=dom();const doc=d.window.document;
 doc.querySelector('[data-go="demo"]').click();
 doc.getElementById('v4-scenario').value='refund_C';
 doc.getElementById('v4-demo-go').click();
 assert.match(doc.getElementById('v4-result').textContent,/depends on a condition/);
 d.window.close();});
test('home text path after a tap receipt starts a clean receipt',()=>{
 const d=dom();const doc=d.window.document;
 doc.querySelector('[data-go="q1"]').click();doc.querySelector('[data-v4what="refund"]').click();
 doc.querySelector('[data-v4when="tomorrow"]').click();doc.getElementById('v4-case-no').click();
 doc.querySelector('[data-screen="receipt"] [data-go="home"]').click();
 doc.getElementById('v4-sms-new').click();doc.getElementById('v4-sms').value=EN[0][0];
 doc.getElementById('v4-sms-go').click();
 const out=doc.getElementById('v4-result').textContent;
 assert.doesNotMatch(out,/promise changed/);
 const saved=JSON.parse(d.window.localStorage.getItem('cr-receipts'));
 const sms=saved[saved.length-1].receipt;
 assert.equal(sms.promises.length,1);assert.equal(sms.caseNumber,'CS-20418');
 d.window.close();});
test('footer new video and language, home calendar wording',()=>{
 const d=dom('https://x.example/?lang=ko');const doc=d.window.document;
 const video=[...doc.querySelectorAll('footer a')].find(a=>a.href.includes('youtu.be'));
 assert.equal(video.href,'https://youtu.be/PdoDAQG6U2U');
 assert.equal(video.textContent,'데모 영상');
 assert.match(doc.querySelector('footer').textContent,/이 기기 안에서만 동작/);assert.doesNotMatch(doc.querySelector('footer').textContent,/Lambda|DynamoDB|AI API/);
 assert.match(doc.querySelector('[data-screen="home"]').textContent,/캘린더 알림을 추가/);
 assert.doesNotMatch(indexHtml,/aMek_Z4GWnI|-jNbugLmcTg|We will remind you/);
 d.window.close();});
test('evidence text still compares against the tap receipt',()=>{
 const d=dom();const doc=d.window.document;
 doc.querySelector('[data-go="q1"]').click();doc.querySelector('[data-v4what="refund"]').click();
 doc.querySelector('[data-v4when="tomorrow"]').click();doc.getElementById('v4-case-no').click();
 doc.querySelector('[data-go="evidence"]').click();
 doc.getElementById('v4-sms-evidence').click();
 doc.getElementById('v4-sms').value='[민트페이] 환불 요청이 접수되었습니다. 처리예정일: 2027.01.04 접수번호: 20261215-00347';
 doc.getElementById('v4-sms-go').click();
 const out=doc.getElementById('v4-result').textContent;
 assert.match(out,/The promise changed/);
 assert.match(out,/The text says a different date than the call/);
 assert.doesNotMatch(out,/WRITTEN_DIFFERS|PROMISE_CHANGED/);
 d.window.close();});
test('language toggle re-renders the receipt card and footer',()=>{
 const d=dom('https://x.example/?lang=ko');const doc=d.window.document;
 doc.querySelector('[data-go="q1"]').click();doc.querySelector('[data-v4what="refund"]').click();
 doc.querySelector('[data-v4when="tomorrow"]').click();doc.getElementById('v4-case-no').click();
 assert.match(doc.getElementById('v4-result').textContent,/통화 영수증/);
 doc.querySelector('[data-lang="en"]').click();
 const out=doc.getElementById('v4-result').textContent;
 assert.match(out,/CALL RECEIPT/);assert.match(out,/No date asked for/);
 assert.doesNotMatch(out,/통화 영수증|원했던 날짜 없음/);
 assert.match(doc.querySelector('footer').textContent,/on this device/);
 d.window.close();});
test('Korean shared link opens on the receipt screen',async()=>{
 const receipt={callDate:'2026-12-15',caseNumber:null,requests:[],
  promises:[{what:'refund',due:'2026-12-22',dueFrom:null,conditional:false,status:'final',quote:'다음 주 화요일까지 환불 처리해드리겠습니다.'}],
  flags:['NO_CASE_NUMBER']};
 const d=new JSDOM(indexHtml,{url:'https://x.example/?lang=ko&r=oldsharelink123456',runScripts:'dangerously',
  beforeParse(window){pinClock(window);window.fetch=()=>Promise.resolve({ok:true,json:async()=>({receipt,expiresAt:1799882070})});}});
 await new Promise(r=>setTimeout(r,500));
 const doc=d.window.document;
 assert.equal(doc.querySelector('[data-screen="receipt"]').classList.contains('on'),true);
 assert.match(doc.getElementById('v4-result').textContent,/공유된 영수증입니다/);
 assert.match(doc.getElementById('v4-result').textContent,/통화 영수증/);
 d.window.close();});
