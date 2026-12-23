// Stage 5 MCP server core: stateless streamable HTTP JSON-RPC.
// No session id. Auth: Bearer token, only SHA-256 hash of token is kept.
// Store is injected; default in-memory store is for local tests and demo.
// Production wiring (AppSync mutation write path, DynamoDB) is stage 2/5 deploy work.
import { analyzeReceipt } from '../../shared/engine.mjs';
import { sealRecord, sha256Hex } from '../../shared/sealer.mjs';

export const TOOLS=[
  {name:'record_purchase',description:'Record a mandate and order, then seal it.',inputSchema:{type:'object',properties:{mandate:{type:'object'},order:{type:'object'},idempotencyKey:{type:'string'}},required:['order']},annotations:{readOnlyHint:false,destructiveHint:false,idempotentHint:true}},
  {name:'create_receipt',description:'Record a customer service conversation turn by turn, run rules, seal it.',inputSchema:{type:'object',properties:{channel:{type:'string'},capture:{type:'string'},turns:{type:'array'},counterpart:{type:'object'},agent:{type:'object'},blocked:{type:'boolean'},idempotencyKey:{type:'string'}},required:['channel','capture','turns']},annotations:{readOnlyHint:false,destructiveHint:false,idempotentHint:true}},
  {name:'attach_payment',description:'Attach a payment status passed by the assistant or user. Never queries payment.',inputSchema:{type:'object',properties:{receiptId:{type:'string'},provider:{type:'string'},status:{type:'string'},source:{type:'string'},idempotencyKey:{type:'string'}},required:['receiptId','status']},annotations:{readOnlyHint:false,destructiveHint:false,idempotentHint:true}},
  {name:'list_due',description:'List receipts with promises due soon or overdue.',inputSchema:{type:'object',properties:{today:{type:'string'}}},annotations:{readOnlyHint:true,destructiveHint:false,idempotentHint:true}},
  {name:'get_receipt',description:'Get one receipt with flags and seal.',inputSchema:{type:'object',properties:{id:{type:'string'}},required:['id']},annotations:{readOnlyHint:true,destructiveHint:false,idempotentHint:true}},
  {name:'draft_complaint',description:'Draft a complaint for the right agency.',inputSchema:{type:'object',properties:{id:{type:'string'}},required:['id']},annotations:{readOnlyHint:true,destructiveHint:false,idempotentHint:true}},
  {name:'verify',description:'Verify a seal hash exists.',inputSchema:{type:'object',properties:{hash:{type:'string'}},required:['hash']},annotations:{readOnlyHint:true,destructiveHint:false,idempotentHint:true}},
  {name:'delete_receipt',description:'Delete receipt content. The seal hash stays.',inputSchema:{type:'object',properties:{id:{type:'string'}},required:['id']},annotations:{readOnlyHint:false,destructiveHint:true,idempotentHint:true}},
];

export function memoryStore(){
  return {receipts:new Map(),seals:new Map(),idem:new Map(),seq:0};
}
export async function hashToken(token){ return sha256Hex(String(token)); }

