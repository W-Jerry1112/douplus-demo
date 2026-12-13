import { b, esc, fold, pair, receiptQuestions, topBar, sceneTabs } from "./ui-kit.mjs";
import { compareCharts, bars, intervalChart, receiptChart } from "./charts.mjs";
import {runLinks} from "./run-view.mjs";
import {audienceComparison} from "./comparison-view.mjs";
import {guidedNext} from "./guided-flow.mjs";
import { adviceCard } from "./ai-advice.mjs";
import { campaignState, activeOrder } from "./campaign.mjs";
import {
  goals,
  worlds,
  metrics,
  directions,
  variantLabel,
  videoFor,
  yuan,
  rate,
  versionEvidence,
  miniPrices,
  paidVersionRows,
  versionDecision,
  difference,
  campaignReport,
  adviceFor,
  comparisonSnapshot,
} from "./campaign-data.mjs";
const button = (label, action, value = "", main = false) =>
  b(
    label,
    "flow-" + action,
    main ? "primary wide flow-primary" : "btn flow-button",
    value ? 'data-v="' + esc(value) + '"' : "",
  );
const row = (label, value) => pair(esc(label), esc(value));
const options = (map, selected) =>
  Object.entries(map)
    .map(
      ([v, s]) =>
        `<option value="${esc(v)}" ${String(selected) === v ? "selected" : ""}>${esc(s)}</option>`,
    )
    .join("");
const meta = {
  compose: [
    1,
    "确认这条作品",
    "确认原片后直接设置推广，也可以展开比较两种开头。",
    "默认使用满意的原片，开头比较按需展开。",
    "把人群、目标和预算放在同一步确认。",
  ],
  versions: [
    2,
    "哪版更值得发布？",
    "比较同一批条件下两种开头的反馈，然后确认最终版。",
    "先看有效观看，其余互动和不感兴趣帮助解释差异。",
    "选择会随作品带入推广单，也可以继续观察。",
  ],
  paused: [
    2,
    "把决定留到有更多证据时",
    "已保存当前样本，随时可以回来。",
    "免费样本可以继续等。另购的补样单独出数，小样本仍可暂缓选版。",
    "继续看原有样本，再决定是否发布。",
  ],
  work: [
    3,
    "从已发布作品进入 DOU+",
    "核对封面、发布者和版本，从这条作品打开推广设置。",
    "确认推广对象，避免买错另一版作品。",
    "选择推广目标或查看适配人群。",
  ],
  directions: [
    4,
    "选人群，定预算",
    "听听两种人群假设，选一类，或平分机会比较两类。",
    "固定已发布版本，改变观众匹配方向。",
    "锁定目标、预算和时长。",
  ],
  settings: [
    5,
    "这笔钱想换来什么？",
    "选择目标和总预算，先预览订单。",
    "优化目标决定比较哪项反馈，预算是本次可用上限。",
    "核对报价后提交模拟审核。",
  ],
  quote: [
    5,
    "付款前核对约定",
    "检查作品、目标、时窗和资金，确认后提交审核。",
    "下单前保留同一份设置，结果才能对得上。",
    "等待模拟审核。",
  ],
  review: [
    5,
    "查看模拟审核",
    "本机模拟内容审核，可继续或返回修改。",
    "审核、支付和已投递是三个不同状态。",
    "通过后仍需亲自确认支付。",
  ],
  payment: [
    5,
    "确认这笔模拟推广",
    "核对上限，再点确认。",
    "在这里授权这件作品用于本次模拟推广，并确认资金上限。",
    "投放页查看本次订单的进度。",
  ],
  live: [
    6,
    "现在投到了哪里？",
    "查看首段数据或结算本窗，亦可立即停投。",
    "进度按明确的模拟时钟变化，每一批都有固定分母。",
    "结算后看本次目标和人群的结果。",
  ],
  report: [
    7,
    "这次结果说明什么？",
    "按刚才选的目标复盘，核对分母和实际费用。",
    "全体曝光、合格观众和互动回答不同的问题。",
    "决定继续、调整或停止。",
  ],
  done: [
    8,
    "决定下一步",
    "保留本次决定，需要时再打开本单或对照流程。",
    "一次订单只能说明本次展示，真实增量仍需同期留出。",
    "可查看原报告或用同条件体验另一套流程。",
  ],
};
const labelFor = (id, a) =>
  a === "both" ? "两类平分" : directions[id][a === "learn" ? 0 : 1][0];
