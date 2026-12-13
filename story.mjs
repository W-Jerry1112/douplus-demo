import { loadViewer, setReaction, revisit } from "./perspectives.mjs";
import { money, receiptFacts } from "./ui-kit.mjs";

const authorSteps = [
  {
    page: "原片授权",
    title: "让小宁决定这条片怎么用",
    goal: "核对原片和两个方向，亲自授权。",
    why: "同一段修收音机的画面，有人想学维修，有人想起家人。先固定作品，之后才能公平比较方向。",
    target: "确认使用这条原片",
    reason:
      "授权记录把后续测试绑定到这条原片。AI 只提方向和时间码，发权与扣费由各自系统按授权处理。",
    meaning: "两个候选方向只是假设。小宁的一条满意原片已经够用。",
    next: "让陌生观众先看一轮。",
    sec: 19,
  },
  {
    page: "免费独立首探",
    title: "先听陌生观众怎么选",
    goal: "用平台的一小轮免费展示取得独立样本。",
    why: "熟人、回流和付费推广容易让互动看起来更好。先用统一口径，才知道这条片是否值得继续试。",
    target: "开启免费独立首探",
    reason:
      "免费独立首探（E）由平台出这轮资源。没有付费史的普通生活原片也可参加。",
    meaning:
      "分母是合格、第一次看到这条片的人。有人没互动，也要算进来。首探不会给作者充值或承诺涨粉。",
    next: "把四种认可分别与同类作品比较。",
    sec: 21,
  },
  {
    page: "四维资格",
    title: "为什么收藏能带来一次机会",
    goal: "看懂观众给的是哪一种认可。",
    why: "即时点赞、想留着再看的收藏、主动推荐、已被接收的转发，各自回答不同的问题。用同一批观众、同一题材参照才能比较。",
    target: "比较四种认可",
    reason: "先看四项相对同类的表现，再核实有效观看和负反馈有没有越线。",
    meaning:
      "通过只说明值得继续测试。权重是可复核的首版假设，作品能否走红或盈利还要另验。",
    next: "用一次绑定原片的机会测两个方向。",
    sec: 23,
  },
  {
    page: "推广方向测试",
    title: "两种方向，值得押哪边",
    goal: "保持原片相同，只改变推广方向。",
    why: "目前只知道作品值得一试，直接让作者放大某个方向仍有猜错的风险。",
    target: "平分次数，比较两个方向",
    reason:
      "单作探索权（R）给这条片一批可用次数。保留正常分发作参照，标题、封面和原片都锁定。",
    meaning:
      "随机分派人数含正常分发留出，只有直接交付才扣次数。差值的区间跨过零，先保留两个方向。",
    next: "看小宁自愿花现金时，平台究竟交了什么。",
    sec: 25,
  },
  {
    page: "现金推广收据",
    title: "20 元上限，最后付了多少",
    goal: "按事前约定的有效观看验收现金单。",
    why: "冻结只是为履约留钱。只有实际验收的观看才能计费，不能拿播放量或预测新增来交差。",
    target: "按约定验收现金单",
    reason:
      "现金推广（P）用作者自己的钱。这一单明示启用观看计费灰度，自由操作默认按合格展示。",
    meaning:
      "现金实付能从合格人数和单价复算。是否比正常分发多带来观众，这张收据仍缺对照证据。",
    next: "查看其他同类作品的独立证据。",
    sec: 26,
  },
  {
    page: "独立同类验证",
    title: "给额度前，还要多看一份证据",
    goal: "看另一批同类作品的推广方向有没有增益。",
    why: "能拆用的推广额度占用平台预算。单条作品得到认可，还不足以支持这项更灵活的资源。",
    target: "查看已成熟的同类对照",
    reason:
      "演示跳到独立证据可用的日期。现实由平台等候预定窗口，本作者、本原片和本单数据均排除。",
    meaning:
      "方向在同类人群中有支持，门槛看区间下界。这份证据不能保证小宁个人也得到同样效果。",
    next: "用已签发额度开一笔零现金订单。",
    sec: 19,
  },
  {
    page: "纯额度收据",
    title: "零充值也能自己安排推广",
    goal: "把已签发的本作额度用于这条原片。",
    why: "作者应该能看到余额、选用途、分次下单。作者获得的面额与平台为履约留出的成本分别记账。",
    target: "用额度下单，现金上限 0 元",
    reason:
      "DOU+ 推广额度（C）限站内白名单用途，可以拆用。本例让整档作上限，只有合格交付才核销。",
    meaning:
      "此时先按初验数结算。最终净用和余额要等下一步迟到更正，作者整单现金支出始终为零。",
    next: "让两条迟到重复回执回到这张收据。",
    sec: 24,
  },
  {
    page: "迟到纠错",
    title: "算错的两笔怎样追回来",
    goal: "核对更新后的收据和原额度余额。",
    why: "初验后还可能发现重复。用原交付编号更正，作者能查到退了多少、退到哪里。",
    target: "核对回执并退回原额度",
    reason:
      "同一纠错标识只能冲回同一交付一次。再播同一回调可以检查会不会多退。",
    meaning:
      "比较两版收据，净用减少、余额等额增加。原现金单与这次额度退款分账。",
    next: "看完整个故事，再决定要试操作还是看证据。",
    sec: 23,
  },
];
const audienceSteps = [
  {
    page: "推荐信息流",
    title: "刷到小宁的原片",
    goal: "看清自己正在看哪一条作品。",
    why: "观看者可以先了解内容，再决定是否互动。",
    target: "播放这条原片",
    reason: "这里呈现普通推荐，画面与作者侧使用同一条本地素材。",
    meaning: "一次播放只描述看到了什么，无法单独解释推广带来了多少新增。",
    next: "喜欢这段维修过程，可以收藏原片。",
    sec: 14,
  },
  {
    page: "我的收藏",
    title: "留下稍后再看的作品",
    goal: "把原片保存到自己的收藏夹。",
    why: "收藏表达以后可能用得上，与即时点赞的含义不同。",
    target: "收藏并打开收藏夹",
    reason: "保存一次就能从个人列表找到原片。",
    meaning: "收藏能说明意愿，还需要实际回看才能验证这个意愿。",
    next: "从收藏夹亲自回看。",
    sec: 16,
  },
  {
    page: "收藏回看",
    title: "从收藏夹主动回来",
    goal: "区分主动回看与又一次推荐。",
    why: "知道观看入口，才能把再次推荐和主动找回分开。",
    target: "从收藏打开原片",
    reason: "这次由观众点开已保存的作品。",
    meaning: "回看记在观众的本地记录里，不能给作者的付费订单追加收费。",
    next: "想继续看这个作者，就自愿关注。",
    sec: 16,
  },
  {
    page: "我的关注",
    title: "决定要不要继续看小宁",
    goal: "在公开作者主页表达关注。",
    why: "持续关注由观众自己选择，作者只需要知道聚合表现。",
    target: "关注小宁并查看列表",
    reason: "关注后可从自己的列表找到作者。自由模式随时可取消。",
    meaning: "这条关系没有承诺未来免费触达，也不产生新的作品资格。",
    next: "回到入口，或从作者角度看这条原片。",
    sec: 14,
  },
];
export const storyDefinitions = { author: authorSteps, viewer: audienceSteps };
export const summarySentences = [
  "小宁没有先充一大笔钱，而是先让一批陌生观众看原片，再决定要不要继续推广。",
  "她看到的不只是点赞：收藏、推荐、有效转发分别说明不同价值；方向不清就试方向，需要自主推广且有独立证据时才给额度。",
  "现金和额度最终都落到同一张收据：买了什么、交付多少、实付多少、退回多少都能核对，但真实新增和盈利仍需试点验证。",
];

