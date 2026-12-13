import {
  campaignState,
  activeOrder,
  transition,
  pairedDraft,
  reconcileCampaign,
} from "./campaign.mjs";
import { guidanceView, currentProposal } from "./campaign-view.mjs";
import {guidedNext} from "./guided-flow.mjs";
import {
  act,
  newFamily,
  evaluate,
  sampleOf,
  directionProof,
} from "./rules.mjs";
import { guideStep, fixture } from "./guide.mjs";
import { view } from "./views.mjs";
import { entrance, storyView } from "./story-view.mjs";
import { createAuthorBook, createViewerBook } from "./story.mjs";
import { decisionView } from "./decision-view.mjs";
import { advice, adviceCard, decideAdvice } from "./ai-advice.mjs";
import {
  roles,
  viewerPages,
  viewerMay,
  loadViewer,
  setReaction,
  revisit,
  hasPublicDelivery,
} from "./perspectives.mjs";
import { createSop } from "./sop-view.mjs";
import { profiles } from "./sop.mjs";
import { businessView } from "./business-view.mjs";
import {emptyRun,runKey,snapshotOrder,updateRun} from "./run-results.mjs";
import {runView,sourcePicker} from "./run-view.mjs";
let experience;
try { experience=JSON.parse(localStorage.getItem(runKey)); } catch {}
experience??=emptyRun();
const saveRun=()=>localStorage.setItem(runKey,JSON.stringify(experience));
async function commitRun(change) {
 const apply=()=>{experience=change(readLocal(runKey)??experience);saveRun();};
 if(navigator.locks)await navigator.locks.request(runKey,apply);
 else apply();
}
function runSources() {
 const entries={};
 for(const [scope,f] of Object.entries(db.families??{})) for(const o of f.orders??[]) {
  const key="free:"+scope+":"+o.id; entries[key]=snapshotOrder(f,o,key,"author","自由操作");
 }
 const t=ui.story?.kind==="campaign"?ui.story:ui.sceneStories.campaign;
 if(t) {t.runKey??=crypto.randomUUID();for(const o of t.family.orders??[]) {
  const key="guide:"+t.runKey+":"+t.family.mode+":"+o.id;entries[key]=snapshotOrder(t.family,o,key,"author","创作者导览");
 }}
 return {...entries,...sop.snapshots()};
}
const [cfg, res, operating, validation] = await Promise.all(
  ["config.json", "results.json", "operating.json", "standard-validation.json"].map(async (file) => {
    const r = await fetch("./data/" + file);
    if (!r.ok) throw Error("无法读取 " + file);
    return r.json();
  }),
);
operating.validation=validation;
if (
  cfg.version !== res.version ||
  cfg.seed !== res.seed ||
  JSON.stringify(cfg.demo) !== JSON.stringify(res.case)
)
  throw Error("场景、种子或规则版本不一致");
const storageKey = "douplus.mobile." + cfg.version;
const viewerKey = storageKey + ".viewer";
const roleKey = storageKey + ".role";
function readLocal(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}
const emptyStore = () => ({
  mode: "new",
  role: "viewer",
  id: "radio",
  viewer: null,
  viewerStep: 0,
  families: {},
  logs: [],
  guide: 0,
  task: null,
});
let db = { ...emptyStore(), ...readLocal(storageKey) };
const savedViewer = readLocal(viewerKey);
const requestedRole = new URL(location.href).searchParams.get("view");
const preferredRole = readLocal(roleKey);
db.role = roles.includes(requestedRole)
  ? requestedRole
  : roles.includes(preferredRole)
    ? preferredRole
    : "viewer";
db.viewer = loadViewer(
  savedViewer?.viewer ?? db.viewer,
  db.families,
  db.mode,
  cfg.demo.works,
);
db.viewerStep = savedViewer?.step ?? 0;
if (db.role === "viewer") db.id = savedViewer?.id ?? "radio";
const form = () => ({
  fund: "P",
  p: "20.00",
  c: "8.00",
  direction: "A",
  metric: "display",
  target: "self",
  goal: "触达新观众",
});
const query = new URL(location.href).searchParams;
const requestedPath = query.get("path");
if (requestedRole === "author" && ["old", "new"].includes(query.get("mode")))
  db.mode = query.get("mode");
const sop = createSop(cfg, {newFamily, act});
if (requestedPath === "sop" && Object.hasOwn(profiles, query.get("persona"))) {
  sop.choose(query.get("persona"));
  const clean = new URL(location.href);
  clean.searchParams.delete("persona");
  history.replaceState(null, "", clean);
}
const initialPath = ["story", "free", "results", "sop", "business"].includes(requestedPath)
  ? requestedPath
  : roles.includes(requestedRole)
    ? "free"
    : "home";
const ui = {
  route: initialPath,
  resultSource: query.get("source")==="mine"?"mine":"standard",
  sceneStories: {},
  details: {},
  pro: false,
  story: null,
  editingAI: null,
  role: db.role,
  page: db.role === "author" ? "desk" : "feed",
  viewerStep: db.viewerStep,
  tab: "demo",
  history: [],
  mode: db.mode,
  channel: "推荐",
  paused: false,
  muted: true,
  guide: db.guide || 0,
  auto: false,
  form: form(),
  orderId: null,
  task: db.task,
  logs: db.logs,
  scenario: "base",
  variant: "cover",
  authorWork: db.id,
  feedSource: "feed",
};
let timer = null,
  toastTimer = null,
  skipClick = false,
  queuedTime = null;
