import { act, newFamily } from "./rules.mjs";
export const steps = [
  "发布并授权原片",
  "免费独立首探",
  "查看四维资格",
  "用 R 测两个方向",
  "现金单与透明收据",
  "核验独立同类证据",
  "使用 8 元纯额度",
  "迟到纠错与余额恢复",
];
export function guideStep(s, cfg, i) {
  if (i === 0) s = act(newFamily(cfg, "radio"), cfg, "auth");
  const run = (cmd, args = {}) => {
    s = act(s, cfg, cmd, args);
  };
  if (i === 1) run("first");
  if (i === 3) {
    run("grantR");
    run("open", { fund: "R", direction: "split" });
    run("finish");
    run("experiment", { type: "direction", option: "split" });
  }
  if (i === 4) {
    run("flag", { key: "watch", value: true });
    run("open", {
      fund: "P",
      metric: "watch",
      p: cfg.demo.cashCase.cap,
      direction: "A",
      goal: "十秒观看",
    });
    run("batch");
    run("finish");
  }
  if (i === 5) run("mature");
  if (i === 6) {
    run("grantC");
    run("day", { days: 2 });
    run("open", {
      fund: "C",
      metric: "watch",
      c: cfg.demo.creditCase.cap,
      goal: "十秒观看",
    });
    run("finish");
  }
  if (i === 7) run("correct", { eventId: "guide-late-C" });
  return s;
}
export function fixture(cfg, id, which) {
  let s = newFamily(cfg, id);
  const run = (k, p = {}) => {
    s = act(s, cfg, k, p);
  };
  run("auth");
  run("first");
  if (which === "post" || which === "cross") {
    if (s.risk === "pre") run("resolve", { fraud: false });
    run("mature");
    run("grantC", {
      amount: which === "cross" ? 2 * cfg.rules.cLot : cfg.rules.cLot,
    });
    if (which === "post") {
      run("open", { fund: "C", metric: "display", c: 300 });
      run("finish");
      run("risk");
    } else run("target");
  }
  return s;
}
export function fixedTrace(cfg) {
  let s = newFamily(cfg, "radio");
  return steps.map((title, i) => {
    s = guideStep(s, cfg, i);
    return {
      title,
      day: s.day,
      events: Object.keys(s.events).length,
      rUsed: s.grants.R?.used ?? 0,
      cNet: s.grants.C?.used ?? 0,
      cAvailable: s.grants.C?.available ?? 0,
      cashNet: s.orders.reduce((n, o) => n + o.cash.net, 0),
      orders: s.orders.length,
    };
  });
}