export function createAuthorBook(
  cfg,
  res,
  { newFamily, guideStep, evaluate, directionProof },
) {
  let family = newFamily(cfg, "radio");
  const frames = authorSteps.map((step, index) => {
    const before = family;
    family = guideStep(before, cfg, index);
    const trace = res.caseReplay[index];
    if (
      trace.events !== Object.keys(family.events).length ||
      trace.orders !== family.orders.length ||
      trace.cAvailable !== (family.grants.C?.available ?? 0) ||
      trace.cNet !== (family.grants.C?.used ?? 0) ||
      trace.rUsed !== (family.grants.R?.used ?? 0) ||
      trace.cashNet !== family.orders.reduce((n, o) => n + o.cash.net, 0)
    )
      throw Error("故事回放与留存账例不一致");
    return { ...step, index, before, after: family };
  });
  const work = cfg.demo.works.find((w) => w.id === "radio"),
    sample = frames[1].after.sample,
    score = evaluate(sample, cfg.rules),
    ex = frames[3].after.experiments.at(-1),
    p = frames[4].after.orders.at(-1),
    proof = directionProof(cfg),
    c = frames[6].after.orders.at(-1),
    fixed = frames[7].after.orders.at(-1),
    end = frames[7].after.grants.C,
    initial = frames[6].after.grants.C,
    correction = receiptFacts(fixed).correctedCredit;
  const metrics = [
    [
      work.directions.length + " 个方向",
      "作者保留决定权",
      "小宁确认原片授权，留下“" + work.directions.join("”和“") + "”两个候选。",
    ],
    [
      sample.n.toLocaleString("zh-CN") + " 人",
      "合格的陌生首见观众",
      sample.assigned.toLocaleString("zh-CN") +
        " 人分派，" +
        sample.n.toLocaleString("zh-CN") +
        " 人合格，" +
        sample.view +
        " 人有效观看。",
    ],
    [
      ((100 * score.totals[1]) / sample.n).toFixed(0) + "%",
      "收藏率 · 同类 " + (100 * cfg.rules.reference[1]).toFixed(0) + "%",
      "四项认可和体验护栏已核对，这条片取得继续测试的资格。",
    ],
    [
      frames[3].after.grants.R.used + " 次",
      "直接交付已用的探索次数",
      ex.verdict + "。两组直接交付已完成，正常分发留在对照组。",
    ],
    [
      money(p.cash.net),
      "现金实际净付",
      p.charged.length +
        " 位有效观看通过验收，剔除 " +
        p.rejected +
        " 个，另有 " +
        money(p.cash.released) +
        " 未扣释放。",
    ],
    [
      "+" + (proof.diff * 100).toFixed(0) + " 个百分点",
      "同类作品两组有效观看率之差",
      "排除小宁后，同类对照的区间下界为 " +
        (proof.lo * 100).toFixed(2) +
        " 个百分点，超过预设 " +
        cfg.rules.directionFloor * 100 +
        " 点门槛。",
    ],
    [
      money(c.cash.net),
      "作者现金净付",
      "到账 " +
        money(initial.issued) +
        "，初验用掉 " +
        money(c.credit.net) +
        "，可用 " +
        money(initial.available) +
        "。下一步核对最终净用 " +
        money(end.used) +
        "、余额 " +
        money(end.available) +
        "。",
    ],
    [
      money(correction),
      "原额度批次收到的退回",
      "收据 v" +
        fixed.versions.length +
        " 把净用从 " +
        money(c.credit.net) +
        " 修订为 " +
        money(end.used) +
        "，可用余额变为 " +
        money(end.available) +
        "。",
    ],
  ];
  return frames.map((f, i) => ({
    ...f,
    number: metrics[i][0],
    unit: metrics[i][1],
    result: metrics[i][2],
    work,
    score,
    proof,
  }));
}

export function createViewerBook(cfg) {
  const work = cfg.demo.works.find((w) => w.id === "radio");
  let state = loadViewer(null, {}, "new", cfg.demo.works);
  return audienceSteps.map((step, index) => {
    const before = state;
    state = structuredClone(before);
    if (index === 1) setReaction(state, work.id, "save", true);
    if (index === 2) revisit(state, work.id);
    if (index === 3) state.following[work.handle] = true;
    const [number, unit, result] = [
      ["1 条", "正在观看的原片", "屏幕显示小宁修收音机的原片。"],
      [
        Object.keys(state.reactions).length + " 部",
        "收藏夹中的作品",
        "收藏夹现在可以找到这条收音机原片。",
      ],
      [
        (state.revisits.radio ?? 0) + " 次",
        "从收藏入口主动回看",
        "来源显示收藏回看，观看从原片开头开始。",
      ],
      [
        Object.keys(state.following).length + " 位",
        "已关注的作者",
        "小宁的公开作品出现在本地关注列表。",
      ],
    ][index];
    return { ...step, index, work, before, after: state, number, unit, result };
  });
}
