import { goals, directions, yuan, campaignReport } from "./campaign-data.mjs";
import { activeOrder, transition } from "./campaign.mjs";
const project = (id, label, payer, cap, works) => ({
  id,
  label,
  payer,
  cap,
  works,
});
const work = (id, cap, permit = "已授权") => ({ id, cap, permit });
export const profiles = {
  personal: {
    name: "个人创作者",
    operator: "小宁本人",
    success: "陌生人愿意看完或主动收藏，可在预算内停止。",
    projects: [
      project("radio-self", "自己的作品", "小宁", 20000, [
        work("radio", 20000),
      ]),
    ],
  },
  talent: {
    name: "专业达人",
    operator: "阿芸及其获准运营",
    success: "固定同一观察窗，比较每位有效关注的成本及后续主动回访。",
    projects: [
      project("talent", "自营内容", "阿芸工作室", 40000, [
        work("cross", 30000),
      ]),
    ],
  },
  mcn: {
    name: "MCN／代理",
    operator: "松果运营",
    success:
      "逐作品对账、逐客户核对授权与净付。采购单分开验收，客户余额分开使用。",
    projects: [
      project("mcn-a", "甲客户 · 旧物系列", "甲客户项目账", 16000, [
        work("radio", 10000),
        work("cross", 9000),
      ]),
      project("mcn-b", "乙客户 · 饮食系列", "乙客户项目账", 8000, [
        work("life", 8000),
        work("risk", 5000, "委托已到期"),
      ]),
    ],
  },
  merchant: {
    name: "商家／品牌",
    operator: "禾食投放负责人",
    success:
      "用有授权的有效线索或成交留出估算增量毛利，单笔推广只验收约定交付。",
    projects: [
      project("brand", "门店内容合作", "禾食品牌", 30000, [
        work("life", 20000),
        work("radio", 10000, "缺少商业用途授权"),
      ]),
    ],
  },
  org: {
    name: "机构／社团",
    operator: "社区文化站运营",
    success: "按聚合报名或信息触达复盘，用项目经费上限止投。",
    projects: [
      project("culture", "社区手作活动", "文化站活动经费", 15000, [
        work("risk", 15000),
      ]),
    ],
  },
  viewer: {
    name: "自愿帮投的观众",
    operator: "观众本人",
    success:
      "用自己的现金支持已允许帮投的作品，只看自己这笔聚合交付，可停止并原路退款。",
    projects: [
      project("viewer", "我想支持的作品", "该观众自己的支付账户", 12000, [
        work("radio", 10000),
        work("life", 10000, "作者关闭了帮投"),
        work("cross", 10000),
        work("risk", 10000, "作者关闭了帮投"),
      ]),
    ],
  },
};
export const audiences = {
  both: "小规模平分两个方向",
  learn: "第一类人群",
  memory: "第二类人群",
};
export function selection(role = "personal", workId) {
  const profile = profiles[role] ?? profiles.personal,
    p = profile.projects[0];
  return {
    role: Object.hasOwn(profiles, role) ? role : "personal",
    project: p.id,
    work: p.works.some((w) => w.id === workId) ? workId : p.works[0].id,
    goal:
      role === "merchant"
        ? "profile"
        : role === "talent"
          ? "follow"
          : "interact",
    audience: "both",
    budget: Math.min(10000, p.cap, p.works[0].cap),
    evidence: "normal",
    phase: "draft",
    ai: false,
  };
}
export function contextOf(d) {
  const profile = profiles[d.role],
    p = profile?.projects.find((x) => x.id === d.project),
    w = p?.works.find((x) => x.id === d.work);
  if (!w) throw Error("请选择该委托内的作品。");
  return { profile, p, w };
}
export function available(d, books) {
  const { p, w } = contextOf(d);
  const relevant = books.filter(
    (r) => r.draft.role === d.role && r.draft.project === d.project,
  );
  const used = (rows) => rows.reduce((s, r) => s + r.net + r.held, 0);
  return {
    project: p.cap - used(relevant),
    work: w.cap - used(relevant.filter((r) => r.draft.work === d.work)),
  };
}
export function validateDraft(d, books) {
  const { w } = contextOf(d);
  if (w.permit !== "已授权") throw Error(w.permit + "，请换一条获准作品。");
  if (!Object.hasOwn(goals, d.goal) || !Object.hasOwn(audiences, d.audience))
    throw Error("请核对目标及人群。");
  if (!Number.isInteger(d.budget) || d.budget < 4)
    throw Error("请填写至少 0.04 元的预算。");
  const a = available(d, books);
  if (d.budget > a.project || d.budget > a.work)
    throw Error("超出项目或本作可用上限，请调低预算。");
}
export function suggest(d, books) {
  const { w } = contextOf(d),
    a = available(d, books),
    limit = Math.min(a.project, a.work, d.budget, 2000);
  if (w.permit !== "已授权" || d.evidence === "poor" || !Number.isSafeInteger(limit) || limit < 4)
    return {
      buy: false,
      title: "先不追加",
      why:
        w.permit !== "已授权"
          ? w.permit
          : d.evidence === "poor"
            ? "最近同口径样本中 45/500 人点了不感兴趣，高于示例 4% 停投线。"
            : "当前可用预算不足。",
    };
  if (d.evidence === "thin")
    return {
      buy: false,
      title: "先观察",
      why: "两类各只有 30 位合格观众，暂时分不清方向。可以先用基础分发观察。",
    };
  const choices = directions[d.work],
    focus =
      d.goal === "profile" || d.goal === "watch" || d.goal === "follow" ? 0 : 1;
  return {
    buy: true,
    title: "先小额比较两类人群",
    why:
      choices[focus][1] +
      " 的片段支持“" +
      choices[focus][0] +
      "”这一假设。它尚未验证该人群效果，先按同一目标平分试投。",
    budget: limit,
    audience: "both",
  };
}
// One compact record replays a separate paid contract in the shared campaign/receipt engine.
export function replay(record, cfg, engine) {
  const d = record.draft,
    run = (f, a, v, fields) => transition(f, cfg, a, v, engine.act, fields);
  let f = engine.newFamily(cfg, d.work, "new");
  f = run(f, "start", "paid");
  f = run(f, "audience", d.audience);
  f = run(f, "configure");
  f = run(f, "quote", null, {
    budget: d.budget,
    goal: d.goal,
    hours: 6,
    world:
      d.evidence === "poor"
        ? "poor"
        : d.evidence === "thin"
          ? "small"
          : "normal",
    fund: "P",
  });
  f.campaign.pairedSeed = record.seed;
  for (const a of ["review", "approve", "pay", ...record.events]) f = run(f, a);
  const o = activeOrder(f);
  return { o, r: campaignReport(f, o) };
}
function totals(record, cfg, engine) {
  const { o } = replay(record, cfg, engine);
  return {
    ...record,
    net: o.cash.net,
    held: o.cash.held,
    released: o.cash.released,
    refund: o.cash.refunded,
    status: o.status,
  };
}
export function transact(books, d, action, cfg, engine) {
  const existing = books.find((x) => x.id === d.id);
  if (action === "pay") {
    if (existing) {
      if (
        existing.draft.role !== d.role ||
        existing.draft.project !== d.project ||
        existing.draft.work !== d.work ||
        existing.draft.budget !== d.budget ||
        existing.draft.goal !== d.goal ||
        existing.draft.audience !== d.audience ||
        existing.draft.evidence !== d.evidence
      )
        throw Error("同一确认号与原约定不一致。");
      return books;
    }
    if (!d.id || d.phase !== "approved")
      throw Error("请先审核预览并亲自确认。");
    validateDraft(d, books);
    const { profile, p } = contextOf(d),
      seed = cfg.seed + books.length * 997;
    return [
      ...books,
      totals(
        {
          id: d.id,
          draft: { ...d },
          payer: p.payer,
          operator: profile.operator,
          seed,
          events: [],
        },
        cfg,
        engine,
      ),
    ];
  }
  if (
    !existing ||
    existing.draft.role !== d.role ||
    existing.draft.project !== d.project
  )
    throw Error("本项目没有这笔委托。");
  if (!["batch", "finish", "stop", "correct"].includes(action))
    throw Error("未知的订单操作。");
  if (existing.events.includes(action)) return books;
  if (action === "correct" && existing.net === 0)
    throw Error("本单没有可更正扣款。");
  const changed = totals(
    { ...existing, events: [...existing.events, action] },
    cfg,
    engine,
  );
  return books.map((r) => (r.id === changed.id ? changed : r));
}
