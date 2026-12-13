import {campaignReport,paidVersionRows,difference,adviceFor} from "./campaign-data.mjs";
import {receiptFacts} from "./ui-kit.mjs";
export const runKey="douplus.experience.run.v1";
export const emptyRun=()=>({id:"run-"+Date.now(),started:new Date().toISOString(),orders:{},actions:0,ai:0,actors:{},intent:{}});
export function snapshotOrder(f,o,key,actor="author",origin="抖音模拟场景",providedReport=null) {
 const paid=o.micro?paidVersionRows(f,o):null;
 const r=providedReport??(o.promotion?campaignReport(f,o):paid?{arms:paid,diff:difference(paid[0],paid[1],"watch"),totals:{raw:o.delivered,n:paid[0].n+paid[1].n,watch:paid[0].watch+paid[1].watch}}:null),x=receiptFacts(o);
 const advice=o.promotion&&r?adviceFor(o,r):null;
 return {key,actor,origin,id:o.id,work:f.id,mode:f.mode,status:o.status,comparison:o.micro?"versions":"audience",goal:o.promotion?.goal??"watch",comparisonGuard:advice&&(advice.choice==="stop"||o.promotion.world==="check")?advice.reason:"",
  cash:o.cash.net,credit:o.credit.net,right:o.right.net,held:o.cash.held,refund:o.cash.refunded,released:o.cash.released,cap:o.cash.cap,
  raw:r?.totals.raw??o.delivered,n:r?.totals.n??x.qualified,watch:r?.totals.watch??0,
  interact:r?.totals.interact??0,follow:r?.totals.follow??0,unit:o.unit??4,
  arms:r?.arms??[],diff:r?.diff??null,correction:o.corrected??false,receipt:o.versions.length};
}
export function updateRun(run,before,after,{actor="author",action=""}={}) {
 const next=structuredClone(run);
 next.actions++;next.actors[actor]=true;next.latestActor=actor;
 if(["sop-ai","flow-note-accept","ai-accept"].includes(action))next.ai++;
 for(const [key,value] of Object.entries(after)) {
  if(JSON.stringify(before[key])!==JSON.stringify(value)) next.orders[key]=value;
 }
 return next;
}
export function summarizeRun(run,e) {
 const rows=Object.values(run.orders),sum=k=>rows.reduce((s,o)=>s+(o[k]??0),0);
 const costBase=rows.reduce((s,o)=>s+o.raw*o.unit,0);
 const cost={
  inventory:Math.round(costBase*e.inventory),serving:Math.round(costBase*e.serving),
  payment:Math.round((sum("cash")+sum("refund"))*e.payment),
  support:Math.round(rows.length*e.orderSupportYuan*100),inference:Math.round(run.ai*e.aiRequestYuan*100)
 };
 const cash=sum("cash"),variable=Object.values(cost).reduce((a,b)=>a+b,0);
 return {rows,cash,credit:sum("credit"),rights:sum("right"),held:sum("held"),refund:sum("refund"),released:sum("released"),cap:sum("cap"),n:sum("n"),raw:sum("raw"),watch:sum("watch"),interact:sum("interact"),follow:sum("follow"),cost,contribution:cash-variable,actors:Object.keys(run.actors).length,intent:Object.values(run.intent),buyers:new Set(rows.filter(o=>o.cash>0).map(o=>o.actor)).size};
}
