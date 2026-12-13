import {snapshotOrder} from "./run-results.mjs";
import {runLinks} from "./run-view.mjs";
import {bars,receiptChart,allocation} from "./charts.mjs";
import {audienceComparison} from "./comparison-view.mjs";
import { b, esc, pair, fold, topBar } from "./ui-kit.mjs";
import { goals, directions, yuan, rate, adviceFor } from "./campaign-data.mjs";
import {
  profiles,
  selection,
  contextOf,
  available,
  validateDraft,
  suggest,
  replay,
  transact,
} from "./sop.mjs";
const storeKey = "douplus.universal.cash.v1",
  sessionKey = storeKey + ".draft";
const btn = (label, a, v = "", primary = false) =>
  b(
    label,
    "sop-" + a,
    primary ? "primary wide" : "btn flow-button",
    v ? 'data-v="' + esc(v) + '"' : "",
  );
const options = (list, v) =>
  list
    .map(
      ([id, label]) =>
        `<option value="${esc(id)}" ${id === v ? "selected" : ""}>${esc(label)}</option>`,
    )
    .join("");
const field = (name, label, items, v) =>
  `<label>${label}<select name="${name}">${options(items, v)}</select></label>`;
const books = () => JSON.parse(localStorage.getItem(storeKey) ?? "[]");
const orderTag = (id) => id.slice(0, 8);
function newId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return Array.from(crypto.getRandomValues(new Uint32Array(4)), (v) =>
    v.toString(16).padStart(8, "0"),
  ).join("");
}
// A read/write transaction serializes the critical section on LAN origins without Web Locks.
async function withBookLock(update) {
  if (navigator.locks) return navigator.locks.request(storeKey, update);
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(storeKey, 1);
    open.onupgradeneeded = () => open.result.createObjectStore("locks");
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const database = open.result,
        tx = database.transaction("locks", "readwrite");
      let failure;
      tx.objectStore("locks").get("ledger").onsuccess = () => {
        try {
          update();
        } catch (error) {
          failure = error;
          tx.abort();
        }
      };
      tx.oncomplete = () => {
        database.close();
        resolve();
      };
      tx.onabort = () => {
        database.close();
        reject(failure ?? tx.error ?? Error("本次记账未完成。"));
      };
    };
  });
}
export function createSop(cfg, engine) {
  let d;
  try {
    d = JSON.parse(sessionStorage.getItem(sessionKey));
    if (d) contextOf(d);
  } catch {
    d = null;
  }
  d ??= selection();
  const save = () => sessionStorage.setItem(sessionKey, JSON.stringify(d));
  function choose(role, id) {
    d = selection(role, id);
    save();
  }
  function form() {
    const el = document.querySelector("#sop-form");
    if (!el) return;
    const input = new FormData(el);
    d.goal = input.get("goal");
    d.audience = input.get("audience");
    d.evidence = input.get("evidence");
    d.budget = Math.round(Number(input.get("budget")) * 100);
  }
  function change(name, value) {
    if (name === "role") {
      choose(value);
      return;
    }
    if (name === "project") {
      const p = profiles[d.role].projects.find((x) => x.id === value);
      if (!p) return;
      d = {
        ...selection(d.role),
        project: p.id,
        work: p.works[0].id,
        budget: Math.min(p.cap, p.works[0].cap, 10000),
      };
    } else if (name === "work") {
      d.work = value;
      d.ai = false;
      d.budget = Math.min(d.budget, contextOf(d).w.cap);
    } else {
      form();
      d.ai = false;
    }
    save();
  }
  async function act(action, value) {
    if (action === "draft") {
      d = { ...d, phase: "draft", ai: false, id: null };
      save();
      return;
    }
    if (action === "open") {
      const item = books().find(
        (x) =>
          x.id === value &&
          x.draft.role === d.role &&
          x.draft.project === d.project,
      );
      if (!item) throw Error("本项目没有该订单。");
      d = { ...item.draft, phase: "order" };
      save();
      return;
    }
    if (action === "decline") {
      d.phase = "declined";
      d.id = null;
      save();
      return;
    }
    if (action === "ai") {
      form();
      d.ai = true;
      save();
      return;
    }
    if (action === "preview" || action === "adopt") {
      form();
      const all = books();
      if (action === "adopt") {
        const a = suggest(d, all);
        if (!a.buy) throw Error(a.why);
        d.budget = a.budget;
        d.audience = a.audience;
      }
      validateDraft(d, all);
      d.phase = "approved";
      d.id = newId();
      save();
      return;
    }
    if (action === "review") {
      if (!["quote","approved"].includes(d.phase)) throw Error("请先核对报价。");
      validateDraft(d, books());
      d.phase = "approved";
      save();
      return;
    }
    const current = { ...d };
    await withBookLock(() => {
      const next = transact(books(), current, action, cfg, engine);
      localStorage.setItem(storeKey, JSON.stringify(next));
    });
    d = { ...current, phase: "order" };
    save();
  }
  function view() {
    const all = books(),
      { profile, p, w } = contextOf(d),
      work = cfg.demo.works.find((x) => x.id === d.work),
      a = available(d, all);
    const own = all.filter(
        (x) => x.draft.role === d.role && x.draft.project === d.project,
      ),
      item = own.find((x) => x.id === d.id);
    const dirs = directions[d.work];
    const scope =
      pair("本次出资方", esc(p.payer)) +
      pair(
        "操作人 / 受益作品",
        esc(profile.operator) + " / @" + esc(work.handle),
      ) +
      pair("授权状态", esc(w.permit));
    let panel = "";
    if (d.phase === "draft") {
      const ai = d.ai ? suggest(d, all) : null;
      panel = `<h2>为哪条作品投，想得到什么？</h2><form id="sop-form">${field(
        "role",
        "演示身份",
        Object.entries(profiles).map(([id, x]) => [id, x.name]),
        d.role,
      )}
     ${field(
       "project",
       "委托或项目",
       profile.projects.map((x) => [x.id, x.label]),
       p.id,
     )}
     ${field(
       "work",
       "作品及授权",
       p.works.map((x) => [
         x.id,
         cfg.demo.works.find((w) => w.id === x.id).title + " · " + x.permit,
       ]),
       d.work,
     )}
     <div class="sop-scope">${scope}${pair("项目 / 本作可用上限", yuan(a.project) + " / " + yuan(a.work))}</div>
     ${field("goal", "本单优化目标", Object.entries(goals), d.goal)}
     ${field(
       "audience",
       "推广人群",
       [
         ["both", "两类平分比较"],
         ["learn", dirs[0][0]],
         ["memory", dirs[1][0]],
       ],
       d.audience,
     )}
     <label>本次现金预算上限（元）<input type="number" name="budget" min=".04" step=".01" max="1000" value="${(d.budget / 100).toFixed(2)}"></label>
     ${field(
       "evidence",
       "演示证据条件",
       [
         ["normal", "片段可解释，选择仍待验证"],
         ["thin", "方向样本不足"],
         ["poor", "已有明显负反馈"],
       ],
       d.evidence,
     )}</form>
     ${btn("看看模拟 AI 怎么建议", "ai")}${ai ? `<article class="sop-tip"><small>模拟 AI 建议</small><h3>${ai.title}</h3><p>${esc(ai.why)}</p>${ai.buy ? btn("用 " + yuan(ai.budget) + " 上限预览现金 DOU+", "adopt", "", true) : btn("采纳建议，本次不投", "decline")}</article>` : ""}
     ${btn("按我的设置预览 DOU+", "preview", "", !ai)}${btn("暂不投放", "decline")}`;
    } else if (d.phase === "quote" || d.phase === "approved") {
      panel = `<h2>${d.phase === "quote" ? "核对这一笔 DOU+ 现金订单" : "审核通过，等出资方确认"}</h2>${scope}${pair("现金预算上限 / 时窗", yuan(d.budget) + " / 6 小时")}${pair("方向 / 目标", d.audience === "both" ? "两类平分 · " + goals[d.goal] : dirs[d.audience === "learn" ? 0 : 1][0] + " · " + goals[d.goal])}
      <p>本机示例按每次合格展示 0.04 元结算，本窗至多 500 次；小样本条件至多 60 次。未用上限释放，更正退回${esc(p.payer)}。</p>
      ${d.phase === "quote" ? btn("提交模拟审核", "review", "", true) : btn("确认模拟支付，开始本单", "pay", "", true)}${btn("返回修改", "draft")}${btn("取消，不投放", "decline")}`;
    } else if (d.phase === "order" && item) {
      const {o,r}=replay(item,cfg,engine),live=o.status==="运行中",k=item.draft.goal;
      const recommendation=adviceFor(o,r);
      const summary='<div class="sop-result-kpis"><article><small>实际净付</small><strong>'+yuan(item.net)+'</strong><span>预算 '+yuan(item.draft.budget)+'</span></article><article><small>合格观众</small><strong>'+r.totals.n+'<i> 位</i></strong><span>原始展示 '+r.totals.raw+' 次</span></article><article><small>'+goals[k]+'</small><strong>'+rate(r.totals[k],r.totals.n)+'</strong><span>'+r.totals[k]+' 位观众</span></article></div>';
      const money=allocation("本单现金去向",[{label:"实际净付",value:item.net},{label:"仍冻结",value:item.held},{label:"原路退款",value:item.refund},{label:"未扣释放",value:item.released}],{scale:100});
      panel='<header class="sop-report-heading"><h2>'+ (live?"本单正在投放":"核对本单，再决定下一步")+'</h2><small>本地委托单 '+esc(orderTag(item.id))+' · '+esc(work.title)+'</small></header>'+summary+
      (live?'<div class="sop-live-overview">'+money+pair("出资 / 退款归属",esc(item.payer))+'</div><div class="sop-action-bar">'+(o.progress===0?btn("查看首批进度","batch"):"")+btn("结束本窗并结算","finish","",true)+btn("立即停投","stop")+'</div>':
      '<div class="sop-report-grid"><section>'+ (r.arms.every(x=>x.n)?audienceComparison(r.arms,r.diff,{names:dirs.map(x=>x[0]),metric:k,label:goals[k],guard:recommendation.choice==="stop"||o.promotion.world==="check"?recommendation.reason:""}):'<p class="sop-tip">'+esc(recommendation.reason)+'</p>')+'</section><section class="sop-money-panel">'+money+'<div class="sop-payer"><small>出资与退款归属</small><b>'+esc(item.payer)+'</b></div>'+fold("完整收据与迟到纠错",receiptChart(o)+(item.net?btn(o.corrected?"重放同一更正":"模拟两笔迟到重复，原路退回","correct"):""))+'</section></div><div class="sop-action-bar">'+runLinks()+btn("重新设置下一笔","draft")+btn("停止追加","decline")+'</div>');
    } else
      panel =
        "<h2>这次先不投</h2><p>没有新建付款订单。你可以保留作品，等有授权、证据或新目标时再回来。</p>" +
        btn("返回设置", "draft", "", true)+runLinks();
    const history = own.length
      ? fold(
          "该项目的订单 · " + own.length + " 笔",
          own
            .slice()
            .reverse()
            .map((x) =>
              btn(
                orderTag(x.id) + " · " + x.status + " · 净付 " + yuan(x.net),
                "open",
                x.id,
              ),
            )
            .join(""),
        )
      : "";
    return (
      topBar("sop", "通用投放 SOP", false) +
      `<main class="universal sop-workspace"><header class="sop-intro pc-design-note"><div><p class="eyeline">通用投放 SOP · 本地模拟</p><h1>一条作品，一次清楚的投放。</h1><p>选作品与出资方 → 确认预算 → 核对结果</p></div><div class="sop-role-note"><b>${esc(profile.name)}</b><p>${esc(profile.success)}</p></div></header><section class="sop-panel"><div class="step-strip">${["选作品与出资方","确认投放","看结果"].map((x,i)=>`<span class="${i===(d.phase==="draft"?0:["quote","approved"].includes(d.phase)?1:2)?"active":""}">${i+1} ${x}</span>`).join("")}</div>${panel}${history}</section></main>`
    );
  }
  return {
    choose,
    act,
    change,
    view,
    actor:()=>d.role+":"+d.project,
    snapshots:()=>Object.fromEntries(books().map(item=>{
      const {o,r}=replay(item,cfg,engine),f={id:item.draft.work,mode:"new"};
      const key="sop:"+item.id;
      return [key,snapshotOrder(f,o,key,item.draft.role+":"+item.draft.project,"通用投放 SOP",r)];
    })),
    reset() {
      localStorage.removeItem(storeKey);
      sessionStorage.removeItem(sessionKey);
      d = selection();
    },
  };
}
