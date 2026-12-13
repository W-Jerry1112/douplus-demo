import {bars,fmt} from "./charts.mjs";
export function standardMethod(v) {
 if(!v)return "";
 return '<section class="standard-method"><h2>标准数据怎样验证</h2><div class="method-strip"><article><b>六类生活与经营场景</b><span>个人、达人、MCN、商家、机构、观众</span></article><article><b>同条件配对</b><span>相同主体、报价和退款抽样</span></article><article><b>'+v.replications+' 个新种子复验</b><span>先固定参数，再重复运行</span></article><article><b>'+fmt(v.assertions)+' 项数据约束通过</b><span>资金守恒、人数层级、无响应对照</span></article></div><details class="fold"><summary>看数据设定与复验图</summary>'+
 bars("100 次复验 · 相对旧版dou➕的平均变化",[
 {label:"经营利润差",value:v.metrics.profitDelta.mean,text:"¥"+fmt(v.metrics.profitDelta.mean,2),note:"中间 95% 运行范围：¥"+fmt(v.metrics.profitDelta.lo,2)+" ～ ¥"+fmt(v.metrics.profitDelta.hi,2)},
 {label:"现金实收差",value:v.metrics.netDelta.mean,text:"¥"+fmt(v.metrics.netDelta.mean,2),note:"中间 95% 运行范围：¥"+fmt(v.metrics.netDelta.lo,2)+" ～ ¥"+fmt(v.metrics.netDelta.hi,2)}
 ])+
 bars("平均客单价变化时，整套方案的经营利润",v.sensitivity.map(x=>({label:"基准客单价 × "+x.scale,value:x.profit,text:"¥"+fmt(x.profit,2)})))+
 '<p class="result-caption">'+v.assumptions+'</p><p class="result-caption">复验考察固定假设下的稳定性；标准结果使用原先冻结的基准种子。重复范围为运行分位数。</p><p>'+v.sources.map(s=>'<a href="'+s.url+'" target="_blank" rel="noreferrer">'+s.title+'</a> · '+s.scope).join('<br>')+'</p><a href="data/standard-validation.json" download>下载参数来源与 100 次逐次结果</a></details></section>';
}
