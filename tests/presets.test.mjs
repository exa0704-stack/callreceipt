import test from 'node:test';import assert from 'node:assert/strict';import {JSDOM} from 'jsdom';
import {indexHtml,addBusinessDays,parseDeadline,makeTapReceipt,reminderPromise,promiseToIcs,receiptUid,addFollowUpCall,resolveReceipt} from './engine.mjs';
// Pin the clock so relative dates never depend on the run date.
function pinClock(window,iso='2026-12-15'){const Real=window.Date;const fixed=Real.parse(iso+'T12:00:00Z');window.Date=class extends Real{constructor(...a){super(...(a.length?a:[fixed]));}static now(){return fixed;}};}
const dom=(url='https://x.example/?lang=en',setup)=>new JSDOM(indexHtml,{url,runScripts:'dangerously',beforeParse:w=>{pinClock(w);if(setup)setup(w);}});
test('presets counts and verified numbers only',()=>{
 const presets=[...indexHtml.matchAll(/\['([^']+)','(?:card|bank|fintech|shop|telecom)'(?:,'([^']+)')?\]/g)];
 assert.equal(presets.length,42);
 assert.equal(presets.filter(x=>x[2]).length,36);
 const nameOnly=presets.filter(x=>!x[2]).map(x=>x[1]).sort();
 assert.deepEqual(nameOnly,['AT&T','Amazon','Citi','Verizon','Xfinity','네이버페이'].sort());
 for(const n of ['1599-4905','1-800-935-9935','1-800-227-4825','1544-7000','1577-7011','1-800-432-1000','1-888-751-9000','1599-8000','080-011-6000','080-000-1618','080-019-7000'])assert.ok(indexHtml.includes(n),n);
 assert.ok(!indexHtml.includes('1577-8000'),'old Shinhan number gone');
});
test('preset chip toggles into receipt',()=>{const d=dom();const doc=d.window.document;
 doc.querySelector('[data-preset="Chase"]').click();
 assert.equal(doc.querySelector('[data-preset="Chase"]').getAttribute('aria-pressed'),'true');
 doc.querySelector('[data-go="q1"]').click();doc.querySelector('[data-v4what="refund"]').click();
 doc.querySelector('[data-v4when="tomorrow"]').click();doc.getElementById('v4-case-no').click();
 assert.match(doc.getElementById('v4-result').textContent,/Chase/);d.window.close();});
test('company does not carry to next receipt',()=>{const d=dom('https://x.example/?lang=en',w=>w.localStorage.setItem('cr-company','OldCo'));const doc=d.window.document;
 const make=()=>{doc.querySelector('[data-screen="receipt"] [data-go="home"]')?.click();doc.querySelector('[data-go="q1"]').click();doc.querySelector('[data-v4what="refund"]').click();doc.querySelector('[data-v4when="tomorrow"]').click();doc.getElementById('v4-case-no').click();};
 doc.querySelector('[data-preset="Chase"]').click();make();
 assert.match(doc.getElementById('v4-result').textContent,/Chase/);make();
 assert.doesNotMatch(doc.getElementById('v4-result').textContent,/Chase|OldCo/);d.window.close();});
test('call preset fills verified number and card hint',()=>{const d=dom();const doc=d.window.document;
 doc.querySelector('[data-go="call"]').click();const sel=doc.getElementById('v4-preset');
 sel.value='Capital One';sel.dispatchEvent(new d.window.Event('change'));
 assert.equal(doc.getElementById('v4-company').value,'Capital One');
 assert.equal(doc.getElementById('v4-phone').value,'1-800-227-4825');
 assert.equal(doc.getElementById('card-back-hint').hidden,false);d.window.close();});
test('recent company first and other country collapsed',()=>{const d=dom('https://x.example/?lang=ko',w=>w.localStorage.setItem('cr-recent-companies',JSON.stringify(['쿠팡'])));const doc=d.window.document;
 assert.equal(doc.querySelector('[data-preset]').dataset.preset,'쿠팡');
 assert.equal(doc.querySelector('[data-preset="Chase"]'),null);
 doc.getElementById('preset-other').click();assert.ok(doc.querySelector('[data-preset="Chase"]'));d.window.close();});
test('no-deadline reminder is plus 3 business days',()=>{
 const r=makeTapReceipt({what:'refund',due:null,callDate:'2026-12-15'});
 const p=reminderPromise(r,{callDate:'2026-12-15',locale:'en'});
 assert.equal(p.due,'2026-12-18');assert.equal(p.followUpReminder,true);});
test('stable UID and sequence on changed date',()=>{
 const a=makeTapReceipt({what:'refund',due:'2026-12-18',callDate:'2026-12-15',company:'Chase',caseNumber:'A1234'});
 const b=addFollowUpCall(a,{callDate:'2026-12-16',sentence:'We will process your refund by Dec 22.'});
 const p1=a.promises[0],p2=[...b.promises].reverse().find(x=>x.status==='final');
 assert.equal(receiptUid(a,p1),receiptUid(b,p2));
 assert.match(promiseToIcs(p2,{receipt:b,sequence:b.promises.filter(x=>x.status==='superseded').length}),/SEQUENCE:1/);
 assert.match(promiseToIcs(p1,{receipt:a}),new RegExp('UID:'+receiptUid(a,p1)));});
