
// CallReceipt share-link Lambda (Node 20+, no deps; AWS SDK v3 is in runtime)
import { DynamoDBClient, GetItemCommand, PutItemCommand } from "@aws-sdk/client-dynamodb";
import { randomBytes } from "node:crypto";
const db = new DynamoDBClient({});
const TABLE = process.env.TABLE;
const MAX_BODY = 16 * 1024;
const SHARE_DAYS = 30;
const json=(s,b)=>({statusCode:s,headers:{"content-type":"application/json","cache-control":"no-store"},body:JSON.stringify(b)});
const str=(v,n)=>typeof v==="string"?v.replace(/[\r\n]+/g," ").slice(0,n):null;
const mask=(v,n)=>{const t=str(v,n);return t?t.replace(/01[016789][-\s]?\d{3,4}[-\s]?\d{4}/g,'***').replace(/([가-힣]{2,4})(\s*고객님)/g,'***$2'):t;};
// Whitelist + truncate: only receipt fields, no transcript/audio/PII beyond quotes user shares
function sanitize(r){
  if(!r||typeof r!=="object") return null;
  const date=v=>/^\d{4}-\d{2}-\d{2}$/.test(v||"")?v:null;
  const idx=v=>Number.isInteger(v)&&v>=1&&v<=20?v:null;
  const req=q=>q&&{what:str(q.what,80),wantedBy:date(q.wantedBy),quote:mask(q.quote,300),source:str(q.source,20),callDate:date(q.callDate),callIndex:idx(q.callIndex)};
  const prom=p=>p&&{what:str(p.what,80),due:date(p.due),dueFrom:date(p.dueFrom),conditional:!!p.conditional,status:str(p.status,20),quote:mask(p.quote,300),source:str(p.source,20),note:str(p.note,40),callDate:date(p.callDate),callIndex:idx(p.callIndex)};
  const arr=(a,f,n=10)=>Array.isArray(a)?a.slice(0,n).map(f).filter(Boolean):[];
  let calls=[];
  if(Array.isArray(r.calls)){
    calls=r.calls.slice(0,5).map((c,i)=>c&&date(c.callDate||c.date)&&{
      id:str(c.id,20)||('c'+(i+1)),date:date(c.date||c.callDate),callDate:date(c.callDate||c.date),time:str(c.time,10),
      sources:arr(c.sources,x=>str(x,20),5),requests:arr(c.requests,req),promises:arr(c.promises,prom),
      caseNumber:str(c.caseNumber,40),refusals:arr(c.refusals,x=>x&&{quote:mask(x.quote,300)}),
      quotes:arr(c.quotes,q=>mask(q,300),5)}).filter(Boolean);
  }
  const callDate=date(r.callDate)||calls[0]?.callDate;
  if(!callDate) return null;
  let requests=arr(r.requests,req,20),promises=arr(r.promises,prom,20);
  if(!promises.length&&calls.length)promises=calls.flatMap((c,i)=>c.promises.map(p=>({...p,callDate:p.callDate||c.callDate,callIndex:p.callIndex||i+1})));
  if(!requests.length&&calls.length)requests=calls.flatMap(c=>c.requests);
  const flags=arr(r.flags,f=>str(f,40),20);
  const out={v:r.v===2?2:1,company:str(r.company,80),status:r.status==='resolved'?'resolved':'open',callDate,
    caseNumber:str(r.caseNumber,40)||calls.find(c=>c.caseNumber)?.caseNumber||null,requests,promises,flags,...(calls.length?{calls}:{})};
  return JSON.stringify(out).length<=MAX_BODY?out:null;
}
export const handler=async(event)=>{
  const method=event.requestContext?.http?.method;
  const path=(event.rawPath||"/").replace(/\/+$/,"")||"/";
  try{
    const m=path.match(/^\/share\/([A-Za-z0-9_-]{16,64})$/);
    if(method==="GET"&&m){
      const r=await db.send(new GetItemCommand({TableName:TABLE,Key:{pk:{S:`SHARE#${m[1]}`}}}));
      if(!r.Item||Number(r.Item.ttl.N)<Date.now()/1000) return json(404,{error:"not_found"});
      return json(200,{receipt:JSON.parse(r.Item.data.S),createdAt:r.Item.createdAt.S,expiresAt:Number(r.Item.ttl.N)});
    }
    if(method==="POST"&&path==="/share"){
      const raw=event.body?(event.isBase64Encoded?Buffer.from(event.body,"base64").toString("utf8"):event.body):"";
      if(raw.length>MAX_BODY) return json(413,{error:"too_large"});
      let body; try{body=JSON.parse(raw);}catch{return json(400,{error:"bad_json"});}
      const receipt=sanitize(body.receipt??body);
      if(!receipt) return json(400,{error:"invalid_receipt"});
      const id=randomBytes(18).toString("base64url");
      const ttl=Math.floor(Date.now()/1000)+SHARE_DAYS*86400;
      await db.send(new PutItemCommand({TableName:TABLE,Item:{pk:{S:`SHARE#${id}`},data:{S:JSON.stringify(receipt)},createdAt:{S:new Date().toISOString()},ttl:{N:String(ttl)}},ConditionExpression:"attribute_not_exists(pk)"}));
      return json(201,{shareId:id,expiresAt:ttl});
    }
    return json(404,{error:"no_route"});
  }catch(e){console.error(e);return json(500,{error:"internal"});}
};
export { sanitize };
