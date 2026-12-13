const esc=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
export const fmt=(n,d=0)=>Number(n).toLocaleString("zh-CN",{minimumFractionDigits:d,maximumFractionDigits:d});
export function bars(title,items,{unit="",max=null}={}) {
 const valid=items.filter(x=>Number.isFinite(x.value)), cap=max??Math.max(1,...valid.map(x=>Math.abs(x.value)));
 return '<figure class="viz-bars" aria-label="'+esc(title)+'"><figcaption>'+esc(title)+'</figcaption>'+items.map((x,i)=>'<div class="viz-row"><div class="viz-label"><span><i class="viz-key key-'+i%4+'"></i>'+esc(x.label)+'</span><b>'+esc(x.text??(fmt(x.value,2)+unit))+'</b></div>'+(Number.isFinite(x.value)?'<div class="viz-track"><span class="key-'+i%4+(x.value<0?' negative':'')+'" style="width:'+Math.min(100,100*Math.abs(x.value)/cap)+'%"></span></div>':'')+(x.note?'<small>'+esc(x.note)+'</small>':'')+'</div>').join('')+'</figure>';
}
const numeric=x=>{
 const s=String(x).replaceAll(",","").replaceAll("−","-");
 if(s.includes("→")||(/小时/.test(s)&&s.includes("/")))return NaN;
 const percentages=[...s.matchAll(/(-?\d+(?:\.\d+)?)%/g)];
 if(percentages.length)return Number(percentages.at(-1)[1]);
 const m=s.match(/^[+¥\s]*(-?\d+(?:\.\d+)?)/);
 return m?Number(m[1]):NaN;
};
export function compareCharts(headers,rows) {
 return '<div class="viz-grid">'+rows.map(row=>bars(row[0],row.slice(1).map((value,i)=>({label:headers[i+1],value:numeric(value),text:value})))).join('')+'</div>';
}
export function intervalChart(gap,lo,hi,{left="第二组更高",right="第一组更高",threshold=.03,title="两组差异 · 95% 区间"}={}) {
 if(![gap,lo,hi].every(Number.isFinite))return '<p>样本形成后显示差异范围。</p>';
 const m=Math.max(.06,Math.ceil(Math.max(Math.abs(lo),Math.abs(hi),Math.abs(gap))*100/5)*.05);
 const x=v=>40+(v+m)/(2*m)*420,pp=v=>(v>0?"+":"")+fmt(v*100,1)+" 点";
 return '<figure class="viz-interval" aria-label="'+esc(title)+': '+esc(pp(gap))+', '+esc(pp(lo))+' 至 '+esc(pp(hi))+'"><figcaption>'+esc(title)+'</figcaption><svg viewBox="0 0 500 135" role="img" aria-label="点是本次差值，横线是95%区间"><rect x="'+x(-threshold)+'" y="16" width="'+(x(threshold)-x(-threshold))+'" height="58" rx="6" fill="#f1f1f5"/><line x1="40" x2="460" y1="75" y2="75" stroke="#d9dbe1"/><line x1="'+x(0)+'" x2="'+x(0)+'" y1="10" y2="80" stroke="#979ba8" stroke-dasharray="4 4"/><line x1="'+x(lo)+'" x2="'+x(hi)+'" y1="45" y2="45" stroke="#fe2c55" stroke-width="7" stroke-linecap="round"/><circle cx="'+x(gap)+'" cy="45" r="8" fill="#fe2c55" stroke="white" stroke-width="3"/>'+[-m,-m/2,0,m/2,m].map(v=>'<text x="'+x(v)+'" y="99" text-anchor="middle" fill="#747680" font-size="13">'+fmt(v*100,0)+'</text>').join('')+'<text x="40" y="124" fill="#747680" font-size="12">'+esc(left)+'</text><text x="460" y="124" text-anchor="end" fill="#747680" font-size="12">'+esc(right)+'</text></svg><div class="viz-interval-note"><b>'+esc(pp(gap))+'</b><span>'+esc(pp(lo))+' ～ '+esc(pp(hi))+'</span></div><small>中心点：本次差值；横线：估计范围；灰区：±'+fmt(threshold*100,0)+' 点。</small></figure>';
}
export function allocation(title,items,{unit="元",scale=1}={}) {
 const total=items.reduce((s,x)=>s+Math.max(0,x.value),0);
 return '<figure class="viz-allocation"><figcaption>'+esc(title)+'</figcaption><div class="viz-stack" role="img" aria-label="'+esc(items.map(x=>x.label+" "+fmt(x.value/scale,2)+unit).join("，"))+'">'+items.map((x,i)=>x.value>0?'<i class="key-'+i%4+'" style="flex:'+x.value+'"></i>':"").join('')+'</div><div class="viz-legend">'+items.map((x,i)=>'<span><i class="viz-key key-'+i%4+'"></i>'+esc(x.label)+'<b>'+fmt(x.value/scale,unit==="次"?0:2)+' '+unit+'</b></span>').join('')+'</div></figure>';
}
export function receiptChart(o) {
 const moneyLeg=(name,leg)=>allocation(name,[{label:"已付",value:leg.net??0},{label:"仍冻结",value:leg.held??0},{label:"已退回",value:leg.refunded??0},{label:"未用释放",value:leg.released??0}],{scale:100});
 const rolled=o.corrected?Math.min(2,o.charged.length):0;
 return '<section class="receipt-viz">'+bars("交付验收",[{label:"原始展示",value:o.delivered,text:o.delivered+" 次"},{label:"合格交付",value:o.charged.length-rolled,text:(o.charged.length-rolled)+" 次"},{label:"无效与重复",value:o.rejected+rolled,text:(o.rejected+rolled)+" 次"},{label:"等待核对",value:o.pending,text:o.pending+" 次"}])+
 (o.cash.cap?moneyLeg("现金去向 · 上限 ¥"+fmt(o.cash.cap/100,2),o.cash):"")+
 (o.credit.cap?moneyLeg("推广额度去向",{...o.credit,refunded:Math.max(0,(o.versions[0]?.netC??o.credit.net)-o.credit.net),released:Math.max(0,o.credit.cap-o.credit.net-o.credit.held-Math.max(0,(o.versions[0]?.netC??o.credit.net)-o.credit.net))}):"")+
 (o.right.cap?allocation("探索权次数",[{label:"已用",value:o.right.net},{label:"可释放与退回",value:o.right.cap-o.right.net}],{unit:"次"}):"")+
 '<ol class="viz-timeline"><li><b>约定</b><span>锁定作品、目标和预算</span></li><li><b>交付</b><span>合格后核销</span></li><li class="'+(o.corrected?"corrected":"")+'"><b>'+(o.corrected?"已更正":"收据已生成")+'</b><span>v'+o.versions.length+(o.corrected?' · 迟到重复原路退回':' · 继续保留核对记录')+'</span></li></ol></section>';
}
