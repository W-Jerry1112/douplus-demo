import {runLinks} from "./run-view.mjs";
import {compareCharts} from "./charts.mjs";
import { advice, adviceCard } from "./ai-advice.mjs";
import { icon as I } from "./icons.mjs";
import {
  b,
  fold,
  money,
  pair,
  receiptQuestions,
  topBar,
  routeNames,
  pathMenu,
  sceneTabs,
} from "./ui-kit.mjs";
import { summarySentences } from "./story.mjs";

export function entrance() {
  const descriptions = {
    free:["phone","从创作者发布、推广，到观众观看、收藏，一起走完。"],
    sop:["layers","个人、达人、MCN、商家、机构与观众，用同一套步骤投放。"],
    results:["chart","看反馈提速、有效观众增长，以及这套方法带来的改变。"],
    business:["activity","看收入、利润、自费意愿和实际付款的提升。"],
  };
  const cards=Object.entries(routeNames).map(([id,title])=> {
    const [icon,description]=descriptions[id];
    return b(`<span class="route-ico">${I(icon,22)}</span><span><strong>${title}</strong><small>${description}</small></span>${I("arrow",18)}`,"route","entry-choice "+(id==="free"?"featured":""),`data-v="${id}"${id==="free"?' data-origin="author"':""}`);
  }).join("");
  return `<main class="entry">
    <div class="entry-top"><span class="path-brand">${I("sound",21)} DOU+ 明白投</span><span>交互 Demo · 模拟数据</span>${pathMenu("home")}</div>
    <section class="entry-hero"><div class="entry-copy"><p class="entry-kicker">从一次创作，到一笔值得的推广</p><h1>看懂再投，<br>每一步都有依据。</h1><p class="entry-lead">先体验创作者与观众的选择，再看通用流程、效果提升和经营结果。</p></div><figure><img src="assets/radio-original.webp" alt="修好后的旧收音机"><figcaption>跟着小宁，走完发布与推广</figcaption></figure></section>
    <div class="entry-routes">${cards}</div>
  </main>`;
}
const p100 = (x, n = 1) => (x * 100).toFixed(n) + "%";
const fmtPP = (x) => (x * 100).toFixed(2) + " 点";
export function ratingRows(score, rules, life = false) {
  const ref = life ? rules.lifeReference : rules.reference;
  return compareCharts(["维度","这条作品","同类参考"],["点赞","收藏","推荐","有效转发"].map((t,i)=>[t,p100(score.totals[i]/score.n),p100(ref[i])]));
}
export function ratingDetail(score, rules, life = false) {
  const ref = life ? rules.lifeReference : rules.reference,
    weights = life ? rules.equal : rules.weights;
  return (
    pair(
      "同一批观众・每类最多一次",
      score.totals.join(" / ") + " 人，分母 " + score.n,
    ) +
    pair("四种动作权重", weights.map((x) => x.toFixed(2)).join(" / ")) +
    pair("加权均值", score.mean.toFixed(4)) +
    pair(
      "95% 区间 / 资格门槛",
      "[" +
        score.lo.toFixed(4) +
        ", " +
        score.hi.toFixed(4) +
        "] / " +
        score.cut.toFixed(3),
    ) +
    pair("等权影子分 · 同样本平权复算", score.equal.toFixed(4)) +
    pair(
      "有效观看 / 负反馈单侧上界",
      p100(score.watch) + " / " + p100(score.negUpper, 2),
    ) +
    `<p>每名合格首见者保留完整动作组合估不确定性。四项同类参考为 ${ref.map((x) => p100(x)).join("、")}。</p>`
  );
}
const resultTile = (f) =>
  `<div class="story-result"><small>${I("check", 14)} 本步结果</small><strong>${f.number}</strong><span>${f.unit}</span><p>${f.result}</p></div>`;
