const paths = {
  play: '<path d="m8 5 11 7-11 7z"/>',
  pause: '<path d="M8 5v14m8-14v14"/>',
  next: '<path d="m8 5 8 7-8 7"/>',
  down: '<path d="m5 9 7 7 7-7"/>',
  back: '<path d="m15 5-7 7 7 7"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  reset: '<path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  more: '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>',
  home: '<path d="m3 11 9-8 9 8v9h-6v-6H9v6H3z"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.4"/><rect x="14" y="3" width="7" height="7" rx="1.4"/><rect x="3" y="14" width="7" height="7" rx="1.4"/><rect x="14" y="14" width="7" height="7" rx="1.4"/>',
  receipt: '<path d="M5 3h14v18l-3-2-4 2-4-2-3 2zM8 8h8m-8 4h6"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  heart:
    '<path d="M12 20 3.9 12.3C-1 6.7 6 1 11 6.2l1 1 1-1c5-5.2 12 0.5 7.1 6.1z"/>',
  save: '<path d="m12 2 3 6.2 6.8 1-4.9 4.8 1.1 6.8-6-3.2-6 3.2 1.1-6.8-4.9-4.8 6.8-1z"/>',
  recommend:
    '<path d="M3 10h4v10H3zm6 10V9l4-7c3 0 3 3 2 6h5q2 0 1.5 3l-2 7q-.4 2-3 2z"/>',
  share: '<path d="m14 3 8 7-8 7v-4c-5-.5-8 1-12 6 .5-7 4-12 12-12z"/>',
  volume:
    '<path d="m4 9 4 0 5-4v14l-5-4H4zM16 8a6 6 0 0 1 0 8m2-11a10 10 0 0 1 0 14"/>',
  mute: '<path d="m3 9 4 0 5-4v14l-5-4H3zM16 9l6 6m0-6-6 6"/>',
  music:
    '<path d="M9 17V6l11-2v11M9 7l11-2"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  rocket:
    '<path d="M8 16c-1-4 5-12 13-13 0 8-8 14-12 13zm1-7-5 1-2 5 6-1m6 2-1 6 5-3 1-5M5 18l-3 4"/><circle cx="16" cy="8" r="1.5"/>',
  wallet: '<path d="M3 6h15V3L4 5q-1 0-1 2v12h18V7H4m16 4h-5v4h5"/>',
  flask: '<path d="M9 3h6m-5 0v6l-6 10q-1 2 2 2h12q3 0 2-2L14 9V3M7 15h10"/>',
  activity: '<path d="M2 13h5l3-8 4 15 3-10 2 3h3"/>',
  layers: '<path d="m12 3 10 5-10 5L2 8zm-9 10 9 5 9-5m-18 4 9 5 9-5"/>',
  shield:
    '<path d="m12 2 8 3v7c0 5-5 9-8 10-3-1-8-5-8-10V5z"/><path d="m8 12 3 3 5-6"/>',
  phone:
    '<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M10 18h4"/>',
  chart: '<path d="M3 3v17h18M7 15l4-5 3 2 6-7"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  film: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="m10 9 5 3-5 3z"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  sound: '<path d="M4 10v4m4-8v12m4-15v18m4-14v10m4-7v4"/>',
  wifi: '<path d="M2 8a15 15 0 0 1 20 0M5 12a10 10 0 0 1 14 0m-10 3a5 5 0 0 1 6 0"/><circle cx="12" cy="19" r="1"/>',
  signal: '<path d="M4 18v-3m5 3v-7m5 7V8m5 10V4"/>',
  bolt: '<path d="m13 2-9 12h7l-1 8L21 9h-8z"/>',
  list: '<path d="M7 6h14M7 12h14M7 18h14"/><circle cx="3" cy="6" r=".7"/><circle cx="3" cy="12" r=".7"/><circle cx="3" cy="18" r=".7"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-11v1"/>',
  compare: '<path d="M3 7h16l-3-3m5 13H5l3 3"/>',
  sliders:
    '<path d="M3 7h5m5 0h8M3 17h10m5 0h3"/><circle cx="10" cy="7" r="2.5"/><circle cx="15" cy="17" r="2.5"/>',
  camera:
    '<rect x="2" y="6" width="20" height="14" rx="3"/><path d="m7 6 2-3h6l2 3"/><circle cx="12" cy="13" r="4"/>',
  eye: '<path d="M2 12q10-15 20 0-10 15-20 0z"/><circle cx="12" cy="12" r="3"/>',
  pin: '<path d="M19 9c0 6-7 12-7 12S5 15 5 9a7 7 0 1 1 14 0z"/><circle cx="12" cy="9" r="2"/>',
  headphones:
    '<path d="M3 14v-2a9 9 0 0 1 18 0v2"/><rect x="3" y="12" width="4" height="8" rx="2"/><rect x="17" y="12" width="4" height="8" rx="2"/>',
  target:
    '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
};
export const icon = (key, size = 20, cls = "") =>
  '<svg class="ic ' +
  cls +
  '" width="' +
  size +
  '" height="' +
  size +
  '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  (paths[key] || "") +
  "</svg>";