const key = () => db.mode + "/" + db.id;
const current = () => (db.families[key()] ??= newFamily(cfg, db.id, db.mode));
const execute = (cmd, p) => {
  if (ui.role !== "author") throw Error("请先切到作者视角");
  db.families[key()] = reconcileCampaign(act(current(), cfg, cmd, p));
};
function persist() {
  if (ui.route !== "free") return;
  try {
    if (ui.role === "viewer") {
      localStorage.setItem(
        viewerKey,
        JSON.stringify({ id: db.id, viewer: db.viewer, step: ui.viewerStep }),
      );
    } else {
      const { id, families } = db;
      const { mode, logs, task, guide } = ui;
      localStorage.setItem(
        storageKey,
        JSON.stringify({
          id,
          families,
          mode,
          logs,
          task,
          guide,
          adviceByWork: db.adviceByWork ?? {},
        }),
      );
    }
    localStorage.setItem(roleKey, JSON.stringify(ui.role));
  } catch {
    toast("本机存储空间不足，当前会话仍可操作。");
  }
}
function toast(t) {
  const el = document.querySelector("#announce");
  el.textContent = t;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (el.textContent = ""), 3100);
}
function go(page, record = true) {
  if (ui.role === "viewer" && !viewerPages.has(page))
    throw Error("这个入口在作者视角中");
  if (record && page !== ui.page) ui.history.push(ui.page);
  ui.page = page;
  ui.tab = "demo";
}
function stopAuto() {
  clearTimeout(timer);
  timer = null;
  const t = ui.story;
  if (t?.auto) {
    t.remaining = Math.max(1, t.due - performance.now());
    t.auto = false;
  }
  const guideAuto = document.querySelector('[data-a="flow-auto"]');
  if (guideAuto) guideAuto.textContent = "自动讲解至下次选择";
  const btn = document.querySelector('[data-a="story-auto"]');
  if (btn && t?.played) {
    btn.textContent = "继续连播";
    btn.setAttribute("aria-pressed", "false");
  }
  const stage = document.querySelector(".story-stage");
  if (stage) stage.dataset.auto = "false";
}
function syncTaskClock() {
  if (!ui.task) return;
  if (ui.role === "viewer") ui.task.pausedAt ??= Date.now();
  else if (ui.task.pausedAt) {
    ui.task.start += Date.now() - ui.task.pausedAt;
    delete ui.task.pausedAt;
  }
}
function writeRoleAddress() {
  const url = new URL(location.href);
  for (const k of ["path", "view", "as", "mode", "persona", "at", "source"]) url.searchParams.delete(k);
  if (ui.route !== "home") url.searchParams.set("path", ui.route);
  if (ui.route === "free") url.searchParams.set("view", ui.role);
  if (ui.route === "free" && ui.role === "author")
    url.searchParams.set("mode", ui.mode);
  if (ui.route === "story" && ui.story?.kind === "author")
    url.searchParams.set("as", "evidence");
  if (ui.route === "story" && ui.story?.kind === "viewer")
    url.searchParams.set("as", "viewer");
  if (["results","business"].includes(ui.route) && ui.resultSource==="mine") url.searchParams.set("source","mine");
  history.replaceState(null, "", url);
}
function changeRole(role) {
  if (!roles.includes(role) || role === ui.role) return;
  if (ui.role === "author") {
    readOrder();
    if (ui.task) ui.task.pausedAt = Date.now();
  }
  stopAuto();
  persist();
  ui.role = db.role = role;
  if (role === "author") {
    const saved = readLocal(storageKey);
    if (saved) {
      db.families = saved.families;
      db.adviceByWork = saved.adviceByWork ?? {};
      db.mode = ui.mode = saved.mode;
      ui.guide = saved.guide;
      ui.logs = saved.logs;
      ui.task = saved.task;
    }
    if (ui.authorWork !== db.id) clearAuthorDraft();
    syncTaskClock();
  } else {
    const saved = readLocal(viewerKey);
    if (saved) {
      db.viewer = loadViewer(
        saved.viewer,
        db.families,
        db.mode,
        cfg.demo.works,
      );
      ui.viewerStep = saved.step;
    }
  }
  ui.history = [];
  ui.paused = false;
  ui.channel = "推荐";
  ui.feedSource = "feed";
  ui.playVersion = null;
  document.querySelector("#announce").textContent = "";
  go(role === "author" ? "desk" : "feed", false);
  writeRoleAddress();
}
function clearAuthorDraft() {
  ui.authorWork = db.id;
  ui.editingAI = null;
  ui.preview = null;
  ui.edit = null;
  ui.raw = null;
  ui.orderId = null;
  ui.form = form();
  ui.altTitle = null;
}
function changeScene(id, feed = true, source = "feed") {
  if (!cfg.demo.works.some((x) => x.id === id)) throw Error("作品不存在");
  if (ui.role === "viewer" && id !== db.id) ui.viewerStep = 0;
  ui.feedSource = source;
  ui.playVersion = null;
  db.id = id;
  if (ui.role === "author") {
    ui.guide = 0;
    clearAuthorDraft();
  }
  stopAuto();
  queuedTime = 0;
  ui.paused = false;
  if (feed) {
    ui.history = [];
    go("feed", false);
  }
}
function changeMode(mode) {
  if (ui.mode === mode) return;
  const flags = { ...current().flags };
  stopAuto();
  ui.mode = db.mode = mode;
  current().flags.watch = flags.watch;
  current().flags.inventory = flags.inventory;
  ui.guide = 0;
  ui.task = null;
  ui.form = form();
  ui.orderId = null;
  ui.preview = null;
  ui.history = [];
  go("desk", false);
  writeRoleAddress();
}
function draw() {
  const appRoot = document.querySelector("#app");
  const phase=ui.route==="story"&&ui.story?.kind==="campaign"?campaignState(ui.story.family).phase:ui.route==="free"?ui.page:"";
  const motionKey=ui.route+"/"+phase+"/"+ui.resultSource;
  appRoot.dataset.motion=ui.lastMotionKey===motionKey?"none":"enter";ui.lastMotionKey=motionKey;
  appRoot.dataset.route = ui.route;
  if (["results","business"].includes(ui.route) && ui.resultSource==="mine") {
    appRoot.innerHTML=runView(ui.route,experience,operating,experience.latestActor??"author");return;
  }
  if (ui.route !== "free") {
    appRoot.dataset.role = ui.route === "story" ? ui.story.kind : "";
    appRoot.dataset.page = ui.route;
    if (ui.route === "sop" || ui.route === "business") {
      appRoot.innerHTML = ui.route === "sop" ? sop.view() : businessView(operating, ui.businessWorld ?? "base", ui.details, sourcePicker("standard",experience),ui.businessTab??"overview");
      return;
    }
    if (ui.route === "story" && ui.story.kind === "campaign") {
      const t = ui.story,
        c = campaignState(t.family),
        prior = appRoot.querySelector(".journey");
      const scroll =
        prior?.dataset.phase === c.phase
          ? prior.querySelector(".journey-scroll").scrollTop
          : 0;
      appRoot.dataset.role = "author";
      appRoot.innerHTML = guidanceView(
        t,
        cfg.demo.works.find((x) => x.id === t.family.id),
      );
      appRoot.querySelector(".journey-scroll").scrollTop = scroll;
      if (prior && prior.dataset.phase !== c.phase) window.scrollTo(0, 0);
      return;
    }
    const previous = appRoot.querySelector(".story-stage");
    const scroll = previous?.querySelector(".story-scroll")?.scrollTop ?? 0;
    const t = ui.story;
    appRoot.innerHTML =
      ui.route === "home"
        ? entrance()
        : ui.route === "results"
          ? decisionView(cfg, res, ui, operating, sourcePicker("standard",experience))
          : storyView(t, books[t.kind], cfg);
    const pane = appRoot.querySelector(".story-scroll");
    if (
      pane &&
      previous?.dataset.step === String(t.index + 1) &&
      previous?.dataset.done === String(t.done)
    )
      pane.scrollTop = scroll;
    if (t?.kind === "viewer" && t.done && ui.route === "story")
      appRoot
        .querySelector(".story-film video")
        ?.play()
        .catch(() => {});
    return;
  }
  const old = document.querySelector("#film"),
    scroll = document.querySelector("#scroll-panel"),
    oldPage = document.querySelector("#app").dataset.page;
  const samePhase =
    ui.page !== "campaign" ||
    appRoot.querySelector(".flow-page")?.dataset.phase ===
      campaignState(current()).phase;
  const scrollTop =
    oldPage === ui.page && samePhase ? (scroll?.scrollTop ?? 0) : 0;
  const w = cfg.demo.works.find((x) => x.id === db.id),
    playbackKey =
      w.id +
      "/" +
      (ui.playVersion ?? db.families[key()]?.campaign?.published ?? "original"),
    time =
      queuedTime ?? (old?.dataset.work === playbackKey ? old.currentTime : 0);
  queuedTime = null;
  document.querySelector("#app").innerHTML = view({
    cfg,
    res,
    s: ui.role === "author" ? current() : null,
    viewer: db.viewer,
    publicVersion: db.families[key()]?.campaign?.published ?? "original",
    notes: db.adviceByWork?.[key()] ?? {},
    w,
    ui,
  });
  document.querySelector("#app").dataset.page = ui.page;
  document.querySelector("#app").dataset.role = ui.role;
  const film = document.querySelector("#film");
  if (film) {
    film.dataset.work = playbackKey;
    film.muted = ui.muted;
    film.addEventListener(
      "loadedmetadata",
      () => {
        if (time > 0 && Number.isFinite(time))
          film.currentTime = Math.min(time, film.duration || 30);
        if (ui.page === "feed" && !ui.paused) film.play().catch(() => {});
        else film.pause();
      },
      { once: true },
    );
    film.addEventListener("timeupdate", () => {
      const p = document.querySelector("#progress");
      if (p)
        p.style.width = (100 * film.currentTime) / (film.duration || 30) + "%";
    });
  }
  const nextScroll = document.querySelector("#scroll-panel");
  if (nextScroll) nextScroll.scrollTop = scrollTop;
  const v = document.querySelector("#variant");
  if (v) v.value = ui.variant;
}
document.addEventListener(
  "play",
  (e) => {
    if (e.target.matches?.(".film-picks video"))
      for (const other of document.querySelectorAll(".film-picks video"))
        if (other !== e.target) other.pause();
  },
  true,
);
function readOrder() {
  const el = document.querySelector("#order-form");
  if (!el) return;
  for (const [k, v] of new FormData(el))
    if (k !== "work") ui.form[k] = String(v);
}
function orders() {
  return current().orders;
}
function showOrder() {
  ui.orderId = orders().at(-1)?.id;
  go("receipt");
}
const books = {};
function freshStory(kind = "campaign", workId = "radio") {
  if (kind === "campaign")
    return {
      kind,
      family: newFamily(cfg, workId),
      history: [],
      auto: false,
      played: false,
    };
  if (!books[kind])
    books[kind] =
      kind === "viewer"
        ? createViewerBook(cfg)
        : createAuthorBook(cfg, res, {
            newFamily,
            guideStep,
            evaluate,
            directionProof,
          });
  return {
    kind,
    index: 0,
    done: false,
    auto: false,
    played: false,
    remaining: null,
    expanded: false,
    notes: {},
    editingAI: null,
  };
}
function setRoute(route, kind = "campaign") {
  if (!["home", "story", "free", "results", "sop", "business"].includes(route)) return;
  if (ui.route === "free" && ui.task && !ui.task.pausedAt) {
    ui.task.pausedAt = Date.now();
    persist();
  }
  stopAuto();
  if (ui.route === "story" && ui.story) ui.sceneStories[ui.story.kind] = ui.story;
  ui.story = route === "story" ? (ui.sceneStories[kind] ?? freshStory(kind)) : null;
  ui.route = route;
  ui.editingAI = null;
  if (route === "free") syncTaskClock();
  document.querySelector("#announce").textContent = "";
  writeRoleAddress();
  window.scrollTo(0, 0);
}
function moveStory(i, done = false) {
  const t = ui.story,
    n = books[t.kind].length;
  t.index = Math.min(n, Math.max(0, i));
  t.done = done;
  t.remaining = null;
  t.repeated = false;
  t.editingAI = null;
  t.audiencePreview = false;
  t.optedOut = false;
  if (t.index === n) stopAuto();
  window.scrollTo(0, 0);
}
function scheduleStory() {
  const t = ui.story;
  if (!t?.auto) return;
  if (t.kind === "campaign") {
    const c = campaignState(t.family);
    const actions = {
      work: "boost",
      review: "approve",
      live: activeOrder(t.family)?.progress ? "finish" : "batch",
    };
    const action = actions[c.phase];
    if (!action) {
      stopAuto();
      return;
    }
    t.due = performance.now() + 10000;
    timer = setTimeout(() => {
      if (!t.auto || ui.story !== t) return;
      handleFlow(action, "", true);
      draw();
      scheduleStory();
    }, 10000);
    return;
  }
  const step = books[t.kind][t.index];
  const ms =
    t.remaining ?? Math.round(step.sec * 1000 * (t.done ? 0.64 : 0.36));
  t.due = performance.now() + ms;
  timer = setTimeout(() => {
    if (!t.auto || t !== ui.story) return;
    t.remaining = null;
    if (!t.done) t.done = true;
    else moveStory(t.index + 1);
    draw();
    scheduleStory();
  }, ms);
}
function storyAction(a) {
  const t = ui.story,
    book = books[t.kind];
  if (a === "story-auto") {
    if (t.auto) {
      stopAuto();
      return;
    }
    t.auto = true;
    t.played = true;
    scheduleStory();
    return;
  }
  stopAuto();
  if (a === "story-restart") {
    ui.story = freshStory(t.kind);
    return;
  }
  if (a === "story-prev") {
    moveStory(t.index - 1, true);
    return;
  }
  if (a === "story-apply") {
    t.done = true;
    t.remaining = null;
    return;
  }
  if(a==="story-continue") {
    if(t.index===book.length){ui.resultSource="mine";setRoute("results");return;}
    if(t.audiencePreview){t.audiencePreview=false;return;}
    if(t.done)moveStory(t.index+1);else {t.done=true;t.remaining=null;}
    return;
  }
  if (a === "story-next") {
    if (t.done) moveStory(t.index + 1);
    return;
  }
  if (a === "story-observe") {
    t.audiencePreview = true;
    return;
  }
  if (a === "story-return") {
    t.audiencePreview = false;
    return;
  }
  if (a === "story-hide") {
    t.optedOut = true;
    return;
  }
  if (a === "story-repeat" && t.kind === "author" && t.index === 7 && t.done) {
    const frame = book[t.index],
      duplicate = act(frame.after, cfg, "correct", { eventId: "guide-late-C" });
    if (
      duplicate.grants.C.used !== frame.after.grants.C.used ||
      duplicate.orders.at(-1).versions.length !==
        frame.after.orders.at(-1).versions.length
    )
      throw Error("重复回调对账失败");
    t.repeated = true;
  }
}
function aiAction(a, v) {
  const story = ui.route === "story";
  if (!story && (ui.role !== "author" || ui.route !== "free")) return;
  if (
    story &&
    (ui.story.kind !== "author" || !ui.story.done || ui.story.index > 1)
  )
    return;
  const t = story ? ui.story : ui,
    frame = story ? books.author[t.index] : null;
  const s = story ? frame.after : current(),
    w = cfg.demo.works.find((x) => x.id === s.id);
  const notes = story ? t.notes : ((db.adviceByWork ??= {})[key()] ??= {});
  const kind = v.split("@")[0];
  if (kind === "order" && !story) readOrder();
  const item = advice(kind, {
    w,
    s,
    cfg,
    score: evaluate(s.sample, cfg.rules, s.id === "life"),
    form: ui.form,
    order: s.orders.find((x) => x.id === ui.orderId) ?? s.orders.at(-1),
    variant: ui.variant,
  });
  if (!item || item.key !== v) throw Error("当前状态已更新，请重新核对建议");
  if (a === "ai-edit") {
    t.editingAI = v;
    return;
  }
  const text = document.querySelector(
    `.ai-card[data-key="${CSS.escape(v)}"] textarea`,
  )?.value;
  const next = decideAdvice(notes, v, a, item, text);
  if (story) t.notes = next;
  else db.adviceByWork[key()] = next;
  t.editingAI = null;
}
function openSaved(id) {
  revisit(db.viewer, id);
  ui.feedSource = "saved";
  db.id = id;
  queuedTime = 0;
  ui.paused = false;
  go("feed");
}
function preview() {
  const el = document.querySelector("#sample-input");
  if (!el?.reportValidity()) throw Error("请检查样本范围");
  const f = new FormData(el),
    num = (k) => Number(f.get(k)),
    n = num("n"),
    rates = [0, 1, 2, 3].map((i) => num("r" + i));
  if (!Number.isInteger(n) || !n) throw Error("合格样本须为正整数");
  ui.edit = { n, rates, watch: num("watch"), neg: num("neg") };
  ui.raw = {
    n,
    assigned: Math.ceil(n / 0.91),
    rates: rates.map((x) => x / 100),
    view: Math.round((n * ui.edit.watch) / 100),
    neg: Math.round((n * ui.edit.neg) / 100),
  };
  ui.preview = evaluate(
    sampleOf(ui.raw, cfg.seed),
    cfg.rules,
    db.id === "life",
  );
}
function resetDemo() {
  experience=emptyRun();saveRun();
  sop.reset();
  stopAuto();
  db = emptyStore();
  db.viewer = loadViewer(null, {}, db.mode, cfg.demo.works);
  Object.assign(ui, {
    role: "viewer",
    route: "home",
    pro: false,
    story: null,
    sceneStories: {},
    editingAI: null,
    mode: "new",
    page: "feed",
    tab: "demo",
    guide: 0,
    viewerStep: 0,
    task: null,
    logs: [],
    history: [],
    channel: "推荐",
    paused: false,
    muted: true,
    variant: "cover",
    scenario: "base",
    ecoCap: null,
    riskLots: null,
    feedSource: "feed",
  });
  clearAuthorDraft();
  queuedTime = 0;
  writeRoleAddress();
}
function campaignFields(c) {
  const el = document.querySelector("#campaign-form");
  if (!el) return { ...c.draft };
  const data = new FormData(el),
    fund = data.get("fund") ?? "P";
  return {
    ...c.draft,
    goal: data.get("goal"),
    budget: Math.round(Number(data.get("budget")) * 100),
    hours: Number(data.get("hours")),
    fund,
    credit: fund === "mixed" ? Math.round(Number(data.get("credit")) * 100) : 0,
    world: data.get("world"),
  };
}
function handleFlow(op, value, automatic = false) {
  const guided = ui.route === "story" && ui.story?.kind === "campaign",
    t = guided ? ui.story : null;
  if (!guided && (ui.route !== "free" || ui.role !== "author"))
    throw Error("请从作者工作台进入推广。");
  let f = guided ? t.family : current();
  const c = campaignState(f),
    w = cfg.demo.works.find((x) => x.id === f.id);
  const put = (next) => {
    if (guided) t.family = next;
    else db.families[key()] = next;
  };
  if(op==="step"&&guided) {
    const next=guidedNext(f);
    if(next.action==="viewer-tour"){setRoute("story","viewer");return;}
    if(next.action==="suggest-samples"){handleFlow("note-accept",currentProposal(f,w).key);return;}
    handleFlow(next.action,next.value??"");return;
  }
  if (op === "auto") {
    if (t?.auto) {
      stopAuto();
      return;
    }
    if (t) {
      t.auto = true;
      scheduleStory();
      if (!t.auto) toast("请在手机内亲自选择，讲解会在需要确认时暂停。");
    }
    return;
  }
  if (!automatic) stopAuto();
  if (op === "restart" && guided) {
    ui.story = freshStory("campaign", f.id);
    return;
  }
  if (op === "previous" && guided) {
    if (t.history.length) t.family = t.history.pop();
    else toast("已在本次可返回的起点，可选「从头再看」。");
    return;
  }
  if (op === "work" && f.mode === "old") {
    if (!["radio", "life", "cross", "risk"].includes(value))
      throw Error("作品不存在");
    if (guided) f = newFamily(cfg, value, "old");
    else {
      changeScene(value, false);
      f = current();
    }
    const n = transition(f, cfg, "start", "work", act);
    n.campaign.owner = value === "radio" ? "self" : "friend";
    if (guided) t.history.push(t.family);
    else go("campaign");
    put(n);
    return;
  }
  if (op === "compare") {
    const order = activeOrder(f);
    if (!order?.promotion) throw Error("先选择本次推广报告。");
    const mode = f.mode === "old" ? "new" : "old",
      target = guided
        ? newFamily(cfg, f.id, mode)
        : (db.families[mode + "/" + f.id] ?? newFamily(cfg, f.id, mode));
    const next = pairedDraft(target, f, order);
    if (guided) t.history.push(f);
    else {
      changeMode(mode);
      go("campaign");
    }
    put(next);
    return;
  }
  if (op === "publish-go") {
    let next=transition(f,cfg,"publish",null,act);
    next=transition(next,cfg,"boost",null,act);
    next.campaign.draft={...next.campaign.draft,audience:"both",budget:2000};
    if(guided)t.history.push(f);else if(ui.page!=="campaign")go("campaign");
    put(next);return;
  }
  if (op === "checkout") {
    const form=document.querySelector("#campaign-form");
    if(form && !form.reportValidity())return;
    let next=f;
    if(c.phase==="directions")next=transition(next,cfg,"configure",null,act);
    next=transition(next,cfg,"quote",null,act,campaignFields(c));
    next=transition(next,cfg,"review",null,act);
    next=transition(next,cfg,"approve",null,act);
    if(guided)t.history.push(f);else if(ui.page!=="campaign")go("campaign");
    put(next);return;
  }
  if (op === "audience" && c.phase==="directions") {
    const next=structuredClone(f);
    next.campaign.draft=campaignFields(c);
    put(transition(next,cfg,op,value,act));return;
  }
  if (op.startsWith("note-") || op === "goal" || op === "fund") {
    const n = structuredClone(f),
      state = (n.campaign ??= { ...c });
    if (op === "goal" || op === "fund") {
      if (!["settings","directions"].includes(c.phase)) return;
      const d = campaignFields(c),
        avail = f.grants.C?.available ?? 0;
      if (op === "goal") d.goal = value;
      if (op === "fund" && d.fund !== c.draft.fund) {
        if (d.fund === "C") d.budget = Math.min(d.budget, avail);
        if (d.fund === "mixed")
          d.credit = Math.min(avail, Math.floor(d.budget / 2));
      }
      state.draft = d;
    } else {
      const item = currentProposal(f, w);
      if (!item || item.key !== value)
        throw Error("这条建议已更新，请重新核对。");
      if (op === "note-edit") state.editing = value;
      else {
        const draft = document.querySelector(
          `.ai-card[data-key="${CSS.escape(value)}"] textarea`,
        )?.value;
        state.notes = decideAdvice(
          state.notes ?? {},
          value,
          op.replace("note-", "ai-"),
          item,
          draft,
        );
        state.editing = null;
      }
    }
    if(op==="note-accept"&&c.phase==="versions"&&!c.miniId&&!["quote","approved","live"].includes(c.miniStage)) {
      let offered=transition(n,cfg,"mini-offer","400",act);
      offered=transition(offered,cfg,"mini-review",null,act);
      if(guided)t.history.push(f);
      put(offered);return;
    }
    put(n);
    return;
  }
  const el = document.querySelector("#campaign-form");
  if (op === "quote" && el && !el.reportValidity()) return;
  const next = transition(
    f,
    cfg,
    op,
    value,
    act,
    op === "quote" ? campaignFields(c) : {},
  );
  if (guided) {
    if (t.history.length >= 24) t.history.shift();
    t.history.push(f);
  } else if (ui.page !== "campaign") go("campaign");
  put(next);
}
function doAction(a, v, origin = "feed") {
  if(a==="result-source") {ui.resultSource=v==="mine"?"mine":"standard";writeRoleAddress();return;}
  if(a==="run-results") {ui.resultSource="mine";setRoute(v==="business"?"business":"results");return;}
  if(a==="biz-tab"&&["overview","cost","micro","method"].includes(v)){ui.businessTab=v;ui.details.business=true;return;}
  if (a === "biz-world" && Object.hasOwn(operating.config.scenarios, v)) { ui.businessWorld = v; return; }
  if (a === "sponsor-work" && ui.role === "viewer") { sop.choose("viewer", db.id); setRoute("sop"); return; }
  if (a.startsWith("flow-")) {
    handleFlow(a.slice(5), v);
    return;
  }

  if (a === "route") {
    if(["results","business"].includes(v) && origin!=="result-tab")ui.resultSource="standard";
    setRoute(v);
    if (v === "free" && origin === "author") {
      if (ui.role !== "author") changeRole("author");
      go("desk", false);
    }
    return;
  }
  if (a === "guide-start") {
    setRoute(
      "story",
      v === "viewer" ? "viewer" : v === "evidence" ? "author" : "campaign",
    );
    return;
  }
  if (a.startsWith("story-") && ui.route === "story") {
    storyAction(a);
    return;
  }
  if (a.startsWith("ai-")) {
    aiAction(a, v);
    return;
  }
  if (ui.route === "results" && a === "assume") {
    const el = document.querySelector("#assumptions");
    if (!el.reportValidity()) return;
    const f = new FormData(el);
    ui.ecoCap = Number(f.get("eco"));
    ui.riskLots = Number(f.get("lots"));
    return;
  }
  if (ui.route !== "free") return;
  if (a === "level" && ui.role === "author" && ui.mode === "new") {
    ui.pro = !ui.pro;
    return;
  }
  if (a === "page" && v === "science") {
    setRoute("results");
    return;
  }
  if (ui.role === "viewer" && !viewerMay(a, v))
    throw Error("切到作者视角可操作这项服务");
  if (
    ui.role === "author" &&
    (["social", "follow", "revisit", "channel", "promotion-pref"].includes(a) ||
      (a === "page" && v !== "feed" && viewerPages.has(v)))
  )
    throw Error("切到观众视角可操作这项服务");
  if (
    ui.role === "author" &&
    ui.mode === "old" &&
    a === "page" &&
    ![
      "feed",
      "desk",
      "promote",
      "works",
      "profile",
      "receipts",
      "receipt",
      "settings",
      "campaign",
      "publish",
      "order",
    ].includes(v)
  )
    throw Error("请从公开能力对照的作品或订单入口操作。");
  if (a === "page" && ["order", "publish"].includes(v)) {
    handleFlow(
      "start",
      v === "order" ? "paid" : ui.mode === "old" ? "work" : "compose",
    );
    return;
  }
  if (
    a === "back" &&
    ui.page === "campaign" &&
    !["compose", "work", "done", "report", "live"].includes(
      campaignState(current()).phase,
    )
  ) {
    handleFlow("back");
    return;
  }
  if (a === "role") changeRole(v);
  else if (a === "page") go(v);
  else if (a === "back") go(ui.history.pop() ?? "feed", false);
  else if (a === "close") {
    ui.history = [];
    go("feed", false);
  } else if (a === "tab") {
    ui.tab = v;
    stopAuto();
    if (v === "demo") go("feed", false);
  } else if (a === "scene") {
    const from = ["following", "publicProfile"].includes(origin)
      ? origin
      : "feed";
    changeScene(v, true, from);
  } else if (a === "mode") changeMode(v);
  else if (a === "channel") {
    ui.channel = v;
    if (v === "关注") go("following");
    else changeScene(v === "同城" ? "life" : "radio");
  } else if (a === "play") {
    ui.paused = !ui.paused;
  } else if (a === "mute") {
    ui.muted = !ui.muted;
  } else if (a === "seek") {
    queuedTime = Number(v);
    ui.paused = false;
    go("feed");
  } else if (a === "social") {
    const enabled = setReaction(db.viewer, db.id, v);
    toast(
      enabled
        ? {
            heart: "已点赞",
            save: "已收藏",
            recommend: "已在模拟站内推荐",
            share: "已模拟转发给演示接收者",
          }[v]
        : "已撤回动作",
    );
  } else if (a === "follow") {
    const work = cfg.demo.works.find((x) => x.id === db.id);
    const following = !db.viewer.following[work.handle];
    db.viewer.following[work.handle] = following;
    toast(following ? "已关注 @" + work.handle : "已取消关注");
  } else if (a === "revisit") {
    openSaved(v);
  } else if (a === "preview-as-viewer") {
    const order = orders().find((item) => item.id === v);
    if (!hasPublicDelivery(current(), order))
      throw Error("本单暂无可回放的本作交付");
    changeRole("viewer");
    ui.playVersion = order.promotion?.version ?? "original";
    if (db.viewer.hiddenPromos[db.id]) {
      nextPublicWork();
      toast("已按你的偏好跳过这条推广");
    } else {
      ui.feedSource = "promotion";
      queuedTime = 0;
    }
  } else if (a === "promotion-pref") {
    if (v === "restore") {
      delete db.viewer.hiddenPromos[db.id];
      toast("已恢复本作推广");
    } else if (ui.feedSource === "promotion") {
      db.viewer.hiddenPromos[db.id] = true;
      nextPublicWork();
      toast("已跳过，以后不再展示本作推广");
    }
  } else if (a === "auth") {
    const already = current().auth;
    execute("auth");
    if (ui.page === "authorization" && already) go("desk");
    toast("原片已授权，可参加免费首探或直接推广");
  } else if (
    ["first", "supplement", "mature", "grantR", "grantC", "decline"].includes(a)
  ) {
    execute(a);
    toast(
      {
        first: "独立首探已完成",
        supplement: "一次预定补样已完成",
        mature: "独立同类证据已核验",
        grantR: "400 次已签发并预留",
        grantC: "¥8.00 已进入原片额度",
        decline: "已放弃本轮未用次数",
      }[a],
    );
  } else if (a === "preview-sample") {
    preview();
  } else if (a === "apply-sample") {
    preview();
    execute("first", { raw: ui.raw });
    toast("已按调整值完成独立首探");
  } else if (a === "openR") {
    const dir = document.querySelector("#direction-choice").value;
    execute("open", { fund: "R", direction: dir, goal: "比较方向" });
    showOrder();
  } else if (a === "grant-double") {
    execute("grantC", { amount: 2 * cfg.rules.cLot });
    toast("两档已按同一授予号签发");
  } else if (a === "order-c") {
    ui.form = {
      ...form(),
      fund: "C",
      c: (Math.min(current().grants.C.available, cfg.rules.cLot) / 100).toFixed(
        2,
      ),
      p: "0.00",
    };
    go("rawOrder");
  } else if (a === "submit-order") {
    readOrder();
    const f = ui.form,
      el = document.querySelector("#order-form");
    if (!el.reportValidity()) throw Error("请检查预算输入");
    const before = current();
    let temp = before;
    if (!temp.auth) temp = act(temp, cfg, "auth");
    const next = act(temp, cfg, "open", {
      ...f,
      c: Math.round(Number(f.c) * 100),
      p: Math.round(Number(f.p) * 100),
    });
    db.families[key()] = next;
    showOrder();
  } else if (a === "receipt") {
    ui.orderId = v;
    go("receipt");
  } else if (["batch", "finish", "stop", "correct"].includes(a)) {
    const o = orders().find((x) => x.id === ui.orderId) ?? orders().at(-1);
    execute(a, {
      id: o.id,
      ...(a === "correct" ? { eventId: o.id + "-late-1" } : {}),
    });
    const x = orders().find((y) => y.id === o.id);
    if (a === "finish" && x.fund === "R" && x.right.net === cfg.rules.rUnits) {
      execute("experiment", { type: "direction", option: x.direction });
      toast("方向试验已生成，见 A/B 报告");
    } else
      toast(
        {
          batch: "已送达一批，待核项尚未收费",
          finish: "已按原约定验收",
          stop: "已停新增投递，未用冻结已释放",
          correct: "原渠道已核对，同一回调只更正一次",
        }[a],
      );
  } else if (a === "receipt-appeal") {
    const o = orders().find((x) => x.id === ui.orderId) ?? orders().at(-1);
    current().appeals.push({
      at: current().day,
      reason: o.id + " 免费交付核查",
      status: "已受理，可查原合同与回执",
    });
    toast("已登记交付复核，见争议记录");
  } else if (a === "variant") {
    if (!document.querySelector("#versionconsent")?.checked)
      throw Error("先明确授权第二个版本");
    const family = current();
    const replay = act(family, cfg, "experiment", {
      type: "variant",
      option: ui.variant,
      alternative:
        ui.variant === "title"
          ? document.querySelector("#alt-title")?.value
          : undefined,
    });
    if (replay.experiments.length > family.experiments.length)
      family.experiments.push({
        ...replay.experiments.at(-1),
        replayOnly: true,
      });
    toast("已保存固定样本复核报告，本作没有新增交付。");
  } else if (a === "flag") {
    execute("flag", { key: v, value: !current().flags[v] });
    if (v === "watch" && !current().flags.watch) ui.form.metric = "display";
    if (v === "mixed" && !current().flags.mixed && ui.form.fund === "mixed")
      ui.form.fund = "P";
  } else if (a === "fixture") {
    if (ui.mode !== "new") throw Error("此固定权益场景属于收敛方案");
    db.families[key()] = fixture(cfg, db.id, v);
    ui.orderId = null;
    toast("已从固定事件重放到该状态");
  } else if (a === "risk" || a === "appeal") execute(a);
  else if (a === "restore" || a === "fraud")
    execute("resolve", { fraud: a === "fraud" });
  else if (a === "day") execute("day", { days: Number(v) });
  else if (a === "fault")
    execute("fault", { kind: current().grants.C ? "C" : "R", days: 2 });
  else if (a === "reset") {
    resetDemo();
    try {
      localStorage.removeItem(storageKey);
      localStorage.removeItem(viewerKey);
      localStorage.setItem(storageKey + ".reset", String(Date.now()));
    } catch {
      /* The current session has already reset. */
    }
    toast("已复位全部本机演示数据");
  } else if (a === "task-start") {
    stopAuto();
    db.id = "radio";
    db.families[key()] = act(newFamily(cfg, "radio", ui.mode), cfg, "flag", {
      key: "watch",
      value: true,
    });
    ui.guide = 0;
    ui.task = { mode: ui.mode, start: Date.now(), clicks: 0, errors: 0 };
    ui.form = { ...form(), metric: "watch", goal: "十秒观看" };
    go("rawOrder");
  } else if (a === "task-order") {
    if (db.id !== "radio") changeScene("radio", false);
    ui.form = { ...ui.form, fund: "P", metric: "watch", goal: "十秒观看" };
    go("rawOrder");
  } else if (a === "quiz-submit") {
    if (!ui.task) throw Error("请先开始本机任务");
    const o = orders().find(
      (x) =>
        x.fund === "P" &&
        x.metric === "watch" &&
        x.cash.cap === cfg.demo.cashCase.cap &&
        x.status === "已结算",
    );
    if (!o) throw Error("请先结算本次固定现金观看单");
    const f = new FormData(document.querySelector("#quiz-form"));
    if ([...f.values()].includes("请选择")) throw Error("请回答三个问题");
    const correct = [
      f.get("unit") === "独立有效观看",
      f.get("net") === (o.cash.net / 100).toFixed(2) + " 元",
      f.get("inc") === "证据不足",
    ].filter(Boolean).length;
    ui.logs.push({
      ...ui.task,
      seconds: Math.max(0, Math.round((Date.now() - ui.task.start) / 1000)),
      errors: ui.task.errors + 3 - correct,
      correct,
    });
    ui.task = null;
    go("measure");
    toast("已保存本机任务结果");
  } else throw Error("未识别操作");
}
function nextPublicWork() {
  const works = cfg.demo.works;
  const index = works.findIndex((item) => item.id === db.id);
  changeScene(works[(index + 1) % works.length].id);
}
document.addEventListener("click", async (e) => {
  if (
    ui.route === "free" &&
    ui.role === "author" &&
    ui.task &&
    !e.target.closest('[data-a="role"]') &&
    e.isTrusted &&
    e.target.closest("button,select,input,label,video")
  )
    ui.task.clicks++;
  const el = e.target.closest("button[data-a]");
  if (!el) return;
  if (skipClick && el.matches(".tap-video")) {
    skipClick = false;
    return;
  }
  const wasFree = ui.route === "free";
  const tracking=/^(flow-|sop-|story-apply$|story-continue$|revisit$|social$|follow$|submit-order$|batch$|finish$|stop$|correct$|grant|guide-next)/.test(el.dataset.a);
  const priorRun=tracking?runSources():null;
  const actor=ui.route==="sop"?sop.actor():ui.route==="story"?ui.story?.kind==="viewer"?"viewer":"author":ui.role==="viewer"?"viewer":"author";
  let succeeded=false;
  try {
    if (ui.route === "sop" && el.dataset.a.startsWith("sop-")) {
      document.querySelector("#announce").textContent = "";
      el.disabled=true;el.setAttribute("aria-busy","true");
      await sop.act(el.dataset.a.slice(4), el.dataset.v);
    }
    else if(el.dataset.a==="run-intent" && ["yes","later","no"].includes(el.dataset.v)) {
      el.disabled=true;el.setAttribute("aria-busy","true");
      const intentActor=experience.latestActor??"author";
      await commitRun(run=>{run.intent[intentActor]=el.dataset.v;run.actors[intentActor]=true;return run;});
    }
    else doAction(el.dataset.a, el.dataset.v, el.dataset.origin);
    succeeded=true;
  } catch (err) {
    if (ui.role === "author" && ui.task) ui.task.errors++;
    toast(err.message);
  }
  let saving=null;
  if(tracking && succeeded) {
    const after=runSources(),guided=ui.route==="story"&&ui.story?.kind==="viewer";
    const viewer=actor==="viewer"?structuredClone(guided?books.viewer[ui.story.index]?.after:db.viewer):null;
    saving=commitRun(run=>{const next=updateRun(run,priorRun,after,{actor,action:el.dataset.a==="flow-step"&&el.dataset.nextAction==="suggest-samples"?"flow-note-accept":el.dataset.a});if(viewer)next.viewer=viewer;return next;});
  }
  if (wasFree && ui.route === "free") persist();
  draw();
  if(saving) {await saving;if(["results","business"].includes(ui.route))draw();}
});
function refreshQuoteAdvice() {
  const node = document.querySelector('.ai-card[data-ai="order"]');
  if (!node || ui.route !== "free" || ui.role !== "author") return;
  const w = cfg.demo.works.find((x) => x.id === db.id);
  node.outerHTML = adviceCard(
    advice("order", { cfg, w, s: current(), form: ui.form }),
    db.adviceByWork?.[key()] ?? {},
    ui.editingAI,
  );
}
document.addEventListener("toggle", (e) => {
  const key=e.target.dataset?.detail;
  if (key && e.target.isConnected) ui.details[key]=e.target.open;
}, true);
document.addEventListener("input", (e) => {
  if (e.target.matches("#order-form input")) {
    readOrder();
    refreshQuoteAdvice();
  }
});
document.addEventListener("change", (e) => {
  const t = e.target;
  if (ui.route === "sop" && t.closest("#sop-form")) {
    document.querySelector("#announce").textContent = "";
    sop.change(t.name, t.value);
    if (t.name !== "budget") draw();
    return;
  }
  if (ui.route === "results" && t.id === "science-scenario") {
    ui.scenario = t.value;
    draw();
    return;
  }
  if (t.closest("#campaign-form") && t.name !== "fund") {
    const f = ui.route === "story" ? ui.story.family : current(),
      c = f.campaign;
    if (["settings","directions"].includes(c?.phase)) {
      Object.assign(c.draft, campaignFields(c));
      persist();
    }
    return;
  }
  if (t.name === "fund" && t.closest("#campaign-form")) {
    try {
      handleFlow("fund");
      persist();
      draw();
    } catch (err) {
      toast(err.message);
    }
    return;
  }
  if (ui.route !== "free" || ui.role !== "author") return;
  try {
    if (t.id === "versionconsent") {
      execute("version", { value: t.checked });
    } else if (t.id === "variant") {
      ui.variant = t.value;
    } else if (t.id === "alt-title") {
      ui.altTitle = t.value;
      return;
    } else if (t.id === "science-scenario") {
      ui.scenario = t.value;
    } else if (t.closest("#order-form")) {
      if (t.name === "work") {
        const id = t.value;
        const f = { ...ui.form };
        changeScene(id, false);
        ui.form = { ...f, target: "self" };
      } else {
        readOrder();
        if (!["fund", "metric", "target"].includes(t.name)) {
          refreshQuoteAdvice();
          return;
        }
      }
    } else return;
    persist();
    draw();
  } catch (err) {
    toast(err.message);
  }
});
let pointer = null;
function stopReadingAuto(e) {
  if (ui.route !== "story" || !ui.story?.auto) return;
  const toggling =
    e.target?.closest?.('[data-a="story-auto"],[data-a="flow-auto"]') &&
    (e.type === "pointerdown" ||
      (e.type === "keydown" && ["Enter", " "].includes(e.key)));
  if (!toggling) stopAuto();
}
for (const type of ["wheel", "touchmove", "pointerdown", "keydown"])
  document.addEventListener(type, stopReadingAuto, {
    capture: true,
    passive: true,
  });