export function createMcp({store=memoryStore(),tokenHashes=new Map(),now=()=>Date.now(),limits={perMinute:30,perDay:500}}={}){
  const rate=new Map();
  function rateOk(key){
    const t=now(); const r=rate.get(key)||[];
    const fresh=r.filter(x=>t-x<86400000);
    if(fresh.filter(x=>t-x<60000).length>=limits.perMinute)return false;
    if(fresh.length>=limits.perDay)return false;
    fresh.push(t); rate.set(key,fresh); return true;
  }
  async function callTool(owner,name,args={}){
    const idemKey=args.idempotencyKey?owner+':'+name+':'+args.idempotencyKey:null;
    if(idemKey&&store.idem.has(idemKey))return store.idem.get(idemKey);
    let result;
    if(name==='create_receipt'||name==='record_purchase'){
      if(name==='create_receipt'&&(!args.channel||!args.capture||!Array.isArray(args.turns)||!args.turns.length))
        throw Object.assign(new Error('channel, capture and non-empty turns are required'),{code:-32602});
      if(name==='record_purchase'&&!args.order)
        throw Object.assign(new Error('order is required'),{code:-32602});
      const baseDate=new Date(now()).toISOString().slice(0,10);
      const analyzed=name==='create_receipt'?analyzeReceipt(args,{baseDate}):analyzeReceipt({channel:'chatbot',capture:'summary',turns:[],mandate:args.mandate,order:args.order});
      const id='rcpt_'+(++store.seq);
      const prev=args.prev||null;
      const seal=await sealRecord({...analyzed,order:args.order||null,mandateHash:args.mandate?await sha256Hex(JSON.stringify(args.mandate)):null},{prev,serverTime:new Date(now()).toISOString()});
      const receipt={id,owner,...analyzed,counterpart:args.counterpart||null,agent:args.agent||null,mandate:args.mandate||null,order:args.order||null,sealId:seal.sealId,status:'open',paymentChecks:[],blocked:!!args.blocked,createdAt:new Date(now()).toISOString()};
      store.receipts.set(id,receipt); store.seals.set(seal.hash,{...seal,receiptId:id,owner});
      result={id,flags:receipt.flags,evidenceGrade:receipt.evidenceGrade,caseNumber:receipt.caseNumber,sealId:seal.sealId,sealedAt:seal.serverTime};
    } else if(name==='attach_payment'){
      const r=store.receipts.get(args.receiptId);
      if(!r||r.owner!==owner||r.deleted)throw Object.assign(new Error('not found'),{code:-32004});
      r.paymentChecks.push({provider:args.provider||null,status:args.status,source:args.source||'agent',checkedAt:new Date(now()).toISOString()});
      const re=analyzeReceipt({channel:r.channel,capture:r.capture,turns:r.turns,agent:r.agent,blocked:r.blocked,mandate:r.mandate,order:r.order,paymentChecks:r.paymentChecks},{today:args.today,baseDate:(r.createdAt||'').slice(0,10)||undefined});
      r.promises=re.promises;
      r.flags=re.flags; result={id:r.id,flags:r.flags,paymentChecks:r.paymentChecks};
    } else if(name==='list_due'){
      const today=args.today||new Date(now()).toISOString().slice(0,10);
      result={due:[...store.receipts.values()].filter(r=>r.owner===owner&&!r.deleted).map(r=>({id:r.id,promises:r.promises,overdue:r.promises.some(p=>(p.dueAt||p.due)&&(p.dueAt||p.due)<today)}))};
    } else if(name==='get_receipt'){
      const r=store.receipts.get(args.id);
      if(!r||r.owner!==owner)throw Object.assign(new Error('not found'),{code:-32004});
      result=r.deleted?{id:r.id,deleted:true,sealId:r.sealId}:r;
    } else if(name==='draft_complaint'){
      const r=store.receipts.get(args.id);
      if(!r||r.owner!==owner||r.deleted)throw Object.assign(new Error('not found'),{code:-32004});
      const kind=r.counterpart?.kind;
      const agency=kind==='finance'?'CFPB':kind==='telecom'?'FCC':'FTC or your state attorney general';
      result={agency,draft:`Complaint draft for ${agency}. Company: ${r.counterpart?.name||'(company)'}. Case number: ${r.caseNumber||'none given'}. Flags: ${r.flags.join(', ')||'none'}. Sealed record: ${r.sealId}. A seal proves a hash existed before a time, not authorship or truth.`};
    } else if(name==='verify'){
      const s=store.seals.get(args.hash);
      result=s?{match:true,sealId:s.sealId,sealedAt:s.serverTime,prev:s.prev}:{match:false};
    } else if(name==='delete_receipt'){
      const r=store.receipts.get(args.id);
      if(!r||r.owner!==owner)throw Object.assign(new Error('not found'),{code:-32004});
      const sealId=r.sealId; store.receipts.set(args.id,{id:args.id,owner,deleted:true,sealId,turns:[],promises:[],flags:[]});
      result={id:args.id,deleted:true,sealId};
    } else throw Object.assign(new Error('unknown tool'),{code:-32602});
    if(idemKey)store.idem.set(idemKey,result);
    return result;
  }
  // Returns {status, body}. body null for notifications.
  async function handle({headers={},body}={}){
    const auth=headers.authorization||headers.Authorization||'';
    const token=auth.startsWith('Bearer ')?auth.slice(7):null;
    if(!token)return {status:401,body:{error:'unauthorized'}};
    const th=await hashToken(token);
    const owner=tokenHashes.get(th);
    if(!owner)return {status:401,body:{error:'unauthorized'}};
    if(!rateOk(th))return {status:429,body:{error:'rate limited'}};
    let msg=body;
    if(typeof body==='string'){ try{msg=JSON.parse(body);}catch{return {status:400,body:{error:'bad json'}};} }
    if(!msg||typeof msg!=='object')return {status:400,body:{error:'bad request'}};
    const {id=null,method,params={}}=msg;
    const reply=(result)=>({status:200,body:{jsonrpc:'2.0',id,result}});
    const fail=(code,message)=>({status:200,body:{jsonrpc:'2.0',id,error:{code,message}}});
    try{
      if(method==='initialize')return reply({protocolVersion:params.protocolVersion||'2025-03-26',capabilities:{tools:{}},serverInfo:{name:'callreceipt',version:'9.1.0'}});
      if(method==='notifications/initialized')return {status:202,body:null};
      if(method==='ping')return reply({});
      if(method==='tools/list')return reply({tools:TOOLS});
      if(method==='tools/call'){
        const out=await callTool(owner,params.name,params.arguments||{});
        return reply({content:[{type:'text',text:JSON.stringify(out)}],structuredContent:out});
      }
      return fail(-32601,'method not found');
    }catch(e){ return fail(e.code||-32603, e.code?e.message:'internal error'); }
  }
  return {handle,store};
}
