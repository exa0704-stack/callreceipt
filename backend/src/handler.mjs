
// CallReceipt share-link Lambda (Node 20+, no deps; AWS SDK v3 is in runtime)
import { DynamoDBClient, GetItemCommand, PutItemCommand } from "@aws-sdk/client-dynamodb";
import { randomBytes } from "node:crypto";
const db = new DynamoDBClient({});
const TABLE = process.env.TABLE;
const MAX_BODY = 16 * 1024;
const SHARE_DAYS = 30;
const json=(s,b)=>({statusCode:s,headers:{"content-type":"application/json","cache-control":"no-store"},body:JSON.stringify(b)});
const str=(v,n)=>typeof v==="string"?v.replace(/[\r\n]+/g," ").slice(0,n):null;
// Whitelist + truncate: only receipt fields, no transcript/audio/PII beyond quotes user shares
function sanitize(r){
  if(!r||typeof r!=="object") return null;
  if(!/^\d{4}-\d{2}-\d{2}$/.test(r.callDate||"")) return null;
  const arr=(a,f)=>Array.isArray(a)?a.slice(0,20).map(f).filter(Boolean):null;
  const date=v=>/^\d{4}-\d{2}-\d{2}$/.test(v||"")?v:null;
  const idx=v=>Number.isInteger(v)&&v>=1&&v<=20?v:null;
  const requests=arr(r.requests,q=>q&&{what:str(q.what,80),wantedBy:str(q.wantedBy,10),quote:str(q.quote,500),callDate:date(q.callDate),callIndex:idx(q.callIndex)});
  const promises=arr(r.promises,p=>p&&{what:str(p.what,80),due:str(p.due,10),dueFrom:str(p.dueFrom,10),conditional:!!p.conditional,status:str(p.status,20),quote:str(p.quote,500),callDate:date(p.callDate),callIndex:idx(p.callIndex)});
  const flags=arr(r.flags,f=>str(f,40));
  // G2 timeline. Optional: receipts shared before follow-up calls existed
  // have no `calls` and must keep working, so absence is not an error.
  const calls=Array.isArray(r.calls)?r.calls.slice(0,20).map(c=>c&&date(c.callDate)&&{
    callDate:c.callDate,
    quotes:Array.isArray(c.quotes)?c.quotes.slice(0,5).map(q=>str(q,500)).filter(Boolean):[],
  }).filter(Boolean):[];
  if(!requests||!promises||!flags) return null;
  const out={callDate:r.callDate,caseNumber:str(r.caseNumber,40),requests,promises,flags,...(calls.length?{calls}:{})};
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
