import {
  goals,
  miniPrices,
  worlds,
  recipe,
  population,
  campaignReport,
  comparisonSnapshot,
} from "./campaign-data.mjs";
const defaults = () => ({
  audience: "both",
  goal: "interact",
  budget: 10000,
  hours: 6,
  fund: "P",
  credit: 0,
  world: "normal",
});
const fresh = (f) => ({
  phase: f.mode === "old" ? "work" : "compose",
  version: "original",
  published: null,
  sample: 0,
  orderId: null,
  draft: defaults(),
  decision: null,
  owner: "self",
});
export const campaignState = (f) => f.campaign ?? fresh(f);
export function reconcileCampaign(f) {
  const c = f.campaign;
  if (c?.miniStage === "live" && f.orders.find(o => o.id === c.miniId)?.status === "已结算") c.miniStage = "done";
  if (c?.phase === "live") {
    const o = f.orders.find((x) => x.id === c.orderId);
    if (o?.promotion && o.status === "已结算") {
      o.promotion.elapsed ??=
        (o.promotion.hours * o.progress) / o.promotion.slots;
      o.promotion.stopped ??= o.progress < o.promotion.slots;
      c.phase = "report";
    }
  }
  return f;
}
export const activeOrder = (f, c = campaignState(f)) =>
  f.orders.find((o) => o.id === c.orderId);