function phoneBody(f, t, cfg) {
  const w = f.work,
    photo = `<figure class="story-film"><video src="assets/${w.media}.mp4" poster="assets/${w.media}.webp" controls playsinline muted preload="metadata"></video><figcaption>@${w.handle} · ${w.title}</figcaption></figure>`;
  if (t.audiencePreview && t.optedOut)
    return '<div class="story-fact"><h3>已跳过这条推广</h3><p>本次观众回放会避开这条作品的推广。订单按刚才的收据结算。</p></div>';
  if (t.audiencePreview)
    return `<figure class="story-film public-film"><video src="assets/${w.media}.mp4" poster="assets/${w.media}.webp" playsinline controls muted></video><figcaption>推广 · @${w.handle}</figcaption></figure>${fold("为什么看到这条推广", "<p>来自刚才模拟订单的一次已送达展示。观众可以撤回偏好，回放不会再次扣款。</p>" + b("不再看本作推广", "story-hide", "btn wide"))}`;
  if (t.kind === "viewer") {
    const s = t.done ? f.after : f.before;
    if (f.index === 0 || f.index === 2)
      return (
        photo +
        (f.index === 2
          ? pair(
              "本次入口",
              "收藏夹 · 已主动回看 " + (s.revisits.radio ?? 0) + " 次",
            )
          : "")
      );
    return (
      `<div class="story-work"><img src="assets/${w.media}.webp" alt="原片"><div><b>${w.title}</b><small>@${w.handle}</small></div></div>` +
      (f.index === 1
        ? pair(
            "我的收藏",
            s.reactions.radio?.save ? "已收藏，可以回看" : "尚未收藏",
          )
        : pair("我的关注", s.following[w.handle] ? "已关注小宁" : "尚未关注"))
    );
  }
  const s = t.done ? f.after : f.before;
  switch (f.index) {
    case 0:
      return (
        photo +
        (s.auth
          ? w.directions.map((d, i) => pair(w.timestamps[i], d)).join("")
          : "") +
        pair("原片权限", s.auth ? "已由小宁授权" : "等待小宁确认")
      );
    case 1:
      return (
        `<div class="phone-brief">平台出这一轮资源，让陌生人先看到同一条原片。</div>` +
        pair(
          "首批分派",
          t.done
            ? f.after.sample.assigned.toLocaleString("zh-CN") + " 人"
            : "等待开启",
        ) +
        pair(
          "用于比较的人",
          t.done
            ? f.after.sample.n.toLocaleString("zh-CN") + " 人"
            : "每人首次合格展示一次",
        )
      );
    case 2:
      return (
        ratingRows(f.score, cfg.rules) +
        fold("查看技术依据", ratingDetail(f.score, cfg.rules))
      );
    case 3: {
      const ex = f.after.experiments.at(-1);
      return (
        pair("原片、标题、封面", "全部锁定") +
        w.directions
          .map((d, i) => pair(i === 0 ? "方向 A" : "方向 B", d))
          .join("") +
        pair("对照", "正常分发，保留原有推荐") +
        (t.done
          ? fold(
              "查看方向试验数据",
              ex.arms
                .map((a) =>
                  pair(
                    a.name,
                    `分派 ${a.n} · 直接观看 ${a.v} · 全来源观看 ${a.y}`,
                  ),
                )
                .join("") +
                pair(
                  "A 减 B · 95% 区间",
                  fmtPP(ex.ci.lo) + " 至 " + fmtPP(ex.ci.hi),
                ),
            )
          : "")
      );
    }
    case 4: {
      const o = f.after.orders.at(-1);
      return (
        pair("事前现金上限", money(o.cash.cap)) +
        pair("买到的单位", "每位独立有效观看 " + money(o.unit)) +
        (t.done
          ? fold("按六个问题读收据", receiptQuestions(o)) +
            b("切到观众看这次推广", "story-observe", "btn wide", "", "eye")
          : "")
      );
    }
    case 5:
      return (
        cfg.demo.referenceExperiment.arms
          .map((a) =>
            pair(
              a.name,
              a.y.toLocaleString("zh-CN") +
                " / " +
                a.n.toLocaleString("zh-CN") +
                " 位有效观看",
            ),
          )
          .join("") +
        pair("样本范围", "已排除本作者、本原片") +
        (t.done
          ? fold(
              "查看技术依据",
              pair("95% 区间", fmtPP(f.proof.lo) + " 至 " + fmtPP(f.proof.hi)) +
                pair("判断日期", "第 " + s.day + " 天，独立窗口已成熟"),
            )
          : "")
      );
    case 6: {
      const g = f.after.grants.C,
        o = f.after.orders.at(-1);
      return (
        pair("本作纯推广额度", money(g.issued) + " · 可拆用") +
        pair("平台履约预留", money(g.reserve) + " · 单独占用预算") +
        (t.done
          ? pair(
              "初验核销 / 剩余",
              money(g.used) + " / " + money(g.available),
            ) + fold("查看额度收据", receiptQuestions(o))
          : pair("本单现金上限", money(o.cash.cap)))
      );
    }
    default: {
      const o = s.orders.at(-1),
        g = s.grants.C;
      return (
        pair("当前收据", "v" + o.versions.length) +
        pair(
          "本作净用 / 可用余额",
          money(g.used) + " / " + money(g.available),
        ) +
        (t.done
          ? b("再次送达同一纠错回调", "story-repeat", "btn wide") +
            (t.repeated
              ? '<p class="inline-status">回调已识别。收据仍为 v2，金额保持原值。</p>'
              : "") +
            fold(
              "比较两版收据",
              o.versions
                .map((v) => pair("v" + v.version, "额度净用 " + money(v.netC)))
                .join(""),
            )
          : "")
      );
    }
  }
}
const authorPhases = [
  { name: "看懂作品", range: [0, 2], detail: "授权原片 · 免费试看 · 四维评分" },
  { name: "试准方向", range: [3, 3], detail: "同一条原片，比较两个推广方向" },
  { name: "看清交付", range: [4, 5], detail: "现金订单 · 独立证据" },
  { name: "用好额度", range: [6, 7], detail: "零现金下单 · 错账退回" },
];
const plainTitles = [
  "先确认：这条片可以怎么用",
  "不先花钱，给陌生观众试看",
  "不只看点赞，看四种真实认可",
  "同一条片，试试哪类人更合适",
  "20 元预算，只为有效交付付款",
  "发额度前，再看一份独立证据",
  "不充值，也能用额度安排推广",
  "发现重复交付，把钱退回原处",
];
const plainDifferences = [
  "作者先确认原片和两个可解释的推广方向，不是把作品交给黑箱。",
  "平台先出一小轮资源，让陌生观众看原片，不要求作者先花钱赌结果。",
  "点赞、收藏、推荐、有效转发分别解释不同认可，同时检查观看质量和负反馈。",
  "只改变观众匹配方向，原片、标题、封面不变；分不清就明说，不强行选赢家。",
  "下单前先约定买什么，实际有效交付多少才结算多少，未用预算释放。",
  "不因这一条片数据好就直接发额度，还要查看排除本片的同类独立对照。",
  "获得的是可拆用的本作推广额度，不是现金，也不能提现；本单现金始终为 0 元。",
  "迟到发现的无效交付能退回原额度；同一通知重复到达，也不会重复退款。",
];
function authorSummary(book) {
  const score = book[2].score;
  return `<section class="summary-block"><h2>从问题到答案</h2><div class="summary-map"><article><h3>1. 当前有什么问题？</h3><p>这里要验证的是，已有实时数据、受众报告和 AI 辅助时，作者是否仍需要把选择、费用与纠错证据连起来。</p></article><article><h3>2. 用户真正要什么？</h3><p>不是更多曲线，而是三个答案：谁适合看、钱买到了什么、出问题能不能退。</p></article><article><h3>3. 方案怎样解决？</h3><p>在这组专业账例里，先用独立首探取得作品资格，再按需要提供试方向的探索权或可拆用的推广额度；现金始终可以直接推广。</p></article><article><h3>4. 产品形式怎样改变？</h3><p>作品工作台把作者选定的版本、投向、约定目标和结果连接起来。权益订单和现金订单沿用可核对的收据。</p></article></div></section>
  <section class="summary-block"><h2>完整流程，就是刚才的四个阶段</h2><ol class="summary-flow">${authorPhases.map((p, i) => `<li><b>${i + 1}. ${p.name}</b><span>${p.detail}</span></li>`).join("")}</ol><p class="summary-note">现金直推不必先参加首探；首探和额度是新增选择，不是强制门槛。两种 A/B 分别测“推给谁”和“哪个内容版本更好”。</p></section>
  <section class="summary-block"><h2>评分怎么用？</h2><p class="summary-copy">同一批 1,000 位合格陌生首见观众中，分别统计点赞、收藏、推荐和有效转发。维修类示例权重为 0.15、0.40、0.25、0.20，收藏权重高是因为教程更需要日后找回；其他题材要重新校准，生活类先用等权。</p><div class="summary-formula"><span>四维加权均值</span><b>${score.mean.toFixed(4)}</b><span>再与同类门槛比较，并检查有效观看、负反馈和样本区间</span></div><p class="summary-note">通过只代表“值得继续测试”，不代表一定涨粉、复购或盈利。付费和变现不参与质量评分，避免有钱作品更容易拿权益。</p></section>
  <section class="summary-block"><h2>价值和创新在哪里？</h2><div class="summary-value"><article><b>对作者</b><p>少盲投，知道每笔预算买到什么；额度可拆用，错账有去处。</p></article><article><b>对观众</b><p>推广有明示、可跳过，重复和无效交付不拿表面数据充数。</p></article><article><b>对平台</b><p>把有限扶持预算给有证据的作品，并预留履约与风险成本。</p></article></div><p class="summary-note">创新不在某个孤立分数，而在“免费首探＋四维证据＋按用途分配 R/C＋统一收据＋迟到纠错”形成闭环。</p></section>
  <section class="summary-block future-block"><h2>现在能演示什么，以后接什么？</h2><div class="summary-future"><article><b>本轮 · 模拟 AI</b><p>从获准原片提出推广方向、时间码和报告草稿。作者可接受、编辑或拒绝；AI 不能改分、发权益、调预算、扣费或裁决。</p></article><article><b>未来 · 抖音 CLI</b><p>当前未接入。计划在取得许可后只读指定作品和订单的聚合结果，用于配对分析及收据核对。缺字段就显示缺失，不能直接控制真实流量、官方额度或支付。</p></article><article><b>未来 · 真实服务</b><p>在平台许可下接入内容理解、独立样本、库存、支付和人工复核。官方看片、账号评估须先证明准确性和纠错成效，再逐步灰度。</p></article></div></section>`;
}
export function storyView(t, book, cfg) {
  if (t.index === book.length) {
    const author = t.kind === "author";
    const lines = author ? summarySentences : [
      "观众可以从推荐认识作品，从收藏主动回来。",
      "收藏、回看与关注各有自己的记录，观众随时可撤回选择。",
      "这些模拟互动保存在本机，你可以随时回到作品修改选择。",
    ];
    return topBar("story", "抖音模拟场景") + sceneTabs(author ? "author" : "viewer") + `<main class="story-summary"><span class="eyeline">${author ? "从痛点到完整闭环" : "观众侧体验"}</span><h1>${author ? "现在，这套方案讲清楚了" : "观众始终保有选择权"}</h1>${lines.map((x) => "<p>" + x + "</p>").join("")}${author ? authorSummary(book) : '<section class="summary-block"><h2>怎样再次找到这条作品？</h2><p class="summary-copy">在收藏夹打开这条作品，或在关注列表找到小宁。看到标有推广的作品时，也可以选择今后跳过。</p></section>'}${runLinks()}<div class="summary-actions">${b("下一步 · 查看本次结果","story-continue","primary")}${b(author ? "从作者视角亲手操作" : "进入手机自己操作", "route", "primary", 'data-v="free"' + (author ? ' data-origin="author"' : ""))}${b("验证结果", "route", "btn", 'data-v="results"')}${b("重播", "story-restart", "textbtn")}${b("上一步", "story-prev", "textbtn")}${b("返回首页", "route", "textbtn", 'data-v="home"')}</div></main>`;
  }
  const f = book[t.index],
    author = t.kind === "author",
    step = "第 " + (t.index + 1) + "／" + book.length + " 步",
    last = t.index === book.length - 1,
    phase = author ? authorPhases.findIndex((p) => f.index >= p.range[0] && f.index <= p.range[1]) : 0,
    phaseName = author ? authorPhases[phase].name : "观众体验",
    title = author ? plainTitles[f.index] : f.title,
    difference = author ? plainDifferences[f.index] : "观众自己决定看、藏、荐、转和关注，所有选择都可以撤回。";
  const ai = author && t.done && f.index < 2 ? adviceCard(advice(f.index === 0 ? "direction" : "sample", { w: f.work, s: f.after, cfg, score: f.score }), t.notes, t.editingAI) : "";
  const prompts = `<dl class="story-prompts"><div><dt>为什么做</dt><dd>${f.why}</dd></div><div><dt>点哪里</dt><dd>手机底部「${f.target}」。${f.reason}</dd></div><div><dt>数字说明什么</dt><dd>${f.meaning}</dd></div><div><dt>接下来</dt><dd>${f.next}</dd></div></dl>`;
  const phasebar = author ? `<ol class="story-phases" aria-label="方案的四个阶段">${authorPhases.map((p, i) => `<li class="${i === phase ? "active" : i < phase ? "passed" : ""}" ${i === phase ? 'aria-current="step"' : ""}><b>${p.name}</b><span>${p.range[1] - p.range[0] + 1} 步</span></li>`).join("")}</ol>` : "";
  return topBar("story", "抖音模拟场景") + sceneTabs(author ? "author" : "viewer") + `<main class="story-stage" data-kind="${t.kind}" data-step="${f.index + 1}" data-done="${t.done}" data-auto="${t.auto}">
    <div class="story-handset"><div class="device"><div class="phone story-phone"><div class="story-phone-head">${I(author && !t.audiencePreview ? "camera" : "eye", 16)}<span>${t.audiencePreview ? "观众视角" : f.page}</span><small>本地模拟</small></div>
    <div class="story-scroll">${t.done && !t.audiencePreview ? resultTile(f) : ""}${ai}${phoneBody(f, t, cfg)}</div>
    <div class="story-target"><div class="viewer-advance">${b("下一步","story-continue","focus-target")}<small>${t.audiencePreview?"返回作者收据":t.done?last?"完成导览，查看总结":"查看下一个环节":f.target}</small></div><details class="legacy-story-action"><summary>本步操作</summary>${t.audiencePreview ? b("返回作者收据", "story-return", "focus-target") : t.done ? b(last ? "查看完整方案总结" : "下一步", "story-next", "focus-target ready") : b(f.target, "story-apply", "focus-target", 'aria-describedby="why-target"')}</details></div></div></div></div>
    <section class="story-coach"><div class="coach-head"><span>${phaseName} · ${step}</span><span>${author ? "小宁 · 修旧收音机" : "观众支线"}</span></div>${phasebar}<div class="story-progress" aria-hidden="true">${book.map((_, i) => `<i class="${i <= f.index ? "filled" : ""}"></i>`).join("")}</div><h1>${title}</h1><p class="story-goal"><b>这一步要做什么</b>${f.goal}</p><div class="story-difference"><b>这一环节能解决什么问题</b><span>${difference}</span></div><div class="guide-reason-grid"><article><small>设计想法</small><p>${f.why}</p></article><article><small>带来的帮助</small><p>${f.meaning}</p></article></div><p class="story-action-hint">${t.done ? "结果已经显示在手机里。核对后点底部「下一步」。" : "只需点手机底部的高亮按钮，不需要填写参数。"}</p>
    <details class="coach-details" ${t.expanded ? "open" : ""}><summary>技术原理与规则（选看）</summary><div id="why-target">${prompts}</div></details>
    <div class="story-controls">${b("下一步","story-continue","primary")}${b("上一步", "story-prev", "btn", f.index === 0 ? "disabled" : "")}${b(t.auto ? "暂停自动播放" : t.played ? "继续自动播放" : "自动播放", "story-auto", "btn", 'aria-pressed="' + t.auto + '"', t.auto ? "pause" : "play")}${b("重播", "story-restart", "textbtn")}${b("退出", "route", "textbtn", 'data-v="home"')}</div>
    </section></main>`;
}
