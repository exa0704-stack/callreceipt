// MintMart synthetic demo scenarios D1-D3. No real company.
export const DEMO_SCENARIOS={
  D1:{title:'Bot promises 3 business days',turns:[
    {speaker:'assistant',text:'When will my refund arrive?'},
    {speaker:'bot',text:'Your refund will arrive within 3 business days.'}]},
  D2:{title:'Bot says 3, human says 7',turns:[
    {speaker:'assistant',text:'When will my refund arrive?'},
    {speaker:'bot',text:'Your refund will arrive within 3 business days.'},
    {speaker:'human_agent',text:'Correction: the refund takes 7 business days. Case number MM-20418.'}]},
  D3:{title:'No commitment',turns:[
    {speaker:'assistant',text:'When will my refund arrive?'},
    {speaker:'bot',text:'We will check and let you know soon.'}]},
};
export function demoExport(id){
  const s=DEMO_SCENARIOS[id]; if(!s)throw new Error('unknown scenario');
  return {channel:'chatbot',capture:'verbatim',counterpart:{name:'MintMart (demo)',kind:'shop'},agent:{name:'assistant',disclosedAI:true},turns:s.turns};
}