const pctPoint = (d) => (d * 100).toFixed(1) + " 点";
const hero = (w, version) =>
  `<div class="flow-work"><img src="assets/${w.media}.webp" alt=""><div><small>@${esc(w.handle)}</small><b>${esc(w.title)}</b><span>${variantLabel(w.id, version)} · 30 秒</span></div></div>`;
export function sourceFacts() {
  return `<p>官方公开了内容加热、手机下单、实时监测和投后受众分析，列过粉丝量、点赞评论量、主页浏览量目标。2026 年媒体还报道了 AI 投放、AI 诊断和 AI 顾问。</p><p>此处按这些能力制作可操作的本地对照。按钮、审核支付顺序、定价、预算、时长、受众字段均为原型设定，具体账号可用范围待核。</p><p><a href="https://developer.open-douyin.com/docs/resource/zh-CN/mini-app/open-capacity/business/method" target="_blank" rel="noreferrer">抖音开放平台</a> · <a href="https://www.oceanengine.com/resource/douyinapp/doujia" target="_blank" rel="noreferrer">巨量引擎产品页</a> · <a href="https://www.ebrun.com/20260924/710135.shtml" target="_blank" rel="noreferrer">2026 年 AI 报道</a></p>`;
}
export function comparisonNote() {
  return fold(
    "两条路径实际比较什么",
    sourceFacts() +
      "<p>用同一作品及版本、目标、预算、时窗比较操作。旧版dou➕ 可看订单趋势、受众和诊断；明白投把作者选定的开头、人群、分向费用和后续决定连在一张单上。流程中的差异是体验假设，合成数据不能证明真实利润、增量或节时。</p>",
  );
}
function futurePlans() {
  return fold(
    "未来计划",
    "<p>抖音 CLI 未接入。未来如取得明确许可，可只读指定作品与订单的聚合结果，并显示授权范围。真实模型、分发、支付和人工复核需平台建设。先用配对任务测作者能否看懂，再用独立线上留出验证增量。</p>",
  );
}
function versionPick(w, c) {
  if (w.id !== "radio") return hero(w, c.version);
  return `<div class="film-picks">${["original", "sound"].map((v, i) => `<article class="${c.version === v ? "chosen" : ""}"><video controls playsinline preload="metadata" poster="assets/radio-${v}.webp" src="${videoFor(w, v)}"></video><b>${variantLabel(w.id, v)}</b><small>${i ? "最先听到修复后的电台声" : "先见故障，再看检修"}</small>${button(c.version === v ? "已选此版" : "选择此版", "version", v)}</article>`).join("")}</div><p class="flow-hint">点播放可听声音。两版同标题、同封面设定、同为 30 秒，第 4 秒起共用相同画面和声音。此处的缩略图取自各版片头。</p>`;
}
function table(headers, rows) {
  if(headers[0].includes("受众年龄"))return bars("投后受众年龄",rows.map(r=>({label:r[0],value:parseFloat(r[1]),text:r[1]+" · "+r[2]})));
  return compareCharts(headers, rows);
}
function proposed(kind, text, basis, doubt, effect, rev) {
  return { kind, text, basis, doubt, effect, key: kind + "@" + rev };
}
export function currentProposal(f, w) {
  const c = campaignState(f),
    o = activeOrder(f, c),
    d = c.draft;
  if (f.mode === "old") return null;
  switch (c.phase) {
    case "versions": {
      const paid=f.orders.find(o=>o.id===c.miniId&&o.status==="已结算");
      const rows = paid?paidVersionRows(f,paid):versionEvidence(f, c.sample);
      return proposed(
        "creative",
        paid&&rows.some(x=>x.n<200)?"本轮样本还少，先保留两个开头。":versionDecision(rows),
        `原版 ${rows[0].watch}/${rows[0].n} 对声音前置 ${rows[1].watch}/${rows[1].n} 位有效观看。`,
        "单次样本不能预测全部观众。",
        paid?"保存版本判断，由作者确认发布。":"接受后打开每版新增 400 位的付费报价，最多 ¥32；支付仍由你确认。",
        paid?paid.id+"-"+paid.versions.length:c.sample,
      );
    }
    case "directions":
      return proposed(
        "targeting",
        `${variantLabel(f.id, c.published ?? c.version)}可先考虑${directions[f.id][c.published === "sound" ? 1 : 0][0]}，也可以小规模比较。`,
        directions[f.id].map((x) => x[1] + " " + x[2]).join(" "),
        "版本回馈只测开头，没有验证具体人群。",
        "保存解释，由作者选择这次的投向。",
        c.published ?? c.version,
      );
    case "quote":
      return proposed(
        "booking",
        `优化${goals[d.goal]}，按合格展示验收，总预算 ${yuan(d.budget)}，本单现金上限 ${yuan(d.budget - d.credit)}。`,
        "取自当前确认页。",
        "没有保证播放、粉丝或收入。",
        "保存本次核对备忘，确认支付仍是单独操作。",
        [d.audience, d.goal, d.budget, d.credit, d.hours].join("-"),
      );
    case "report":
      if (o?.promotion) {
        const r = campaignReport(f, o),
          a = adviceFor(o, r);
        return proposed(
          "outcome",
          a.reason,
          `本单 ${r.totals.n} 位合格观众，现金净付 ${yuan(o.cash.net)}、额度净用 ${yuan(o.credit.net)}，现金原退 ${yuan(o.cash.refunded)}。`,
          "一次模拟投放无法区分自然发生和真正新增。",
          "保存这份解释，追加投放须另行确认。",
          o.id + "-" + o.versions.length,
        );
      }
  }
  return null;
}
function editor(f, w) {
  const c = campaignState(f),
    item = currentProposal(f, w);
  return item
    ? `<details class="fold ai-help" ${c.phase==="versions" || c.editing || c.notes?.[item.key] ? "open" : ""}><summary>查看模拟 AI 建议</summary>${adviceCard(item, c.notes ?? {}, c.editing).replaceAll('data-a="ai-', 'data-a="flow-note-')}</details>`
    : "";
}
function versionSupplement(f,c) {
 const o=f.orders.find(x=>x.id===c.miniId&&x.micro);
 if(o) {
  const running=o.status==="运行中";
  return '<article class="supplement-receipt sop-tip"><h3>'+ (running?"付费补样正在投放":"付费补样收据")+'</h3><div class="mini-money"><span>预算上限<b>'+yuan(o.cash.cap)+'</b></span><span>实际净付<b>'+yuan(o.cash.net)+'</b></span><span>原路退回<b>'+yuan(o.cash.refunded)+'</b></span></div>'+
  (running?'<p>两版各新增最多 '+(o.micro.perArm??80)+' 位，已处理 '+o.progress+' 次。</p>'+(o.progress===0?button("看首批付费补样","mini-batch"):"")+button("结算本次补样","mini-finish","",true)+button("停在当前进度","mini-stop"):
  '<p>未用预算 '+yuan(o.cash.released)+' 已释放。首轮自然反馈单独保留。</p>'+ (o.charged.length&&!o.corrected?button("核对迟到重复并原路更正","mini-correct"):""))+'</article>';
 }
 if(!["quote","approved"].includes(c.miniStage))return "";
 const per=c.miniPerArm??80,amount=per*2*miniPrices.unit;
 return '<div class="supplement-overlay"><section class="supplement-dialog sop-tip" role="dialog" aria-label="付费补充样本"><small>AI 建议已转为待确认方案</small><h2>给两个开头，补一轮付费反馈</h2><div class="sample-pack"><span>每版新增</span><strong>'+per+'<small> 位</small></strong><span>两个版本 · 共 '+per*2+' 位付费观众</span></div><div class="sample-price"><span>本次支付上限</span><strong>'+yuan(amount)+'</strong></div><p>6 小时内投放，每位合格观众 ¥0.04。原有自然样本单独保留，未用预算自动退回。</p>'+
 (c.miniStage==="quote"?button("核对报价并继续","mini-review","",true):button("下一步 · 确认模拟支付 "+yuan(amount),"mini-pay","",true))+
 button("暂不补样，返回作品","mini-cancel")+'</section></div>';
}
function versionResults(f,w,c) {
 const paid=f.orders.find(o=>o.id===c.miniId&&o.status==="已结算");
 const rows=paid?paidVersionRows(f,paid):versionEvidence(f,c.sample);
 const d=difference(rows[0],rows[1],"watch");
 const natural=versionEvidence(f,c.sample);
 return '<p class="flow-summary">'+versionDecision(rows)+'</p><p class="sample-source">'+(paid?'本次付费补样 · '+rows.map(r=>r.n).join(' / ')+' 位':'首轮自然反馈 · 每版 '+c.sample+' 位')+'</p>'+
 audienceComparison(rows,d,{names:["原版开头","修好声音前置"],metric:"watch",label:"有效观看",minSample:200})+
 (paid?fold("首轮自然反馈",table(["自然反馈","原版开头","声音前置"],[["有效观看",...natural.map(r=>r.watch+" / "+r.n+" · "+rate(r.watch,r.n))]])):
 fold("看互动、收藏、推荐与分享",table(["首轮自然反馈","原版","声音前置"],["interact","save","recommend","share"].map(k=>[metrics[k],...rows.map(r=>r[k]+" 人 · "+rate(r[k],r.n))]))))+
 editor(f,w)+versionSupplement(f,c)+
 (["live","quote","approved"].includes(c.miniStage)?"":versionPick(w,c)+button("使用此版，设置推广","publish-go","",true)+fold("只发布作品",button("确认发布所选版本","publish"))+button("稍后决定","wait"));
}
function orderSettings(f, c, compact=false) {
  const d = c.draft,
    old = f.mode === "old",
    available = f.grants.C?.available ?? 0;
  const targets = old
    ? Object.fromEntries(Object.entries(goals).filter(([k]) => k !== "watch"))
    : goals;
  const forms = { P: "现金支付" };
  if (
    !old &&
    d.fund !== "P" &&
    (!available || (d.fund === "mixed" && !f.flags.mixed))
  )
    forms[d.fund] =
      d.fund === "C" ? "本作额度（余额不足）" : "混合支付（当前不可用）";
  if (!old && available > 0) {
    forms.C = "仅用本作额度";
    if (f.flags.mixed) forms.mixed = "现金＋本作额度";
  }
  const example = old
    ? fold(
        "AI 投放与顾问 · 本地能力示例",
        "<p>如果希望别人到主页继续了解作者，可以选主页浏览量。先选目标，再核对预算。此为依据公开报道制作的模拟建议。</p>" +
          button("采用主页浏览目标", "goal", "profile"),
      )
    : "";
  return (
    example +
    `<form id="campaign-form"><label>优化目标<select name="goal">${options(targets, d.goal)}</select></label><div class="flow-fields"><label>总预算（元）<input name="budget" type="number" min="${d.fund === "C" && available > 0 && available < 4 ? ".01" : ".04"}" max="1000" step=".01" required value="${(d.budget / 100).toFixed(2)}"></label><label>投放时窗<select name="hours">${options({ 6: "6 小时", 12: "12 小时" }, d.hours)}</select></label></div>${old ? "" : `<label>支付来源<select name="fund">${options(forms, d.fund)}</select></label>${available ? "<p>可用本作额度 " + yuan(available) + "。纯额度可拆用，现金上限为零。</p>" : ""}${d.fund === "mixed" ? '<label>其中使用额度（元）<input name="credit" type="number" step=".01" min=".04" required value="' + (d.credit / 100).toFixed(2) + '"></label>' : ""}`}
 <details class="fold"><summary>改变演示条件</summary><label>合成样本<select name="world">${options(worlds, d.world)}</select></label><p>同一条件固定回放。可测试小样本、结果较差、回执待核等情况。</p></details></form>${button("核对报价并继续","checkout","",true)}${fold("逐步核对设置",button("预览这笔推广","quote"))}`
  );
}
function quote(f, w, c) {
  const d = c.draft,
    old = f.mode === "old";
  return (
    hero(w, c.published ?? c.version) +
    row("优化目标", goals[d.goal]) +
    row("受众", old ? "模拟系统匹配" : labelFor(f.id, d.audience)) +
    row("投放时窗", d.hours + " 小时") +
    row("总预算上限", yuan(d.budget)) +
    row(
      "本窗库存对应费用上限",
      yuan(Math.min(d.budget, (d.world === "small" ? 60 : 500) * 4)),
    ) +
    row("现金上限", yuan(d.budget - d.credit)) +
    (old
      ? ""
      : row("本作额度上限", yuan(d.credit)) +
        (d.credit
          ? row(
              "预留后可用额度",
              yuan(Math.max(0, (f.grants.C?.available ?? 0) - d.credit)),
            )
          : "") +
        row(
          "约定单位",
          d.fund === "C" && d.budget < 4
            ? "本批尾分封顶 " + yuan(d.budget)
            : "每次合格展示 ¥0.04",
        )) +
    '<p class="flow-hint">' +
    (old
      ? "投后可查看本单目标与受众构成。"
      : d.audience === "both"
        ? "投后分别看两组每百位合格观众的目标表现，核对各组花费。"
        : "投后看所选人群的目标率。另一类本次没有对照。") +
    '</p><p class="flow-hint">原型设定：本轮库存最多 500 次，标准合格展示单价 ¥0.04，按实际进度结算。小样本场景最多 60 次。目标用于观察表现，没有固定效果承诺。</p>'
  );
}
function pairedReport(f, o) {
  const first = o.promotion.pairedFrom;
  if (!first) return "";
  const now = comparisonSnapshot(f, o),
    rows = first.mode === "old" ? [first, now] : [now, first];
  const same =
    [
      "work",
      "version",
      "goal",
      "budget",
      "hours",
      "world",
      "seed",
      "audience",
      "elapsed",
      "corrected",
    ].every((k) => first[k] === now[k]) &&
    first.cashOnly &&
    now.cashOnly;
  const cell = (name, render) => [name, ...rows.map(render)];
  return `<section class="paired-summary"><h3>两次实际操作的对照</h3>${table(
    ["本地模拟", "旧版dou➕", "明白投"],
    [
      cell("已选开头", (x) => variantLabel(x.work, x.version)),
      cell("下单目标", (x) => goals[x.goal]),
      cell("预算 / 时窗", (x) => yuan(x.budget) + " / " + x.hours + " 小时"),
      cell("有效观看", (x) => x.watch + " 人"),
      cell("目标人数 / 合格观众", (x) => x.outcome + " / " + x.n),
      cell("实际花费", (x) => yuan(x.net)),
    ],
  )}
   <p>${same ? "本次两边的素材、目标、现金预算、时窗、人群构成及模拟种子一致，可以逐项核对汇总。" : "两单的目标、资金、受众构成、结算进度或纠错状态有差别。本页只比较操作，数字按各自口径阅读。"}</p>
   <p>旧版dou➕ 从受众与总体目标表现决定是否复用设置。明白投还把已选人群的投入和目标率带到下次草稿。前一单取自配对时已结算的报告，均为本地数据。</p></section>`;
}
function results(f, o) {
  const old = f.mode === "old",
    r = campaignReport(f, o),
    c = o.promotion,
    k = c.goal,
    live = o.status === "运行中";
  const window =
    "第 0–" + Number(r.elapsed.toFixed(1)) + " 小时 / 共 " + c.hours + " 小时";
  let h = `<div class="flow-order-id">${o.id} · ${variantLabel(f.id, c.version)} · ${live ? "模拟投放中" : c.stopped ? "已停投" : "投放已结束"}</div>${row("累计时窗", window)}
 <div class="flow-kpis">${[
   ["曝光", r.totals.raw + " 次"],
   ["有效观看", r.totals.watch + " 人"],
   ["点赞或评论", r.totals.interact + " 人"],
   ["主页访问", r.totals.profile + " 人"],
   ["新增关注", r.totals.follow + " 人"],
 ]
   .map(([a, b]) => `<div><small>${a}</small><strong>${b}</strong></div>`)
   .join(
     "",
   )}</div>${row(live ? "预算上限" : "实际现金净付", yuan(live ? c.budget : o.cash.net))}`;
  if (live)
    return (
      h +
      `<p class="flow-hint">每次点击推进模拟时钟。尚未结算的展示只记进度。</p>${o.progress === 0 ? button(c.slots % 2 ? "查看首批进度" : "查看前 " + c.hours / 2 + " 小时数据", "batch", "", true) : ""}${button("完成本窗并查看报告", "finish", "", o.progress > 0)}${button("现在停止投放", "stop")}`
    );
  if (old) {
    h += `<h3>投后受众分析</h3>${table(
      ["受众年龄 · 模拟", "合格观众", "占比"],
      ["18–24 岁", "25–34 岁", "35 岁及以上"].map((t, i) => [
        t,
        r.ages[i] + " 人",
        rate(r.ages[i], r.totals.n),
      ]),
    )}${row("本次目标", goals[k] + " · " + r.totals[k] + " 人")}${row("未用预算", yuan(o.cash.released))}`;
    h +=
      fold(
        "AI 诊断与 AI 顾问 · 本地示例",
        "<p>本单目标是" +
          goals[k] +
          "，每百名合格观众的目标率为 " +
          rate(r.totals[k], r.totals.n) +
          "。结合受众构成，再决定是否复用这组设置。本示例展示报道提及的能力类别。</p>",
      ) +
      button("按本单设置预览加投", "next", "repeat", true) +
      button("停止追加", "next", "stop");
  } else {
    const names = directions[f.id],
      indices =
        c.audience === "both" ? [0, 1] : [c.audience === "learn" ? 0 : 1];
    h +=
      row("未使用的现金预算", yuan(o.cash.released)) +
      (o.credit.cap
        ? row(
            "本单额度净用 / 当前可用",
            yuan(o.credit.net) + " / " + yuan(f.grants.C?.available ?? 0),
          )
        : "");
    h += `<h3>按本单目标看人群</h3>${row("下单时选的目标", goals[k])}${indices
      .map((i) => {
        const a = r.arms[i];
        return `<article class="arm-outcome"><b>${names[i][0]}</b><p>实际投入 ${yuan(a.paid + a.credit)} · 合格展示 ${a.n} 次</p>${bars("目标表现",[{label:metrics[k],value:a.n?100*a[k]/a.n:0,text:rate(a[k],a.n)}],{max:100})}<strong>${a.n ? metrics[k] + " " + a[k] + " ÷ " + a.n + " = " + rate(a[k], a.n) : "尚无合格样本，目标率待观察"}</strong></article>`;
      })
      .join("")}
 ${indices.length===2?fold("这次优先推给谁？",audienceComparison(r.arms,r.diff,{names:names.map(x=>x[0]),metric:k,label:metrics[k],guard:c.world==="check"||adviceFor(o,r).choice==="stop"?adviceFor(o,r).reason:""})):'<p class="flow-hint">这次投向一类人群，先看本单表现。</p>'}
 ${fold(
   "查看各方向的其他反馈",
   table(
     ["指标", ...indices.map((i) => names[i][0])],
     Object.entries(metrics).map(([key, name]) => [
       name,
       ...indices.map((i) => r.arms[i][key] + " 人"),
     ]),
   ),
 )}${fold("证据收据与迟到纠错", receiptChart(o) + (o.charged.length ? button(o.corrected ? "重放同一回调" : "模拟两笔迟到重复，原路更正", "correct") : "") + row("当前收据", "v" + o.versions.length))}`;
    if (c.world === "check")
      h += f.appeals.some((x) => x.orderId === o.id)
        ? row("本单复核", "已受理，保留原单等待独立核对")
        : button("申请核对本单回执", "request-check");
    const a = adviceFor(o, r);
    h += `<section class="flow-next"><small>下一步建议</small><p>${a.reason}</p>${editor(f, { id: f.id })}</section>`;
    const opts = {
      learn: "优先" + names[0][0] + " · 预览",
      memory: "优先" + names[1][0] + " · 预览",
      compare: "缩小范围再比较",
      wait: "先观察，暂不追加",
      stop: "停止追加",
      revise: "返回调整作品",
      repeat: "复用本次设置",
    };
    h +=
      button(a.choice==="compare"?"先保留两类，稍后再投":opts[a.choice], "next", a.choice==="compare"?"wait":a.choice) +
      fold(
        "我想选其他方案",
        Object.entries(opts)
          .filter(
            ([id]) =>
              id !== (a.choice==="compare"?"wait":a.choice) &&
              ((id !== "learn" && id !== "memory") || c.audience === "both"),
          )
          .map(([id, t]) => button(t, "next", id))
          .join(""),
      );
  }
  return (
    h + runLinks() +
    pairedReport(f, o) +
    fold("体验旧版dou➕ 对照（可选）",button("按同条件体验另一套流程", "compare")) +
    fold(
      "配对时沿用哪些条件",
      "<p>沿用作品、已选开头、总预算、时窗和模拟种子。两边均使用现金。选两类平分且目标相同时可直接核对汇总；单投一类会改变人群构成。有效观看是明白投原型增设的目标，切到公开对照时需重新选择其公开目标。</p>",
    )
  );
}
export function campaignContent(f, w) {
  const c = campaignState(f),
    o = activeOrder(f, c),
    old = f.mode === "old";
  switch (c.phase) {
    case "compose":
      return hero(w,c.version)+button("用这条原片继续","publish-go","",true)+
      fold("想换开头？先比较（可选）",versionPick(w,c)+(f.id==="radio"?button("用小范围基础分发试两个开头","test"):"")+button("直接发布所选版本","publish"));
    case "versions":
      return versionResults(f, w, c);
    case "paused":
      return (
        hero(w, c.version) +
        row("已观察样本", "每版 " + c.sample + " 位") +
        button("继续查看版本反馈", "resume-study", "", true) +
        button("按当前选择发布", "publish")
      );
    case "work":
      return (
        hero(w, c.published ?? c.version) +
        (c.pairNotice
          ? '<p class="flow-summary">' + esc(c.pairNotice) + "</p>"
          : "") +
        (old
          ? row(
              "作品来源",
              c.owner === "friend"
                ? "为已授权的他人作品推广"
                : "自己的演示作品",
            )
          : "") +
        button("从这条作品进入 DOU+", "boost", "", true) +
        (old
          ? fold(
              "选择自己或他人的演示作品",
              button("小宁的收音机", "work", "radio") +
                button("代投阿禾已授权的作品", "work", "life"),
            )
          : "")
      );
    case "directions":
      return `<div class="flow-intro">已选 ${variantLabel(f.id, c.published ?? c.version)}。根据原片片段识别两类可能感兴趣的观众。</div>${directions[
        f.id
      ]
        .map(([name, time, why], i) => {
          const v = i ? "memory" : "learn";
          return `<button type="button" class="audience-choice ${c.draft.audience === v ? "chosen" : ""}" data-a="flow-audience" data-v="${v}" aria-pressed="${c.draft.audience === v}"><b>${name}</b><small>${time} · ${why}</small></button>`;
        })
        .join(
          "",
        )}${button(c.draft.audience === "both" ? "已选 · 同时试两类人群" : "同时试两类人群", "audience", "both")}${editor(f,w)}${orderSettings(f,c,true)}${fold("更多试投选项",button("预览两类人群小额试投 · 上限 "+yuan(miniPrices.directions),"mini-directions")+button("确认投向，设置预算","configure"))}`;
    case "settings":
      return (
        hero(w, c.published ?? c.version) +
        (c.pairNotice
          ? '<p class="flow-summary">' + esc(c.pairNotice) + "</p>"
          : "") +
        orderSettings(f, c)
      );
    case "quote":
      return (
        quote(f, w, c) +
        editor(f, w) +
        button("提交模拟审核", "review", "", true) +
        button("返回修改设置", "edit")
      );
    case "review":
      return (
        hero(w, c.published ?? c.version) +
        row("当前状态", "等待模拟审核") +
        button("查看审核结果", "approve", "", true) +
        button("返回修改", "edit")
      );
    case "payment":
      return (
        quote(f, w, c) +
        row("当前状态", "模拟审核通过 · 待作者确认") +
        '<p class="flow-hint">确认即表示自己有权推广本作，并同意仅为本次模拟订单使用该素材。</p>' +
        button("确认模拟支付并开始投放", "pay", "", true) +
        button("返回修改", "edit")
      );
    case "live":
    case "report":
      return o?.promotion
        ? results(f, o)
        : "<p>请从订单列表选择要查看的订单。</p>";
    case "done":
      return `<h3>${c.decision === "wait" ? "已保存观察决定" : "已停止追加"}</h3><p>本次选择已保存。</p>${runLinks()}${o ? button("返回本单数据", "report", o.id) : ""}${o ? button("按同条件体验另一套流程", "compare") : ""}${comparisonNote()}${old ? "" : futurePlans()}`;
  }
}
export function phaseInfo(f) {
  const c = campaignState(f);
  if (f.mode === "old" && c.phase === "work")
    return [
      3,
      "从作品打开 DOU+",
      "选择自己的作品或获准推广的他人作品。",
      "先确认这次要加热哪一条内容。",
      "从作品设置公开的推广目标。",
    ];
  if (f.mode === "old" && c.phase === "report")
    return [
      7,
      "这次触达了哪些观众？",
      "查看受众构成和本单目标表现。",
      "用时窗、目标和预算理解这次推广。",
      "可复用设置、停止追加或配对体验明白投。",
    ];
  if (f.mode === "old" && c.phase === "done")
    return [
      8,
      "本单复盘结束",
      "本次决定已保存。",
      "在原报告中复查实际费用和受众。",
      "可按同条件体验另一套流程。",
    ];
  if (f.id !== "radio" && c.phase === "compose")
    return [
      1,
      "确认要发布的原片",
      "此作有一条可用原片，可以直接发布。",
      "保留作者满意的版本。",
      "从这条作品设置推广。",
    ];
  return meta[c.phase] ?? meta.work;
}
export function guidanceView(t, w) {
  const f = t.family,
    c = campaignState(f),
    [n, title, now, why, next] = phaseInfo(f);
  const old = f.mode === "old",nextStep=guidedNext(f);
  const nextButton=b("下一步","flow-step","primary guided-next",'aria-label="下一步" data-next-action="'+nextStep.action+'"')+'<small class="guided-next-hint">'+esc(nextStep.hint)+'</small>';
  const after = {
    compose: "已打开两个可分别播放的片头。",
    versions: "已按同一条件取样，两组各 " + c.sample + " 位。",
    paused: "当前样本和选版已保存。",
    work: "已确认本次使用的素材。",
    directions: "已读取这条作品的两个片段。",
    settings: "本次推广对象已确定。",
    quote: "本页只生成了预览。",
    review: "已提交本地审核。",
    payment: "模拟审核已通过。",
    live: "作者已确认本单；可逐批查看。",
    report: "本单已结算，可以核对实际投入。",
    done: "已记录本次决定。",
  };
  return (
    topBar("story", "抖音模拟场景") + sceneTabs("campaign") +
    `<main class="journey" data-phase="${c.phase}"><div class="journey-device device"><div class="phone"><div class="journey-app">${esc(w.author)}的创作台 <small>${old ? "旧版dou➕" : "明白投"} · 本地模拟</small></div><div class="journey-scroll"><div class="step-strip">${["选作品","设置推广","看结果"].map((x,i)=>`<span class="${i=== (["compose","versions","paused","work"].includes(c.phase)?0:["live","report","done"].includes(c.phase)?2:1)?"active":""}">${i+1} ${x}</span>`).join("")}</div><small class="mobile-step">第 ${["compose","versions","paused","work"].includes(c.phase)?1:["live","report","done"].includes(c.phase)?3:2} / 3 步</small><h2>${title}</h2>${campaignContent(f, w)}<div class="mobile-flow-nav"><div class="guided-advance">${nextButton}</div>${b("上一步","flow-previous","btn",t.history.length?"":"disabled")}</div></div></div></div>
 <aside class="journey-guide pc-design-note"><span class="journey-count">第 ${["compose","versions","paused","work"].includes(c.phase)?1:["live","report","done"].includes(c.phase)?3:2} / 3 步 · ${esc(w.handle)}</span><h1>${title}</h1><p>${now}</p><p class="journey-change" role="status">${c.phase==="versions"&&c.miniStage?c.miniStage==="done"?"付费补样已结算，自然反馈保留在单独分组。":c.miniStage==="live"?"你已确认付款，本轮使用额外付费流量。":"接受 AI 建议只打开报价，下一步由作者确认支付。":after[c.phase]}</p><div class="guide-reason-grid"><article><small>设计想法</small><p>${why}</p></article><article><small>带来的帮助</small><p>${c.phase==="versions"?"自然反馈与额外付费样本分开，让作者知道花钱换来了多少新信息。":c.phase==="report"?"把数据翻译成选择：谁更合适、每百人差多少、下一单怎么安排。":c.phase==="directions"?"一处选好人群、目标与预算，减少来回跳转。":"从作品选择、作者确认到结果复盘，让每一次操作有明确去向。"}</p></article></div><p class="guide-next-description"><b>点击下一步</b>　${nextStep.hint}</p><div class="guided-advance pc-advance">${nextButton}</div><div class="journey-nav">${b("上一步", "flow-previous", "btn flow-button", t.history.length ? "" : "disabled")}${["work", "review", "live"].includes(c.phase) ? button(t.auto ? "暂停讲解" : "自动讲解至下次选择", "auto") : ""}${button("从头再看", "restart")}${b("退出", "route", "btn", 'data-v="home"')}</div>
 <p class="flow-hint">导览可回退重演，自由操作的订单单独保存。</p>${old ? comparisonNote() : `<details><summary>查看专业机制与本例边界</summary><p>原有首探资格、四维评估、探索次数、推广额度与退款可逐笔重放。基础版本测试使用既有分发；另购的补样在自己的现金收据中分版列数。</p>${b("重放小宁的权益与纠错账例", "guide-start", "btn", 'data-v="evidence"')}${comparisonNote()}</details>`}</aside></main>`
  );
}
