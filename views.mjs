import { campaignState } from "./campaign.mjs";
import {runLinks} from "./run-view.mjs";
import { compareCharts, intervalChart } from "./charts.mjs";
import { campaignContent, phaseInfo, sourceFacts } from "./campaign-view.mjs";
import { videoFor, variantLabel, yuan } from "./campaign-data.mjs";
import { icon as I } from "./icons.mjs";
import {
  fmt,
  evaluate,
  summary,
  crossAvailable,
  directionProof,
} from "./rules.mjs";
import { ratingRows, ratingDetail } from "./story-view.mjs";
import { advice, adviceCard, directionMemo } from "./ai-advice.mjs";
import { hasPublicDelivery } from "./perspectives.mjs";
import {
  esc,
  b,
  glossary,
  fold,
  pair,
  receiptQuestions,
  pathMenu,
  sceneTabs,
} from "./ui-kit.mjs";
const pct = (v, n = 1) =>
  Number.isFinite(v) ? (100 * v).toFixed(n) + "%" : "—";
const pp = (v) => (v * 100).toFixed(2) + " 点";
const tag = (s, kind = "") => `<span class="tag ${kind}">${s}</span>`;
const note = (t) => `<p class="note">${t}</p>`;
const line = (title, value) =>
  `<div class="kv"><span>${title}</span><b>${value}</b></div>`;
const title = (t, ico) => `<h3>${ico ? I(ico, 17) : ""}${t}</h3>`;
const link = (t, to, ico, sub = "") =>
  b(
    `<span class="link-icon">${I(ico, 18)}</span><span>${t}<small>${sub}</small></span>${I("next", 15)}`,
    "page",
    "list-link",
    `data-v="${to}"`,
  );
