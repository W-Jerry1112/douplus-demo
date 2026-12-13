// Inputs for the interactive campaign, independent of the archived seven-world trial.
export const recipe = "campaign-1.0.0";
export const versionNames = { original: "原版开头", sound: "修好声音前置" };
export const goals = {
  interact: "点赞评论量",
  profile: "主页浏览量",
  follow: "粉丝量",
  watch: "有效观看",
};
export const worlds = {
  normal: "常规样本",
  small: "小样本",
  poor: "体验较差",
  check: "数据待核",
};
export const directions = {
  radio: [
    [
      "维修学习人群",
      "00:05–00:12",
      "检修和接线过程能帮助想学维修的人判断步骤。",
    ],
    [
      "旧物情感人群",
      "00:20–00:27",
      "旧收音机重新响起，与外公的记忆给怀旧观众一个观看理由。",
    ],
  ],
  life: [
    ["家常饮食人群", "00:02–00:09", "包馄饨的过程适合想学家常菜的人。"],
    [
      "日常记录人群",
      "00:16–00:24",
      "给晚归的人留饭，可能打动关心日常陪伴的观众。",
    ],
  ],
  risk: [
    ["陶艺学习人群", "00:04–00:10", "泥坯成形的细节适合对陶艺感兴趣的人。"],
    [
      "手作日常人群",
      "00:15–00:23",
      "成品与制作日记可能吸引喜欢手作生活的观众。",
    ],
  ],
  cross: [
    ["维修学习人群", "00:04–00:12", "拆机与接线步骤适合想学维修的人。"],
    [
      "旧物收藏人群",
      "00:17–00:26",
      "展示老机器的年代细节，可能吸引收藏爱好者。",
    ],
  ],
};
export const metrics = {
  watch: "有效观看",
  interact: "点赞或评论",
  save: "收藏",
  recommend: "主动推荐",
  share: "有效分享",
  profile: "主页访问",
  follow: "新增关注",
  negative: "不感兴趣",
};
export const variantLabel = (work, version) =>
  work === "radio" ? versionNames[version] : "已发布原片";
export const videoFor = (work, version) =>
  work.id === "radio"
    ? "assets/radio-" + (version === "sound" ? "sound" : "original") + ".mp4"
    : "assets/" + work.media + ".mp4";
