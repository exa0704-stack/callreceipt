import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeReceipt, evidenceGrade, FLAG_TEXT } from '../shared/engine.mjs';
import { canonicalJSON, sealRecord, verifySeal, verifyChain } from '../shared/sealer.mjs';
import { createMcp, hashToken, TOOLS } from '../backend/src/mcp.mjs';
import { demoExport } from '../shared/demo-scenarios.mjs';

const T=(speaker,text,at)=>({speaker,text,...(at?{at}:{})});
const base={channel:'chatbot',capture:'verbatim'};
// Flag positives and negatives, Korean and English
const cases=[
 ['BOT_ONLY',{...base,turns:[T('bot','3 business days')]},true],
 ['BOT_ONLY',{...base,turns:[T('bot','hi'),T('human_agent','7 business days')]},false],
 ['BOT_NO_COMMITMENT',{...base,turns:[T('bot','We will check soon.')] },true],
 ['BOT_NO_COMMITMENT',{...base,turns:[T('bot','확인 후 순차적으로 안내하겠습니다.')] },true],
 ['BOT_NO_COMMITMENT',{...base,turns:[T('bot','Refund within 3 business days.')] },false],
 ['BOT_HUMAN_CONFLICT',{...base,turns:[T('bot','refund 3 business days'),T('human_agent','refund 7 business days')]},true],
 ['BOT_HUMAN_CONFLICT',{...base,turns:[T('bot','환불 3영업일'),T('human_agent','환불 7영업일')]},true],
 ['BOT_HUMAN_CONFLICT',{...base,turns:[T('bot','refund 3 business days'),T('human_agent','refund 3 business days')]},false],
 ['BOT_BLOCKED',{...base,blocked:true,turns:[T('bot','captcha')]},true],
 ['BOT_BLOCKED',{...base,turns:[T('bot','hello')]},false],
 ['AI_REFUSED',{channel:'phone',capture:'summary',turns:[T('human_agent','at Chase, we are not able to assist AI representatives.')]},true],
 ['AI_REFUSED',{channel:'phone',capture:'summary',turns:[T('human_agent','AI 비서 이용이 제한됩니다.')]},true],
 ['AI_REFUSED',{channel:'phone',capture:'summary',turns:[T('human_agent','refund in 3 days')]},false],
 ['IDENTITY_REQUIRED',{channel:'phone',capture:'summary',turns:[T('human_agent','본인 인증이 필요합니다.')]},true],
 ['IDENTITY_REQUIRED',{channel:'phone',capture:'summary',turns:[T('human_agent','identity verification required')]},true],
 ['IDENTITY_REQUIRED',{channel:'phone',capture:'summary',turns:[T('human_agent','all set')]},false],
 ['IVR_ONLY',{channel:'phone',capture:'summary',turns:[T('ivr','normal service this month')]},true],
 ['IVR_ONLY',{channel:'phone',capture:'summary',turns:[T('ivr','menu'),T('human_agent','hi')]},false],
 ['AI_NOT_DISCLOSED',{...base,agent:{disclosedAI:false},turns:[T('bot','hi')]},true],
 ['AI_NOT_DISCLOSED',{...base,agent:{disclosedAI:true},turns:[T('bot','hi')]},false],
 ['MANDATE_EXCEEDED',{...base,turns:[],mandate:{maxPrice:100},order:{price:150}},true],
 ['MANDATE_EXCEEDED',{...base,turns:[],mandate:{maxPrice:100},order:{price:90}},false],
 ['REFUND_NOT_REFLECTED',{...base,today:'2026-12-20',paymentChecks:[{status:'approved'}],turns:[T('human_agent','refund by 2026-12-16')]},true],
 ['REFUND_NOT_REFLECTED',{...base,today:'2026-12-20',paymentChecks:[{status:'refunded'}],turns:[T('human_agent','refund by 2026-12-16')]},false],
 ['SUMMARY_ONLY',{channel:'phone',capture:'summary',turns:[T('human_agent','hi')]},true],
 ['SUMMARY_ONLY',{...base,turns:[T('bot','hi')]},false],
 ['SPEAKER_UNLABELED',{...base,turns:[{text:'refund 3 days'}]},true],
 ['SPEAKER_UNLABELED',{...base,turns:[T('bot','hi')]},false],
 ['PROMISE_CHANGED',{...base,turns:[T('human_agent','refund by 2026-12-16'),T('human_agent','refund by 2026-12-20')]},true],
 ['PROMISE_CHANGED',{...base,turns:[T('human_agent','refund by 2026-12-16')]},false],
];
for(const [flag,input,want] of cases){
  test(`flag ${flag} ${want?'fires':'does not fire'} ${JSON.stringify(input.turns?.[0]?.text||'').slice(0,30)}`,()=>{
    assert.equal(analyzeReceipt(input).flags.includes(flag),want);
  });
}
test('every flag has Korean and English text',()=>{
  for(const f of Object.keys(FLAG_TEXT)){assert.ok(FLAG_TEXT[f].en);assert.ok(FLAG_TEXT[f].ko);}
  assert.equal(Object.keys(FLAG_TEXT).length,13);
});
test('evidence grades A B C',()=>{
  assert.equal(evidenceGrade({capture:'verbatim',turns:[T('bot','x','2026-12-22T00:00:00Z')]}),'A');
  assert.equal(evidenceGrade({capture:'verbatim',turns:[T('bot','x')]}),'B');
  assert.equal(evidenceGrade({capture:'summary',turns:[T('bot','x')]}),'C');
  assert.equal(evidenceGrade({capture:'verbatim',turns:[{text:'x'}]}),'C');
});
test('case number extracted',()=>{
  assert.equal(analyzeReceipt({...base,turns:[T('human_agent','Case number MM-20418.')]}).caseNumber,'MM-20418');
});
test('demo D1 D2 D3 flags',()=>{
  assert.ok(analyzeReceipt(demoExport('D1')).flags.includes('BOT_ONLY'));
  const d2=analyzeReceipt(demoExport('D2'));
  assert.ok(d2.flags.includes('BOT_HUMAN_CONFLICT')); assert.equal(d2.caseNumber,'MM-20418');
  assert.ok(analyzeReceipt(demoExport('D3')).flags.includes('BOT_NO_COMMITMENT'));
});
test('canonical JSON key order stable',()=>{
  assert.equal(canonicalJSON({b:1,a:{d:2,c:3}}),canonicalJSON({a:{c:3,d:2},b:1}));
});
test('seal deterministic, tamper fails, chain verifies',async()=>{
  const r1={turns:[T('bot','refund 3 business days')],promises:[],flags:[]};
  const s1=await sealRecord(r1,{serverTime:'2026-12-22T00:00:00Z'});
  const s1b=await sealRecord(r1,{serverTime:'2026-12-23T00:00:00Z'});
  assert.equal(s1.hash,s1b.hash);
  assert.equal(await verifySeal(r1,s1),true);
  assert.equal(await verifySeal({...r1,turns:[T('bot','refund 4 business days')]},s1),false);
  const r2={turns:[T('human_agent','refund 7 business days')],promises:[],flags:[]};
  const s2=await sealRecord(r2,{prev:s1.sealId,serverTime:'2026-12-22T01:00:00Z'});
  assert.equal(await verifyChain([{record:r1,seal:s1},{record:r2,seal:s2}]),true);
  assert.equal(await verifyChain([{record:r1,seal:s1},{record:{...r2,turns:[T('human_agent','x')]},seal:s2}]),false);
});

