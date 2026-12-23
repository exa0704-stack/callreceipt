import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { webcrypto } from 'node:crypto';
import { extractCaseNumber, parseSms, sharePayload, fmtSealTime, complaintDraft, indexHtml } from './engine.mjs';

test('A1 case number word boundary', () => {
  assert.equal(extractCaseNumber('We will refund. Your case number is 48213.'), '48213');
  assert.equal(extractCaseNumber('We will refund within 5 business days if the merchant confirms. Ref 48213'), '48213');
  // Mutation guard: without \b, "confirms" matches "confirmation"-like prefix path in old regex via ref inside? Source must keep boundary.
  assert.match(indexHtml, /\\b\(\?:case\|ticket\|reference\|ref\|confirmation\)\\b/);
});
test('A2 sms conditional en/ko positive and negative', () => {
  const en1 = parseSms('Chase: We will refund within 5 business days if the merchant confirms. Ref 48213', {receivedDate:'2026-12-23'});
  assert.ok(en1.flags.includes('CONDITIONAL'));
  const en2 = parseSms('We will refund once the item arrives within 5 business days.', {receivedDate:'2026-12-23'});
  assert.ok(en2.flags.includes('CONDITIONAL'));
  const enNeg = parseSms('We will refund within 5 business days. Ref 48213', {receivedDate:'2026-12-23'});
  assert.ok(!enNeg.flags.includes('CONDITIONAL'));
  const ko1 = parseSms('[신한카드] 확인 시 3영업일 이내 환불 예정입니다. 접수번호 48213', {receivedDate:'2026-12-23'});
  assert.ok(ko1.flags.includes('CONDITIONAL'));
  const ko2 = parseSms('서류가 제출되면 3영업일 이내 환불 예정입니다.', {receivedDate:'2026-12-23'});
  assert.ok(ko2.flags.includes('CONDITIONAL'));
  const koNeg = parseSms('3영업일 이내 환불 예정입니다. 접수번호 48213', {receivedDate:'2026-12-23'});
  assert.ok(!koNeg.flags.includes('CONDITIONAL'));
});
test('A3 sms company prefix only preset', () => {
  assert.equal(parseSms('Chase: We will refund within 5 business days if the merchant confirms. Your case number is 48213.', {receivedDate:'2026-12-23'}).company, 'Chase');
  assert.equal(parseSms('Hello: We will refund within 5 business days.', {receivedDate:'2026-12-23'}).company, null);
});
test('A4 never leave wording absent', () => {
  for (const f of ['../index.html','../README.md','../article.md']) {
    const s = readFileSync(new URL(f, import.meta.url), 'utf8');
    assert.ok(!/never leave|words never/i.test(s), f);
  }
  assert.match(indexHtml, /Sealing sends only a hash and the time/);
});
test('A5 share payload whitelist', () => {
  const body = sharePayload({id:'x',changeCount:9,sealNonce:'secret',seals:[{sealId:'s'}],company:'Chase',caseNumber:'1',flags:[],requests:[],promises:[{what:'refund',due:'2026-12-30',quote:'q',sealNonce:'no'}],refusals:[],calls:[]}, '2026-12-23');
  const text = JSON.stringify(body);
  assert.ok(!text.includes('sealNonce') && !text.includes('seals') && !text.includes('changeCount') && !text.includes('"id"'));
});
test('A6 seal time local plus UTC', () => {
  assert.equal(fmtSealTime('2026-12-23T06:26:00.000Z','en','Asia/Seoul'), 'Dec 23, 3:26 PM (UTC 06:26)');
});
test('A7 complaint seal chain both languages', () => {
  const r={company:'Chase',companyCountry:'us',caseNumber:'48213',promises:[{what:'refund',due:'2026-12-20',status:'final',callDate:'2026-12-15'}],calls:[{callDate:'2026-12-15'}],flags:[],refusals:[],
    seals:[{sealId:'seal_aaaaaaaaaaaa1111',hash:'aaaaaaaaaaaa1111',prev:null,sealedAt:'2026-12-15T03:00:00.000Z'},{sealId:'seal_bbbbbbbbbbbb2222',hash:'bbbbbbbbbbbb2222',prev:'seal_aaaaaaaaaaaa1111',sealedAt:'2026-12-16T03:00:00.000Z'}]};
  const en=complaintDraft(r,{callDate:'2026-12-15',today:'2026-12-23',lang:'en'});
  assert.match(en,/Sealed record 1:/); assert.match(en,/Sealed record 2:/);
  assert.match(en,/Attach callreceipt-sealed\.json\. Anyone can check it at https:\/\/callreceipt\.amplify\.app\/#verify/);
  const ko=complaintDraft({...r,company:'신한카드',companyCountry:'kr'},{callDate:'2026-12-15',today:'2026-12-23',lang:'ko'});
  assert.match(ko,/봉인 기록 1:/); assert.match(ko,/봉인 기록 2:/); assert.match(ko,/callreceipt-sealed\.json/); assert.match(ko,/#verify/);
});
test('A8 verify screen shows chain and incomplete', async () => {
  const dom=new JSDOM(indexHtml,{url:'https://callreceipt.amplify.app/#verify',runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){Object.defineProperty(w,'crypto',{value:webcrypto});}});
  const {window}=dom; const doc=window.document;
  // Build exported receipt through app export path is complex; directly stub fetch and use a receipt with nonce via verifyExported hash mismatch avoided by mocking subtle? Use app canonical + hash.
  const receipt={v:1,callDate:'2026-12-15',company:'Chase',companyCountry:'us',caseNumber:'48213',status:'open',sealNonce:'00'.repeat(16),requests:[],promises:[],refusals:[],calls:[],flags:[]};
  const hash=await window.__crAI.receiptHash(receipt,'2026-12-15');
  const chain=[{sealId:'seal_'+hash,hash,prev:'seal_prevprevprev',sealedAt:'2026-12-16T03:00:00.000Z'},{sealId:'seal_prevprevprev',hash:'p'.repeat(64),prev:null,sealedAt:'2026-12-15T03:00:00.000Z'}];
  window.fetch=async()=>({ok:true,status:200,json:async()=>({seal:chain[0],chain,chainComplete:false})});
  doc.getElementById('verify-text').value=JSON.stringify({callreceipt:1,callDate:'2026-12-15',receipt,seals:[]});
  doc.getElementById('verify-go').click();
  await new Promise(r=>setTimeout(r,50));
  const out=doc.getElementById('verify-out').textContent;
  assert.match(out,/1\./); assert.match(out,/2\./); assert.match(out,/chain incomplete/);
  window.close();
});
test('A9 A10 deploy docs and commit stamp', () => {
  const readme=readFileSync(new URL('../README.md',import.meta.url),'utf8');
  const yml=readFileSync(new URL('../amplify.yml',import.meta.url),'utf8');
  const facts=readFileSync(new URL('../docs/facts.md',import.meta.url),'utf8');
  assert.ok(!/builds `dist`/.test(readme));
  assert.match(yml,/baseDirectory: \./); assert.match(yml,/AWS_COMMIT_ID/);
  // Stamp must anchor to the exact footer markup and use POSIX sh (Amplify
  // build shell is not guaranteed bash: ${VAR:0:7} fails with Bad substitution).
  assert.match(yml,/git rev-parse --short HEAD/);
  assert.match(yml,/cut -c1-7/);
  assert.ok(!/\$\{AWS_COMMIT_ID:0:7\}/.test(yml));
  assert.ok(yml.includes('s/id=\\"build-commit\\">local</id=\\"build-commit\\">$commit</'));
  assert.match(facts,/AWS_COMMIT_ID/);
  assert.match(indexHtml,/id="build-commit">local</);
});