const image = (w) => `assets/${w.media}.webp`;
const startTime = (range) => range.split("–")[0];
const startSeconds = (range) => {
  const [m, s] = startTime(range).split(":").map(Number);
  return m * 60 + s;
};
const money = (n) => "¥" + fmt(n ?? 0);
const feedSources = {
  feed: [
    "推荐说明",
    "普通作品推荐",
    "你正在浏览本地演示作品流。可以划到下一条，也可以收藏作品或关注作者。",
  ],
  saved: [
    "收藏回看",
    "从收藏夹打开",
    "你主动打开了之前收藏的原片。可以在这里再次观看，或撤回收藏。",
  ],
  following: [
    "来自关注",
    "从关注列表打开",
    "你从已关注作者的公开作品中选择了这条视频。作者主页上可随时取消关注。",
  ],
  publicProfile: [
    "作者作品",
    "从作者主页打开",
    "你在作者的公开作品中选择了这条原片。",
  ],
  promotion: [
    "推广 · 查看说明",
    "作者发起的作品推广",
    "这条作品来自本地模拟订单中已送达的一次展示。你可以划走，也可以选择今后跳过这条作品的推广。",
  ],
};
export function view(ctx) {
  const { cfg, s, viewer, w, ui } = ctx;
  const isViewer = ui.role === "viewer";
  const score = s ? evaluate(s.sample, cfg.rules, s.id === "life") : null;
  const R = s?.grants.R,
    C = s?.grants.C;
  const social = viewer.reactions[w.id] ?? {};
  const source = feedSources[ui.feedSource];
  const savedWorks = cfg.demo.works.filter(
    (work) => viewer.reactions[work.id]?.save,
  );
  const followedWorks = cfg.demo.works.filter(
    (work) => viewer.following[work.handle],
  );
  const old = ui.mode === "old";
  const pro = !isViewer && !old && ui.pro;
  const advise = (kind, order) =>
    adviceCard(
      advice(kind, {
        w,
        s,
        cfg,
        score,
        form: ui.form,
        order,
        variant: ui.variant,
      }),
      ctx.notes,
      ui.editingAI,
    );
  const memo = () => directionMemo(ctx.notes);
  const level = () =>
    old
      ? ""
      : b(
          pro ? "专业模式" : "简洁模式",
          "level",
          "level-toggle",
          'aria-label="切换简洁模式和专业模式" aria-pressed="' + pro + '"',
        );
  const guideCard = () =>
    old && !isViewer
      ? b(
          "查看公开能力与原型设定",
          "page",
          "quiet-link",
          'data-v="settings"',
          "info",
        )
      : b(
          isViewer ? "看观众四步体验" : "跟着小宁从发布走到复盘",
          "guide-start",
          "quiet-link",
          'data-v="' + (isViewer ? "viewer" : "author") + '"',
          "play",
        );
  const nextAction = () => {
    if (ui.mode === "old")
      return {
        title: "开一笔现金推广，和明白投做对照",
        text: "这是当前机制对照模式。选择目标、预算并下单，随后查看交付明细。",
        label: "去开现金推广单",
        page: "order",
      };
    if (!s.auth)
      return {
        title: "先确认原片和授权范围",
        text: "只需一条满意的原片。确认后，可以免费试给陌生观众，也可以直接现金推广。",
        label: "第 1 步 · 授权原片",
        page: "authorization",
      };
    if (!s.sample)
      return {
        title: "先让一小批陌生观众看看",
        text: "平台承担这一轮测试资源，不需要先充值。看完结果再决定是否继续。",
        label: "第 2 步 · 开始免费首探",
        page: "evidence",
      };
    if (score?.status === "不足" && !s.supplement)
      return {
        title: "样本还不够，免费补一次",
        text: "只能按预先约定补样一次，不会为了得到好结果一直重抽。",
        label: "去完成一次补样",
        page: "evidence",
      };
    if (!R && !C)
      return {
        title:
          score?.status === "通过"
            ? "根据目的，选择一种推广资源"
            : "本轮证据不足，也可以直接现金推广",
        text:
          score?.status === "通过"
            ? "方向不清就领探索权；想自主安排推广，则要有同类独立证据后领取额度。"
            : "权益未发放，不扣款。你可以退出、核对证据，或自愿开一笔现金单。",
        label:
          score?.status === "通过"
            ? "第 3 步 · 选择探索权或额度"
            : "查看证据与可选资源",
        page: "wallet",
      };
    if (R?.available)
      return {
        title: "用同一条原片比较两个方向",
        text: "可以 A/B 平分，也可以只试一个；标题和封面不变，避免把内容差异误当方向效果。",
        label: "继续 · 开始方向测试",
        page: "wallet",
      };
    if (!s.proof)
      return {
        title: "方向已试，再核验一份同类独立证据",
        text: "这份证据会排除本作者和本原片。它决定能否领取额度，但不会假装证明本片一定有效。",
        label: "继续 · 核验额度条件",
        page: "wallet",
      };
    if (!C)
      return {
        title: "领取本作的 8 元推广额度",
        text: "额度只用于站内获准推广，不能提现。平台会同时预留履约和风险预算。",
        label: "继续 · 领取本作额度",
        page: "wallet",
      };
    const cOrder = s.orders.findLast((o) => o.fund === "C");
    if (cOrder)
      return {
        title: cOrder.corrected
          ? "纠错完成，核对最终余额"
          : cOrder.status === "运行中"
            ? "验收额度订单"
            : "检查迟到重复与原路退款",
        text: cOrder.corrected
          ? "收据已更新，退回额度仍可按原范围继续使用。"
          : "在收据里验收实际交付，再模拟迟到无效项，看额度怎样退回原批次。",
        label: "第 5 步 · 查看额度收据与纠错",
        page: "receipts",
      };
    if (C.available)
      return {
        title: "用已到账额度开一笔推广",
        text: "额度可以拆用，默认现金 0 元。下单前先看清楚验收单位和金额上限。",
        label: "第 4 步 · 用额度下单",
        page: "wallet",
      };
    if (s.orders.length)
      return {
        title: "验收订单，打开证据收据",
        text: "核对实际交付、净扣、剔除和退款；发现迟到重复时，可模拟原路冲正。",
        label: "第 5 步 · 查看订单收据",
        page: "receipts",
      };
    return {
      title: "查看本片证据和下一步选择",
      text: "权益状态会在这里更新，不会因为看过一次数据就自动扣费。",
      label: "查看可用推广资源",
      page: "wallet",
    };
  };
  const nextCard = () => {
    const n = nextAction();
    return `<section class="next-card"><span>推荐下一步</span><h3>${n.title}</h3><p>${n.text}</p>${b(n.label, "page", "primary wide", `data-v="${n.page}"`, "arrow")}</section>`;
  };
  const gateValues = s
    ? [
        s.auth ? "授权已确认" : "待授权",
        score?.status ?? "等待首探",
        s.proof ? "可选额度" : R ? "探索方向" : "待选择",
        s.risk !== "clear"
          ? "复核中"
          : !s.flags.inventory
            ? "库存候补"
            : C || R
              ? "已预留"
              : "待签发",
      ]
    : [];
  const gates = () =>
    `<div class="gates">${["能不能服务", "证据够不够", "选哪种资源", "平台能兑现吗"].map((x, i) => `<div><i class="${[s.auth, score?.status === "通过", s.proof || R, C || R][i] ? "done" : ""}">${i + 1}</i><span>${x}<small>${gateValues[i]}</small></span></div>`).join("")}</div>`;
  const rows = (works, action = "scene", origin = "feed") =>
    works
      .map((x) =>
        b(
          `<img src="${image(x)}" alt=""><span><strong>${isViewer || old || !pro ? x.title : x.label}</strong><small>${isViewer || old || !pro ? "@" + x.handle : x.desc}</small></span>${x.id === w.id ? '<i class="selected-dot"></i>' : ""}`,
          action,
          "scene-row " + (x.id === w.id ? "selected" : ""),
          `data-v="${x.id}" data-origin="${origin}"`,
        ),
      )
      .join("");
  const sceneRows = () => rows(cfg.demo.works);
  const roleSwitch = () =>
    `<div class="perspective-switch" role="group" aria-label="演示视角">${[
      ["viewer", "观众视角", "eye"],
      ["author", "作者视角", "camera"],
    ]
      .map(([id, label, icon]) =>
        b(
          label,
          "role",
          ui.role === id ? "active" : "",
          `data-v="${id}" aria-pressed="${ui.role === id}"`,
          icon,
        ),
      )
      .join("")}</div>`;
  const modes = () =>
    `<div class="seg" aria-label="选择旧版dou➕ 或明白投对照">${b("旧版dou➕", "mode", ui.mode === "old" ? "on" : "", 'data-v="old"')}${b("明白投", "mode", ui.mode === "new" ? "on" : "", 'data-v="new"')}</div>`;
  const wallet = () =>
    `<div class="wallet"><div><small>单作探索权（R）· 试方向</small><strong>${R?.available ?? 0}<em> 次</em></strong></div><div><small>推广额度（C）· 可拆用</small><strong><em>¥ </em>${fmt(C?.available ?? 0)}</strong></div></div>`;
  const viewerRail = () =>
    b(
      `<img src="${image(w)}" alt=""><i>${viewer.following[w.handle] ? "✓" : "+"}</i>`,
      "page",
      "avatar",
      'data-v="publicProfile" aria-label="查看作者主页"',
    ) +
    [
      ["heart", "点赞"],
      ["save", "收藏"],
      ["recommend", "推荐"],
      ["share", "转发"],
    ]
      .map(([key, label], i) =>
        b(
          `${I(key, 28)}<small>${(w.social[i] + (social[key] ? 1 : 0)).toLocaleString("zh-CN")}</small>`,
          "social",
          "social " + (social[key] ? "active" : ""),
          `data-v="${key}" aria-label="${label}" aria-pressed="${!!social[key]}"`,
        ),
      )
      .join("");
  const authorRail = () =>
    [
      ["desk", "layers", "工作台"],
      ...(!old && pro
        ? [
            ["evidence", "activity", "首探"],
            ["wallet", "wallet", "权益"],
          ]
        : [["promote", "rocket", "推广"]]),
      ["receipts", "receipt", old ? "订单" : "订单与报告"],
    ]
      .map(([page, icon, label]) =>
        b(
          `${I(icon, 22)}<small>${label}</small>`,
          "page",
          "author-tool",
          `data-v="${page}"`,
        ),
      )
      .join("");
  const feed =
    () => `<div class="videostage" id="video-surface"><video id="film" src="${videoFor(w, ui.playVersion ?? s?.campaign?.published ?? ctx.publicVersion ?? "original")}" poster="${image(w)}" playsinline loop preload="metadata" ${ui.muted ? "muted" : ""}></video><div class="vshade"></div><span class="mobile-disclosure">概念演示 · 模拟数据</span>
    <button class="tap-video" data-a="play" aria-label="${ui.paused ? "播放视频" : "暂停视频"}"></button>
    ${ui.paused ? b(I("play", 34), "play", "center-play", 'aria-label="继续播放"') : ""}
    <div class="feedtop">${b(I("menu", 21), "page", "iconBtn", `data-v="${isViewer ? "viewerMenu" : "settings"}" aria-label="场景与设置"`)}<div>${isViewer ? ["关注", "推荐", "同城"].map((t) => b(t, "channel", ui.channel === t ? "chosen" : "", `data-v="${t}"`)).join("") : b("我的作品", "page", "chosen", 'data-v="works"')}</div>${b(I(ui.muted ? "mute" : "volume", 19), "mute", "iconBtn", 'aria-label="切换声音"')}</div>
    <div class="interact">${isViewer ? viewerRail() : authorRail()}</div>
    <div class="caption">${isViewer ? b(source[0], "page", "feed-reason", 'data-v="recommendation"', "info") : b("DOU+ 推广中心 " + I("next", 11), "page", "boost", 'data-v="promote"')}${b("@" + w.handle, "page", "handle", `data-v="${isViewer ? "publicProfile" : "profile"}"`)}<strong>${w.title}</strong><p>${w.caption}</p><div class="hashtags">${w.tags.map((x) => "#" + x).join("　")}</div><small class="audio-line">${I("music", 13)} ${w.author}的原声 · 本地演示素材</small></div><div class="scrub"><i id="progress"></i></div></div>`;
  const nav = () => {
    const tabs = isViewer
      ? [
          ["feed", "home", "首页"],
          ["following", "user", "关注"],
          ["saved", "save", "收藏"],
          ["viewerHome", "list", "我的"],
        ]
      : [
          ["feed", "home", "原片"],
          ["works", "grid", "作品"],
          old ? ["promote", "rocket", "推广"] : ["publish", "plus", "发布"],
          ["receipts", "receipt", old ? "订单" : "订单与报告"],
          ["profile", "user", "我的"],
        ];
    return `<nav class="phone-nav" aria-label="${isViewer ? "观众" : "作者"}导航">${tabs.map(([page, icon, label]) => b(`${I(icon, page === "publish" ? 20 : 18)}<small>${label}</small>`, "page", (page === "publish" ? "create-tab " : "") + (ui.page === page ? "current" : ""), `data-v="${page}"`)).join("")}</nav>`;
  };
  const panel = (t, html) =>
    `<section class="panel"><div class="grab"></div><div class="panel-head">${b(I("back", 18), "back", "round", 'aria-label="返回"')}<h2>${t}</h2>${b(I("close", 18), "close", "round", 'aria-label="关闭弹层"')}</div><div class="scroller" id="scroll-panel">${html}</div></section>`;
  const workHero = () =>
    `<div class="workhero"><img src="${image(w)}" alt="原片封面"><div>${tag(s.auth ? "已授权原片" : "原片待授权", s.auth ? "green" : "")}<h3>${w.title}</h3><small>@${w.handle} · v1 · 00:30</small></div></div>`;
  const modesNotice = () =>
    ui.mode === "old"
      ? note(
          "现有机制模拟沿用同一观众、现金价格和库存。基础推广、停单、退款和明细可操作。",
        )
      : "";
  const actions = {
    publicProfile: () =>
      panel(
        "作者主页",
        `<div class="profile-cover" style="background-image:url(${image(w)})"></div><div class="workhero"><img src="${image(w)}" alt=""><div><h3>@${w.handle}</h3><small>${w.genre}</small></div></div>` +
          b(
            viewer.following[w.handle] ? "已关注 · 取消关注" : "关注作者",
            "follow",
            viewer.following[w.handle] ? "btn wide" : "primary wide",
            `aria-pressed="${!!viewer.following[w.handle]}"`,
          ) +
          title("公开作品", "film") +
          rows([w], "scene", "publicProfile"),
      ),
    saved: () =>
      panel(
        "我的收藏",
        savedWorks.length
          ? rows(savedWorks, "revisit")
          : empty(
              "save",
              "还没有收藏",
              "在视频右侧点收藏，以后可以从这里回看。",
            ),
      ),
    following: () =>
      panel(
        "我的关注",
        followedWorks.length
          ? rows(followedWorks, "scene", "following")
          : empty(
              "user",
              "还没有关注作者",
              "在作品中点作者头像，可以查看公开作品和关注作者。",
            ),
      ),
    viewerHome: () =>
      panel(
        "我的观看",
        link("我的收藏", "saved", "save", savedWorks.length + " 部作品") +
          link(
            "我的关注",
            "following",
            "user",
            followedWorks.length + " 位作者",
          ) +
          line(
            "从收藏主动回看",
            Object.values(viewer.revisits).reduce((a, n) => a + n, 0) + " 次",
          ) +
          title("我的互动", "heart") +
          (cfg.demo.works
            .filter((x) =>
              Object.values(viewer.reactions[x.id] ?? {}).some(Boolean),
            )
            .map((x) =>
              line(
                x.title,
                [
                  ["heart", "点赞"],
                  ["save", "收藏"],
                  ["recommend", "推荐"],
                  ["share", "转发"],
                ]
                  .filter(([k]) => viewer.reactions[x.id][k])
                  .map(([, label]) => label)
                  .join(" · "),
              ),
            )
            .join("") || note("看到喜欢的作品，可在右侧留下互动。")),
      ),
    recommendation: () => {
      const promoted = ui.feedSource === "promotion";
      let body =
        title(source[1], promoted ? "rocket" : "film") + note(source[2]);
      if (viewer.hiddenPromos[w.id])
        body +=
          line("本作推广", "已关闭") +
          b("恢复本作推广", "promotion-pref", "btn wide", 'data-v="restore"');
      else if (promoted)
        body += b(
          "不再看本作推广",
          "promotion-pref",
          "btn wide",
          'data-v="hide"',
        );
      return panel("为什么看到这条作品", body);
    },
    viewerMenu: () =>
      panel(
        "观众演示",
        guideCard() + runLinks() +
          title("切换作品", "film") +
          sceneRows() +
          b("自费帮这条作品推广", "sponsor-work", "btn wide") +
          b("一键复位全部演示数据", "reset", "btn wide"),
      ),
    mechanisms: () =>
      panel(
        "专业机制与证据",
        workHero() +
          (!pro ? nextCard() : "") +
          modesNotice() +
          (ui.mode === "new"
            ? title("作品资格", "shield") +
              (pro
                ? gates() + wallet()
                : pair(
                    "本作当前可用",
                    C
                      ? money(C.available) + " 推广额度"
                      : R
                        ? R.available + " 次单作探索"
                        : s.sample
                          ? "查看资格与可选资源"
                          : "可参加免费首探",
                  )) +
              link("首探与四维依据", "evidence", "activity") +
              link("探索权与推广额度", "wallet", "wallet") +
              link("方向与版本 A/B · 复核样本", "experiments", "flask")
            : "") +
          link("原片与授权方向", "authorization", "film") +
          link("固定合同与资金账例", "rawOrder", "rocket") +
          link("订单与证据收据", "receipts", "receipt") +
          link("开关、风险与申诉", "settings", "sliders"),
      ),
    works: () =>
      panel(
        "作者作品",
        sceneRows() + note("选择原片后可查看作者主页、免费首探和推广订单。"),
      ),
    profile: () =>
      panel(
        "作者主页",
        `<div class="profile-cover" style="background-image:url(${image(w)})"></div>` +
          workHero() +
          line("作品类型", w.genre) +
          line("个人作品", s.id === "cross" ? "2 条独立原作" : "1 条原片") +
          b("查看这条作品", "close", "btn wide") +
          link("作品工作台", "desk", "layers"),
      ),
    authorization: () =>
      panel(
        "原片与授权",
        workHero() +
          (s.auth
            ? title("两个方向候选", "film") +
              w.directions
                .map((d, i) =>
                  b(
                    `<b>${w.timestamps[i]}</b>　${d}`,
                    "seek",
                    "stamp",
                    `data-v="${startSeconds(w.timestamps[i])}"`,
                  ),
                )
                .join("") +
              note("点时间码回原片。方向由模拟内容理解提出，作者决定是否采用。")
            : note(
                "先确认这条原片可用于推广方向分析。授权后可以查看、编辑或拒绝模拟建议。",
              )) +
          b(
            s.auth ? "授权已确认，返回工作台" : "确认本作推广授权",
            "auth",
            "primary wide",
          ) +
          (s.auth ? advise("direction") : "") +
          link("免费首探及资格", "evidence", "activity") +
          link("回到作品工作台", "desk", "layers"),
      ),
    evidence: () => {
      if (ui.mode === "old")
        return panel(
          "作品数据",
          workHero() +
            note("本模式提供普通作品表现和现金订单。") +
            link("推广订单", "order", "rocket"),
        );
      const f = s.sample,
        custom = ui.edit;
      let html =
        workHero() +
        (!s.auth
          ? b("确认原片授权", "auth", "primary wide")
          : !f
            ? b("开始免费首探", "first", "primary wide", "", "play")
            : tag(
                "E 独立首见 · " + score.status,
                score.status === "通过" ? "green" : "",
              ));
      if (!pro) {
        html =
          note(
            "免费独立首探（E）由平台先付出小轮资源，让陌生观众在相同口径下看到原片。",
          ) + html;
        if (f) {
          html +=
            title(
              score.status === "通过"
                ? "值得继续测试"
                : score.status === "不足"
                  ? "还需要更多证据"
                  : "本轮未达到要求",
              "activity",
            ) +
            pair("合格首次观众", f.n + " 人") +
            ratingRows(score, cfg.rules, s.id === "life") +
            note("通过只代表值得试方向，实际新增和收益仍待验证。") +
            advise("sample") +
            fold(
              "查看技术依据",
              ratingDetail(score, cfg.rules, s.id === "life"),
            );
          if (score.status === "不足")
            html += s.supplement
              ? note("预定补样已用，本轮证据不足。")
              : b("免费补样一次", "supplement", "btn wide");
        }
        return panel(
          "首探与作品证据",
          html +
            link("查看可用推广资源", "wallet", "wallet") +
            b("专业模式 · 调整模拟样本", "level", "btn wide"),
        );
      }
      if (f) {
        html +=
          `<div class="metrics">${line("原始分派", f.assigned)}${line("合格首见", f.n)}${line("四维均值", score.mean.toFixed(4))}${line("等权影子分", score.equal.toFixed(4))}</div>` +
          title("和同类作品比较", "chart") +
          ["点赞", "收藏", "推荐", "有效转发"]
            .map(
              (name, i) =>
                `<div class="rate"><label>${name}</label><div><i style="width:${Math.min(100, (score.totals[i] / f.n) * 500)}%"></i></div><b>${pct(score.totals[i] / f.n)}</b><small>参考 ${pct((s.id === "life" ? cfg.rules.lifeReference : cfg.rules.reference)[i], 1)}</small></div>`,
            )
            .join("") +
          line(
            "95% 样本区间",
            score.lo.toFixed(4) + " – " + score.hi.toFixed(4),
          ) +
          line("同类上界＋改善门槛", score.cut.toFixed(3)) +
          line("有效观看 / 门槛", pct(score.watch) + " / 35%") +
          line("负反馈单侧上界 / 警戒", pct(score.negUpper, 2) + " / 1%") +
          note(
            "维修类先验假设每百人七日主动找回差为 3、8、5、4，归一化为 0.15／0.40／0.25／0.20。每个首见者每类最多一次，区间按同人动作组合计算。生活类用等权。",
          ) +
          (score.status === "不足" && !s.supplement
            ? b("免费补样一次", "supplement", "btn wide")
            : score.status === "不足"
              ? note("预定补样已用，本轮证据不足。")
              : "");
      }
      html +=
        link("查看四道门与权益", "wallet", "wallet") +
        title("调整模拟样本", "sliders") +
        note(
          "先预览调整后的值。只可应用于尚未首探的原片，已授权益按原版本保存。",
        );
      const init = custom ?? {
        n: f?.n ?? w.basic.n,
        rates: (score
          ? score.totals.map((x) => x / f.n)
          : (w.basic.rates ?? [0.1, 0.07, 0.03, 0.03])
        ).map((x) => Number((x * 100).toFixed(1))),
        watch: 45,
        neg: 0.4,
      };
      html +=
        `<form id="sample-input"><div class="fields">${[["n", "合格样本", init.n, 1, 2000, 1], ...["赞 %", "藏 %", "荐 %", "有效转发 %"].map((label, i) => ["r" + i, label, init.rates[i], 0, 100, 0.1]), ["watch", "有效观看 %", init.watch, 0, 100, 0.1], ["neg", "负反馈 %", init.neg, 0, 100, 0.1]].map(([id, label, val, min, max, step]) => `<label>${label}<input name="${id}" type="number" value="${val}" min="${min}" max="${max}" step="${step}" required></label>`).join("")}</div></form>` +
        b("预览评分", "preview-sample", "btn wide");
      if (ui.preview)
        html +=
          note(
            "当前输入 · " +
              ui.preview.status +
              " · 均值 " +
              ui.preview.mean.toFixed(4) +
              " · 区间 " +
              ui.preview.lo.toFixed(4) +
              " 至 " +
              ui.preview.hi.toFixed(4),
          ) +
          (s.auth && !f
            ? b("将此样本用于本次首探", "apply-sample", "primary wide")
            : "");
      return panel("首探与作品证据", html + (f ? advise("sample") : ""));
    },
    wallet: () => {
      let h =
        workHero() +
        gates() +
        wallet() +
        note("R 可试本片方向。C 按分结算，可拆用，默认现金 0 元。") +
        (!s.sample ? link("先取得独立样本", "evidence", "activity") : "");
      if (!R && !C && score?.status === "通过" && !s.rDeclined)
        h += b("领取本作 400 次探索权", "grantR", "primary wide");
      if (R) {
        h +=
          line(
            "R 可用 / 冻结 / 已用",
            [R.available, R.held, R.used].join(" / "),
          ) +
          line(
            "R 到期 / 平台预留",
            "第 " + R.until + " 天 / " + money(R.reserve),
          );
        if (R.available)
          h +=
            `<label class="field">方向安排<select id="direction-choice"><option value="split">A、B 平分</option><option value="A">只试 A · ${w.directions[0]}</option><option value="B">只试 B · ${w.directions[1]}</option><option value="default">委托默认平分</option></select></label>` +
            b("冻结余次并开始测试", "openR", "primary wide") +
            b("放弃未用探索权", "decline", "textbtn");
      }
      if (s.sample && !s.proof)
        h +=
          note(
            "系统需等另一批同类作品的预定窗口结束，再核验方向。演示可跳过这段等待。",
          ) + b("查看成熟后的同类证据", "mature", "btn wide");
      if (s.proof) {
        const pr = directionProof(cfg);
        h +=
          line("独立同类验证", pp(pr.diff) + "（下界 " + pp(pr.lo) + "）") +
          note("同类证据排除了本作者和本原片。本片效果待验。");
      }
      if (!C && s.proof) {
        h += b("领取 8 元本作额度", "grantC", "primary wide");
        if (!R?.started) h += b("选择两档 · 16 元", "grant-double", "btn wide");
      }
      if (C) {
        h +=
          line(
            "C 可用 / 冻结 / 净用",
            [C.available, C.held + C.disputed, C.used].map(money).join(" / "),
          ) +
          line(
            "作者面额 / 平台预留",
            money(C.issued) + " / " + money(C.reserve),
          ) +
          line("受益范围 / 到期", "本人白名单作品 / 第 " + C.until + " 天") +
          (C.available > 0
            ? b(
                "用额度推广 · 先选人群",
                "flow-start",
                "primary wide",
                'data-v="credit"',
              )
            : "") +
          fold(
            "复核固定资金账例",
            note("可重放按观看验收的原合同，或查看部分使用、混付与退款。") +
              b("打开纯额度账例", "order-c", "btn wide"),
          );
      }
      return panel(
        "探索权与额度",
        h +
          advise("track") +
          link("查看资金流水", "ledger", "receipt") +
          link("测试到期或故障恢复", "settings", "clock"),
      );
    },
    rawOrder: () => {
      const f = ui.form,
        unit =
          f.metric === "watch" && s.flags.watch
            ? cfg.rules.watch
            : cfg.rules.display;
      const sel = (id, label, values, v) =>
        `<label class="field">${label}<select name="${id}">${values.map(([key, t]) => `<option value="${key}" ${v === key ? "selected" : ""}>${t}</option>`).join("")}</select></label>`;
      const funds = [
        ["P", "现金 P"],
        ...(ui.mode === "new"
          ? [
              ["C", "本作纯额度 C"],
              ...(s.flags.mixed ? [["mixed", "额度＋现金"]] : []),
            ]
          : []),
      ];
      return panel(
        "确认推广订单",
        note(
          "现金推广（P）花自己的钱，推广额度（C）花已授的站内额度。先约定验收单位，再按实际合格交付结算。",
        ) +
          memo() +
          `<form id="order-form">${sel(
            "work",
            "作品",
            cfg.demo.works.map((x) => [x.id, x.title]),
            s.id,
          )}${sel(
            "direction",
            "推广方向",
            w.directions.map((x, i) => [i ? "B" : "A", x]),
            f.direction,
          )}${sel(
            "goal",
            "优化目标",
            [
              ["触达新观众", "触达新观众"],
              ["十秒观看", "十秒观看"],
              ["主页访问", "主页访问"],
            ],
            f.goal,
          )}${sel("metric", "验收单位", [["display", "合格展示"], ...(s.flags.watch ? [["watch", "独立有效观看 · 灰度"]] : [])], f.metric)}${sel("fund", "资金来源", funds, f.fund)}${
            s.flags.cross && s.id === "cross"
              ? sel(
                  "target",
                  "目的原片",
                  [
                    ["self", "本片"],
                    ["next", "本人后作 · 独立原片"],
                  ],
                  f.target,
                )
              : ""
          }<div class="fields">${f.fund !== "P" ? `<label>额度上限（元）<input name="c" type="number" min=".01" max="1000" step=".01" value="${esc(f.c)}"></label>` : ""}${f.fund !== "C" ? `<label>现金上限（元）<input name="p" type="number" min=".01" max="1000" step=".01" value="${esc(f.p)}"></label>` : line("现金上限", "¥0.00")}</div></form>` +
          line(
            "锁定单价",
            money(unit) +
              " / " +
              (unit === cfg.rules.watch ? "独立有效观看" : "合格展示"),
          ) +
          line("有效期限", "确认后 48 小时，可随时停单") +
          note(
            (!s.auth ? "确认即授权本原片推广。" : "") +
              "前台可见面积至少一半、连续一秒才算合格展示。模拟预授权，仅按合格交付结算。",
          ) +
          b("确认并冻结预算", "submit-order", "primary wide") +
          advise("order"),
      );
    },
    experiments: () => {
      let h =
        title("探索权的方向账例", "flask") +
        b(
          "从已发布作品选择推广人群",
          "flow-start",
          "btn wide",
          'data-v="paid"',
        ) +
        note("同片、同标题、同封面。改变匹配策略，保留正常分发 H。") +
        link("选择 R 方向并开始", "wallet", "rocket") +
        note(
          "只有观众匹配方向不同。对照支持继续选方向，区间未过线时两者都保留。",
        ) +
        memo() +
        advise("experiment") +
        title("内容版本 · 历史分派复核", "film") +
        b(
          "进入发布和基础分发测试",
          "flow-start",
          "btn wide",
          'data-v="compose"',
        ) +
        note(
          "下面重放归档的封面、标题或开头实验，可检查原分派与分母。只保存复核结果。作者正式选片在发布页使用已有基础分发。",
        ) +
        `<label class="field">只改一个变量<select id="variant"><option value="cover">封面</option><option value="title">标题</option><option value="opening">开头</option></select></label><div class="version-pair"><div>${ui.variant === "opening" ? '<video controls playsinline muted preload="none" poster="' + image(w) + '" src="assets/' + w.media + '.mp4#t=0,5"></video>' : '<img src="' + image(w) + '" alt="原版本">'}<small>原版 · ${ui.variant === "title" ? esc(w.title) : ui.variant === "opening" ? "00:00 原开头" : "完整画幅"}</small></div><div>${ui.variant === "opening" ? '<video controls playsinline muted preload="none" poster="assets/' + (s.id === "radio" ? "repair" : w.media) + '.webp" src="assets/' + w.media + ".mp4#t=" + startSeconds(w.timestamps[0]) + "," + (startSeconds(w.timestamps[0]) + 5) + '"></video>' : '<img class="variant-crop" src="' + image(w) + '" alt="获授权的第二版">'}<small>第二版 · ${ui.variant === "title" ? "自选标题" : ui.variant === "opening" ? startTime(w.timestamps[0]) + " 起片" : "主体特写"}</small></div></div>${ui.variant === "title" ? '<label class="field">第二版标题<input id="alt-title" maxlength="45" value="' + esc(ui.altTitle || "换个角度看这次手作") + '"></label>' : ""}<label class="consent"><input id="versionconsent" type="checkbox" ${s.versionConsent ? "checked" : ""}>我授权本地第二版参加此次对照</label>` +
        b("复核该变量的固定样本", "variant", "primary wide");
      h +=
        note(
          "第二版只改一个内容变量。锁住方向、受众、位次与时段，按相同分母比较。证据够时再决定是否采用第二版。",
        ) + advise("version");
      for (const ex of [...s.experiments].reverse())
        h += pro
          ? expCard(ex)
          : pair(
              ex.test_type === "direction" ? "推广方向结论" : "内容版本结论",
              ex.verdict,
            ) + fold("查看分派和区间", expCard(ex));
      return panel("专业测试与历史复核", h);
    },
    receipts: () =>
      panel(
        "推广订单与收据",
        s.orders.length
          ? [...s.orders]
              .reverse()
              .map((o) =>
                b(
                  `<span class="link-icon">${I("receipt", 18)}</span><span><b>${o.id} · ${o.fund === "R" ? "原片方向探索" : o.fund === "C" ? "纯额度推广" : o.fund === "mixed" ? "混付推广" : "现金推广"}</b><small>${o.status} · ${o.delivered} 次展示</small></span>${I("next", 15)}`,
                  o.promotion ? "flow-report" : "receipt",
                  "list-link",
                  `data-v="${o.id}"`,
                ),
              )
              .join("") + link("查看全来源与资金流水", "ledger", "layers")
          : empty(
              "receipt",
              "还没有推广订单",
              "确认一张展示单后，可在这里停单、验收或提出异议。",
            ) + link("开一张推广单", "order", "rocket"),
      ),
    receipt: () => {
      const o = s.orders.find((x) => x.id === ui.orderId) ?? s.orders.at(-1);
      if (!o) return actions.receipts();
      let h = `<div class="receipt-head">${tag(o.status, o.status === "已结算" ? "green" : "")}<h3>${o.id} · ${{ P: "现金推广", C: "纯额度推广", mixed: "额度与现金推广", R: "原片方向探索" }[o.fund]}</h3><small>${w.title} · v${o.versions.length || 1}</small>${o.metric === "watch" ? tag("灰度 · 有效观看计费") : ""}</div>`;
      const active = o.status === "运行中";
      if (!pro) h += receiptQuestions(o);
      if (pro)
        h +=
          line(
            "约定单位",
            o.fund === "R"
              ? "每次合格展示核销 1 次"
              : money(o.unit) +
                  " / " +
                  (o.metric === "watch" ? "独立有效观看" : "合格展示"),
          ) +
          line(
            "方向 / 目标",
            (o.direction === "B"
              ? w.directions[1]
              : o.direction === "A"
                ? w.directions[0]
                : "原片方向比较") +
              " / " +
              o.goal,
          ) +
          line("展示 / 待核", o.delivered + " / " + o.pending);
      if (active)
        h +=
          b("模拟交付一批", "batch", "btn wide") +
          b("完成投递并验收", "finish", "primary wide") +
          b("现在停单并结算", "stop", "textbtn");
      if (pro)
        h +=
          title("实际交付", "receipt") +
          line(
            "合格单位 / 剔除 / 待核",
            o.charged.length -
              (o.corrected ? Math.min(2, o.charged.length) : 0) +
              " / " +
              o.rejected +
              " / " +
              o.pending,
          ) +
          line(
            "现金冻结 / 净实扣",
            money(o.cash.held) + " / " + money(o.cash.net),
          ) +
          line(
            "现金解冻 / 原路已退",
            money(o.cash.released) + " / " + money(o.cash.refunded),
          ) +
          line(
            "C 冻结 / 净核销",
            money(o.credit.held) + " / " + money(o.credit.net),
          ) +
          line("R 冻结 / 净核销", o.right.held + " / " + o.right.net) +
          title("后续结果", "activity") +
          note(
            "本单直接有效观看 " +
              Object.values(s.events).filter(
                (e) => e[1].startsWith(o.id + "-") && e[3],
              ).length +
              " 人次。七日／三十日关系未成熟。",
          ) +
          title("新增证据", "flask") +
          note(
            o.fund === "R"
              ? "查看全体分派者的方向实验区间。本片方向尚分不清。"
              : "本单新增证据不足。实际交付与新增观众分别核验。",
          );
      if (!active && o.charged.length)
        h +=
          b(
            o.corrected ? "重放同一回调（幂等）" : "模拟迟到重复并原路冲正",
            "correct",
            "btn wide",
          ) +
          o.versions
            .map((v) =>
              line(
                "收据 v" + v.version,
                "P " +
                  money(v.netP) +
                  " · C " +
                  money(v.netC) +
                  " · R " +
                  v.netR,
              ),
            )
            .join("");
      return panel(
        "订单收据",
        h +
          (hasPublicDelivery(s, o)
            ? b(
                "从观众视角回看这次推广",
                "preview-as-viewer",
                "btn wide",
                `data-v="${o.id}"`,
                "eye",
              )
            : "") +
          advise("receipt", o) +
          link("查看分账流水", "ledger", "layers") +
          b("申请免费交付复核", "receipt-appeal", "textbtn"),
      );
    },
    ledger: () => {
      if (!pro)
        return panel(
          "来源与资金流水",
          note(
            "每次展示只计一个来源。自然分发（N）来自正常推荐；免费独立首探（E）取得初样；单作探索权（R）试方向；现金推广（P）用自付资金；推广额度（C）用已授余额。",
          ) +
            glossary() +
            b("专业模式 · 查看完整流水", "level", "primary wide"),
        );
      const sum = summary(s);
      let h =
        title("五类展示 · 同一次仅记一处", "layers") +
        sourcesTable(sum) +
        line(
          "其中 E-auto（排除资格）",
          Object.values(s.events).filter((e) => e[1].startsWith("E-auto-"))
            .length + " 次",
        ) +
        line("跨来源去重触达", sum.reach + " 人") +
        line("全来源有效观看", sum.watched + " 人") +
        title("资金与次数流水", "receipt");
      const compact = [];
      for (const e of s.entries) {
        const last = compact.at(-1);
        if (
          last &&
          last.ref === e.ref &&
          last.type === e.type &&
          last.source === e.source
        ) {
          last.amount += e.amount;
          last.count++;
        } else compact.push({ ...e, count: 1 });
      }
      h += compact.length
        ? compact
            .reverse()
            .map((e) =>
              line(
                e.ref + " · " + e.type + (e.count > 1 ? " ×" + e.count : ""),
                e.unit === "天"
                  ? e.amount + " 天"
                  : e.source === "R"
                    ? e.amount + " 次"
                    : money(e.amount),
              ),
            )
            .join("")
        : note("暂无冻结、核销或退款记录。");
      return panel("统一来源与账本", h);
    },
    settings: () => {
      if (!pro)
        return panel(
          "演示控制",
          sceneRows() +
            guideCard() +
            glossary() +
            b("专业模式 · 查看灰度、风险和时钟", "level", "primary wide") +
            link("本机效率测量", "measure", "clock") +
            b("一键复位全部演示数据", "reset", "btn wide"),
        );
      const toggle = (key, name) =>
        b(
          `<span>${name}</span><i class="switch ${s.flags[key] ? "yes" : ""}"></i>`,
          "flag",
          "switch-row",
          `data-v="${key}" role="switch" aria-checked="${s.flags[key]}"`,
        );
      let h =
        title("场景与模式", "phone") +
        modes() +
        sceneRows() +
        b("跟着小宁发布与推广", "guide-start", "btn wide") +
        title("本机能力开关", "sliders") +
        toggle("watch", "灰度 · 有效观看计费") +
        toggle("mixed", "灰度 · C/P 混付") +
        toggle("cross", "灰度 · 后作半额") +
        toggle("inventory", "本轮可签库存") +
        title("风险与争议", "shield") +
        line(
          "受影响状态",
          {
            clear: "无争议",
            pre: "签发前待核，无到账",
            post: "仅涉案余额已挂起",
            fraud: "确认欺诈，停新投",
          }[s.risk],
        ) +
        line("保留原轮转顺位", "本层第 " + s.rank + " 位") +
        line("申诉恢复天数 / 现金追债", s.clockHold + " 天 / ¥0.00") +
        line("已用涉案补贴损失", money(s.loss));
      if (ui.mode === "new" && s.id === "risk")
        h +=
          b("重放签发前疑点", "fixture", "btn wide", 'data-v="pre"') +
          b("重放签发后局部冻结", "fixture", "btn wide", 'data-v="post"');
      if (ui.mode === "new" && s.id === "cross")
        h +=
          b(
            "载入两作资格与 16 元原批",
            "fixture",
            "btn wide",
            'data-v="cross"',
          ) + line("本批还可跨作", money(crossAvailable(C)));
      if (s.risk === "clear") h += b("标记当前批次待核", "risk", "btn wide");
      if (["pre", "post"].includes(s.risk))
        h +=
          b("提交独立复核申请", "appeal", "btn wide") +
          b("复核认定误判", "restore", "btn wide") +
          b("复核确证欺诈", "fraud", "btn wide");
      h +=
        s.appeals.map((x) => note(x.reason + " · " + x.status)).join("") +
        title("模拟时钟", "clock") +
        line("当前时间", "第 " + s.day + " 天") +
        b("推进 8 天", "day", "btn", 'data-v="8"') +
        b("推进 31 天", "day", "btn", 'data-v="31"') +
        (R || C ? b("模拟两天平台中断并补期", "fault", "btn wide") : "") +
        title("分期能力", "layers") +
        note(
          "首版开放首探、四维、单作 R、纯 C 和两种可选 A/B。官方看片与账号评估为后续灰度。需求反查、MCN 服务及专业选片为长期扩展。此处可查状态，未接实际服务。",
        ) +
        line("AI 权限", "方向、时间码、报告草稿") +
        note("AI 无发权、改价、调预算、扣费和裁决权。" + "未接真实服务。") +
        link("本机效率测量", "measure", "clock") +
        link("验证结果", "science", "chart") +
        b("一键复位全部演示数据", "reset", "btn wide");
      return panel("演示控制", h);
    },
    measure: () =>
      panel(
        "本机效率测量",
        note(
          "两模式使用同一固定原片、种子、观看报价和 ¥20 上限。计时从开始到提交理解题，包含操作错误；导览不计入。",
        ) +
          modes() +
          b("开始本模式的现金单任务", "task-start", "primary wide") +
          (ui.task
            ? note("任务进行中。用现金开观看单并结算，随后回答三题。") +
              b("打开任务订单", "task-order", "btn wide") +
              b("填写理解题", "page", "btn wide", 'data-v="quiz"')
            : "") +
          title("本机已完成记录", "clock") +
          (ui.logs.length
            ? ui.logs
                .map((x) =>
                  line(
                    (x.mode === "old" ? "现有" : "收敛") +
                      " · " +
                      x.seconds +
                      " 秒",
                    x.clicks +
                      " 点击 · " +
                      x.errors +
                      " 错误 · " +
                      x.correct +
                      "/3",
                  ),
                )
                .join("")
            : note("尚无完成记录。结果只描述这台设备上的操作。")),
      ),
    quiz: () =>
      panel(
        "收据理解题",
        `<form id="quiz-form">${[
          [
            "unit",
            "买了什么",
            ["请选择", "独立有效观看", "一名新增粉丝", "合格展示"],
          ],
          [
            "net",
            "现金净扣多少",
            ["请选择", "16.00 元", "20.00 元", "0.00 元"],
          ],
          [
            "inc",
            "新增是否已知",
            ["请选择", "证据不足", "确定新增 64 人", "确定新增 200 人"],
          ],
        ]
          .map(
            ([n, t, opts]) =>
              `<label class="field">${t}<select name="${n}">${opts.map((v) => `<option>${v}</option>`).join("")}</select></label>`,
          )
          .join("")}</form>` +
          b("提交并停止计时", "quiz-submit", "primary wide"),
      ),
  };
  function expCard(ex) {
    return `<article class="exp-card">${tag(ex.test_type === "direction" ? "同片测方向" : "同人群测版本")}<h3>${ex.verdict}</h3>${note(ex.locks + "。分母为" + ex.denominator + "。")}${ex.versions ? note("已授权改动 · " + esc(ex.versions.alternative)) : ""}${compareCharts(["指标",...ex.arms.map(a=>a.name)],[["合格观众",...ex.arms.map(a=>a.n)],["直接反馈",...ex.arms.map(a=>a.v)],["结果",...ex.arms.map(a=>a.y)]])}${intervalChart(ex.ci.diff,ex.ci.lo,ex.ci.hi)}</article>`;
  }
  function empty(ico, t, desc) {
    return `<div class="empty">${I(ico, 30)}<h3>${t}</h3>${note(desc)}</div>`;
  }
  function sourcesTable(v) {
    return ["N", "E", "R", "P", "C"]
      .map((k, i) =>
        line(
          k + " · " + ["自然分发", "平台探索", "探索权", "现金", "推广额度"][i],
          v.counts[k] + " 次",
        ),
      )
      .join("");
  }
  const status = `<div class="phone-status"><b>9:41</b><i class="island"></i><span>${I("signal", 13)}${I("wifi", 13)}<i class="battery"></i></span></div>`;
  const flowBtn = (label, entry, primary = false) =>
    b(
      label,
      "flow-start",
      primary ? "primary wide" : "btn wide",
      'data-v="' + entry + '"',
    );
  const workSummary = () =>
    `<div class="flow-work"><img src="${image(w)}" alt=""><div><small>@${esc(w.handle)}</small><b>${esc(w.title)}</b><span>${variantLabel(w.id, campaignState(s).published ?? "original")} · 30 秒</span></div></div>`;
  const sourceSheet = () => fold("公开依据与原型设定", sourceFacts());
  const savedCampaign = () =>
    s.campaign ? flowBtn("继续上次操作 · " + phaseInfo(s)[1], "resume") : "";
  const chooseMode = () =>
    `<div class="desk-modes"><small>体验哪种推广流程</small>${modes()}</div>`;
  actions.campaign = () =>
    panel(
      old ? "旧版dou➕" : "DOU+ 明白投",
      `<div class="flow-page" data-phase="${campaignState(s).phase}"><small class="flow-mode">${old ? "公开能力对照" : "作者创作与推广"} · 本地模拟</small><h2>${phaseInfo(s)[1]}</h2>${campaignContent(s, w)}${
        !old &&
        campaignState(s).phase === "report" &&
        hasPublicDelivery(
          s,
          s.orders.find((o) => o.id === s.campaign.orderId),
        )
          ? fold(
              "从观众视角重看本次推广",
              b(
                "切到观众视角",
                "preview-as-viewer",
                "btn wide",
                'data-v="' + esc(s.campaign.orderId) + '"',
              ),
            )
          : ""
      }</div>`,
    );
  actions.desk = () =>
    panel(
      old ? "旧版dou➕ · 作者工作台" : "作者工作台",
      chooseMode() +
        workSummary() +
        (old
          ? flowBtn("从作品打开 DOU+", "work", true) +
            savedCampaign() +
            link("订单、实时数据与投后分析", "receipts", "chart") +
            sourceSheet()
          : flowBtn(
              w.id === "radio" ? "发布作品 · 选一个开头" : "发布这条作品",
              "compose",
              true,
            ) +
            flowBtn("直接推广这条作品", "paid") +
            b("按身份和委托设置现金投放", "route", "btn wide", 'data-v="sop"') +
            savedCampaign() +
            link("推广订单与报告", "receipts", "receipt") +
            link(
              "专业机制与证据",
              "mechanisms",
              "layers",
              "查看首探、额度、授权与纠错账例",
            )) +
        b("重新开始本作流程", "flow-reset", "quiet-link"),
    );
  actions.promote = () =>
    panel(
      "为这条作品推广",
      workSummary() +
        flowBtn(old ? "设置本次推广" : "选择这次推广的人群", "paid", true) +
        savedCampaign() +
        link("查看推广订单", "receipts", "receipt") +
        (old ? sourceSheet() : link("专业机制与证据", "mechanisms", "layers")),
    );
  if (old && !isViewer) {
    actions.works = () =>
      panel(
        "可推广的作品",
        rows(cfg.demo.works, "flow-work") +
          note("可为自己的作品或已获作者同意的演示作品设置推广。"),
      );
    actions.profile = () =>
      panel(
        "作者主页",
        workSummary() +
          link("查看作品", "works", "film") +
          link("作者工作台", "desk", "layers"),
      );
    actions.settings = () =>
      panel(
        "演示设置",
        chooseMode() +
          link("选择自己的或他人的作品", "works", "film") +
          sourceSheet() +
          b("复位本机演示", "reset", "btn wide"),
      );
    actions.receipts = () =>
      panel(
        "推广订单",
        s.orders.length
          ? [...s.orders]
              .reverse()
              .map((o) =>
                b(
                  `<span><b>作品推广 · ${esc(o.id)}</b><small>${o.status} · 已展示 ${o.delivered} 次</small></span>`,
                  o.promotion ? "flow-report" : "receipt",
                  "list-link",
                  'data-v="' + esc(o.id) + '"',
                ),
              )
              .join("")
          : note("还没有订单。") + flowBtn("从作品打开 DOU+", "work", true),
      );
    actions.receipt = () => {
      const o = s.orders.find((x) => x.id === ui.orderId) ?? s.orders.at(-1);
      return o
        ? panel(
            "历史推广订单",
            workSummary() +
              pair("订单状态", o.status) +
              pair("曝光", o.delivered + " 次") +
              pair("现金净付", yuan(o.cash.net)) +
              (o.status === "运行中" && !o.promotion
                ? b("更新模拟进度", "batch", "btn wide") +
                  b("完成本次投放", "finish", "primary wide") +
                  b("现在停止", "stop", "btn wide")
                : "") +
              (o.promotion
                ? b(
                    "看本单效果",
                    "flow-report",
                    "primary wide",
                    'data-v="' + esc(o.id) + '"',
                  )
                : "") +
              sourceSheet(),
          )
        : actions.receipts();
    };
  }
  const mobileBar = `<div class="mobile-rolebar">${roleSwitch()}${!isViewer ? level() : ""}${pathMenu("free", !isViewer && !old && pro)}</div>`;
  const phone = `<div class="device"><div class="phone">${status}${mobileBar}${sceneTabs("free")}${feed()}${nav()}${ui.page !== "feed" ? actions[ui.page]() : ""}</div></div>`;
  const left = `<aside class="side left"><div class="side-title"><div class="square-icon">${I("layers", 20)}</div><div><h2>${isViewer ? "可以刷到的作品" : "演示场景"}</h2><small>4 部作品</small></div></div><div class="scene-list">${sceneRows()}</div>${isViewer ? "" : `<div class="side-divider"></div><h3 class="subhead">${I("compare", 16)} 对照模式</h3>${modes()}<p class="muted">共用作品、样本、库存与随机种子</p>${!old && pro ? b("专业任务测量 " + I("next", 14), "page", "quiet-link", 'data-v="measure"') : ""}`}</aside>`;
  const viewerStatus = () =>
    `<div class="side-title"><div class="square-icon audience-icon">${I("headphones", 20)}</div><div><h2>我的观看</h2><small>@${w.handle} · 当前作品</small></div></div>${link("我的收藏", "saved", "save", savedWorks.length + " 部作品")}${link("我的关注", "following", "user", followedWorks.length + " 位作者")}`;
  const authorStatus = () =>
    `<div class="side-title"><div class="square-icon coral">${I("activity", 20)}</div><div><h2>${old ? "旧版dou➕" : "作者操作"}</h2><small>@${esc(w.handle)}</small></div></div>${note(old ? "从作品设置推广，跟踪投放进度，再看投后受众和目标表现。" : "先选开头，或从已发布作品直接选人群。完成一笔模拟推广后，可用同样的设置体验对照。")}${b("打开作品工作台 " + I("arrow", 15), "page", "primary wide", 'data-v="desk"')}`;
  const right = `<aside class="side right">${isViewer ? viewerStatus() : authorStatus()}<div class="side-divider"></div>${guideCard()}</aside>`;
  const header = `<header class="studio-top"><button class="brand" data-a="route" data-v="home" aria-label="返回首页"><span class="brandmark">${I("sound", 24)}</span><span>${isViewer ? "作品浏览" : old ? "旧版dou➕ · 公开能力对照" : "DOU+ 明白投"}</span></button>${roleSwitch()}${isViewer ? "" : level()}<div class="head-actions">${pathMenu("free", !isViewer && !old && pro)}${b("复位", "reset", "topreset", "", "reset")}</div></header>`;
  return (
    header + sceneTabs("free") +
    `<main class="stage">${left}<div class="center">${phone}<small class="device-caption">${I("phone", 12)} 概念演示 · 模拟数据</small></div>${right}</main>`
  );
}
