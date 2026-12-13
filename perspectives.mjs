export const roles = ["viewer", "author"];

export const viewerGuide = [
  "刷到小宁的旧收音机",
  "收藏作品，打开收藏夹",
  "从收藏夹回看原片",
  "关注小宁，查看关注列表",
];

export const viewerPages = new Set([
  "feed",
  "publicProfile",
  "following",
  "saved",
  "viewerHome",
  "viewerMenu",
  "recommendation",
]);

const viewerActions = new Set([
  "page",
  "back",
  "close",
  "role",
  "scene",
  "channel",
  "play",
  "mute",
  "social",
  "follow",
  "revisit",
  "promotion-pref",
  "guide-start",
  "guide-next",
  "guide-auto",
  "reset",
]);

export function viewerMay(action, value) {
  return (
    viewerActions.has(action) && (action !== "page" || viewerPages.has(value))
  );
}

export function hasPublicDelivery(family, order) {
  if (!order || order.target === "next" || !order.delivered) return false;
  return Object.values(family.events).some(
    ([source, child]) =>
      ["R", "P", "C"].includes(source) && child === order.id + "-" + source,
  );
}

export function loadViewer(saved, families, mode, works) {
  if (saved) return { hiddenPromos: {}, ...saved };
  const reactions = {};
  // Older demos stored manual feedback on the work. Keep it when upgrading.
  for (const { id } of works) {
    const otherMode = mode === "new" ? "old" : "new";
    const previous = {
      ...families[otherMode + "/" + id]?.social,
      ...families[mode + "/" + id]?.social,
    };
    if (Object.values(previous).some(Boolean)) reactions[id] = previous;
  }
  return { reactions, following: {}, revisits: {}, hiddenPromos: {} };
}

export function setReaction(viewer, id, key, enabled) {
  if (!["heart", "save", "recommend", "share"].includes(key))
    throw Error("未知的互动");
  const reactions = (viewer.reactions[id] ??= {});
  reactions[key] = enabled ?? !reactions[key];
  return reactions[key];
}

export function revisit(viewer, id) {
  if (!viewer.reactions[id]?.save) throw Error("先将这条作品加入收藏夹");
  viewer.revisits[id] = (viewer.revisits[id] ?? 0) + 1;
}
