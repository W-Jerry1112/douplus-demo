import { receiptChart } from "./charts.mjs";
import { icon as I } from "./icons.mjs";
export const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
export const b = (label, action, cls = "btn", data = "", ico = "") =>
  `<button type="button" class="${cls}" data-a="${action}" ${data}>${ico ? I(ico, 16) : ""}${label}</button>`;

export const vocabulary = {
  E: [
    "免费独立首探",
    "平台先把原片展示给一批独立陌生观众，取得可比较的首批证据。",
  ],
  R: ["单作探索权", "以次数为单位，让同一原片试推广方向。"],
  C: ["DOU+ 推广额度", "作者可拆用的站内推广预算，可零充值下单。"],
  P: ["现金推广", "作者以自己的现金购买事前约定的合格交付。"],
  N: ["自然分发", "普通推荐本来会送出的展示，依然归自然来源。"],
  首见: ["独立首见", "一名合格陌生观众首次看到这条作品，每人进入样本一次。"],
  影子: ["等权影子分", "用同一批观众将四种动作各算四分之一，仅用来核对评分。"],
  簇: [
    "市场簇",
    "同一市场周的作者可能一起受库存影响，估计误差时把他们作为一组。",
  ],
};
export function term(key) {
  const [name, use] = vocabulary[key];
  return `<details class="term"><summary>${name}${/^[NERPC]$/.test(key) ? "（" + key + "）" : ""}</summary><p>${use}</p></details>`;
}
export const glossary = () =>
  `<details class="fold glossary"><summary>查术语与来源</summary>${Object.keys(vocabulary).map(term).join("")}</details>`;
export const routeNames = {
  free: "抖音模拟场景",
  sop: "通用投放 SOP",
  results: "验证结果",
  business: "盈利与意愿模拟",
};
export function pathMenu(current) {
  const active = current === "story" ? "free" : current;
  return `<details class="path-menu"><summary>${I("menu",15)} 演示路径</summary><div>${Object.entries(routeNames).map(([id,label])=>b(label,"route","path-choice"+(id===active?" selected":""),`data-v="${id}"${id===active?' aria-current="page"':""}`)).join("")}</div></details>`;
}
export function topBar(current,label) {
  return `<header class="pathbar"><div class="path-brand">${b(I("sound",20)+" DOU+","route","brand-home",'data-v="home" aria-label="返回首页"')}<span>${label}</span></div>${pathMenu(current)}</header>`;
}
export function resultTabs(active) {
  return `<nav class="result-tabs" aria-label="结果验证">${["results","business"].map(id=>b(routeNames[id],"route",active===id?"active":"",`data-v="${id}" data-origin="result-tab" aria-current="${active===id?"page":"false"}"`)).join("")}</nav>`;
}
export function sceneTabs(active) {
  return `<nav class="scene-tabs" aria-label="同一场景的体验视角">${active==="free"?b("首页","route","scene-home",'data-v="home"'):""}${b("创作者走一遍","guide-start",active==="campaign"?"active":"",'data-v="author"')}${b("观众走一遍","guide-start",active==="viewer"?"active":"",'data-v="viewer"')}${b("自由操作","route",active==="free"?"active":"",'data-v="free"')}</nav>`;
}
export const fold = (label, body) =>
  `<details class="fold"><summary>${label}</summary><div>${body}</div></details>`;
export const pair = (k, v) =>
  `<div class="explain-pair"><span>${k}</span><strong>${v}</strong></div>`;
export const money = (c) => "¥" + (c / 100).toFixed(2);
export function receiptFacts(o) {
  const first = o.versions[0];
  const rolled = o.corrected ? Math.min(2, o.charged.length) : 0;
  const correctedCredit = (first?.netC ?? o.credit.net) - o.credit.net;
  const correctedRight = (first?.netR ?? o.right.net) - o.right.net;
  return {
    qualified: o.charged.length - rolled,
    rolled,
    correctedCredit,
    correctedRight,
    releasedCredit: first ? o.credit.cap - first.netC : 0,
    unit: o.metric === "watch" ? "独立有效观看" : "合格展示",
  };
}
export function receiptQuestions(o) {
  const x = receiptFacts(o),
    cash = money(o.cash.net),
    used = money(o.credit.net),
    r = o.fund === "R";
  const pay = r
    ? "探索权已用 " + o.right.net + " 次"
    : o.fund === "P"
      ? "现金 " + cash
      : o.fund === "C"
        ? "额度 " + used + " · 现金 " + cash
        : "现金 " + cash + " ＋ 额度 " + used;
  const cap = r
    ? o.right.cap + " 次"
    : o.fund === "P"
      ? money(o.cash.cap)
      : o.fund === "C"
        ? money(o.credit.cap) + " 额度"
        : money(o.cash.cap) + " 现金 ＋ " + money(o.credit.cap) + " 额度";
  const refund = [
    o.cash.cap
      ? "原支付渠道 " +
        money(o.cash.refunded) +
        "，另解冻 " +
        money(o.cash.released)
      : "",
    o.credit.cap
      ? "原额度批次 " +
        money(x.correctedCredit) +
        "，另释放 " +
        money(x.releasedCredit)
      : "",
    r ? "退回 " + x.correctedRight + " 次" : "",
  ]
    .filter(Boolean)
    .join(" / ");
  return `<div class="receipt-questions">${receiptChart(o)}<details class="fold"><summary>订单约定与口径</summary>${[
    [
      "我买了什么",
      x.unit +
        " · " +
        (r
          ? "每次核销 1 次"
          : money(o.unit) + (o.metric === "watch" ? " / 位" : " / 次")) +
        " · 上限 " +
        cap,
    ],
    [
      "实际交付多少",
      o.delivered +
        " 次展示，已验收 " +
        x.qualified +
        (o.metric === "watch" ? " 位有效观看" : " 次合格展示"),
    ],
    ["实际付多少", pay],
    [
      "剔除了什么",
      o.rejected +
        " 个无效或重复项，" +
        o.pending +
        " 个待核" +
        (x.rolled ? "，其中迟到识别 " + x.rolled + " 个" : ""),
    ],
    ["退了多少", refund],
    [
      "新增是否已证明",
      "证据不足。本单记录能核对交付，新增人数还要与同期正常分发比较。",
    ],
  ]
    .map(([k, v]) => pair(k, v))
    .join("")}</details></div>`;
}