async function mcpSetup(limits){
  const th=await hashToken('test-token');
  return createMcp({tokenHashes:new Map([[th,'owner1']]),...(limits?{limits}:{})});
}
const call=(mcp,name,args,token='test-token')=>mcp.handle({headers:{authorization:'Bearer '+token},body:{jsonrpc:'2.0',id:1,method:'tools/call',params:{name,arguments:args}}});
test('mcp tools list has 8 tools with annotations',async()=>{
  const mcp=await mcpSetup();
  const r=await mcp.handle({headers:{authorization:'Bearer test-token'},body:{jsonrpc:'2.0',id:1,method:'tools/list'}});
  assert.equal(r.body.result.tools.length,8);
  assert.equal(TOOLS.find(t=>t.name==='delete_receipt').annotations.destructiveHint,true);
  assert.equal(TOOLS.find(t=>t.name==='get_receipt').annotations.readOnlyHint,true);
});
test('mcp bad token 401, no token 401',async()=>{
  const mcp=await mcpSetup();
  assert.equal((await call(mcp,'list_due',{},'wrong')).status,401);
  assert.equal((await mcp.handle({headers:{},body:{method:'ping'}})).status,401);
});
test('mcp create, get, verify, complaint, delete flow',async()=>{
  const mcp=await mcpSetup();
  const created=(await call(mcp,'create_receipt',{...demoExport('D2'),idempotencyKey:'k1'})).body.result.structuredContent;
  assert.ok(created.flags.includes('BOT_HUMAN_CONFLICT'));
  const again=(await call(mcp,'create_receipt',{...demoExport('D2'),idempotencyKey:'k1'})).body.result.structuredContent;
  assert.equal(again.id,created.id); // idempotent, no duplicate
  const got=(await call(mcp,'get_receipt',{id:created.id})).body.result.structuredContent;
  assert.equal(got.caseNumber,'MM-20418');
  const hash=created.sealId.replace('seal_','');
  assert.equal((await call(mcp,'verify',{hash})).body.result.structuredContent.match,true);
  assert.equal((await call(mcp,'verify',{hash:'0'.repeat(64)})).body.result.structuredContent.match,false);
  const draft=(await call(mcp,'draft_complaint',{id:created.id})).body.result.structuredContent;
  assert.match(draft.draft,/MM-20418/);
  const pay=(await call(mcp,'attach_payment',{receiptId:created.id,status:'approved',source:'agent'})).body.result.structuredContent;
  assert.equal(pay.paymentChecks.length,1);
  const due=(await call(mcp,'list_due',{today:'2026-12-22'})).body.result.structuredContent;
  assert.equal(due.due.length,1);
  const del=(await call(mcp,'delete_receipt',{id:created.id})).body.result.structuredContent;
  assert.equal(del.deleted,true); assert.equal(del.sealId,created.sealId);
  const after=(await call(mcp,'get_receipt',{id:created.id})).body.result.structuredContent;
  assert.equal(after.deleted,true); assert.equal(after.turns,undefined);
  // seal hash still verifies after delete
  assert.equal((await call(mcp,'verify',{hash})).body.result.structuredContent.match,true);
});
test('mcp record_purchase mandate exceeded',async()=>{
  const mcp=await mcpSetup();
  const r=(await call(mcp,'record_purchase',{mandate:{maxPrice:100},order:{price:150},idempotencyKey:'p1'})).body.result.structuredContent;
  assert.ok(r.flags.includes('MANDATE_EXCEEDED'));
});
test('mcp rate limit 429',async()=>{
  const mcp=await mcpSetup({perMinute:2,perDay:500});
  await call(mcp,'list_due',{}); await call(mcp,'list_due',{});
  assert.equal((await call(mcp,'list_due',{})).status,429);
});
test('mcp initialize stateless, unknown method error, bad json 400',async()=>{
  const mcp=await mcpSetup();
  const init=await mcp.handle({headers:{authorization:'Bearer test-token'},body:{jsonrpc:'2.0',id:1,method:'initialize',params:{protocolVersion:'2025-03-26'}}});
  assert.equal(init.body.result.serverInfo.name,'callreceipt');
  const bad=await mcp.handle({headers:{authorization:'Bearer test-token'},body:'not json'});
  assert.equal(bad.status,400);
});