test('iOS download revoke is delayed',()=>assert.match(indexHtml,/setTimeout\(\(\)=>\{URL\.revokeObjectURL/));
test('US holidays for English business days',()=>{
 assert.equal(parseDeadline('within 3 business days','2027-01-14').due,'2027-01-20');
 assert.equal(addBusinessDays('2027-02-05',1,'en'),'2027-02-08');});
test('Korean holidays still for Korean business days',()=>{
 assert.equal(parseDeadline('3영업일 이내','2027-01-14').due,'2027-01-19');
 assert.equal(addBusinessDays('2027-02-05',1,'ko'),'2027-02-10');});
test('English Q1 labels match engine meanings',()=>{const d=dom();const q=d.window.document.querySelector('[data-screen="q1"]').textContent;
 assert.match(q,/Charge dispute/);assert.match(q,/Transfer error certificate/);assert.match(q,/Payment history/);assert.match(q,/Reason for a block/);
 assert.doesNotMatch(q,/Account or card issue|Card blocked/);d.window.close();});
test('receipts list shows all',()=>{const d=dom('https://x.example/?lang=en',w=>{
 const items=Array.from({length:9},(_,i)=>({key:'k'+i,callDate:'2026-12-15',receipt:{v:2,company:'Co'+i,status:'open',callDate:'2026-12-15',caseNumber:null,requests:[],promises:[{what:'refund',due:'2026-12-20',status:'final',quote:null,callDate:'2026-12-15',callIndex:1}],refusals:[],flags:[],calls:[{id:'c1',date:'2026-12-15',callDate:'2026-12-15',sources:['tap'],requests:[],promises:[],caseNumber:null,refusals:[]}]}}));
 w.localStorage.setItem('cr-receipts',JSON.stringify(items));});
 const doc=d.window.document;doc.querySelector('[data-go="list"]').click();
 assert.equal(doc.querySelectorAll('[data-open]').length,9);d.window.close();});
import {followUpScript,googleCalendarUrl} from './engine.mjs';
test('English Chase flow script is English with no Hangul',()=>{
 const r=makeTapReceipt({what:'refund',due:'2026-12-23',callDate:'2026-12-20',company:'Chase'});
 const script=followUpScript(r,{callDate:'2026-12-20',today:'2026-12-24',lang:'en'});
 assert.doesNotMatch(script,/[가-힣]/);
 assert.match(script,/2026-12-20/);assert.match(script,/2026-12-23/);
 assert.match(script,/exact completion date and a case number/);
 const d=dom();const doc=d.window.document;
 doc.querySelector('[data-preset="Chase"]').click();
 doc.querySelector('[data-go="q1"]').click();doc.querySelector('[data-v4what="refund"]').click();
 doc.querySelector('[data-v4when="3bd"]').click();doc.getElementById('v4-case-no').click();
 const ui=doc.getElementById('script-preview').textContent;
 assert.doesNotMatch(ui,/[가-힣]/);assert.match(ui,/Hello, I am calling/);d.window.close();});
test('hidden attribute wins over button display',()=>{
 assert.match(indexHtml,/\[hidden\]\{display:none!important\}/);
 const d=dom();const doc=d.window.document;
 doc.querySelector('[data-go="q1"]').click();doc.querySelector('[data-v4what="refund"]').click();
 doc.querySelector('[data-v4when="nodate"]').click();doc.getElementById('v4-case-no').click();
 const btn=doc.getElementById('v4-ai-find');
 assert.equal(btn.hidden,true);
 assert.equal(d.window.getComputedStyle(btn).display,'none');d.window.close();});
test('different receipts get different calendar UIDs',()=>{
 const a=makeTapReceipt({what:'refund',due:null,callDate:'2026-12-20'});
 const b=makeTapReceipt({what:'refund',due:'2026-12-23',callDate:'2026-12-20'});
 assert.ok(a.id&&b.id&&a.id!==b.id);
 assert.notEqual(receiptUid(a,a.promises[0]),receiptUid(b,b.promises[0]));});
test('warnings shown once and next step heading',()=>{
 const d=dom();const doc=d.window.document;
 doc.querySelector('[data-go="q1"]').click();doc.querySelector('[data-v4what="refund"]').click();
 doc.querySelector('[data-v4when="nodate"]').click();doc.getElementById('v4-case-no').click();
 const text=doc.querySelector('[data-screen="receipt"]').textContent;
 assert.equal(text.split('No date was promised').length-1,1);
 assert.equal(text.split('No case number yet').length-1,1);
 assert.match(text,/Next step/);assert.doesNotMatch(text,/Before you hang up/);d.window.close();});
test('calendar wording for dated and no-date reminders',()=>{
 const dated=makeTapReceipt({what:'refund',due:'2026-12-23',callDate:'2026-12-20',company:'Chase'});
 const ics=promiseToIcs(dated.promises[0],{receipt:dated,company:'Chase'});
 assert.match(ics,/SUMMARY:Chase: Check the refund promise/);
 const nodate=makeTapReceipt({what:'refund',due:null,callDate:'2026-12-20'});
 const p=reminderPromise(nodate,{callDate:'2026-12-20',locale:'en'});
 const ics2=promiseToIcs(p,{receipt:nodate});
 assert.doesNotMatch(ics2,/promised deadline.*has passed/i);
 assert.match(ics2,/No date was promised on the call/);
 const url=decodeURIComponent(googleCalendarUrl(p,{}).replaceAll('+',' '));
 assert.doesNotMatch(url,/has passed/);assert.match(url,/Ask for the date again/);});
test('card hint and name-only guidance on call screen',()=>{
 const d=dom();const doc=d.window.document;
 doc.querySelector('[data-go="call"]').click();
 const sel=doc.getElementById('v4-preset');
 for(const name of ['U.S. Bank','PNC','TD Bank','Venmo']){
  sel.value=name;sel.dispatchEvent(new d.window.Event('change'));
  assert.equal(doc.getElementById('card-back-hint').hidden,false,name);}
 sel.value='Citi';sel.dispatchEvent(new d.window.Event('change'));
 assert.match(doc.getElementById('preset-guidance').textContent,/number on your card or bill/);
 assert.equal(doc.getElementById('v4-phone').value,'');
 sel.value='Amazon';sel.dispatchEvent(new d.window.Event('change'));
 assert.match(doc.getElementById('preset-guidance').textContent,/calls you back from Contact us/);
 sel.value='AT&T';sel.dispatchEvent(new d.window.Event('change'));
 assert.match(doc.getElementById('preset-guidance').textContent,/Wireless: 800-331-0500/);
 assert.match(doc.getElementById('preset-guidance').textContent,/Internet: 800-288-2020/);
 sel.value='Verizon';sel.dispatchEvent(new d.window.Event('change'));
 assert.match(doc.getElementById('preset-guidance').textContent,/Mobile: 800-922-0204/);
 assert.match(doc.getElementById('preset-guidance').textContent,/Fios: 800-837-4966/);
 sel.value='Xfinity';sel.dispatchEvent(new d.window.Event('change'));
 assert.match(doc.getElementById('preset-guidance').textContent,/card or bill/);
 d.window.close();
 const ko=dom('https://x.example/?lang=ko');const kdoc=ko.window.document;
 kdoc.querySelector('[data-go="call"]').click();
 const ksel=kdoc.getElementById('v4-preset');
 ksel.value='BC카드';ksel.dispatchEvent(new ko.window.Event('change'));
 assert.equal(kdoc.getElementById('card-back-hint').hidden,false);
 ksel.value='네이버페이';ksel.dispatchEvent(new ko.window.Event('change'));
 assert.match(kdoc.getElementById('preset-guidance').textContent,/앱이나 명세서/);
 ko.window.close();});
test('google calendar note warns about duplicate events',()=>{
 const d=dom();assert.match(d.window.document.querySelector('[data-screen="more"]').textContent,/Remove the old event/);d.window.close();
 const ko=dom('https://x.example/?lang=ko');assert.match(ko.window.document.querySelector('[data-screen="more"]').textContent,/옛 일정은 지워/);ko.window.close();});
test('sequence counter: no-date receipt postponed to dated',()=>{
 const a=makeTapReceipt({what:'refund',due:null,callDate:'2026-12-20',company:'Chase'});
 const p0=reminderPromise(a,{callDate:'2026-12-20',locale:'en'});
 const ics0=promiseToIcs(p0,{receipt:a,company:'Chase'});
 assert.match(ics0,/SEQUENCE:0/);assert.match(ics0,/DTSTART:20261223T090000/);
 const b=addFollowUpCall(a,{callDate:'2026-12-20',sentence:'We will process your refund within 7 business days.'});
 assert.equal(b.changeCount,1);
 const p1=reminderPromise(b,{callDate:'2026-12-20',locale:'en'});
 const ics1=promiseToIcs(p1,{receipt:b,company:'Chase'});
 assert.equal(receiptUid(a,p0),receiptUid(b,p1));
 assert.match(ics1,/SEQUENCE:1/);assert.match(ics1,/DTSTART:20261231T090000/);});
test('sequence counter: dated then postponed without date asks again',()=>{
 const a=makeTapReceipt({what:'refund',due:'2026-12-23',callDate:'2026-12-20',company:'Chase'});
 const b=addFollowUpCall(a,{callDate:'2026-12-20',sentence:'We will process your refund within 7 business days.'});
 assert.equal(b.changeCount,1);
 const c=addFollowUpCall(b,{callDate:'2026-12-30',sentence:'We will process your refund as soon as possible.'});
 assert.equal(c.changeCount,2);
 assert.ok(c.flags.includes('NO_DEADLINE'));assert.ok(c.flags.includes('PROMISE_CHANGED'));
 const p=reminderPromise(c,{callDate:'2026-12-20',locale:'en'});
 assert.equal(p.followUpReminder,true);
 // 3 business days after the 2026-12-30 follow-up call, skipping Jan 1.
 assert.equal(p.due,'2027-01-05');
 const ics=promiseToIcs(p,{receipt:c,company:'Chase'});
 assert.match(ics,/SEQUENCE:2/);assert.match(ics,/DTSTART:20270105T090000/);
 assert.doesNotMatch(ics,/DTSTART:20261231/);});
test('google warning shown once after adding in more screen',()=>{
 const d=dom();const doc=d.window.document;
 doc.querySelector('[data-go="q1"]').click();doc.querySelector('[data-v4what="refund"]').click();
 doc.querySelector('[data-v4when="tomorrow"]').click();doc.getElementById('v4-case-no').click();
 doc.querySelector('[data-screen="receipt"] [data-go="more"]').click();
 doc.getElementById('v4-google').click();
 const text=doc.querySelector('[data-screen="more"]').textContent;
 assert.equal(text.split('Remove the old event').length-1,1);d.window.close();});
test('english script opening line is natural',()=>{
 const r=makeTapReceipt({what:'refund',due:null,callDate:'2026-12-20',company:'Chase'});
 const script=followUpScript(r,{callDate:'2026-12-20',today:'2026-12-24',lang:'en'});
 assert.match(script,/^Hello, I am calling again about the case from 2026-12-20\./);
 assert.doesNotMatch(script,/calling about my call/);
 assert.doesNotMatch(script,/[가-힣]/);});
test('Bank of America deposit versus credit card guidance',()=>{
 const d=dom();const doc=d.window.document;
 doc.querySelector('[data-go="call"]').click();const sel=doc.getElementById('v4-preset');
 sel.value='Bank of America';sel.dispatchEvent(new d.window.Event('change'));
 assert.equal(doc.getElementById('v4-phone').value,'1-800-432-1000');
 assert.match(doc.getElementById('preset-guidance').textContent,/deposit accounts/);
 assert.match(doc.getElementById('preset-guidance').textContent,/800-421-2110/);
 d.window.close();
 const ko=dom('https://x.example/?lang=ko');const kdoc=ko.window.document;
 kdoc.querySelector('[data-go="call"]').click();const ksel=kdoc.getElementById('v4-preset');
 ksel.value='Bank of America';ksel.dispatchEvent(new ko.window.Event('change'));
 assert.match(kdoc.getElementById('preset-guidance').textContent,/예금 계좌용/);
 assert.match(kdoc.getElementById('preset-guidance').textContent,/800-421-2110/);
 ko.window.close();});
test('holiday separation: MLK Day skipped in English only',()=>{
 // 2027-01-15 is Friday; +1 business day: en skips MLK Mon 2027-01-18, ko does not.
 assert.equal(addBusinessDays('2027-01-15',1,'en'),'2027-01-19');
 assert.equal(addBusinessDays('2027-01-15',1,'ko'),'2027-01-18');});
test('tap postponement increments stored change counter',()=>{
 const d=dom();const doc=d.window.document;
 doc.querySelector('[data-go="q1"]').click();doc.querySelector('[data-v4what="refund"]').click();
 doc.querySelector('[data-v4when="nodate"]').click();doc.getElementById('v4-case-no').click();
 const saved=()=>JSON.parse(d.window.localStorage.getItem('cr-receipts')).at(-1).receipt;
 assert.equal(saved().changeCount,0);
 doc.querySelector('[data-screen="receipt"] [data-go="more"]').click();
 doc.getElementById('v4-postponed').click();
 doc.querySelector('[data-v4when="7bd"]').click();
 assert.equal(saved().changeCount,1);
 doc.querySelector('[data-screen="receipt"] [data-go="more"]').click();
 doc.getElementById('v4-postponed').click();
 doc.querySelector('[data-v4when="nodate"]').click();
 assert.equal(saved().changeCount,2);
 assert.ok(saved().flags.includes('NO_DEADLINE'));
 d.window.close();});

test('resolved dated postponed receipt ICS cancels same event',()=>{
 const a=makeTapReceipt({what:'refund',due:'2026-12-23',callDate:'2026-12-20',company:'Chase'});
 const b=addFollowUpCall(a,{callDate:'2026-12-20',sentence:'We will process your refund within 7 business days.'});
 const before=promiseToIcs(reminderPromise(b,{callDate:'2026-12-20',locale:'en'}),{receipt:b,company:'Chase'});
 assert.match(before,/SEQUENCE:1/);assert.doesNotMatch(before,/METHOD:CANCEL|STATUS:CANCELLED/);
 const done=resolveReceipt(b);assert.equal(done.changeCount,2);
 const ics=promiseToIcs(reminderPromise(done,{callDate:'2026-12-20',locale:'en'}),{receipt:done,company:'Chase'});
 assert.match(ics,/METHOD:CANCEL\r\nBEGIN:VEVENT/);
 assert.match(ics,/STATUS:CANCELLED/);assert.match(ics,/SEQUENCE:2/);
 assert.match(ics,/DTSTART:20261231T090000/);assert.doesNotMatch(ics,/BEGIN:VALARM/);
 assert.match(ics,/SUMMARY:Cancelled: Chase: Check the refund promise/);
 assert.equal(ics.match(/UID:[^\r]+/)[0],before.match(/UID:[^\r]+/)[0]);});
test('resolved no-date postponed receipt ICS cancels ask-again event',()=>{
 const a=makeTapReceipt({what:'refund',due:'2026-12-23',callDate:'2026-12-20',company:'Chase'});
 const b=addFollowUpCall(a,{callDate:'2026-12-20',sentence:'We will process your refund within 7 business days.'});
 const c=addFollowUpCall(b,{callDate:'2026-12-30',sentence:'We will process your refund as soon as possible.'});
 const before=promiseToIcs(reminderPromise(c,{callDate:'2026-12-20',locale:'en'}),{receipt:c,company:'Chase'});
 const done=resolveReceipt(c);assert.equal(done.changeCount,3);
 const ics=promiseToIcs(reminderPromise(done,{callDate:'2026-12-20',locale:'en'}),{receipt:done,company:'Chase'});
 assert.match(ics,/METHOD:CANCEL/);assert.match(ics,/STATUS:CANCELLED/);
 assert.match(ics,/SEQUENCE:3/);assert.match(ics,/DTSTART:20270105T090000/);
 assert.match(ics,/SUMMARY:Cancelled: Chase: Ask for the date again/);
 assert.doesNotMatch(ics,/BEGIN:VALARM/);
 assert.equal(ics.match(/UID:[^\r]+/)[0],before.match(/UID:[^\r]+/)[0]);});
test('resolved UI hides google, shows note, downloads cancelled ics',async()=>{
 const d=dom('https://x.example/?lang=en',w=>{w.URL.createObjectURL=blob=>{w.__icsBlob=blob;return 'blob:test';};w.URL.revokeObjectURL=()=>{};});
 const doc=d.window.document;
 doc.querySelector('[data-go="q1"]').click();doc.querySelector('[data-v4what="refund"]').click();
 doc.querySelector('[data-v4when="3bd"]').click();doc.getElementById('v4-case-no').click();
 doc.querySelector('[data-screen="receipt"] [data-go="more"]').click();
 doc.getElementById('v4-postponed').click();doc.querySelector('[data-v4when="7bd"]').click();
 doc.querySelector('[data-screen="receipt"] [data-go="more"]').click();
 doc.getElementById('v4-done').click();
 doc.querySelector('[data-screen="receipt"] [data-go="more"]').click();
 assert.equal(doc.getElementById('v4-google').hidden,true);
 assert.equal(doc.getElementById('v4-google').disabled,true);
 assert.equal(doc.getElementById('google-note').hidden,true);
 assert.equal(doc.getElementById('resolved-calendar-note').hidden,false);
 assert.match(doc.getElementById('resolved-calendar-note').textContent,/standards-compliant cancellation/);
 assert.match(doc.getElementById('resolved-calendar-note').textContent,/Delete any Google Calendar event yourself/);
 doc.getElementById('v4-ics').click();
 const ics=await new Promise((res,rej)=>{const fr=new d.window.FileReader();fr.onload=()=>res(fr.result);fr.onerror=rej;fr.readAsText(d.window.__icsBlob);});
 assert.match(ics,/METHOD:CANCEL/);assert.match(ics,/STATUS:CANCELLED/);assert.match(ics,/SEQUENCE:2/);
 assert.match(ics,/SUMMARY:Cancelled: Check the refund promise/);
 assert.match(ics.replace(/\r\n /g,''),/DESCRIPTION:This is resolved\. If the old event is still there\\, delete it yourself\./);
 assert.doesNotMatch(ics,/unconfirmed|standards-compliant cancellation \(METHOD/);
 assert.match(doc.getElementById('v4-more-out').textContent,/cancellation file is ready/);
 d.window.close();
 const ko=dom('https://x.example/?lang=ko',w=>{w.URL.createObjectURL=blob=>{w.__icsBlob=blob;return 'blob:test';};w.URL.revokeObjectURL=()=>{};});const kdoc=ko.window.document;
 kdoc.querySelector('[data-go="q1"]').click();kdoc.querySelector('[data-v4what="refund"]').click();
 kdoc.querySelector('[data-v4when="3bd"]').click();kdoc.getElementById('v4-case-no').click();
 kdoc.querySelector('[data-screen="receipt"] [data-go="more"]').click();
 kdoc.getElementById('v4-done').click();
 kdoc.querySelector('[data-screen="receipt"] [data-go="more"]').click();
 assert.equal(kdoc.getElementById('resolved-calendar-note').hidden,false);
 assert.match(kdoc.getElementById('resolved-calendar-note').textContent,/표준 취소 파일을 만들어요/);
 assert.match(kdoc.getElementById('resolved-calendar-note').textContent,/Google 캘린더 일정도 직접 지워/);
 kdoc.getElementById('v4-ics').click();
 const kics=await new Promise((res,rej)=>{const fr=new ko.window.FileReader();fr.onload=()=>res(fr.result);fr.onerror=rej;fr.readAsText(ko.window.__icsBlob);});
 assert.match(kics,/SUMMARY:취소됨: 환불 약속 확인/);
 assert.match(kics.replace(/\r\n /g,''),/DESCRIPTION:처리 완료됐어요\. 이전 일정이 남아 있으면 직접 지워 주세요\./);
 assert.doesNotMatch(kics,/확인하지 못했으니|표준 취소 파일을 만들어요/);
 assert.doesNotMatch(kics,/SUMMARY:날짜를 다시 물어보기/);
 ko.window.close();});
test('Chase personal banking versus credit card guidance',()=>{
 const d=dom();const doc=d.window.document;
 doc.querySelector('[data-go="call"]').click();const sel=doc.getElementById('v4-preset');
 sel.value='Chase';sel.dispatchEvent(new d.window.Event('change'));
 assert.equal(doc.getElementById('v4-phone').value,'1-800-935-9935');
 assert.match(doc.getElementById('preset-guidance').textContent,/personal banking/);
 assert.match(doc.getElementById('preset-guidance').textContent,/1-800-432-3117/);
 d.window.close();
 const ko=dom('https://x.example/?lang=ko');const kdoc=ko.window.document;
 kdoc.querySelector('[data-go="call"]').click();const ksel=kdoc.getElementById('v4-preset');
 ksel.value='Chase';ksel.dispatchEvent(new ko.window.Event('change'));
 assert.match(kdoc.getElementById('preset-guidance').textContent,/개인 뱅킹용/);
 assert.match(kdoc.getElementById('preset-guidance').textContent,/1-800-432-3117/);
 ko.window.close();});
test('option keys mean the same in Korean and English',()=>{
 const en=dom();const eq=en.window.document.querySelector('[data-screen="q1"]').textContent;
 assert.match(eq,/Charge dispute/);assert.match(eq,/Transfer error certificate/);assert.match(eq,/Payment history/);assert.match(eq,/Reason for a block/);en.window.close();
 const ko=dom('https://x.example/?lang=ko');const kq=ko.window.document.querySelector('[data-screen="q1"]').textContent;
 assert.match(kq,/결제 이의제기/);assert.match(kq,/송금 오류 확인증/);assert.match(kq,/결제·이용 내역/);assert.match(kq,/차단 사유/);ko.window.close();
 const r=makeTapReceipt({what:'transfer_proof',due:null,callDate:'2026-12-20',company:'Chase'});
 const script=followUpScript(r,{callDate:'2026-12-20',today:'2026-12-24',lang:'ko'});
 assert.match(script,/송금 오류 확인증/);assert.doesNotMatch(script,/결제 이의제기/);});
test('business days follow preset company country, not screen language',()=>{
 const kr=makeTapReceipt({what:'refund',due:null,callDate:'2027-02-05',company:'신한카드',companyCountry:'kr'});
 assert.equal(kr.companyCountry,'kr');
 assert.equal(reminderPromise(kr,{callDate:'2027-02-05',locale:kr.companyCountry}).due,'2027-02-12');
 assert.equal(addBusinessDays('2027-02-05',3,'us'),'2027-02-10');
 const mockDate=iso=>w=>{const Real=w.Date;w.Date=class extends Real{constructor(...a){super(...(a.length?a:[iso+'T12:00:00Z']));}static now(){return Real.parse(iso+'T12:00:00Z');}};};
 const en=dom('https://x.example/?lang=en',mockDate('2027-02-05'));const edoc=en.window.document;
 edoc.getElementById('preset-other').click();
 edoc.querySelector('[data-preset="신한카드"]').click();
 edoc.querySelector('[data-go="q1"]').click();edoc.querySelector('[data-v4what="refund"]').click();
 edoc.querySelector('[data-v4when="3bd"]').click();edoc.getElementById('v4-case-no').click();
 const esaved=JSON.parse(en.window.localStorage.getItem('cr-receipts')).at(-1).receipt;
 assert.equal(esaved.companyCountry,'kr');assert.equal(esaved.promises[0].due,'2027-02-12');en.window.close();
 const ko=dom('https://x.example/?lang=ko',mockDate('2027-01-15'));const kdoc=ko.window.document;
 kdoc.getElementById('preset-other').click();
 kdoc.querySelector('[data-preset="Chase"]').click();
 kdoc.querySelector('[data-go="q1"]').click();kdoc.querySelector('[data-v4what="refund"]').click();
 kdoc.querySelector('[data-v4when="3bd"]').click();kdoc.getElementById('v4-case-no').click();
 const ksaved=JSON.parse(ko.window.localStorage.getItem('cr-receipts')).at(-1).receipt;
 assert.equal(ksaved.companyCountry,'us');assert.equal(ksaved.promises[0].due,'2027-01-21');ko.window.close();});
test('no-date ask-again VALARM does not say the promised date passed',async()=>{
 const r=makeTapReceipt({what:'refund',due:null,callDate:'2026-12-20',company:'Chase'});
 const ics=promiseToIcs(reminderPromise(r,{callDate:'2026-12-20',locale:'en'}),{receipt:r,company:'Chase'});
 const alarm=ics.split('BEGIN:VALARM')[1];
 assert.match(alarm,/No date was promised/);assert.doesNotMatch(alarm,/promised deadline|promised date has passed/);
 const ko=dom('https://x.example/?lang=ko',w=>{w.URL.createObjectURL=blob=>{w.__icsBlob=blob;return 'blob:test';};w.URL.revokeObjectURL=()=>{};});
 const kdoc=ko.window.document;
 kdoc.querySelector('[data-go="q1"]').click();kdoc.querySelector('[data-v4what="refund"]').click();
 kdoc.querySelector('[data-v4when="nodate"]').click();kdoc.getElementById('v4-case-no').click();
 kdoc.querySelector('[data-screen="receipt"] [data-go="more"]').click();
 kdoc.getElementById('v4-ics').click();
 const kIcs=await new Promise((res,rej)=>{const fr=new ko.window.FileReader();fr.onload=()=>res(fr.result);fr.onerror=rej;fr.readAsText(ko.window.__icsBlob);});
 const kAlarm=kIcs.split('BEGIN:VALARM')[1];
 assert.match(kAlarm,/날짜 약속이 없었어요/);assert.doesNotMatch(kAlarm,/약속한 날짜가 지났어요/);ko.window.close();});
test('2028 holidays: US federal observed shifts and Korean provisional dates',()=>{
 assert.equal(addBusinessDays('2027-12-30',1,'us'),'2028-01-03');
 assert.equal(addBusinessDays('2028-01-14',1,'us'),'2028-01-18');
 assert.equal(addBusinessDays('2028-11-09',1,'us'),'2028-11-13');
 assert.equal(addBusinessDays('2028-01-25',1,'kr'),'2028-01-31');
 assert.equal(addBusinessDays('2028-10-04',1,'kr'),'2028-10-06');
 assert.equal(addBusinessDays('2028-05-04',1,'kr'),'2028-05-08');});

test('Coupang guidance shown both languages on call screen',()=>{
 for(const [lang,need] of [['ko',/판매자 앱 등록 정보.*소비자 고객센터 페이지에서는 확인하지 못했으니, 앱에서 번호를 한 번 더 확인/],['en',/official seller app listing.*not confirmed on the consumer support page.*check the number in the app/]]){
  const d=dom(`https://x.example/?lang=${lang}`);const doc=d.window.document;
  doc.querySelector('[data-go="call"]').click();const sel=doc.getElementById('v4-preset');
  sel.value='쿠팡';sel.dispatchEvent(new d.window.Event('change'));
  assert.equal(doc.getElementById('v4-phone').value,'1577-7011',lang);
  const g=doc.getElementById('preset-guidance');
  assert.equal(g.hidden,false,lang);assert.match(g.textContent,need,lang);
  d.window.close();
 }});
test('callback label unified across Q1 receipt script calendar',()=>{
 const r=makeTapReceipt({what:'callback',due:'2026-12-23',callDate:'2026-12-20',company:'Chase'});
 assert.match(promiseToIcs(r.promises[0],{receipt:r}),/SUMMARY:Check the call back promise/);
 assert.match(followUpScript(r,{callDate:'2026-12-20',today:'2026-12-24',lang:'en'}),/call back/);
 assert.match(followUpScript(r,{callDate:'2026-12-20',today:'2026-12-24',lang:'ko'}),/회신 전화/);
 for(const [lang,label,old] of [['ko','회신 전화',/다시 전화해 주기/],['en','Call back',/Call me back/]]){
  const d=dom(`https://x.example/?lang=${lang}`);const doc=d.window.document;
  const q1=doc.querySelector('[data-screen="q1"]').textContent;
  assert.ok(q1.includes(label),lang+' Q1');assert.doesNotMatch(q1,old,lang+' Q1 old');
  doc.querySelector('[data-go="q1"]').click();doc.querySelector('[data-v4what="callback"]').click();
  doc.querySelector('[data-v4when="tomorrow"]').click();doc.getElementById('v4-case-no').click();
  assert.ok(doc.getElementById('v4-result').textContent.includes(label),lang+' receipt');
  if(lang==='en')assert.ok(doc.getElementById('script-preview').textContent.toLowerCase().includes(label.toLowerCase()),lang+' script'); // ko script names the topic only when overdue, covered above
  d.window.close();
 }});

test('home chip fills phone and guidance like preset list (Shinhan Card, Coupang)',()=>{
 const d=dom('https://x.example/?lang=ko');const doc=d.window.document;
 doc.getElementById('preset-more').click();
 doc.querySelector('[data-preset="신한카드"]').click();
 doc.querySelector('[data-go="call"]').click();
 assert.equal(doc.getElementById('v4-company').value,'신한카드');
 assert.equal(doc.getElementById('v4-phone').value,'1544-7000');
 assert.equal(doc.getElementById('card-back-hint').hidden,false);
 doc.querySelector('[data-screen="call"] [data-go="home"]').click();
 doc.querySelector('[data-preset="쿠팡"]').click();
 doc.querySelector('[data-go="call"]').click();
 assert.equal(doc.getElementById('v4-company').value,'쿠팡');
 assert.equal(doc.getElementById('v4-phone').value,'1577-7011');
 const g=doc.getElementById('preset-guidance');
 assert.equal(g.hidden,false);assert.match(g.textContent,/판매자 앱/);
 // toggling the chip off clears company and phone
 doc.querySelector('[data-screen="call"] [data-go="home"]').click();
 doc.querySelector('[data-preset="쿠팡"]').click();
 doc.querySelector('[data-go="call"]').click();
 assert.equal(doc.getElementById('v4-company').value,'');
 assert.equal(doc.getElementById('v4-phone').value,'');
 d.window.close();});
test('English screen other-country chips show English name with Korean original',()=>{
 const d=dom('https://x.example/?lang=en');const doc=d.window.document;
 doc.getElementById('preset-other').click();
 assert.match(doc.querySelector('[data-preset="쿠팡"]').textContent,/Coupang \(쿠팡\)/);
 assert.match(doc.querySelector('[data-preset="신한카드"]').textContent,/Shinhan Card \(신한카드\)/);
 const opts=[...doc.getElementById('v4-preset').options].map(o=>o.textContent);
 assert.ok(opts.some(x=>x.includes('Coupang (쿠팡)')),opts.join('|'));
 d.window.close();
 const ko=dom('https://x.example/?lang=ko');const kdoc=ko.window.document;
 kdoc.getElementById('preset-more').click();
 assert.equal(kdoc.querySelector('[data-preset="쿠팡"]').textContent,'쿠팡');
 ko.window.close();});

test('Korean telecom presets fill number and guidance both languages',()=>{
 for(const [lang,name,phone,need] of [
  ['ko','SKT','080-011-6000',/SKT 휴대폰에서는 114.*인터넷은 080-816-2000/],
  ['ko','KT','080-000-1618',/KT 휴대폰에서는 114.*100 또는 080-000-9999/],
  ['ko','LG U+','080-019-7000',/LG U\+ 휴대폰에서는 114.*집전화·인터넷은 101/],
  ['en','SKT','080-011-6000',/dial 114 from an SKT phone.*Internet: 080-816-2000/],
  ['en','KT','080-000-1618',/dial 114 from a KT phone.*100 or 080-000-9999/],
  ['en','LG U+','080-019-7000',/dial 114 from an LG U\+ phone.*Home phone and internet: 101/]]){
  const d=dom(`https://x.example/?lang=${lang}`);const doc=d.window.document;
  doc.querySelector('[data-go="call"]').click();const sel=doc.getElementById('v4-preset');
  sel.value=name;sel.dispatchEvent(new d.window.Event('change'));
  assert.equal(doc.getElementById('v4-phone').value,phone,lang+name);
  const g=doc.getElementById('preset-guidance');
  assert.equal(g.hidden,false,lang+name);assert.match(g.textContent,need,lang+name);
  d.window.close();
 }
 const d=dom('https://x.example/?lang=en');const doc=d.window.document;
 doc.getElementById('preset-other').click();
 assert.match(doc.querySelector('[data-preset="SKT"]').textContent,/SK Telecom \(SKT\)/);
 assert.match(doc.querySelector('[data-preset="LG U+"]').textContent,/LG Uplus \(LG U\+\)/);
 d.window.close();});
test('preset matrix 42 x 2 languages x chip/list paths agree',()=>{
 const presets=[...indexHtml.matchAll(/\['([^']+)','(?:card|bank|fintech|shop|telecom)'(?:,'([^']+)')?\]/g)].map(x=>({name:x[1],phone:x[2]||''}));
 assert.equal(presets.length,42);
 for(const lang of ['ko','en']){
  const capture=doc=>({phone:doc.getElementById('v4-phone').value,
   guidanceHidden:doc.getElementById('preset-guidance').hidden,
   guidance:doc.getElementById('preset-guidance').textContent,
   cardHidden:doc.getElementById('card-back-hint').hidden});
  const chipDom=dom(`https://x.example/?lang=${lang}`);const cdoc=chipDom.window.document;
  cdoc.getElementById('preset-more')?.click();cdoc.getElementById('preset-other')?.click();
  const listDom=dom(`https://x.example/?lang=${lang}`);const ldoc=listDom.window.document;
  ldoc.querySelector('[data-go="call"]').click();
  for(const p of presets){
   const chip=[...cdoc.querySelectorAll('[data-preset]')].find(b=>b.dataset.preset===p.name);
   assert.ok(chip,`${lang} chip ${p.name}`);chip.click();
   cdoc.querySelector('[data-go="call"]').click();
   const viaChip=capture(cdoc);
   const sel=ldoc.getElementById('v4-preset');sel.value=p.name;sel.dispatchEvent(new listDom.window.Event('change'));
   const viaList=capture(ldoc);
   assert.deepEqual(viaChip,viaList,`${lang} ${p.name}`);
   assert.equal(viaChip.phone,p.phone,`${lang} ${p.name} phone`);
   cdoc.querySelector('[data-screen="call"] [data-go="home"]').click();
  }
  chipDom.window.close();listDom.window.close();
 }
});
test('SKT guidance does not claim free, complaint draft language note both ways',()=>{
 assert.doesNotMatch(indexHtml,/guide_skt":"[^"]*(무료|free)/i);
 const en=dom('https://x.example/?lang=en');const edoc=en.window.document;
 edoc.getElementById('preset-other').click();
 [...edoc.querySelectorAll('[data-preset]')].find(b=>b.dataset.preset==='쿠팡').click();
 edoc.querySelector('[data-go="call"]').click();
 assert.equal(edoc.getElementById('preset-guidance').hidden,false);
 assert.match(edoc.getElementById('preset-guidance').textContent,/seller app listing/);
 edoc.querySelector('[data-screen="call"] [data-go="home"]').click();
 edoc.querySelector('[data-go="q1"]').click();edoc.querySelector('[data-v4what="refund"]').click();
 edoc.querySelector('[data-v4when="nodate"]').click();edoc.getElementById('v4-case-no').click();
 edoc.querySelector('[data-go="more"]').click();edoc.getElementById('v4-complaint').click();
 assert.equal(edoc.getElementById('complaint-lang-note').hidden,false);
 assert.match(edoc.getElementById('complaint-lang-note').textContent,/draft is in Korean/);
 en.window.close();
 const ko=dom('https://x.example/?lang=ko');const kdoc=ko.window.document;
 kdoc.getElementById('preset-other').click();
 [...kdoc.querySelectorAll('[data-preset]')].find(b=>b.dataset.preset==='Chase').click();
 kdoc.querySelector('[data-go="q1"]').click();kdoc.querySelector('[data-v4what="refund"]').click();
 kdoc.querySelector('[data-v4when="nodate"]').click();kdoc.getElementById('v4-case-no').click();
 kdoc.querySelector('[data-go="more"]').click();kdoc.getElementById('v4-complaint').click();
 assert.equal(kdoc.getElementById('complaint-lang-note').hidden,false);
 assert.match(kdoc.getElementById('complaint-lang-note').textContent,/미국 기관 제출용이라 영어/);
 ko.window.close();
});
test('ICS lines fold at 75 octets UTF-8 safe and unfold losslessly',()=>{
 const quote='다음 주 화요일까지 환불 처리해드리겠습니다. 접수번호와 처리 예정일을 문자나 이메일로도 보내 주시겠다고 약속하셨습니다.';
 const r=makeTapReceipt({what:'refund',due:'2026-12-22',callDate:'2026-12-15',company:'아주긴회사이름민트페이코리아',caseNumber:'CS-20418'});
 const p={...r.promises[0],quote};
 const ics=promiseToIcs(p,{receipt:r,company:r.company,caseNumber:'CS-20418'});
 const enc=new TextEncoder();
 for(const line of ics.split('\r\n'))assert.ok(enc.encode(line).length<=75,line);
 assert.ok(ics.includes('\r\n '),'long Korean lines are folded');
 const unfolded=ics.replace(/\r\n /g,'');
 assert.match(unfolded,/SUMMARY:/);
 assert.ok(unfolded.includes(quote.replace(/,/g,'\\,')),'unfolding restores the quote');
 assert.doesNotMatch(ics,/\uFFFD/);});
