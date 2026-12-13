import {esc} from "./ui-kit.mjs";
import {fmt} from "./charts.mjs";
export function comparisonConclusion(rows,diff,{names=["第一组","第二组"],minSample=100,threshold=.03,guard=""}={}) {
 const enough=rows.length===2&&rows.every(r=>r.n>=minSample);
 const winner=diff&&enough&&!guard?(diff.lo>threshold?0:diff.hi< -threshold?1:null):null;
 const observed=diff?Math.abs(diff.gap)*100:0;
 const range=diff?(diff.gap>=0?[diff.lo,diff.hi]:[-diff.hi,-diff.lo]).map(x=>x*100):null;
 return {winner,enough,observed,range,title:guard?"先核对，再决定":winner===null?"这次还分不出谁更好":names[winner]+"表现更好",
 next:guard||(!enough?"样本还少，先保留两个选择。":winner===null?"两组差距还不够明确，保留两组，不急着追加。":"下一笔可优先考虑"+names[winner]+"，确认预算后再投。")};
}
function hundredGrid(value,n,i) {
 const count=n?Math.round(value/n*100):0;
 return '<svg class="people-grid" viewBox="0 0 128 100" role="img" aria-label="每百位约 '+count+' 位">'+Array.from({length:100},(_,j)=>'<circle cx="'+(7+(j%10)*12.5)+'" cy="'+(6+Math.floor(j/10)*9.8)+'" r="3.9" fill="'+(j<count?(i?"#fe2c55":"#7f8799"):"#e9eaf0")+'"/>').join("")+'</svg>';
}
export function audienceComparison(rows,diff,{names=["第一组","第二组"],metric="watch",label="有效观看",minSample=100,threshold=.03,guard=""}={}) {
 const c=comparisonConclusion(rows,diff,{names,minSample,threshold,guard});
 return '<section class="comparison-story" aria-label="两组对比结论"><div class="comparison-verdict '+(c.winner!==null?'has-winner':'')+'"><small>本次结论</small><h3>'+esc(c.title)+'</h3><p>'+esc(c.next)+'</p></div><div class="people-comparison">'+rows.map((r,i)=>'<article class="'+(c.winner===i?'preferred':'')+'"><h4>'+esc(names[i])+'</h4><strong>'+ (r.n?fmt(r[metric]/r.n*100,1):"0")+'<small>%</small></strong>'+hundredGrid(r[metric]??0,r.n,i)+'<span>'+esc(label)+' '+(r[metric]??0)+' / '+r.n+' 位</span></article>').join("")+'</div><div class="comparison-takeaway"><b>'+ (diff?'每 100 位观众，相差约 '+fmt(c.observed,1)+' 位':'等待两组样本')+'</b><span>一个圆点约代表一位观众，深色是'+esc(label)+'。</span></div>'+(diff?'<div class="comparison-evidence"><span>'+ (c.enough?'两组样本已够比较':'至少一组样本仍偏少')+'</span><span>'+ (c.range[0]>0?'差距估计 '+fmt(c.range[0],1)+'–'+fmt(c.range[1],1)+' 位 / 每百位':'差距范围仍可能换边')+' · 95% 区间</span></div>':'')+'</section>';
}
