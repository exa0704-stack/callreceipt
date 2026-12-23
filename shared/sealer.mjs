// Stage 4 sealer: canonical JSON + SHA-256, chain verification.
export function canonicalJSON(v){
  if(v===null||typeof v!=='object')return JSON.stringify(v);
  if(Array.isArray(v))return '['+v.map(canonicalJSON).join(',')+']';
  return '{'+Object.keys(v).sort().filter(k=>v[k]!==undefined).map(k=>JSON.stringify(k)+':'+canonicalJSON(v[k])).join(',')+'}';
}
export async function sha256Hex(text){
  const buf=await globalThis.crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,'0')).join('');
}
export async function sealRecord(record,{prev=null,serverTime=new Date().toISOString()}={}){
  const payload={turns:record.turns||[],promises:record.promises||[],flags:record.flags||[],mandateHash:record.mandateHash||null,order:record.order||null,prev};
  const hash=await sha256Hex(canonicalJSON(payload));
  return {sealId:'seal_'+hash,hash,prev,serverTime,v:1,payload};
}
export async function verifySeal(record,seal){
  const again=await sealRecord(record,{prev:seal.prev,serverTime:seal.serverTime});
  return again.hash===seal.hash;
}
export async function verifyChain(items){ // items: [{record,seal}]
  let prev=null;
  for(const {record,seal} of items){
    if(seal.prev!==prev)return false;
    if(!(await verifySeal(record,seal)))return false;
    prev=seal.sealId;
  }
  return true;
}