const ensure = (value, msg) => {
  if (!value) throw Error(msg);
};
export function transition(original, cfg, action, value, act, fields = {}) {
  let f = structuredClone(original);
  let c = (f.campaign ??= fresh(f));
  const old = f.mode === "old",
    phase = c.phase;
  const at = (...list) =>
    ensure(list.includes(phase), "页面已更新，请按当前步骤继续。");
  const run = (cmd, p = {}) => {
    f = act(f, cfg, cmd, p);
    c = f.campaign;
  };
  const o = activeOrder(f, c);
  if (c.miniStage === "live" && f.orders.find(x => x.id === c.miniId)?.status === "运行中" && !["mini-batch","mini-finish","mini-stop","start"].includes(action)) throw Error("请先停止或结算这笔版本补样单。");
  const setDraft = (d) => {
    const goal = d.goal ?? c.draft.goal,
      budget = d.budget ?? c.draft.budget,
      hours = d.hours ?? c.draft.hours,
      fund = d.fund ?? "P",
      credit = fund === "C" ? budget : fund === "mixed" ? d.credit : 0,
      world = d.world ?? c.draft.world;
    ensure(
      Object.hasOwn(goals, goal) && (!old || goal !== "watch"),
      "请选择当前模式可用的目标。",
    );
    const tail =
      fund === "C" &&
      budget > 0 &&
      budget < cfg.rules.display &&
      budget === f.grants.C?.available;
    ensure(
      Number.isInteger(budget) &&
        (budget >= cfg.rules.display || tail) &&
        budget <= 100000,
      "一般预算须在 0.04 至 1,000 元内，仅原批全部尾分可以例外。",
    );
    ensure(
      [6, 12].includes(hours) && Object.hasOwn(worlds, world),
      "请选择有效的演示时窗和场景。",
    );
    ensure(
      fund === "P" || (!old && ["C", "mixed"].includes(fund)),
      "这个模式仅支持现金推广。",
    );
    if (fund !== "P") {
      ensure(
        Number.isInteger(credit) &&
          credit > 0 &&
          credit <= (f.grants.C?.available ?? 0),
        "可用的本作额度不足。",
      );
      ensure(
        fund !== "mixed" ||
          (f.flags.mixed && credit >= 4 && budget - credit >= 4),
        "请检查混付开关及两部分金额。",
      );
    }
    Object.assign(c.draft, { goal, budget, hours, fund, credit, world });
  };
  switch (action) {
    case "start":
      if (value === "resume") break;
      if (c.miniStage === "live" && f.orders.find(x => x.id === c.miniId)?.status === "运行中") { c.phase = "versions"; break; }
      {
        const running = f.orders.find(
          (x) => x.promotion && x.status === "运行中",
        );
        if (running) {
          c.orderId = running.id;
          c.phase = "live";
          break;
        }
      }
      if (value === "credit") {
        const available = f.grants.C?.available ?? 0;
        ensure(!old && available >= 1, "没有可用于本次推广的本作额度。");
        c.published ??= c.version;
        c.draft.fund = "C";
        c.draft.budget = c.draft.credit = Math.min(cfg.rules.cLot, available);
        c.phase = "directions";
        break;
      }
      if (value === "work" || value === "paid") {
        if (!c.published) {
          c.published = c.version;
          c.draft.audience = c.version === "sound" ? "memory" : "learn";
        }
        c.phase = value === "work" ? "work" : old ? "settings" : "directions";
      } else {
        c.phase = old ? "work" : "compose";
        c.decision = null;
      }
      break;
    case "mini-directions":
      at("directions");
      ensure(!old, "请在明白投中预览两类人群试投。");
      c.draft.audience = "both";
      setDraft({budget:miniPrices.directions, hours:6, fund:"P", credit:0});
      c.phase = "quote";
      break;
    case "mini-offer":
    case "mini-review":
    case "mini-pay":
    case "mini-batch":
    case "mini-finish":
    case "mini-stop":
    case "mini-correct":
    case "mini-cancel": {
      at("versions");
      ensure(!old && f.id === "radio", "此单仅支持两个可比开头。");
      const order = f.orders.find(x => x.id === c.miniId && x.micro);
      if (action === "mini-offer") {
        ensure(!order && c.sample < 400, "本轮已经完成，或已有补充样本单。");
        c.miniPerArm = Number(value) === 400 ? 400 : 80;
        c.miniStage = "quote";
      } else if (action === "mini-cancel") {
        ensure(!order, "已支付的订单请先停止或结算。");
        c.miniStage = null;
      } else if (action === "mini-review") {
        ensure(!order && c.miniStage === "quote", "请先核对补样报价。");
        c.miniStage = "approved";
      } else if (action === "mini-pay") {
        ensure(c.miniStage === "approved" && !order, "请先核对报价并提交审核。");
        ensure(!f.orders.some(x => x.status === "运行中"), "请先结束在途订单。");
        if (!f.auth) run("auth");
        const perArm=c.miniPerArm??80;
        ensure([80,400].includes(perArm),"请选择可预留的补样档位。");
        run("open",{fund:"P",metric:"display",target:"self",p:perArm*2*miniPrices.unit,c:0,direction:"版本平分",goal:"比较两个开头的有效观看"});
        const o = f.orders.at(-1);
        // Dedicated, fixed-capacity paid sample inventory. All entries keep source P.
        // The general promotion window retains its existing 500-impression cap.
        o.plan=Array.from({length:perArm*2},(_,i)=>[o.id+"-"+i,"P",o.id+"v"+i,"pass",0]);
        let seed = cfg.seed + 821 + f.orders.length * 997;
        const draw = () => (seed = (Math.imul(seed,1664525)+1013904223) >>> 0) / 4294967296;
        const arms = [];
        for(let i=0;i<o.plan.length;i+=2) {
          const arm = Number(draw() >= .5);
          arms.push(arm,1-arm);
        }
        o.micro = {type:"versions",hours:6,perArm,reserved:perArm*2,arms:arms.slice(0,o.plan.length)};
        o.plan.forEach((e,i) => { e[4] = Number(draw() < (arms[i] ? .38 : .34)); });
        c.miniId = o.id;
        c.miniStage = "live";
      } else {
        ensure(order, "没有可更新的补样单。");
        if(action === "mini-correct") {
          ensure(order.status === "已结算" && order.charged.length, "请先结算有效交付。");
          run("correct",{id:order.id,eventId:order.id+"-micro-late"});
        } else {
          ensure(order.status === "运行中", "补样单已经结束。");
          if(action === "mini-batch") ensure(order.progress === 0,"首批已送达。");
          run(action.slice(5),{id:order.id});
          if(action !== "mini-batch") c.miniStage = "done";
        }
      }
      break;
    }
    case "test":
      at("compose");
      ensure(!old && f.id === "radio", "这条作品只提供一个原片。");
      c.sample = c.sample || 80;
      c.phase = "versions";
      break;
    case "more":
      at("versions");
      ensure(!c.miniId,"本轮已有付费补样单，请查看本单结果。");
      c.miniPerArm=400;
      c.miniStage="quote";
      break;
    case "wait":
      at("versions");
      c.phase = "paused";
      break;
    case "resume-study":
      at("paused");
      c.phase = "versions";
      break;
    case "version":
      at("compose", "versions", "work");
      ensure(
        value === "original" || (f.id === "radio" && value === "sound"),
        "该版本没有可播放的素材。",
      );
      c.version = value;
      if (phase === "work" && old) c.published = value;
      break;
    case "publish":
      at("compose", "versions", "paused");
      ensure(!old, "请从作品进入推广。");
      c.published = c.version;
      c.draft.audience = c.version === "sound" ? "memory" : "learn";
      c.phase = "work";
      break;
    case "boost":
      at("work", "done");
      {
        const running = f.orders.find(
          (x) => x.promotion && x.status === "运行中",
        );
        if (running) {
          c.orderId = running.id;
          c.phase = "live";
          break;
        }
      }
      c.published ??= c.version;
      c.orderId = null;
      c.decision = null;
      c.phase = old ? "settings" : "directions";
      break;
    case "audience":
      at("directions");
      ensure(
        !old && ["learn", "memory", "both"].includes(value),
        "请选择一个或两个方向。",
      );
      c.draft.audience = value;
      break;
    case "configure":
      at("directions");
      c.phase = "settings";
      break;
    case "quote":
      at("settings");
      setDraft(fields);
      c.phase = "quote";
      break;
    case "edit":
      at("quote", "review", "payment");
      c.phase = "settings";
      break;
    case "review":
      at("quote");
      c.phase = "review";
      break;
    case "approve":
      at("review");
      c.phase = "payment";
      break;
    case "pay": {
      at("payment");
      ensure(
        !f.orders.some((x) => x.promotion && x.status === "运行中"),
        "已有在途推广，请先查看该单。",
      );
      setDraft(c.draft);
      const d = { ...c.draft };
      if (!f.auth) run("auth");
      run("open", {
        fund: d.fund,
        metric: "display",
        target: "self",
        p: d.budget - d.credit,
        c: d.credit,
        direction: old ? "auto" : d.audience,
        goal: goals[d.goal],
      });
      const order = f.orders.at(-1);
      if (d.world === "small")
        order.plan = order.plan.slice(0, Math.min(60, order.plan.length));
      const ordinal = f.orders.filter((x) => x.promotion).length;
      const seed =
        c.pairedSeed ??
        cfg.seed +
          cfg.demo.works.findIndex((x) => x.id === f.id) * 1301 +
          ordinal * 997;
      order.promotion = {
        ...d,
        work: f.id,
        mode: f.mode,
        version: c.published ?? c.version,
        owner: c.owner,
        seed,
        slots: order.plan.length,
        audience: old ? "both" : d.audience,
        recipe,
      };
      if (c.pairedFrom) order.promotion.pairedFrom = c.pairedFrom;
      const rows = population(order.promotion);
      order.plan.forEach((event, i) => {
        event[4] = rows[i].watch;
      });
      c.orderId = order.id;
      c.phase = "live";
      delete c.pairedSeed;
      delete c.pairNotice;
      delete c.pairedFrom;
      break;
    }
    case "batch":
      at("live");
      ensure(o && o.progress === 0, "当前时段已显示。");
      run("batch", { id: o.id });
      break;
    case "finish":
    case "stop": {
      at("live");
      ensure(o?.status === "运行中", "订单已结算。");
      const elapsed =
        action === "stop"
          ? (o.promotion.hours * o.progress) / o.promotion.slots
          : o.promotion.hours;
      run(action, { id: o.id });
      const finished = activeOrder(f, c);
      finished.promotion.elapsed = elapsed;
      finished.promotion.stopped = action === "stop";
      c.phase = "report";
      break;
    }
    case "report": {
      const target = f.orders.find((x) => x.id === value && x.promotion);
      ensure(target, "该订单请从历史明细查看。");
      c.orderId = value;
      c.phase = target.status === "运行中" ? "live" : "report";
      break;
    }
    case "request-check":
      at("report");
      ensure(!old && o?.promotion?.world === "check", "此单没有待核提示。");
      if (!f.appeals.some((x) => x.orderId === o.id))
        f.appeals.push({
          orderId: o.id,
          at: f.day,
          reason: "申请核对投放回执",
          status: "已受理",
        });
      break;
    case "correct":
      at("report");
      ensure(
        !old && o?.promotion && o.charged.length,
        "这笔订单没有可复核的合格交付。",
      );
      run("correct", { id: o.id, eventId: o.id + "-late-1" });
      break;
    case "next": {
      at("report", "done");
      ensure(o?.promotion, "先选择要复盘的订单。");
      ensure(
        [
          "learn",
          "memory",
          "compare",
          "repeat",
          "revise",
          "wait",
          "stop",
        ].includes(value),
        "请选择可用的下一步。",
      );
      c.decision = value;
      if (["stop", "wait"].includes(value)) {
        c.phase = "done";
        break;
      }
      if (value === "revise") {
        ensure(!old, "请返回已发布作品。");
        c.phase = "compose";
        break;
      }
      c.draft = {
        ...defaults(),
        goal: o.promotion.goal,
        budget: o.promotion.budget,
        hours: o.promotion.hours,
        world: o.promotion.world,
        audience:
          value === "learn" || value === "memory"
            ? value
            : value === "compare"
              ? "both"
              : o.promotion.audience,
      };
      c.published = c.version = o.promotion.version;
      c.orderId = null;
      if (value === "learn" || value === "memory") {
        const prior = campaignReport(f, o).arms[value === "learn" ? 0 : 1];
        c.draft.budget = Math.min(
          c.draft.budget,
          Math.max(4, prior.paid + prior.credit),
        );
      }
      if (value === "compare")
        c.draft.budget = Math.min(
          c.draft.budget,
          Math.max(4, Math.floor((o.cash.net + o.credit.net) / 2)),
        );
      // Never convert spent credit or a smaller balance into a cash commitment.
      if (o.credit.cap > 0) {
        c.draft.fund = o.fund;
        const proposedCredit =
          o.fund === "C"
            ? c.draft.budget
            : Math.round((c.draft.budget * o.credit.cap) / o.promotion.budget);
        const remaining = f.grants.C?.available ?? 0;
        c.draft.credit = Math.min(proposedCredit, remaining);
        if (o.fund === "C") c.draft.budget = c.draft.credit;
        if (
          c.draft.credit < proposedCredit ||
          c.draft.credit < 4 ||
          (o.fund === "mixed" && !f.flags.mixed)
        ) {
          c.phase = "settings";
          break;
        }
      }
      c.phase = "quote";
      break;
    }
    case "back": {
      if (phase === "live" || phase === "report" || phase === "done") {
        c.phase = "work";
        break;
      }
      const previous = {
        versions: "compose",
        paused: "versions",
        work: old ? "work" : "compose",
        directions: "work",
        settings: old ? "work" : "directions",
        quote: "settings",
        review: "quote",
        payment: "review",
      };
      c.phase = previous[phase] ?? "compose";
      break;
    }
    case "reset":
      ensure(
        !f.orders.some((x) => x.promotion && x.status === "运行中"),
        "请先停单或完成当前投放。",
      );
      f.campaign = fresh(f);
      c = f.campaign;
      break;
    default:
      throw Error("未知的推广操作。");
  }
  return f;
}
export function pairedDraft(target, source, o) {
  ensure(o?.promotion && target.id === source.id, "请先完成同作品的一笔推广。");
  const c = campaignState(target);
  ensure(
    !target.orders.some((x) => x.promotion && x.status === "运行中"),
    "对照一侧有在途订单，请先从订单列表查看。",
  );
  const d = o.promotion,
    result = structuredClone(target);
  const notes = [];
  if (d.goal === "watch" && target.mode === "old")
    notes.push(
      "有效观看是方案增设的目标，对照先显示点赞评论量，请在设置重新确认。目标不同只能比较操作。",
    );
  if (o.credit.cap)
    notes.push("本次配对改用现金预算，只有预览，经你确认后才会支付。");
  result.campaign = {
    ...c,
    phase: "work",
    pairNotice: notes.join(" "),
    pairedFrom: comparisonSnapshot(source, o),
    owner: d.owner,
    orderId: null,
    decision: null,
    version: d.version,
    published: d.version,
    pairedSeed: d.seed,
    draft: {
      ...defaults(),
      audience: "both",
      budget: d.budget,
      world: d.world,
      hours: d.hours,
      goal: d.goal === "watch" && target.mode === "old" ? "interact" : d.goal,
    },
  };
  return result;
}
