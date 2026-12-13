import { b, esc, money, receiptFacts } from "./ui-kit.mjs";
const pct = (x) => (100 * x).toFixed(1) + "%";
const audienceHypotheses = {
  radio: ["想看旧机器怎样修复的人", "会从老物件想起家人的人"],
  life: ["想学一顿家常晚饭的人", "愿意看晚归生活记录的人"],
  risk: ["想学拉坯成形过程的人", "愿意看手作日记的人"],
  cross: ["想看接线和拆装步骤的人", "喜欢辨认与收藏老机器的人"],
};
export function advice(
  kind,
  { w, s, cfg, score, form = {}, order, variant = "cover" },
) {
  const ref = w.id === "life" ? cfg.rules.lifeReference : cfg.rules.reference;
  const ex = s.experiments.findLast((x) =>
    kind === "version"
      ? x.test_type === "variant" && x.option === variant
      : x.test_type === "direction",
  );
  const proof = s.proof,
    sample = s.sample;
  const dir = w.directions,
    times = w.timestamps;
  let text,
    basis,
    doubt,
    effect,
    revision = "";
  switch (kind) {
    case "direction": {
      if (!s.auth) return null;
      const [a, b] =
        audienceHypotheses[w.id] ?? dir.map((d) => "想看“" + d + "”的人");
      text = `A「${dir[0]}」可试${a}。B「${dir[1]}」可试${b}。`;
      basis = `原片 ${times[0]} 支持 A 的过程线索，${times[1]} 支持 B 的叙事线索。兴趣均为待验假设。`;
      doubt = "仅凭镜头无法知道哪群人会主动回看。";
      effect = "保存到本原片的方向备忘，随后在测试与下单页查阅。";
      break;
    }
    case "sample": {
      if (!sample || !score) return null;
      revision = String(sample.n) + "-" + score.totals.join("-");
      const labels = ["点赞", "收藏", "推荐", "有效转发"],
        rates = score.totals.map((x) => x / sample.n);
      const weights = w.id === "life" ? cfg.rules.equal : cfg.rules.weights;
      const ranked = labels
        .map((label, i) => ({
          label,
          gap: (rates[i] - ref[i]) * weights[i],
          i,
        }))
        .sort((a, b) => b.gap - a.gap);
      const strong = ranked[0],
        weak = ranked.at(-1);
      text = `按本题材权重比较与同类的差距，${strong.label}${strong.gap > 0 ? "对超出参考分的贡献最大" : "最接近或达到同类参考"}（${pct(rates[strong.i])} 对 ${pct(ref[strong.i])}）；${weak.label}的加权贡献最小（${pct(rates[weak.i])} 对 ${pct(ref[weak.i])}）。优先核实观众以后是否主动回来。`;
      basis =
        sample.n + " 位合格首见，固定资格规则给出「" + score.status + "」。";
      doubt =
        "收藏未必回看，小样本的排序可能变化。通过只支持继续测试，不能保证走红。";
      effect = "将这段解释存入本批首探笔记，分数与门槛沿用原规则。";
      break;
    }
    case "track":
      revision = [
        s.auth,
        sample?.n ?? 0,
        score?.status ?? "空",
        proof,
        s.risk,
        s.flags.inventory,
        !!s.grants.R,
        !!s.grants.C,
      ].join("-");
      text = !s.auth
        ? "先确认本作授权，再决定是否参加免费首探。"
        : s.risk !== "clear"
          ? "先等待独立复核。"
          : !s.flags.inventory
            ? "先等可兑现的库存。"
            : score?.status !== "通过"
              ? "先取得足够的合格独立样本，检查体验门槛。"
              : proof
                ? "已有同类支持，可核对本作推广额度的范围与现金上限。"
                : "原片值得继续测试，先考虑单作探索权比较方向。";
      basis = `资格 ${score?.status ?? "待首探"} · 同类证据${proof ? "已核验" : "待核验"} · 资源${s.flags.inventory ? "可排期" : "候补"}。`;
      doubt = "同类证据不能保证本片增益，待核状态由独立人员处理。";
      effect = "保存作者的选择理由。领取次数或额度仍要走固定规则与独立确认。";
      break;
    case "experiment":
    case "version": {
      if (!s.auth) return null;
      const v = kind === "version",
        setting =
          { cover: "封面", opening: "开头", title: "标题" }[variant] ?? "封面";
      revision =
        (v ? variant : "direction") +
        "-" +
        (ex ? [ex.option, ex.verdict, ex.ci?.diff].join("-") : "plan");
      const candidate = {
        cover: `用 ${times[0]} 的主体近景作封面，与原版完整画幅对照`,
        opening: `前五秒先放 ${times[0]} 的关键画面，再接回原叙事`,
        title: `标题候选「${dir[0]}，这一刻发生了什么？」`,
      }[variant];
      text = v
        ? "第二版只改" +
          setting +
          "：" +
          candidate +
          "。假设这项改动能帮助同一受众更快理解作品。"
        : "测试“" +
          dir[0] +
          "”与“" +
          dir[1] +
          "”哪个更适配，保留原片和正常分发组。";
      basis = ex
        ? "已完成的固定对照给出「" +
          ex.verdict +
          "」。这条结论只适用于报告中的版本和分派。"
        : v
          ? "同方向、同人群、同位次与时段随机分派。"
          : "同片、同标题、同封面，只改变推荐方向。";
      const first = v ? "原版" : "A",
        second = v ? "第二版" : "B",
        limit = cfg.rules.directionWin;
      const compare = ex && (v || ex.arms.length === 3);
      if (compare)
        text +=
          " 当前" +
          first +
          "减" +
          second +
          "的区间为 " +
          (ex.ci.lo * 100).toFixed(1) +
          " 到 " +
          (ex.ci.hi * 100).toFixed(1) +
          " 个百分点。" +
          (ex.ci.lo > limit
            ? "支持选" + first + "。"
            : ex.ci.hi < -limit
              ? "支持选" + second + "。"
              : "两边尚分不清。");
      doubt =
        "两方向或两版本齐备时，差值区间整体超过正向 " +
        limit * 100 +
        " 点才支持选" +
        first +
        "，整体低于负向门槛才支持选" +
        second +
        "，其余保留两者。单方向与正常组的比较只能回答该方向本身。";
      effect = v
        ? "保存第二版测试假设。作者需单独授权改动并运行对照。"
        : "作为方向对照的备忘。不会替作者宣布胜者。";
      break;
    }
    case "order": {
      const unit =
        form.metric === "watch" && s.flags.watch
          ? cfg.rules.watch
          : cfg.rules.display;
      const p = form.fund === "C" ? 0 : Math.round(Number(form.p || 0) * 100),
        c = form.fund === "P" ? 0 : Math.round(Number(form.c || 0) * 100);
      revision = [
        form.fund,
        form.metric,
        form.direction,
        form.goal,
        form.target,
        p,
        c,
      ].join("-");
      text = `优化目标为「${form.goal}」，按${unit === cfg.rules.watch ? "独立有效观看" : "合格展示"}验收，每单位 ${money(unit)}。下单前请核对现金上限 ${money(p)} 和额度上限 ${money(c)}。`;
      basis =
        "取自当前订单表单、资金来源及已启用价目。本单用于" +
        (form.target === "next" ? "作者已获准的后作" : "当前原片") +
        "。";
      doubt = "目标只决定优化方向，无法承诺曝光人数、粉丝或收益。";
      effect = "保存当前报价的核对备忘。金额、单价和下单必须由作者确认。";
      break;
    }
    case "receipt": {
      if (!order) return null;
      const x = receiptFacts(order);
      revision =
        order.id +
        "-" +
        order.versions.length +
        "-" +
        order.delivered +
        "-" +
        order.status;
      text = `已验收 ${x.qualified} 个单位，现金净付 ${money(order.cash.net)}、额度净用 ${money(order.credit.net)}、探索权用去 ${order.right.net} 次。`;
      basis = `已剔除 ${order.rejected} 个，待核 ${order.pending} 个。现金原退 ${money(order.cash.refunded)}，原额度批次退回 ${money(x.correctedCredit)}。${order.corrected ? "迟到重复回执已按原交付更正。" : "未扣的冻结金额在结算时释放。"}`;
      doubt = "交付有凭据，本单真实新增仍缺同期对照。";
      effect = "保存本版本的收据解读。申请复核、核销及退款由原订单流程办理。";
      break;
    }
    default:
      return null;
  }
  return { key: kind + "@" + revision, kind, text, basis, doubt, effect };
}
export function adviceCard(item, notes = {}, editing = null) {
  if (!item) return "";
  const record = notes[item.key],
    edit = editing === item.key,
    val = record?.text ?? item.text;
  const attrs = `data-v="${esc(item.key)}"`;
  return `<section class="ai-card" data-ai="${esc(item.kind)}" data-key="${esc(item.key)}"><header><b>模拟 AI 建议</b><small>${esc(record?.status ?? "待作者选择")}</small></header><p><strong>建议内容</strong> ${esc(val)}</p>${edit ? `<label>编辑这份建议<textarea data-advice-text maxlength="420">${esc(val)}</textarea></label>` : ""}<details><summary>依据、不确定性与采纳影响</summary><dl><dt>依据</dt><dd>${esc(item.basis)}</dd><dt>不确定性</dt><dd>${esc(item.doubt)}</dd><dt>采纳后影响</dt><dd>${esc(item.effect)}</dd></dl></details>
  <div class="ai-actions">${b("接受", "ai-accept", "", attrs)}${b(edit ? "保存编辑" : "编辑", edit ? "ai-save" : "ai-edit", "", attrs)}${b("拒绝", "ai-reject", "", attrs)}</div></section>`;
}
export function decideAdvice(notes, key, action, original, draft) {
  if (!original || original.key !== key) throw Error("当前页没有这份建议");
  const old = notes[key]?.text ?? original.text;
  const useDraft =
    action === "ai-save" || (action === "ai-accept" && draft !== undefined);
  if (useDraft && !draft?.trim()) throw Error("请填写希望保留的建议");
  const text = useDraft ? draft.trim().slice(0, 420) : old;
  return {
    ...notes,
    [key]: {
      text,
      status:
        action === "ai-reject"
          ? "已拒绝"
          : action === "ai-save"
            ? "已编辑 · 待采纳"
            : "已采纳",
    },
  };
}
export function directionMemo(notes = {}) {
  const memo = notes["direction@"];
  return memo?.status === "已采纳"
    ? `<p class="saved-memo"><b>作者的方向备忘</b> ${esc(memo.text)}</p>`
    : "";
}
