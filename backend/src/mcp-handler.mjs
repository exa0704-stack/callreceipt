// Lambda Function URL wrapper for the MCP server. Stateless.
// Token hashes come from env MCP_TOKEN_HASHES as JSON {"<sha256hex>":"owner"}.
// Raw tokens are never stored. Body cap 64KB. No conversation body in logs.
import { createMcp } from './mcp.mjs';
let mcp;
function getMcp(){
  if(!mcp){
    let map=new Map();
    try{ map=new Map(Object.entries(JSON.parse(process.env.MCP_TOKEN_HASHES||'{}'))); }catch{ map=new Map(); }
    mcp=createMcp({tokenHashes:map});
  }
  return mcp;
}
export async function handler(event){
  const raw=event.isBase64Encoded?Buffer.from(event.body||'','base64').toString('utf8'):(event.body||'');
  if(Buffer.byteLength(raw)>65536)return {statusCode:413,headers:{'content-type':'application/json'},body:JSON.stringify({error:'too large'})};
  const headers={}; for(const [k,v] of Object.entries(event.headers||{}))headers[k.toLowerCase()]=v;
  const {status,body}=await getMcp().handle({headers,body:raw});
  console.log(JSON.stringify({mcp:true,status})); // status only, never body
  return {statusCode:status,headers:{'content-type':'application/json'},body:body?JSON.stringify(body):''};
}
