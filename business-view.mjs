import {standardMethod} from "./standard-view.mjs";
import {fmt} from "./charts.mjs";
import {b,esc,topBar,resultTabs} from "./ui-kit.mjs";
const cash=n=>"¥"+fmt(n/100,2);
const percent=(n,d)=>100*n/d;
const signed=n=>(n>=0?"+":"−")+cash(Math.abs(n));
const armLabels=["旧版dou➕","通用 SOP","SOP＋AI"];
const armKeys=["current","sop","ai"];
const moneyGroups=[
 ["流量与交付",[["inventory","库存机会成本"],["serving","履约成本"],["payment","支付成本"]]],
 ["服务与渠道",[["support","客服与风控"],["migration","渠道替代成本"]]],
 ["探索与额度",[["firstSample","独立首探"],["exploration","探索权履约"],["creditDelivery","额度履约"]]],
 ["AI 与固定投入",[["inference","AI 推理"],["review","人工复核"],["commonFixed","共同固定成本"],["sopFixed","SOP 摊销"],["aiFixed","AI 摊销"]]]
];
const totalCost=t=>moneyGroups.map(([label,items])=>({label,value:items.reduce((sum,[k])=>sum+t[k],0)}));
function profitBridge(t) {
 const vals=[t.current.profit,t.sop.profit-t.current.profit,t.ai.profit-t.sop.profit,t.ai.profit];
 const labels=["旧版利润","SOP 带来的变化","AI 带来的变化","完整方案利润"];
 const top=Math.max(1,...[t.current.profit,t.sop.profit,t.ai.profit].map(Math.abs))*1.23;
 const y=v=>195-v/top*140;
 let cursor=t.current.profit;
 const chart=vals.map((v,i)=>{
  const start=i===0||i===3?0:cursor,end=i===0||i===3?v:cursor+v;
  if(i===1||i===2)cursor=end;
  const x=24+i*146,yy=Math.min(y(start),y(end)),h=Math.max(3,Math.abs(y(end)-y(start)));
  return '<rect x="'+x+'" y="'+yy+'" width="102" height="'+h+'" rx="6" fill="'+(i===0?"#bbc0cc":i===3?"#fe2c55":v>=0?"#1faeb6":"#9a6d87")+'"/><text x="'+(x+51)+'" y="'+(yy-12)+'" text-anchor="middle" fill="#252733" font-size="13">'+esc(i===1||i===2?signed(v):cash(v))+'</text><text x="'+(x+51)+'" y="230" text-anchor="middle" fill="#747680" font-size="12">'+labels[i]+'</text>';
 }).join("");
 // Shift the zero line for scenarios where the complete scheme incurs a loss.
 const negative=vals[0]<0||t.ai.profit<0;
 if(negative)return '<div class="profit-positions">'+armKeys.map((k,i)=>'<article><span>'+armLabels[i]+'</span><b>'+cash(t[k].profit)+'</b><small>'+ (t[k].profit>=0?"经营利润":"经营亏损")+'</small></article>').join("")+'</div><p class="dashboard-note">SOP 变化 '+signed(vals[1])+' · AI 变化 '+signed(vals[2])+'</p>';
 return '<svg class="profit-bridge" viewBox="0 0 610 248" role="img" aria-label="利润从旧版到完整方案的变化"><line x1="15" x2="604" y1="195" y2="195" stroke="#dedfe6"/>'+chart+'</svg>';
}
function conversionBoard(t) {
 return '<div class="conversion-lanes">'+armKeys.map((k,i)=>{
 const a=t[k],intent=percent(a.intent,a.n),paid=percent(a.buyers,a.n);
 return '<article class="conversion-lane lane-'+i+'"><h4>'+armLabels[i]+'</h4><div class="conversion-rate"><strong>'+fmt(intent,2)+'<small>%</small></strong><span>愿意自费</span></div><div class="funnel-shape"><i style="--funnel:'+Math.max(2,intent/40*100)+'%"></i><i style="--funnel:'+Math.max(2,paid/40*100)+'%"></i></div><div class="paid-rate"><b>'+fmt(paid,2)+'%</b><span>实际付款</span></div><small>'+fmt(a.buyers)+' / '+fmt(a.n)+' 个主体</small></article>';
 }).join("")+'</div><div class="dashboard-gain"><b>意愿 '+fmt(percent(t.ai.intent-t.current.intent,t.ai.n),2)+' 个百分点</b><b>付款 '+fmt(percent(t.ai.buyers-t.current.buyers,t.ai.n),2)+' 个百分点</b></div>';
}
function groupCards(config,world) {
 return '<div class="cohort-grid">'+config.segments.map((s,i)=>{
 const rows=armKeys.map(k=>world.groups.find(r=>r.arm===k&&r.segment===s.id));
 const rates=rows.map(r=>percent(r.intent,r.n)),gain=rates[2]-rates[0],max=100;
 const sx=x=>12+x/max*276;
 return '<article class="cohort-card"><div><span class="cohort-icon">'+["创","达","M","商","社","观"][i]+'</span><h4>'+esc(s.name)+'</h4><small>'+fmt(s.n)+' 个主体</small></div><strong>'+fmt(rates[2],2)+'%<em>'+(gain>=0?"+":"")+fmt(gain,2)+' 点</em></strong><svg viewBox="0 0 300 32" role="img" aria-label="'+esc(s.name)+'自费意愿三组对比"><line x1="12" x2="288" y1="16" y2="16" stroke="#eeeff4" stroke-width="5"/><line x1="'+sx(rates[0])+'" x2="'+sx(rates[2])+'" y1="16" y2="16" stroke="#fda7b8" stroke-width="5"/>'+rates.map((x,j)=>'<circle cx="'+sx(x)+'" cy="16" r="'+(j===2?6:4)+'" fill="'+["#949ba9","#25adb7","#fe2c55"][j]+'"/>').join("")+'</svg><p>'+fmt(rates[0],2)+'% <i>→</i> '+fmt(rates[1],2)+'% <i>→</i> '+fmt(rates[2],2)+'%</p><footer>实际付款 <b>'+rows[0].buyers+' → '+rows[2].buyers+'</b></footer></article>';
 }).join("")+'</div>';
}
function scenarioCards(config,result,key) {
 return '<div class="scenario-overview">'+Object.entries(result.worlds).map(([id,w])=>{
 const t=w.total,delta=t.ai.profit-t.current.profit;
 return b('<span>'+esc(w.name)+'</span><strong>'+cash(t.ai.profit)+'</strong><small>较旧版 '+signed(delta)+'</small>',"biz-world","scenario-card "+(id===key?"selected":""),'data-v="'+id+'" aria-pressed="'+(id===key)+'"');
 }).join("")+'</div>';
}
function financePanel(t) {
 const costs=totalCost(t),cost=costs.reduce((s,x)=>s+x.value,0);
 let previous=0;
 const stops=costs.map((g,i)=>{const start=previous;previous+=g.value/cost*100;return ["#fe2c55","#25adb7","#7584c2","#b5bdcd"][i]+" "+start+"% "+previous+"%"}).join(",");
 return '<section class="finance-overview"><div class="cost-donut" style="background:conic-gradient('+stops+')"><div><small>全部成本</small><b>'+cash(cost)+'</b></div></div><div class="cost-summary">'+costs.map((g,i)=>'<article><i class="key-'+i+'"></i><span>'+g.label+'</span><b>'+cash(g.value)+'</b></article>').join("")+'<p>净实收 '+cash(t.net)+' − 全部成本 '+cash(cost)+' = <b>经营利润 '+cash(t.profit)+'</b></p></div></section><div class="cost-groups">'+moneyGroups.map(([label,items])=>'<details class="cost-group"><summary>'+label+' · '+cash(items.reduce((sum,[k])=>sum+t[k],0))+'</summary>'+items.map(([k,name])=>'<div><span>'+name+'</span><b>'+cash(t[k])+'</b></div>').join("")+'</details>').join("")+'</div><div class="refund-strip">已交付现金额 '+cash(t.gross)+' <span>− 原路退款 '+cash(t.refunds)+'</span><b> = 净实收 '+cash(t.net)+'</b></div>';
}
function microPanel(result,config) {
 const m=result.micro;
 return '<div class="micro-overview"><article><small>小单净实收</small><strong>'+cash(m.net)+'</strong><p>'+m.orders+' 笔小单 · '+m.requests+' 次建议</p></article><article><small>小单直接贡献</small><strong>'+signed(m.profit)+'</strong><p>后续每笔新增常规单贡献 '+cash(config.microPilot.incrementalFollowupContributionYuan*100)+'</p></article><article><small>覆盖小单成本所需后续订单</small><strong>'+m.followupsToBreakEven+'<small> 笔</small></strong><p>按当前标准模拟参数计算</p></article></div><div class="micro-costs"><span>库存、履约、支付 <b>'+cash(m.inventory+m.serving+m.payment)+'</b></span><span>客服、推理、复核 <b>'+cash(m.support+m.inference+m.review)+'</b></span><span>渠道替代 <b>'+cash(m.migration)+'</b></span></div><p class="dashboard-note">此处保留标准小单试验：版本单平均交付 140 位，人群单平均 180 位。本次每版新增 400 位的交互订单，在“本次操作”里按实际交付单独核算。</p>';
}
export function businessView(data,key="base",details={},source="",tab="overview") {
 const {config,result}=data,world=result.worlds[key],t=world.total,a=t.current,c=t.ai,mid=t.sop;
 const tabs=[["overview","人群与情景全貌"],["cost","收入与成本"],["micro","小额试投"],["method","复算依据"]];
 return topBar("business","结果验证",false)+'<main class="business result-business">'+resultTabs("business")+source+
 '<header class="decision-head"><p class="eyeline">结果验证 · '+(key==="base"?"基准模拟":esc(world.name)+"模拟")+' · '+config.days+' 天 · '+fmt(a.n)+' 个主体</p><h1>建议带来行动，投放带来收入。</h1><p>免费 AI 建议 → 小额试投 → 看结果 → 自愿追加 DOU+。</p></header>'+
 '<section class="business-facts"><article><small>完整方案经营利润</small><strong>'+cash(c.profit)+'</strong><p>较旧版dou➕ '+signed(c.profit-a.profit)+'</p></article><article><small>现金实收增长</small><strong>'+(c.net>=a.net?"+":"")+fmt((c.net/a.net-1)*100,2)+'%</strong><p>'+cash(a.net)+' → '+cash(c.net)+'</p></article><article><small>实际付款人数增加</small><strong>'+(c.buyers>=a.buyers?"+":"")+(c.buyers-a.buyers)+' 人</strong><p>'+a.buyers+' → '+c.buyers+' 人</p></article></section>'+
 '<section class="business-landscape"><article class="dashboard-panel"><div class="dashboard-heading"><small>01 / 从想投到付款</small><h2>三套方法，一眼看转化</h2></div>'+conversionBoard(t)+'</article><article class="dashboard-panel"><div class="dashboard-heading"><small>02 / 收入怎样变成利润</small><h2>每一步增加了多少利润</h2></div>'+profitBridge(t)+'<div class="revenue-steps">'+armKeys.map((k,i)=>'<span>'+armLabels[i]+'<b>'+cash(t[k].net)+'</b><small>现金净实收</small></span>').join("")+'</div></article></section>'+
 '<p class="result-caption">在通用 SOP 上增加 AI 建议，多实收 '+signed(c.net-mid.net)+'，多贡献经营利润 '+signed(c.profit-mid.profit)+'。</p>'+
 '<details class="fold result-detail dashboard-detail" data-detail="business" '+(details.business?'open':'')+'><summary>完整计算、各类用户与情景</summary><nav class="dashboard-tabs" aria-label="经营全景内容">'+tabs.map(([id,label])=>b(label,"biz-tab",tab===id?"active":"",'data-v="'+id+'" aria-pressed="'+(tab===id)+'"')).join("")+'</nav>'+
 (tab==="overview"?'<div class="overview-heading"><h3>六类用户，同一套方法</h3><span>自费意愿 · 灰：旧版 / 青：SOP / 红：SOP＋AI</span></div>'+groupCards(config,world)+'<div class="overview-heading"><h3>三种情景，全貌一起看</h3><span>完整方案经营利润 · 点击切换全页情景</span></div>'+scenarioCards(config,result,key):
 tab==="cost"?'<div class="overview-heading"><h3>'+esc(world.name)+' · 完整方案的钱去哪儿</h3></div>'+financePanel(c)+'<p class="dashboard-note">切换情景</p>'+scenarioCards(config,result,key):
 tab==="micro"?microPanel(result,config):
 '<div class="method-overview"><article><small>固定模拟种子</small><b>'+result.seed+'</b><p>同一批主体、同价报价、同退款抽样，分别运行三套方法。</p></article><article><small>单加 AI 的利润差 · 95% 区间</small><b>'+signed(world.profitIntervals.sop.low)+' ～ '+signed(world.profitIntervals.sop.high)+'</b><p>固定参数下模拟主体的抽样波动。</p></article><article><small>基准 AI 打平净实收</small><b>'+cash(result.breakEven.ai.requiredNet)+'</b><p>意愿按全体入组主体计算，实际付款按退款后仍有净付计算。</p></article></div><p>AI 请求 '+c.requests+' 次 · 弱证据 '+c.weak+' 次 · 人工复核 '+c.reviews+' 次</p><p><a href="data/operating-cohorts.csv" download>下载各组 CSV</a> · <a href="data/operating.json" download>下载参数与全部结果</a></p>')+
 '</details>'+standardMethod(data.validation)+'</main>';
}
