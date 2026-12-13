import {b,topBar,resultTabs,esc} from "./ui-kit.mjs";
import {bars,allocation,fmt} from "./charts.mjs";
import {summarizeRun} from "./run-results.mjs";
import {audienceComparison} from "./comparison-view.mjs";
export function sourcePicker(selected,run) {
 return '<section class="result-source" aria-label="结果数据来源"><div class="source-switch">'+b("标准模拟","result-source",selected==="standard"?"active":"",'data-v="standard"')+b("本次操作","result-source",selected==="mine"?"active":"",'data-v="mine"')+'</div><span>'+(selected==="standard"?"固定样本与参数 · 每次打开都相同":"本轮 "+(run?.id??"").slice(-6)+" · 只汇总本机操作")+'</span></section>';
}
export const runLinks=()=>'<div class="run-links">'+b("查看本次验证结果","run-results","primary wide",'data-v="results"')+b("看本次盈利与意愿","run-results","btn wide",'data-v="business"')+'</div>';
const money=n=>"¥"+fmt(n/100,2);
export function runView(kind,run,operating,actor) {
 const s=summarizeRun(run,operating.config.economics),isBusiness=kind==="business";
 const choices=[["yes","愿意再投"],["later","再看看"],["no","暂不投"]];
 const response=run.intent[actor],labels={author:"当前创作者",viewer:"当前观众"};
 const who=labels[actor]??"当前演示身份";
 const intent='<section class="result-section"><h2>这次体验后，你还愿意投吗？</h2><p class="result-caption">'+esc(who)+' · '+(response?choices.find(x=>x[0]===response)?.[1]:"待选择")+'</p><div class="intent-choice">'+choices.map(([id,t])=>b(t,"run-intent",response===id?"primary":"btn",'data-v="'+id+'" aria-pressed="'+(response===id)+'"')).join('')+'</div>'+bars("本轮演示身份的主动选择",choices.map(([id,label])=>({label,value:s.intent.filter(x=>x===id).length,text:s.intent.filter(x=>x===id).length+" 个身份"})))+'<p class="result-caption">已选择 '+s.intent.length+' 个身份 · 已净付 '+s.buyers+' 个身份</p></section>';
 const viewer=run.viewer;
 const viewerChart=viewer?bars("观众的本机互动状态",[
 ...[["heart","点赞"],["save","收藏"],["recommend","推荐"],["share","分享操作"]].map(([k,label])=>({label,value:Object.values(viewer.reactions??{}).filter(r=>r[k]).length,text:Object.values(viewer.reactions??{}).filter(r=>r[k]).length+" 部作品"})),
 {label:"关注作者",value:Object.values(viewer.following??{}).filter(Boolean).length,text:Object.values(viewer.following??{}).filter(Boolean).length+" 位"}
 ]):"";
 const empty='<section class="empty-run"><h2>从一次投放开始</h2><p>你的交付、收据和经营测算会汇总在这里。</p>'+b("进入抖音模拟场景","route","primary",'data-v="free" data-origin="author"')+b("打开通用投放 SOP","route","btn",'data-v="sop"')+'</section>';
 const results=bars("本次交付",[{label:"原始展示",value:s.raw,text:s.raw+" 次"},{label:"合格交付",value:s.n,text:s.n+" 次"},{label:"有效观看",value:s.watch,text:s.watch+" 人次"},{label:"互动反馈",value:s.interact,text:s.interact+" 人次"},{label:"关注反馈",value:s.follow,text:s.follow+" 人次"}])+
 s.rows.map(o=>'<details class="fold run-order"><summary>'+esc(o.origin)+' · '+esc(o.id)+' · '+money(o.cash)+'</summary><p>'+esc(o.status)+' · 收据 v'+o.receipt+(o.correction?" · 已更正":"")+'</p>'+
 (o.arms.length?bars("本单各方向有效观看",o.arms.map((a,i)=>({label:"方向 "+(i+1),value:a.n?100*a.watch/a.n:0,text:a.watch+"/"+a.n+" · "+(a.n?fmt(a.watch/a.n*100,1):"0")+"%"})),{max:100}):"")+
 (o.diff&&o.arms.length===2?audienceComparison(o.arms,o.diff,{names:o.comparison==="versions"?["原版开头","声音前置"]:["方向一","方向二"],metric:o.goal??"watch",label:"本单目标",minSample:o.comparison==="versions"?200:100,guard:o.comparisonGuard??""}):"")+
 allocation("本单现金",[{label:"净付",value:o.cash},{label:"冻结",value:o.held},{label:"已退款",value:o.refund},{label:"未用释放",value:o.released}],{scale:100})+'</details>').join('');
 const economics=bars("本次收入与成本",[
 {label:"现金净实收",value:s.cash,text:money(s.cash)},
 ...Object.entries(s.cost).map(([k,v])=>({label:({inventory:"库存机会成本",serving:"履约",payment:"支付",support:"客服与风控",inference:"AI 建议"})[k],value:v,text:money(v)})),
 {label:"本次平台贡献",value:s.contribution,text:money(s.contribution)}
 ])+'<p class="result-caption">按标准模拟的单位成本计提；本轮贡献用于核对订单，月度固定成本在标准模拟中计算。</p>'+
 allocation("作者现金去向",[{label:"净付",value:s.cash},{label:"仍冻结",value:s.held},{label:"已退款",value:s.refund},{label:"未用释放",value:s.released}],{scale:100})+
 bars("另外使用的推广资源",[{label:"推广额度",value:s.credit/100,text:money(s.credit)},{label:"探索权",value:NaN,text:s.rights+" 次"}]);
 return topBar(kind,"结果验证")+'<main class="business result-business personal-results">'+resultTabs(kind)+sourcePicker("mine",run)+
 '<header class="decision-head"><p class="eyeline">本次操作 · '+s.rows.length+' 笔订单累计状态</p><h1>'+(isBusiness?"这次花了多少，带来什么？":"把刚才的操作，变成一张结果卡。")+'</h1></header>'+
 (s.rows.length?'<div class="business-facts"><article><small>'+(isBusiness?"现金净实收":"合格交付")+'</small><strong>'+(isBusiness?money(s.cash):s.n+" 次")+'</strong></article><article><small>'+(isBusiness?"本次平台贡献":"有效观看")+'</small><strong>'+(isBusiness?money(s.contribution):s.watch+" 人次")+'</strong></article><article><small>已退回现金</small><strong>'+money(s.refund)+'</strong></article></div>'+(isBusiness?economics:results):viewerChart?(!isBusiness?viewerChart:'<p class="result-caption">本次现金净付 ¥0.00</p>'):empty)+
 (s.rows.length&&!isBusiness?viewerChart:"")+intent+'<aside class="pc-design-note"><b>为什么分开两套结果</b><p>标准模拟回答方法在固定人群与成本假设下的表现。本次操作读取本轮触及的订单最终快照；跨作品相加为交付人次。重复结算和迟到更正更新同一订单，额度不计收入。意愿只取主动选择，观看、收藏和接受 AI 建议均不代填。</p></aside></main>';
}
