import {standardMethod} from "./standard-view.mjs";
import {compareCharts} from "./charts.mjs";
import { b, fold, topBar, resultTabs } from "./ui-kit.mjs";
const f = (n, d = 2) => n.toFixed(d).replace(/^-/, "−");
const rate = (n) => f(n * 100) + "%";
const names = [
  "甲 · 常规",
  "乙 · 首探＋探索权",
  "丙 · 首探＋纯额度",
  "丁 · 可混付额度",
];
export function decisionNumbers(cfg, res) {
  const base = res.scenarios.base,
    groups = base.mean,
    c = groups[2],
    rb = cfg.trial.riskBudget;
  const fee = c.cash - (c.profit + c.cost),
    all = Object.values(res.scenarios);
  const lot = base.lotReserve,
    review = rb.publicReservePerLot,
    incident = lot * rb.riskRate;
  return {
    base,
    groups,
    c,
    fee,
    allNegative: all.every((s) => s.profit.mean < 0),
    meanGap: base.contrast.mean * 100,
    lot,
    review,
    incident,
    budget: rb.signedLots * (lot + review + incident),
  };
}
export const figureNotes = [
  [
    "sample-time",
    "多久才能拿到首批可用样本？",
    "甲、乙、丙、丁全部入组作者，单位为天，45 天未达到 300 人按 45 天计。各条为同一基准合成世界 120 次均值，未画区间。共同首探值得先量等待、覆盖和成本，具体提速要用真实先导验证。",
  ],
  [
    "ceiling",
    "两轨差接近零，可以认为等效吗？",
    "丙减乙，分母限分派前双轨均适用的作者，单位为百分点。上行是首轮合成试验允许市场内相关的保守 95% 区间，下行是 120 次合成差值的中间 95% 分位，两者含义不同。旧门槛要求下界超过 5 点，本次不足以选出优胜轨道。",
  ],
  [
    "waterfall",
    "钱进来了，净贡献为什么还为负？",
    "基准合成丙组，每位入组作者的元数，120 次均值，无区间。起点为作者现金净付，依次扣支付成本、履约、人工复核和库存挤出，终点是商业净贡献。额度面额不作收入。预算方应分别验收生态成本与商业盈亏。",
  ],
  [
    "stress",
    "换一个世界，还值得继续吗？",
    "七个合成世界各比较丙与甲，含共同首探和额度的整套干预。每行给出每位入组作者的有效观众差和净贡献差，为 120 次均值，无置信区间。匹配反向会损失有效观众，七个世界均未打平，可据此识别停止条件。",
  ],
];
export function decisionView(cfg, res, ui, operating, source="") {
  const d = decisionNumbers(cfg, res),
    { base, groups, c } = d;
  const r = res.scenarios[ui.scenario] ?? base;
  const lots = ui.riskLots ?? cfg.trial.riskBudget.signedLots,
    cap = ui.ecoCap ?? cfg.rules.ecoCap;
  const total = lots * (d.lot + d.review + d.incident);
  const waitReduction = (1 - groups[1].days / groups[0].days) * 100;
  const viewerGrowth = (groups[2].watch / groups[0].watch - 1) * 100;
  const cards = [
    ["首批反馈", "等待时间缩短", f(waitReduction,1)+"%", f(groups[0].days)+" 天 → "+f(groups[1].days)+" 天"],
    ["有效观众", "每位作者多触达", "+"+f(base.watch.mean)+" 人", f(groups[0].watch)+" 人 → "+f(groups[2].watch)+" 人"],
    ["资源效率", "每增加一位有效观众", "¥"+f(base.ecoCost,3), "对应首探＋额度组合的资源成本"],
  ];
  const cash = operating?.result.worlds.base.total;
  const business = cash ? `<section class="result-section"><div class="result-section-head"><div><small>30 天经营模拟 · 10,000 个出资主体</small><h2>更清楚的决策，带来更多自费投放</h2></div>${b("查看盈利与意愿","route","btn",'data-v="business"')}</div><div class="result-strip">
    <article><span>现金实收提升</span><strong>+${f((cash.ai.net/cash.current.net-1)*100,2)}%</strong><p>¥${(cash.current.net/100).toLocaleString("zh-CN")} → ¥${(cash.ai.net/100).toLocaleString("zh-CN")}</p></article>
    <article><span>自费意愿提高</span><strong>+${f((cash.ai.intent-cash.current.intent)/cash.ai.n*100,2)} 个百分点</strong><p>${f(cash.current.intent/cash.current.n*100,2)}% → ${f(cash.ai.intent/cash.ai.n*100,2)}%</p></article>
    <article><span>增加实际付款主体</span><strong>+${cash.ai.buyers-cash.current.buyers} 人</strong><p>${cash.current.buyers} 人 → ${cash.ai.buyers} 人</p></article>
  </div></section>` : "";
  const diagrams = figureNotes
    .map(
      ([id, title, caption]) =>
        `<figure class="decision-figure"><h3>${title}</h3><img src="data/decision-${id}.svg" alt="${title}"><figcaption>${caption}</figcaption></figure>`,
    )
    .join("");
  const tables = compareCharts(["指标",...names],[
 ["首样等待天",...groups.map(g=>f(g.days))],
 ["全体达标",...groups.map(g=>rate(g.goal))],
 ["作者现金净付",...groups.map(g=>f(g.cash,3))],
 ["实际资源成本",...groups.map(g=>f(g.cost,3))],
 ["商业净贡献",...groups.map(g=>f(g.profit,3))]
 ])+"<h3>七个世界 · 同口径对照</h3>"+compareCharts(["指标",...Object.values(res.scenarios).map(s=>s.name)],[
 ["适格层达标差 · 丙减乙百分点",...Object.values(res.scenarios).map(s=>f(s.contrast.mean*100,3))],
 ["有效观众差 · 丙减甲每作者",...Object.values(res.scenarios).map(s=>f(s.watch.mean))],
 ["成本差 · 元每作者",...Object.values(res.scenarios).map(s=>f(s.cost.mean))],
 ["元／新增人",...Object.values(res.scenarios).map(s=>s.ecoCost==null?"无正增量":f(s.ecoCost,3))],
 ["净贡献差 · 元每作者",...Object.values(res.scenarios).map(s=>f(s.profit.mean))]
 ]);
  const records = `<div class="result-records">
    <p>机制模拟 · ${res.version} · 种子 ${res.seed} · 7 种情景，每种 ${res.reps} 次。首样等待按 45 天窗口计，比较常规分发与共同首探；有效观众比较首探加额度与常规分发。</p>
    ${tables}
    ${fold("查看四张原始图",`<div class="figure-grid">${diagrams}</div>`)}
    <label class="field">切换机制情景<select id="science-scenario">${Object.entries(res.scenarios).map(([key,v])=>`<option value="${key}" ${key===ui.scenario?"selected":""}>${v.name}</option>`).join("")}</select></label>
    <p id="world-verdict">${r.name} · 有效观众差 ${f(r.watch.mean)} 人／作者，净贡献差 ${f(r.profit.mean)} 元／作者。${r.ecoCost==null?"无正增量。":"资源成本 "+f(r.ecoCost,3)+" 元／新增人。"} 净贡献差中间 95% 范围为 [${f(r.profit.lo)}, ${f(r.profit.hi)}] 元／作者。</p>
    <details class="fold"><summary>预算试算</summary><form id="assumptions"><label>资源成本上限（元／新增人）<input name="eco" type="number" step=".01" min=".01" max="10" value="${cap.toFixed(2)}" required></label><label>签发额度档数<input name="lots" type="number" step="1" min="0" max="10000" value="${lots}" required></label>${b("重算预算","assume","btn")}</form><p id="assumption-result">${lots} 档 × ${f(d.lot)} 元履约 ＋ ${f(lots*d.review)} 元复核 ＋ ${f(lots*d.incident)} 元故障准备 ＝ <b>${total.toLocaleString("zh-CN",{maximumFractionDigits:2})} 元</b>。基准资源成本${base.ecoCost<=cap?"低于":"高于"}所设 ${f(cap)} 元预算线。</p></details>
    <p>适格层的丙减乙均值为 ${f(d.meanGap,3)} 点，首次市场区间 [${f(base.first.primary.lo*100)}, ${f(base.first.primary.hi*100)}] 点。零附近差值对应达标率接近满分的指标。各组的现金、履约和库存成本按完整账表列出。</p>
    <p><a href="data/config.json" download>下载配置</a> · <a href="data/results.json" download>下载机制结果</a></p>
  </div>`;
  return topBar("results","结果验证",false)+`<main class="decisions results-overview">
    ${resultTabs("results")}${source}
    <header class="decision-head"><p class="eyeline">结果验证 · 基准模拟</p><h1>反馈更快，推广更有依据。</h1><p>从拿到首批反馈，到选人群、付费和复盘，看这套方法带来的提升。</p></header>
    <section class="decision-cards" aria-label="三项核心结果">${cards.map(([k,title,v,desc],i)=>`<article class="decision-card tone-${i}"><small>${k}</small><h2>${title}</h2><strong>${v}</strong><p>${desc}</p></article>`).join("")}</section>
    <p class="result-caption">45 天机制模拟 · 取得 300 位合格首见的等待时间 · 首探＋额度的有效观众增长 ${f(viewerGrowth,1)}%</p>
    <section class="result-section"><div class="result-section-head"><h2>一次投放，多了哪些帮助？</h2></div>
    <div class="result-benefits"><article><h3>先小额试，再决定</h3><p>两个开头、两类人群分别比较。AI 给出片段依据，点击建议直接看报价。</p></article><article><h3>一笔钱，有一份明细</h3><p>按合格交付计费，逐组查花费。未用预算释放，重复交付原路退回。</p></article><article><h3>从个人到机构，都能用</h3><p>六种投放身份共用流程，客户项目独立限额，观众可自费帮投。</p></article></div>
    </section>
    ${business}${standardMethod(operating?.validation)}
    <details class="fold result-detail" data-detail="mechanism" ${ui.details?.mechanism?"open":""}><summary>完整数据与计算依据</summary>${records}</details>
  </main>`;
}
