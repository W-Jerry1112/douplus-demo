import {campaignState,activeOrder} from "./campaign.mjs";
export function guidedNext(f) {
 const c=campaignState(f),mini=f.orders.find(o=>o.id===c.miniId);
 if(c.phase==="versions") {
  if(c.miniStage==="quote")return {action:"mini-review",hint:"核对付费补样报价"};
  if(c.miniStage==="approved")return {action:"mini-pay",hint:"确认模拟支付 · 最多 ¥"+((c.miniPerArm??80)*.08).toFixed(2),payment:true};
  if(c.miniStage==="live")return {action:"mini-finish",hint:"查看付费补样结果"};
  if(!mini)return {action:"suggest-samples",hint:"接受 AI 建议，打开付费补样"};
  return {action:"publish-go",hint:"保留所选版本，设置推广"};
 }
 const map={
  compose:f.id==="radio"?{action:"test",hint:"看看两个开头的初步反馈"}:{action:"publish-go",hint:"使用原片，设置推广"},
  paused:{action:"resume-study",hint:"返回当前作品的反馈"},
  work:{action:"boost",hint:"打开本作推广设置"},
  directions:{action:"checkout",hint:"按当前人群与预算核对报价"},
  settings:{action:"checkout",hint:"按当前设置核对报价"},
  quote:{action:"review",hint:"提交本次模拟审核"},
  review:{action:"approve",hint:"查看审核结果"},
  payment:{action:"pay",hint:"确认模拟支付 · 现金上限 ¥"+((c.draft.budget-c.draft.credit)/100).toFixed(2),payment:true},
  live:{action:"finish",hint:"查看这一单的完整结果"},
  report:{action:"next",value:"wait",hint:"保存本次结果，完成作者流程"},
  done:{action:"viewer-tour",hint:"继续体验观众如何看、藏与关注"}
 };
 return map[c.phase]??{action:"start",value:"resume",hint:"返回当前作品"};
}