export const yuan = (cents) => "¥" + (cents / 100).toFixed(2);
export const rate = (n, d) => (d ? ((100 * n) / d).toFixed(1) + "%" : "—");
const zeros = () => Object.fromEntries(Object.keys(metrics).map((k) => [k, 0]));
function shuffled(items, seed) {
  const out = items.slice();
  let state = seed >>> 0;
  for (let i = out.length - 1; i > 0; i--) {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    const j = Math.floor((state / 4294967296) * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
function interval(y, n) {
  const z = 1.96,
    p = y / n,
    d = 1 + (z * z) / n,
    m = (p + (z * z) / (2 * n)) / d,
    h = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / d;
  return [Math.max(0, m - h), Math.min(1, m + h)];
}
// Newcombe interval (independent arms), also finite for no events in one arm.
export function difference(a, b, metric) {
  if (!a.n || !b.n) return null;
  const x = a[metric] / a.n,
    y = b[metric] / b.n,
    [xl, xh] = interval(a[metric], a.n),
    [yl, yh] = interval(b[metric], b.n);
  return {
    gap: x - y,
    lo: x - y - Math.hypot(x - xl, yh - y),
    hi: x - y + Math.hypot(xh - x, y - yl),
  };
}
function mark(rows, indices, key, fraction, seed) {
  for (const i of shuffled(indices, seed).slice(
    0,
    Math.round(indices.length * fraction),
  ))
    rows[i][key] = 1;
}
// The two opening arms sample existing unique N first impressions; no order, grant or added N exposure.
export function versionEvidence(f, n = 80) {
  const seen = new Set(),
    pool = Object.entries(f.events).filter(([, e]) => {
      if (e[0] !== "N" || e[1] !== "system-N" || seen.has(e[2])) return false;
      seen.add(e[2]);
      return true;
    });
  const assigned = shuffled(pool, 20261206).slice(0, 800);
  return [0, 1].map((arm) => {
    const rows = assigned
      .filter((_, i) => i % 2 === arm)
      .map(([, e]) => ({ ...zeros(), watch: e[3] }));
    const ids = rows.map((_, i) => i);
    const props = {
      interact: arm ? 0.115 : 0.105,
      save: arm ? 0.0675 : 0.08,
      recommend: arm ? 0.0325 : 0.03,
      share: arm ? 0.0275 : 0.025,
      profile: 0.055,
      follow: 0.0175,
      negative: arm ? 0.0125 : 0.01,
    };
    Object.entries(props).forEach(([k, v], j) =>
      mark(rows, ids, k, v, 4471 + arm * 83 + j * 313),
    );
    return rows.slice(0, n).reduce(
      (a, row) => {
        a.n++;
        for (const k in metrics) a[k] += row[k];
        return a;
      },
      { n: 0, ...zeros() },
    );
  });
}
export const miniPrices = Object.freeze({unit:4, versions:640, directions:800, expandedVersions:3200});
export function paidVersionRows(family, order) {
  const arms = [{n:0,watch:0,cents:0},{n:0,watch:0,cents:0}];
  const valid = order.corrected ? order.charged.slice(0, -2) : order.charged;
  for (const [id,src,cents] of valid) {
    if (src !== "P") continue;
    const slot = Number(id.slice(order.id.length + 1));
    const a = arms[order.micro.arms[slot]];
    a.n++; a.watch += Number(family.events[id][3]); a.cents += cents;
  }
  return arms;
}
export function versionDecision(rows) {
  const d = difference(rows[1], rows[0], "watch");
  if (!d || Math.min(...rows.map((x) => x.n)) < 200)
    return "样本还少，可以付费给每版新增 400 位观众，再决定用哪版。";
  if (d.lo > 0.03) return "有效观看差的下界超过 3 个百分点，倾向修好声音前置。";
  if (d.hi < -0.03) return "原版的有效观看优势过线，倾向原版开头。";
  return "有效观看差异仍不稳定。两个开头均可保留，由作者选更符合表达意图的一版。";
}
export function population(contract) {
  const { slots, seed, audience, world, version } = contract;
  const rows = Array.from({ length: slots }, (_, i) => ({
    arm:
      audience === "learn"
        ? 0
        : audience === "memory"
          ? 1
          : i % 2 ^ ((Math.imul((i >> 1) + seed, 2654435761) >>> 31) & 1),
    ...zeros(),
    age: 0,
  }));
  for (const arm of [0, 1]) {
    const ids = rows.flatMap((row, i) => (row.arm === arm ? [i] : []));
    const props =
      world === "poor"
        ? [0.16, 0.018, 0.008, 0.006, 0.004, 0.012, 0.004, 0.09]
        : arm === 0
          ? [0.52, 0.12, 0.164, 0.052, 0.04, 0.12, 0.052, 0.008]
          : [
              version === "sound" ? 0.43 : 0.34,
              0.26,
              0.068,
              0.084,
              0.06,
              0.04,
              0.02,
              0.012,
            ];
    Object.keys(metrics).forEach((k, j) =>
      mark(rows, ids, k, props[j], seed + 311 * j + arm * 101),
    );
    const ages = shuffled(ids, seed + 401 + arm);
    ages.forEach(
      (idx, i) =>
        (rows[idx].age =
          i < ages.length * 0.32 ? 0 : i < ages.length * 0.78 ? 1 : 2),
    );
  }
  return rows;
}
export function campaignReport(f, o) {
  if (!o?.promotion) return null;
  const c = o.promotion,
    rows = population(c),
    arms = [0, 1].map(() => ({ n: 0, raw: 0, paid: 0, credit: 0, ...zeros() })),
    ages = [0, 0, 0];
  const refunded = new Set(
    o.corrected ? o.charged.slice(-2).map((v) => v[0]) : [],
  );
  const charged = new Map(
    o.charged.map(([id, src, cents]) => [id, { src, cents }]),
  );
  for (let i = 0; i < o.progress; i++) {
    const id = o.id + "-" + i,
      event = f.events[id];
    if (!event || event[1] !== o.id + "-" + event[0]) continue;
    const row = rows[i],
      a = arms[row.arm];
    a.raw++;
    if (refunded.has(id) || (o.status === "已结算" && !charged.has(id)))
      continue;
    a.n++;
    ages[row.age]++;
    for (const key in metrics)
      a[key] += key === "watch" ? Number(event[3]) : row[key];
    const charge = charged.get(id);
    if (charge) a[charge.src === "C" ? "credit" : "paid"] += charge.cents;
  }
  const totals = {};
  for (const k in arms[0]) totals[k] = arms[0][k] + arms[1][k];
  return {
    arms,
    totals,
    ages,
    diff: difference(arms[0], arms[1], c.goal),
    elapsed:
      o.status === "运行中"
        ? (c.hours * o.progress) / c.slots
        : (c.elapsed ?? c.hours),
  };
}
export function adviceFor(o, r) {
  const c = o.promotion,
    k = c.goal,
    t = r.totals;
  if (c.world === "check")
    return {
      choice: "wait",
      reason: "本批回执待核。先核对异常，再决定是否追加。",
    };
  if (!t.n)
    return {
      choice: "wait",
      reason: "本单没有合格观众，暂无目标率可比。已释放未用预算，可以先观察。",
    };
  if (t.n >= 50 && t.negative / t.n >= 0.04)
    return {
      choice: "stop",
      reason: `${t.negative}/${t.n} 位点了不感兴趣（${rate(t.negative, t.n)}），超过本演示预设的 4% 警戒线。建议停止追加，重新检查开头与受众是否匹配。`,
    };
  if (c.audience !== "both")
    return {
      choice: "compare",
      reason: `只投了一类观众：${metrics[k]} ${t[k]}/${t.n}。另一类没有同期样本，若仍需选择人群，可小范围比较。`,
    };
  if (Math.min(...r.arms.map((x) => x.n)) < 100)
    return {
      choice: "wait",
      reason:
        "至少一类不足 100 位合格观众。当前比例容易波动，先观察或结束本轮，补样须另行确认。",
    };
  const d = r.diff,
    win = d.lo > 0.03 ? 0 : d.hi < -0.03 ? 1 : null;
  if (win === null)
    return {
      choice: "compare",
      reason:
        "两组差值区间仍跨过预设的 3 点改善门槛。保留两个方向，缩小预算再比较，或停止追加。",
    };
  const selected = r.arms[win],
    other = r.arms[1 - win],
    label = directions[c.work][win][0];
  return {
    choice: win === 0 ? "learn" : "memory",
    reason: `以${goals[k]}为目标，${label}的比例为 ${rate(selected[k], selected.n)}，另一类为 ${rate(other[k], other.n)}。差值区间越过 3 点线，可优先小额试这一类。`,
  };
}
export function comparisonSnapshot(f, o) {
  const p = o.promotion,
    r = campaignReport(f, o);
  return {
    mode: f.mode,
    id: o.id,
    work: f.id,
    version: p.version,
    goal: p.goal,
    budget: p.budget,
    hours: p.hours,
    world: p.world,
    seed: p.seed,
    audience: p.audience,
    cashOnly: o.fund === "P",
    elapsed: r.elapsed,
    corrected: o.corrected,
    raw: r.totals.raw,
    n: r.totals.n,
    watch: r.totals.watch,
    outcome: r.totals[p.goal],
    net: o.cash.net + o.credit.net,
  };
}