document.addEventListener(
  "scroll",
  (e) => {
    if (e.target?.matches?.(".story-scroll,.coach-details,.journey-scroll"))
      stopReadingAuto(e);
  },
  true,
);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stopAuto();
});
document.addEventListener(
  "toggle",
  (e) => {
    if (ui.story && e.target.matches?.(".coach-details"))
      ui.story.expanded = e.target.open;
  },
  true,
);
document.addEventListener("pointerdown", (e) => {
  if (ui.route !== "free") return;
  if (e.target.closest(".tap-video")) pointer = { y: e.clientY, x: e.clientX };
});
document.addEventListener("pointerup", (e) => {
  if (!pointer) return;
  const dy = e.clientY - pointer.y,
    dx = e.clientX - pointer.x;
  pointer = null;
  if (Math.abs(dy) < 35 && Math.abs(dx) < 45) return;
  const works = cfg.demo.works,
    delta = (Math.abs(dy) > Math.abs(dx) ? dy : dx) < 0 ? 1 : -1;
  const index =
    (works.findIndex((w) => w.id === db.id) + delta + works.length) %
    works.length;
  changeScene(works[index].id);
  skipClick = true;
  setTimeout(() => (skipClick = false), 300);
  persist();
  draw();
});
document.addEventListener("pointercancel", () => (pointer = null));
document.addEventListener("keydown", (e) => {
  if (
    ui.route !== "free" ||
    ["INPUT", "SELECT", "TEXTAREA"].includes(e.target.tagName)
  )
    return;
  if (e.key === "Escape" && ui.page !== "feed") {
    doAction("back");
    persist();
    draw();
  }
  if (
    ui.tab === "demo" &&
    ui.page === "feed" &&
    ["ArrowUp", "ArrowDown"].includes(e.key)
  ) {
    e.preventDefault();
    const ws = cfg.demo.works;
    changeScene(
      ws[
        (ws.findIndex((w) => w.id === db.id) +
          (e.key === "ArrowDown" ? 1 : ws.length - 1)) %
          ws.length
      ].id,
    );
    persist();
    draw();
  }
});
window.addEventListener("storage", (event) => {
  if(event.key===runKey) {
    experience=readLocal(runKey)??emptyRun();
    if(["results","business"].includes(ui.route))draw();
    return;
  }
  if (event.key === storageKey + ".reset") {
    resetDemo();
    draw();
  }
});
if (ui.route === "story")
  ui.story = freshStory(
    query.get("as") === "viewer"
      ? "viewer"
      : query.get("as") === "evidence"
        ? "author"
        : "campaign",
  );
if (ui.route === "story" && ui.story.kind === "campaign") {
  const at = query.get("at");
  if (at === "versions" || at === "directions") {
    const initial = newFamily(cfg, at === "versions" ? "radio" : "life", "new");
    ui.story.history.push(initial);
    ui.story.family = at === "versions"
      ? transition(initial, cfg, "test", null, act)
      : transition(initial, cfg, "start", "paid", act);
  }
}
syncTaskClock();
draw();
