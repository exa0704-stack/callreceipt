// Shared v9 rule engine. Used by browser preview and Lambda MCP server.
// Speaker labels are never guessed: unlabeled turns get SPEAKER_UNLABELED.
const VAGUE = [/확인\s*후/, /순차적/, /곧/, /빠른\s*시일/, /we will check/i, /in due course/i, /soon/i, /as soon as possible/i];
const REFUSED = [/AI.*(거절|제한|이용할 수 없)/, /not able to assist AI/i, /AI representatives/i, /본인이 직접/];
const IDENTITY = [/본인\s*인증/, /신원\s*확인/, /identity verification/i, /verify your identity/i, /account number.*required/i];
function kindOf(text){ if(/환불|refund/i.test(text))return 'refund'; if(/배송|택배|delivery|shipping/i.test(text))return 'delivery'; if(/교환|exchange/i.test(text))return 'exchange'; return 'general'; }
export function extractPromises(turns){
  const out=[]; let lastKind=null;
  turns.forEach((t,i)=>{
    const text=String(t.text||'');
    // A correction turn often omits the topic word ("Correction: 7 days").
    // Inherit the previous promise kind so conflict checks still compare.
    const kind=kindOf(text)==='general'&&lastKind?lastKind:kindOf(text);
    let m=text.match(/(\d{4}-\d{2}-\d{2})/);
    if(m) out.push({kind,due:m[1],speaker:t.speaker||null,turnIndex:i,quote:text});
    m=text.match(/(\d+)\s*(?:business days|영업일)/i);
    if(m) out.push({kind,businessDays:Number(m[1]),speaker:t.speaker||null,turnIndex:i,quote:text});
    else { m=text.match(/(\d+)\s*(?:days|일\s*이내|일\s*안에)/i); if(m) out.push({kind,days:Number(m[1]),speaker:t.speaker||null,turnIndex:i,quote:text}); }
    if(out.length&&out[out.length-1].turnIndex===i)lastKind=kind;
  });
  return out;
}
export function evidenceGrade(input){
  const turns=input.turns||[];
  const labeled=turns.length>0&&turns.every(t=>t.speaker);
  if(input.capture!=='verbatim'||!labeled) return 'C';
  return turns.every(t=>t.at)?'A':'B';
}
export const FLAG_TEXT={
  BOT_ONLY:{en:'Only a bot answered. No human agent made this promise.',ko:'챗봇만 답했어요. 상담원이 한 약속이 아니에요.'},
  BOT_NO_COMMITMENT:{en:'The bot gave no date or deadline.',ko:'챗봇이 날짜나 기한을 말하지 않았어요.'},
  BOT_HUMAN_CONFLICT:{en:'The bot and the human agent gave different deadlines.',ko:'챗봇과 상담원의 기한이 달라요.'},
  BOT_BLOCKED:{en:'The assistant was blocked, for example by a captcha.',ko:'캡차 등으로 비서가 막혔어요.'},
  AI_REFUSED:{en:'The company refused to talk to an AI assistant.',ko:'회사가 AI 비서와의 상담을 거절했어요.'},
  IDENTITY_REQUIRED:{en:'Identity verification was required.',ko:'본인 인증이 필요했어요.'},
  IVR_ONLY:{en:'Only an automated phone menu answered.',ko:'자동 안내만 받았어요.'},
  AI_NOT_DISCLOSED:{en:'The assistant did not say it was an AI.',ko:'비서가 AI라고 말하지 않았어요.'},
  MANDATE_EXCEEDED:{en:'The order went over the limit you approved.',ko:'주문이 승인한 한도를 넘었어요.'},
  REFUND_NOT_REFLECTED:{en:'The refund deadline passed and payment still shows approved.',ko:'환불 기한이 지났는데 결제가 아직 승인 상태예요.'},
  SUMMARY_ONLY:{en:'This is an assistant summary. Use it as supporting material only.',ko:'비서 요약이에요. 분쟁 때 보조 자료로만 쓰세요.'},
  SPEAKER_UNLABELED:{en:'Some turns have no speaker label.',ko:'발언자 표시가 없는 말이 있어요.'},
  PROMISE_CHANGED:{en:'The promised deadline changed.',ko:'약속한 기한이 바뀌었어요.'},
};
function addDays(base,n,business){
  const d=new Date(base+'T00:00:00Z'); let left=n;
  while(left>0){ d.setUTCDate(d.getUTCDate()+1); if(!business||(d.getUTCDay()!==0&&d.getUTCDay()!==6))left--; }
  return d.toISOString().slice(0,10);
}
export function analyzeReceipt(input={},opts={}){
  const turns=Array.isArray(input.turns)?input.turns:[];
  const promises=extractPromises(turns);
  const baseDate=opts.baseDate||input.baseDate;
  if(baseDate)for(const p of promises){
    if(p.due)p.dueAt=p.due;
    else if(p.businessDays!==undefined)p.dueAt=addDays(baseDate,p.businessDays,true);
    else if(p.days!==undefined)p.dueAt=addDays(baseDate,p.days,false);
  }
  const flags=new Set();
  const speakers=new Set(turns.map(t=>t.speaker).filter(Boolean));
  if(turns.some(t=>!t.speaker))flags.add('SPEAKER_UNLABELED');
  if(input.capture==='summary')flags.add('SUMMARY_ONLY');
  if(input.blocked)flags.add('BOT_BLOCKED');
  if(input.channel&&input.channel!=='phone'&&turns.length&&!speakers.has('human_agent')&&speakers.has('bot'))flags.add('BOT_ONLY');
  const botTurns=turns.filter(t=>t.speaker==='bot');
  const botPromises=promises.filter(p=>p.speaker==='bot');
  if(botTurns.length&&!botPromises.length&&botTurns.some(t=>VAGUE.some(r=>r.test(t.text||''))))flags.add('BOT_NO_COMMITMENT');
  for(const bp of botPromises)for(const hp of promises.filter(p=>p.speaker==='human_agent'&&p.kind===bp.kind)){
    const b=bp.businessDays??bp.days??bp.due, h=hp.businessDays??hp.days??hp.due;
    if(b!==undefined&&h!==undefined&&String(b)!==String(h))flags.add('BOT_HUMAN_CONFLICT');
  }
  const allText=turns.map(t=>t.text||'').join('\n');
  if(input.refused||REFUSED.some(r=>r.test(allText)))flags.add('AI_REFUSED');
  if(IDENTITY.some(r=>r.test(allText)))flags.add('IDENTITY_REQUIRED');
  if(turns.length&&turns.every(t=>t.speaker==='ivr'))flags.add('IVR_ONLY');
  if(input.agent&&input.agent.disclosedAI===false)flags.add('AI_NOT_DISCLOSED');
  const mandate=opts.mandate||input.mandate, order=opts.order||input.order;
  if(mandate&&order&&typeof mandate.maxPrice==='number'&&typeof order.price==='number'&&order.price>mandate.maxPrice)flags.add('MANDATE_EXCEEDED');
  const today=opts.today||input.today;
  const checks=opts.paymentChecks||input.paymentChecks||[];
  const refund=promises.find(p=>p.kind==='refund'&&(p.dueAt||p.due));
  if(refund&&today&&(refund.dueAt||refund.due)<today&&checks.some(c=>c.status==='approved'))flags.add('REFUND_NOT_REFLECTED');
  const byKind={};
  for(const p of promises){const v=p.due??p.businessDays??p.days; if(byKind[p.kind]!==undefined&&String(byKind[p.kind])!==String(v))flags.add('PROMISE_CHANGED'); byKind[p.kind]=v;}
  const caseMatch=allText.match(/(?:case|reference|접수번호|케이스)\s*(?:number|no\.?|번호)?\s*[:#]?\s*([A-Z0-9][A-Z0-9-]{3,})/i);
  return {channel:input.channel||null,capture:input.capture||null,turns,promises,flags:[...flags],evidenceGrade:evidenceGrade(input),caseNumber:input.caseNumber||(caseMatch?caseMatch[1]:null)};
}
