export const sources = ["N", "E", "R", "P", "C"];
export const fmt = (cents) => (cents / 100).toFixed(2);
export const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
export function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = Math.imul(a ^ (a >>> 15), a | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}
const fail = (message) => {
  throw new Error(message);
};
const integer = (v) => Number.isSafeInteger(v) && v >= 0;
const check = (condition, message) => {
  if (!condition) fail(message);
};
export function diffInterval(y1, n1, y0, n0, z = 1.96) {
  if (!n1 || !n0) return { diff: 0, lo: -1, hi: 1 };
  const p = y1 / n1,
    q = y0 / n0,
    err = z * Math.sqrt((p * (1 - p)) / n1 + (q * (1 - q)) / n0);
  return { diff: p - q, lo: p - q - err, hi: p - q + err };
}
export function wilsonUpper(count, n, z = 1.644854) {
  if (!n) return 1;
  const p = count / n,
    k = (z * z) / n;
  return (p + k / 2 + z * Math.sqrt((p * (1 - p) + k / 4) / n)) / (1 + k);
}
export const cleanSource = (source, kind, clean = true) =>
  source === "E" && ["first", "supplement"].includes(kind) && clean;
export function sampleOf(raw, seed) {
  if (raw.hist) return structuredClone(raw);
  const rng = random(seed),
    n = raw.n,
    types = new Uint8Array(n),
    common = Array.from({ length: n }, () => rng());
  raw.rates.forEach((rate, bit) => {
    const rank = common
      .map((u, i) => [u * 0.23 + rng() * 0.77, i])
      .sort((a, b) => a[0] - b[0]);
    for (let k = 0; k < Math.round(n * rate); k++)
      types[rank[k][1]] |= 1 << bit;
  });
  const hist = Array(16).fill(0);
  for (const mask of types) hist[mask]++;
  return { ...raw, hist };
}
export function combine(a, b) {
  return {
    n: a.n + b.n,
    assigned: a.assigned + b.assigned,
    hist: a.hist.map((v, i) => v + b.hist[i]),
    view: a.view + b.view,
    neg: a.neg + b.neg,
  };
}
export function evaluate(sample, rules, life = false) {
  if (!sample) return null;
  const w = life ? rules.equal : rules.weights,
    n = sample.n,
    totals = [0, 0, 0, 0];
  let sum = 0,
    sq = 0;
  sample.hist.forEach((count, mask) => {
    let score = 0;
    for (let i = 0; i < 4; i++)
      if (mask & (1 << i)) {
        totals[i] += count;
        score += w[i];
      }
    sum += count * score;
    sq += count * score * score;
  });
  const mean = n ? sum / n : 0,
    se =
      n > 1 ? Math.sqrt(Math.max(0, sq - (sum * sum) / n) / (n * (n - 1))) : 1;
  const lo = mean - 1.96 * se,
    hi = mean + 1.96 * se,
    cut = (life ? rules.lifeUpper : rules.referenceUpper) + rules.effectFloor,
    negUpper = wilsonUpper(sample.neg, n);
  const status =
    n < rules.minSample
      ? "不足"
      : hi < cut ||
          sample.view / n < rules.watchFloor ||
          sample.neg / n > rules.negCeil
        ? "未过"
        : lo > cut && negUpper < rules.negCeil
          ? "通过"
          : "不足";
  return {
    n,
    totals,
    mean,
    se,
    lo,
    hi,
    cut,
    negUpper,
    watch: n ? sample.view / n : 0,
    equal: totals.reduce((s, x) => s + x, 0) / Math.max(1, n) / 4,
    status,
  };
}
export function experiment(config, work, type, option = "split") {
  const base = config.demo,
    dir = type === "direction";
  let arms, unit, locks, denominator;
  if (dir) {
    arms = structuredClone(base.direction).map((a, i) => ({
      ...a,
      name: work.directions[i] ?? a.name,
    }));
    if (option === "A" || option === "B") {
      const baseExperiment = experiment(config, work, "direction", "split"),
        index = option === "A" ? 0 : 1;
      const active = baseExperiment.assignments.filter(
          (row) => row.arm === index,
        ),
        hold = baseExperiment.assignments.filter((row) => row.arm === 2);
      const quota = 2 * arms[index].v;
      const assigned = [
        ...active.map((row, i) => ({
          ...row,
          arm: 0,
          direct: true,
          watched: i < quota,
          all: i < quota || row.natural,
        })),
        ...hold.map((row) => ({ ...row, arm: 1 })),
      ];
      const pair = [
        {
          ...arms[index],
          d: active.length,
          v: quota,
          y: assigned.filter((x) => x.arm === 0 && x.all).length,
        },
        arms[2],
      ];
      return {
        ...baseExperiment,
        option,
        arms: pair,
        assignments: assigned,
        ci: diffInterval(pair[0].y, pair[0].n, pair[1].y, pair[1].n),
        verdict: "单方向与正常分发对照",
      };
    }
    unit = "全来源有效观看";
    denominator = "全部原始分派者";
    locks = "原片、标题、封面、竞价、频控";
  } else {
    const spec = base.variant,
      values = spec[option] ?? spec.opening;
    arms = ["原版", "授权版本"].map((name, i) => ({
      name,
      n: spec.rendered[i],
      assigned: spec.assigned[i],
      d: spec.rendered[i],
      v: values[i],
      y: values[i],
    }));
    unit = option === "cover" || option === "title" ? "主动打开" : "有效观看";
    denominator =
      option === "cover" || option === "title"
        ? "实际看到封面与标题的观众"
        : "随机分派的合格展示";
    locks = "同一方向、受众、位次、时段和竞价";
  }
  const ci = diffInterval(arms[0].y, arms[0].n, arms[1].y, arms[1].n);
  const rng = random(
      config.seed +
        (dir ? 151 : 269 + ["cover", "title", "opening"].indexOf(option) * 37),
    ),
    assignments = [];
  const pool = Array.from(
    { length: arms.reduce((v, a) => v + (a.assigned ?? a.n), 0) },
    (_, i) => (dir ? "d" : "v-" + option + "-") + i,
  );
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  let position = 0;
  arms.forEach((arm, k) => {
    for (let i = 0; i < (arm.assigned ?? arm.n); i++) {
      const direct = i < arm.d,
        watched = direct && i < arm.v,
        other = !direct && i < arm.d + arm.y - arm.v;
      const viewer = pool[position++];
      assignments.push({
        viewer,
        arm: k,
        direct,
        watched,
        natural: other,
        all: watched || other,
        rank: rng(),
      });
    }
  });
  assignments.sort((a, b) => a.rank - b.rank);
  return {
    test_type: type,
    option,
    arms,
    assignments,
    unit,
    denominator,
    locks,
    ci,
    verdict: dir
      ? arms.length === 2
        ? "单方向与正常分发对照"
        : ci.lo > config.rules.directionWin
          ? "达到预设优势"
          : "方向尚分不清"
      : ci.lo > config.rules.directionWin
        ? "改版达到预设优势"
        : "版本差异证据不足",
  };
}
export function acceptUnits(cap, unit, count) {
  check(
    integer(cap) && integer(unit) && unit > 0 && integer(count),
    "交付计价必须使用整数单位",
  );
  const units = Math.min(count, Math.floor(cap / unit));
  return { units, net: units * unit, released: cap - units * unit };
}
export function reserveProfile(rules, slotCost = rules.slotCost) {
  const slots = rules.primarySlots + rules.backupSlots;
  return {
    slots,
    reserve: Math.round(100 * (slots * slotCost + 2 * rules.execution)),
  };
}
export function directionProof(config) {
  const [a, b] = config.demo.referenceExperiment.arms,
    ci = diffInterval(a.y, a.n, b.y, b.n);
  return {
    ...ci,
    ok:
      config.demo.referenceExperiment.excludeOwn &&
      ci.lo > config.rules.directionFloor,
  };
}
export function exposure(s, id, src, line, viewer, watch = false) {
  check(
    sources.includes(src) && typeof line === "string" && line.length > 0,
    "来源或交付子单缺失",
  );
  check(
    (src === "N" && line === "system-N") ||
      (src === "E" && (line === "system-E" || line.startsWith("E-"))) ||
      (["R", "P", "C"].includes(src) && line.endsWith("-" + src)),
    "来源与交付子单不符",
  );
  const old = s.events[id],
    value = [src, line, viewer, watch ? 1 : 0];
  if (old) {
    check(
      old.every((v, i) => v === value[i]),
      "展示已经绑定其他来源或子单",
    );
    return;
  }
  s.events[id] = value;
}
export function routeOpportunity(
  s,
  id,
  offer,
  viewer,
  watched,
  baselineSame = false,
) {
  const [src, child] = baselineSame ? ["N", "system-N"] : offer;
  exposure(s, id, src, child, viewer, watched);
  return src;
}
export function newFamily(cfg, id, mode = "new") {
  const s = {
    id,
    mode,
    day: 0,
    auth: false,
    step: 0,
    sample: null,
    supplement: false,
    maturity: null,
    proof: false,
    risk: "clear",
    rank: 1,
    frozenAt: null,
    clockHold: 0,
    flags: { watch: false, mixed: false, cross: false, inventory: true },
    grants: {},
    orders: [],
    entries: [],
    events: {},
    experiments: [],
    appeals: [],
    messages: [],
    loss: 0,
    historyEligible: id === "cross" ? 2 : 0,
    versionConsent: false,
    rDeclined: false,
    usedStage: { R: false, C: false },
    social: {},
    caseProfile: cfg.demo.scenarioVersion,
  };
  const heldViewers = experiment(
    cfg,
    cfg.demo.works.find((w) => w.id === id),
    "direction",
    "split",
  )
    .assignments.filter((a) => a.natural)
    .map((a) => a.viewer);
  for (let i = 0; i < cfg.demo.natural; i++)
    exposure(
      s,
      "N" + i,
      "N",
      "system-N",
      heldViewers[i] ?? "u" + i,
      i < cfg.demo.naturalWatch,
    );
  return s;
}
export function summary(s) {
  const counts = Object.fromEntries(sources.map((k) => [k, 0])),
    unique = new Set(),
    viewers = new Set();
  for (const [src, line, u, watched] of Object.values(s.events)) {
    counts[src]++;
    unique.add(u);
    if (watched) viewers.add(u);
  }
  return { counts, reach: unique.size, watched: viewers.size };
}
const workOf = (cfg, s) => cfg.demo.works.find((w) => w.id === s.id);
const ruling = (cfg, s) => evaluate(s.sample, cfg.rules, s.id === "life");
function line(s, type, source, amount, ref, extra = {}) {
  s.entries.push({ at: s.day, type, source, amount, ref, ...extra });
}
function grantMove(s, key, from, to, amount, ref) {
  const g = s.grants[key];
  check(g && integer(amount) && g[from] >= amount, "原批次可用量不足");
  if (!amount) return;
  g[from] -= amount;
  g[to] += amount;
  line(s, from + "→" + to, key, amount, ref, { batch: g.id });
}
function grant(s, cfg, kind, amount) {
  check(
    s.auth && s.mode === "new" && s.flags.inventory,
    "当前无可承诺库存或未授权",
  );
  check(s.risk === "clear", "该批资格待复核，未生成余额");
  check(
    ruling(cfg, s)?.status === "通过" && s.day <= s.qualUntil,
    "作品尚无有效资格",
  );
  check(!s.usedStage[kind] && !s.usedStage.C, "本家族阶段已签发");
  if (kind === "C")
    check(s.proof && s.day >= s.maturity, "独立同类证据或成熟窗口尚未就绪");
  const r = cfg.rules,
    lots = kind === "R" ? 1 : amount / r.cLot;
  check(
    (kind === "R" && amount === r.rUnits) ||
      (kind === "C" && [1, 2].includes(lots)),
    "无此签发档位",
  );
  const previous = s.grants.R;
  check(!previous?.started || lots === 1, "已启动 R 的家族最多再领一档 C");
  if (kind === "C" && previous && !previous.started) {
    check(!previous.held, "先停下未启动的 R 子单");
    grantMove(s, "R", "available", "revoked", previous.available, "原子改选 C");
    previous.reserve = 0;
    previous.slots = 0;
  }
  const g = {
    id: s.id + "-" + kind,
    kind,
    issued: amount,
    available: amount,
    held: 0,
    disputed: 0,
    used: 0,
    expired: 0,
    revoked: 0,
    reserve: reserveProfile(r).reserve * lots,
    slots: reserveProfile(r).slots * lots,
    until: s.day + (kind === "R" ? r.rDays : r.cDays),
    crossNet: 0,
    crossHeld: 0,
    started: false,
  };
  s.grants[kind] = g;
  s.usedStage[kind] = true;
  line(s, "签发", kind, amount, g.id, { reserve: g.reserve });
  return g;
}
export function crossAvailable(g) {
  return g
    ? Math.max(
        0,
        Math.min(
          g.available,
          Math.floor(g.issued / 2) - g.crossNet - g.crossHeld,
        ),
      )
    : 0;
}
function intake(s, cfg, kind, raw) {
  check(s.auth && s.mode === "new", "请先授权本作免费首探");
  check(cleanSource("E", kind), "来源不能用于资格");
  if (kind === "first") check(!s.sample, "首探已完成");
  if (kind === "supplement")
    check(
      s.sample && !s.supplement && ruling(cfg, s).status === "不足",
      "只允许一次预定补样",
    );
  const b = sampleOf(raw, cfg.seed + (kind === "first" ? 0 : 1));
  check(b.hist.reduce((a, v) => a + v, 0) === b.n, "样本计数不守恒");
  s.sample = s.sample ? combine(s.sample, b) : b;
  s.supplement = kind === "supplement";
  s.qualUntil = s.day + cfg.rules.qualDays;
  s.maturity = s.day + cfg.rules.matureDay;
  for (let i = 0; i < b.n; i++)
    exposure(s, "E" + kind + i, "E", "E-" + kind, "e" + kind + i, i < b.view);
  if (s.id === "risk") {
    s.risk = "pre";
    s.frozenAt = s.day;
  }
}
function baseOrder(s, cfg, p) {
  check(s.auth, "请先确认原片推广授权");
  check(s.flags.inventory, "库存暂缺，未冻结任何金额");
  check(s.risk !== "fraud", "此作品已停止新投递");
  const fund = p.fund,
    metric = p.metric ?? "display",
    target = p.target ?? "self";
  check(
    ["P", "C", "mixed", "R"].includes(fund) &&
      ["display", "watch"].includes(metric),
    "无效订单用途",
  );
  check(metric === "display" || s.flags.watch, "观看计费灰度未开启");
  if (s.mode === "old") check(fund === "P", "现有机制模拟只开现金单");
  check(fund !== "mixed" || s.flags.mixed, "混付灰度未开启");
  check(
    target === "self" ||
      (s.flags.cross &&
        s.historyEligible >= 2 &&
        s.targetOK &&
        s.proof &&
        ["C", "mixed"].includes(fund)),
    "后作资格、授权或跨作开关未通过",
  );
  let c = ["C", "mixed"].includes(fund) ? (p.c ?? 0) : 0,
    pay = ["P", "mixed"].includes(fund) ? (p.p ?? 0) : 0;
  const unit = metric === "watch" ? cfg.rules.watch : cfg.rules.display;
  check(integer(c) && integer(pay) && c + pay <= 100000, "金额须为合法整分");
  if (fund === "C") check(c > 0 && !pay, "纯额度单的现金上限为零");
  if (fund === "P")
    check(
      pay >= unit ||
        (metric === "display" &&
          pay > 0 &&
          s.orders.some(
            (o) =>
              o.status === "已结算" &&
              o.cash.released === pay &&
              !o.tailClaimed,
          )),
      "现金预算不足一个单位",
    );
  if (fund === "mixed") check(c >= unit && pay >= unit, "两条资金腿都需可交付");
  if (c) {
    check(
      s.risk === "clear" && s.grants.C?.available >= c,
      "可用额度不足或待核",
    );
    if (target === "next")
      check(c <= crossAvailable(s.grants.C), "超过本批可跨余量");
  }
  let r = 0;
  if (fund === "R") {
    check(
      s.risk === "clear" && s.grants.R?.available > 0,
      "探索权暂无可用余次",
    );
    r = s.grants.R.available;
  }
  const id = "O" + String(s.orders.length + 1).padStart(2, "0");
  const o = {
    id,
    fund,
    metric,
    unit,
    target,
    direction: p.direction ?? "A",
    goal: p.goal ?? "触达新观众",
    at: s.day,
    expiry: s.day + cfg.rules.fulfillDays,
    status: "运行中",
    cash: { cap: pay, held: pay, net: 0, released: 0, refunded: 0 },
    credit: { cap: c, net: 0, held: c },
    right: { cap: r, net: 0, held: r },
    delivered: 0,
    queue: [],
    charged: [],
    rejected: 0,
    candidates: 0,
    pending: 0,
    progress: 0,
    versions: [],
    corrected: false,
    lockedFlags: { ...s.flags },
    seen: {},
    plan: [],
    stage: 0,
  };
  if (c) {
    grantMove(s, "C", "available", "held", c, id);
    if (target === "next") s.grants.C.crossHeld += c;
  }
  if (r) grantMove(s, "R", "available", "held", r, id);
  if (pay) line(s, "冻结现金", "P", pay, id);
  s.orders.push(o);
  return o;
}
function plan(s, cfg, o) {
  const demo = cfg.demo,
    cap = o.cash.cap + o.credit.cap;
  let n,
    success,
    repeat = 0,
    invalid = 0;
  if (o.fund === "R") {
    n = o.right.cap;
    success = n;
  } else if (o.metric === "display") {
    success = Math.min(500, Math.floor(cap / o.unit));
    n = success;
    if (!success && ["C", "P"].includes(o.fund)) {
      const g = s.grants.C,
        previous = s.orders.find(
          (x) =>
            x.status === "已结算" &&
            x.cash.released === o.cash.cap &&
            !x.tailClaimed,
        );
      const genuine =
        o.fund === "C"
          ? g.available === 0 && g.held === o.credit.cap && g.disputed === 0
          : !!previous;
      check(
        genuine &&
          !s.tailHeld &&
          (s.tailDay == null || s.day - s.tailDay >= 30),
        "仅能以末笔封顶价结清原批尾分",
      );
      o.tail = true;
      o.tailParent = o.fund === "P" ? previous.id : null;
      o.unit = cap;
      n = success = 1;
      s.tailHeld = o.id;
    }
  } else {
    const fixture = o.fund === "C" ? demo.creditCase : demo.cashCase;
    const scale = cap / fixture.cap;
    n = Math.max(1, Math.min(1400, Math.round(fixture.exposures * scale)));
    success = Math.min(
      Math.floor(cap / o.unit),
      Math.round(fixture.pass * scale),
      n,
    );
    repeat = Math.min(n - success, Math.round(fixture.repeat * scale));
    invalid = Math.min(
      n - success - repeat,
      Math.round(fixture.invalid * scale),
    );
  }
  const positions = Array.from({ length: n }, (_, i) => i);
  const rng = random(cfg.seed + o.id.charCodeAt(o.id.length - 1));
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [positions[i], positions[j]] = [positions[j], positions[i]];
  }
  const indexBySlot = new Map(positions.map((pos, i) => [pos, i]));
  const entries = [];
  const assigned =
    o.fund === "R"
      ? experiment(
          cfg,
          workOf(cfg, s),
          "direction",
          o.direction,
        ).assignments.filter((a) => a.direct)
      : [];
  for (let i = 0; i < n; i++) {
    const ix = indexBySlot.get(i);
    let src = o.fund,
      serial = o.id + "-" + i;
    if (o.fund === "mixed") {
      const frac = o.credit.cap / (o.credit.cap + o.cash.cap);
      src = Math.floor((i + 1) * frac) > Math.floor(i * frac) ? "C" : "P";
    }
    let type =
      ix < success
        ? "pass"
        : ix < success + repeat
          ? "repeat"
          : ix < success + repeat + invalid
            ? "invalid"
            : "short";
    let watched =
      o.metric === "watch" ? type === "pass" : ix < Math.round(n * 0.43);
    if (o.fund === "R") watched = assigned[i].watched;
    // A repeat callback can arrive before its matching delivery. Group keys are checked again at settlement.
    entries.push([
      serial,
      src,
      assigned[i]?.viewer ??
        o.id + "v" + (type === "repeat" ? "repeat" + ix : i),
      type,
      watched ? 1 : 0,
    ]);
  }
  o.plan = entries;
}
function deliver(s, cfg, o, all) {
  if (s.risk === "post" && o?.credit.cap)
    fail("涉案子单已停新增投递，可停单核对已有交付");
  check(o?.status === "运行中", "订单已结束或不存在");
  const end = all
    ? o.plan.length
    : Math.min(
        o.plan.length,
        o.progress + Math.max(1, Math.ceil(o.plan.length / 2)),
      );
  if (o.fund === "R" && end > o.progress) s.grants.R.started = true;
  for (let i = o.progress; i < end; i++) {
    const [id, src, viewer, type, watched, baselineSame] = o.plan[i];
    const routed = routeOpportunity(
      s,
      id,
      [src, o.id + "-" + src],
      viewer,
      !!watched,
      baselineSame,
    );
    if (routed !== src) continue;
    o.delivered++;
    if (type !== "short") {
      o.queue.push([id, src, viewer, type]);
      o.candidates++;
    }
  }
  o.progress = end;
  o.pending = o.queue.length;
}
function settle(s, o) {
  check(o?.status === "运行中", "订单已结算");
  for (const [id, src, v, type] of o.queue) {
    const bucket = src === "R" ? o.right : src === "C" ? o.credit : o.cash,
      price = src === "R" ? 1 : o.unit;
    if (
      type !== "pass" ||
      o.seen[v] ||
      !acceptUnits(bucket.held, price, 1).units
    ) {
      o.rejected++;
      continue;
    }
    o.seen[v] = true;
    bucket.held -= price;
    bucket.net += price;
    o.charged.push([id, src, price]);
    if (src === "P") line(s, "验收实扣", "P", price, o.id);
    else {
      grantMove(s, src, "held", "used", price, o.id);
      if (src === "C" && o.target === "next") {
        s.grants.C.crossHeld -= price;
        s.grants.C.crossNet += price;
      }
    }
  }
  for (const [src, b] of [
    ["R", o.right],
    ["C", o.credit],
    ["P", o.cash],
  ]) {
    const left = b.held;
    if (!left) continue;
    if (src === "P") {
      b.released += left;
      line(s, "现金解冻", src, left, o.id);
    } else {
      const g = s.grants[src];
      grantMove(
        s,
        src,
        "held",
        s.risk === "post"
          ? "disputed"
          : s.day > g.until
            ? "expired"
            : "available",
        left,
        o.id,
      );
      if (src === "C" && o.target === "next") g.crossHeld -= left;
    }
    b.held = 0;
  }
  if (o.tail) {
    s.tailHeld = null;
    if (o.charged.length) {
      s.tailDay = s.day;
      if (o.tailParent)
        s.orders.find((x) => x.id === o.tailParent).tailClaimed = true;
    }
  }
  o.queue = [];
  o.plan = [];
  o.pending = 0;
  o.status = "已结算";
  o.versions.push({
    version: 1,
    netP: o.cash.net,
    netC: o.credit.net,
    netR: o.right.net,
  });
}
function correct(s, cfg, o) {
  check(o?.status === "已结算", "请先验收订单");
  if (o.corrected) return;
  const items = o.charged.slice(-Math.min(2, o.charged.length));
  check(items.length, "本单没有可冲正的收费项");
  for (const [id, src, price] of items) {
    const b = src === "R" ? o.right : src === "C" ? o.credit : o.cash;
    b.net -= price;
    if (src === "P") {
      b.refunded += price;
      line(s, "原支付渠道退款", "P", price, o.id, { reverse: id });
    } else {
      const g = s.grants[src];
      if (s.day > g.until) g.until = s.day + cfg.rules.fulfillDays;
      if (
        src === "C" &&
        s.tailDay != null &&
        g.available + price < cfg.rules.display
      )
        g.until = Math.max(g.until, s.tailDay + 30 + cfg.rules.fulfillDays);
      grantMove(
        s,
        src,
        "used",
        s.risk === "post"
          ? "disputed"
          : s.risk === "fraud"
            ? "revoked"
            : "available",
        price,
        o.id,
      );
      if (s.risk === "fraud" && src === "C")
        s.loss = Math.max(0, s.loss - price);
      s.entries.at(-1).reverse = id;
      if (o.target === "next" && src === "C") g.crossNet -= price;
    }
    s.events[id][3] = 0;
    o.rejected++;
  }
  o.corrected = true;
  o.versions.push({
    version: 2,
    netP: o.cash.net,
    netC: o.credit.net,
    netR: o.right.net,
  });
}
function clock(s, cfg, days) {
  check(integer(days) && days > 0 && days <= 90, "天数无效");
  s.day += days;
  for (const o of s.orders)
    if (o.status === "运行中" && s.day > o.expiry) settle(s, o);
  for (const [k, g] of Object.entries(s.grants))
    if (s.day > g.until && g.available > 0)
      grantMove(s, k, "available", "expired", g.available, "到期");
}
export function validate(s) {
  for (const g of Object.values(s.grants)) {
    const amounts = [
      "available",
      "held",
      "disputed",
      "used",
      "expired",
      "revoked",
    ].map((k) => g[k]);
    check(
      amounts.every(integer) && amounts.reduce((a, b) => a + b, 0) === g.issued,
      "权益守恒失败",
    );
    check(
      g.crossNet >= 0 &&
        g.crossHeld >= 0 &&
        g.crossNet + g.crossHeld <= Math.floor(g.issued / 2),
      "跨作超出半额",
    );
  }
  for (const o of s.orders) {
    const c = o.cash;
    check(
      [c.held, c.net, c.released, c.refunded].every(integer) &&
        c.cap === c.held + c.net + c.released + c.refunded,
      "现金守恒失败",
    );
  }
  return true;
}
export function act(input, cfg, action, p = {}) {
  if (p.eventId && input.processed?.[p.eventId]) {
    check(
      input.processed[p.eventId] === JSON.stringify([action, p]),
      "同一消息的内容冲突",
    );
    return input;
  }
  const s = structuredClone(input),
    w = workOf(cfg, s),
    o = () => s.orders.find((x) => x.id === p.id) ?? s.orders.at(-1);
  if (action === "auth") {
    s.auth = true;
  } else if (action === "flag") {
    check(Object.hasOwn(s.flags, p.key), "未知开关");
    s.flags[p.key] = !!p.value;
  } else if (action === "first" || action === "supplement") {
    check(
      cleanSource(p.source ?? "E", p.kind ?? action, p.clean !== false),
      "付费、权益、E-auto 及回流不可作资格样本",
    );
    const raw =
      p.raw ??
      (action === "first"
        ? w.basic
        : (w.supp ?? {
            assigned: 300,
            n: 240,
            rates: [0.08, 0.04, 0.02, 0.02],
            view: 99,
            neg: 0,
          }));
    intake(s, cfg, action, raw);
  } else if (action === "mature") {
    check(s.sample, "先完成首探");
    if (s.day < s.maturity) clock(s, cfg, s.maturity - s.day);
    s.proof = directionProof(cfg).ok;
  } else if (action === "grantR" || action === "grantC") {
    grant(
      s,
      cfg,
      action === "grantR" ? "R" : "C",
      action === "grantR" ? cfg.rules.rUnits : (p.amount ?? cfg.rules.cLot),
    );
  } else if (action === "decline") {
    if (s.grants.R?.held) fail("请先停单");
    if (s.grants.R)
      grantMove(
        s,
        "R",
        "available",
        "revoked",
        s.grants.R.available,
        "作者放弃",
      );
    s.rDeclined = true;
  } else if (action === "open") {
    const order = baseOrder(s, cfg, p);
    plan(s, cfg, order);
  } else if (action === "batch") deliver(s, cfg, o(), false);
  else if (action === "finish") {
    deliver(s, cfg, o(), true);
    settle(s, o());
  } else if (action === "stop") settle(s, o());
  else if (action === "correct") correct(s, cfg, o());
  else if (action === "experiment") {
    check(s.auth, "先授权原片");
    if (p.type === "variant") check(s.versionConsent, "需要第二版明确授权");
    if (p.type === "direction")
      check(
        s.orders.some(
          (x) =>
            x.fund === "R" &&
            x.status === "已结算" &&
            x.right.net === cfg.rules.rUnits &&
            x.direction === (p.option ?? "split"),
        ),
        "请先完成对应的 400 次方向测试",
      );
    if (
      s.experiments.some((x) => x.test_type === p.type && x.option === p.option)
    )
      return s;
    const ex = experiment(cfg, w, p.type, p.option);
    ex.id = "X" + (s.experiments.length + 1);
    if (p.type === "variant")
      ex.versions = {
        original: w.title,
        alternative:
          p.alternative ||
          {
            cover: "主体特写封面",
            opening: "从检修动作开始",
            title: "手作过程的另一种标题",
          }[p.option],
        variable: p.option,
        authorized: true,
      };
    if (p.type === "variant")
      for (const row of ex.assignments)
        if (row.direct)
          exposure(
            s,
            ex.id + row.viewer,
            "E",
            "E-auto-" + ex.id,
            row.viewer,
            row.watched,
          );
    s.experiments.push(ex);
  } else if (action === "version") {
    s.versionConsent = !!p.value;
  } else if (action === "day") clock(s, cfg, p.days ?? 1);
  else if (action === "fault") {
    const g = s.grants[p.kind ?? "R"];
    check(g, "缺少受影响的批次");
    const days = p.days ?? 2;
    // Restore only interruptions in the original lot. Healthy lots follow their own clock.
    g.until += days;
    for (const ord of s.orders)
      if (
        ord.status === "运行中" &&
        (p.kind === "C" ? ord.credit.cap : ord.right.cap)
      )
        ord.expiry += days;
    clock(s, cfg, days);
    line(s, "平台故障补期", g.kind, days, g.id, { unit: "天" });
  } else if (action === "risk") {
    check(s.risk !== "post", "涉案余额已挂起");
    s.frozenAt = s.day;
    s.risk = s.grants.C ? "post" : "pre";
    if (s.risk === "post")
      grantMove(
        s,
        "C",
        "available",
        "disputed",
        s.grants.C.available,
        "涉案批次",
      );
  } else if (action === "appeal") {
    check(["pre", "post"].includes(s.risk), "没有待核争议");
    s.appeals.push({
      at: s.day,
      reason: p.reason ?? "请求异人复核",
      status: "已受理",
    });
  } else if (action === "resolve") {
    check(["pre", "post"].includes(s.risk), "当前没有待核案件");
    const delay = Math.max(1, s.day - (s.frozenAt ?? s.day) + 1);
    for (const ord of s.orders)
      if (ord.status === "运行中" && s.risk === "post" && ord.credit.cap)
        settle(s, ord);
    const g = s.grants.C;
    if (p.fraud) {
      if (g) {
        grantMove(s, "C", "disputed", "revoked", g.disputed, "确证");
        s.loss = g.used;
      }
      s.risk = "fraud";
    } else {
      if (g) {
        grantMove(s, "C", "disputed", "available", g.disputed, "误判恢复");
        g.until += delay;
      }
      s.qualUntil = (s.qualUntil ?? s.day) + delay;
      s.risk = "clear";
      s.clockHold += delay;
    }
    s.appeals.push({
      at: s.day,
      reason: p.fraud ? "独立证据确认关联任务" : "独立样本证明正常共创",
      status: p.fraud ? "撤销未用涉案额" : "恢复原排位、余额与期限",
    });
  } else if (action === "target") {
    check(s.id === "cross" && s.historyEligible >= 2, "历史独立资格不足");
    s.targetOK = true;
  } else if (action === "social") {
    s.social[p.key] = !s.social[p.key];
  } else fail("未知操作");
  if (p.eventId) {
    s.processed ??= {};
    s.processed[p.eventId] = JSON.stringify([action, p]);
  }
  validate(s);
  return s;
}
export class DouyinCliAdapter {
  constructor() {
    this.mode = "disabled";
  }
  status() {
    return {
      mode: this.mode,
      reason:
        "未提供并核验 CLI 路径、帮助、认证与授权范围。当前只读本机模拟数据。",
    };
  }
  execute() {
    throw new Error("真实模式不可用。外部适配器没有分发、发权或扣费权限。");
  }
}
