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
function dom(url='https://x.example/?lang=en'){return new JSDOM(indexHtml,{url,runScripts:'dangerously'});}
test('i18n keys match',()=>{const d=dom();const src=indexHtml;const ko=src.match(/ko:\{([\s\S]*?)\},\nen:/)[1];const en=src.match(/en:\{([\s\S]*?)\}\};/)[1];
 const keys=s=>[...s.matchAll(/(\w+):/g)].map(m=>m[1]).sort();assert.deepEqual(keys(ko),keys(en));d.window.close();});
test('lang param ko',()=>{const d=dom('https://x.example/?lang=ko');assert.equal(d.window.document.documentElement.lang,'ko');assert.match(d.window.document.body.textContent,/방금 고객센터/);d.window.close();});
test('lang toggle en to ko',()=>{const d=dom();d.window.document.querySelector('[data-lang="ko"]').click();assert.match(d.window.document.querySelector('[data-screen="home"]').textContent,/방금 통화했어요/);d.window.close();});
test('home controls <=8 and no receipt actions visible',()=>{const d=dom();const home=d.window.document.querySelector('[data-screen="home"]');
 assert.ok(home.querySelectorAll('button,input,select,textarea,a').length<=8);
 assert.equal(d.window.document.querySelector('[data-screen="receipt"]').classList.contains('on'),false);d.window.close();});
test('each screen controls <=8',()=>{const d=dom();for(const s of d.window.document.querySelectorAll('.v4-screen'))assert.ok(s.querySelectorAll('button,input,select,textarea,a').length<=8,s.dataset.screen);d.window.close();});
test('four taps to receipt',()=>{const d=dom();const doc=d.window.document;doc.querySelector('[data-go="q1"]').click();doc.querySelector('[data-v4what="refund"]').click();
 doc.querySelector('[data-v4when="tomorrow"]').click();doc.getElementById('v4-case-no').click();
 assert.equal(doc.querySelector('[data-screen="receipt"]').classList.contains('on'),true);assert.match(doc.getElementById('v4-status').textContent,/Refund/);d.window.close();});
test('hash back screen',async()=>{const d=dom();const doc=d.window.document;doc.querySelector('[data-go="q1"]').click();assert.equal(d.window.location.hash,'#q1');
 d.window.history.back();await new Promise(r=>setTimeout(r,600));assert.equal(doc.querySelector('[data-screen="home"]').classList.contains('on'),true);d.window.close();});
test('360 overflow guard css',()=>{assert.match(indexHtml,/overflow-x:hidden/);assert.match(indexHtml,/#v4\{max-width:480px/);assert.match(indexHtml,/box-sizing:border-box/);});
test('buttons min 44 css',()=>assert.match(indexHtml,/button\{[^}]*min-height:44px/));
test('english sms through shell',()=>{const d=dom();const doc=d.window.document;doc.querySelector('[data-go="sms"]').click();doc.getElementById('v4-sms').value=EN[0][0];doc.getElementById('v4-sms-go').click();
 assert.match(doc.getElementById('v4-result').textContent,/CS-20418/);d.window.close();});
test('demo synthetic label',()=>{const d=dom();assert.match(d.window.document.querySelector('[data-screen="demo"]').textContent,/synthetic/i);d.window.close();});
