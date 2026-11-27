// 17 – 25.5 s. A made-up dashboard: the pointer hunts through menus while the AI panel sits unused in the
// corner. Then the screen goes black and there is only text.
import { ease, el, lerp, prog, put, show } from "../lib.js";
import { box, line, pointer, said, saidAll, say } from "./kit.js";

export const name = "dash";
export const from = 17;
export const to = 25.5;

const WX = 150, WY = 100; // the window on the stage
const BLACK = said(4, 13) - 0.2;
const NAV = ["Overview", "Leads", "Pipelines", "Sequences", "Reports", "Automations", "Integrations", "Billing", "Workspaces", "Permissions", "Settings"];
const TABS = ["Summary", "Activity", "Segments", "Custom views", "Exports"];
const FILTERS = ["Date range", "Owner", "Stage", "Region"];
const MENU = ["Last 7 days", "Last 30 days", "This quarter", "Custom…", "Compare to…"];

let win, nav, tabs, filters, menu, items, cursor, black, tells, shows1, shows2, stops;

export function init(root) {
  win = box(root, "k-dash", WX, WY, 1620, 880);
  const side = box(win, "k-dash-side", 0, 0, 260, 880, `<b>▦ Workspace</b>`);
  nav = NAV.map((n, k) => box(side, "k-dash-nav", 20, 96 + k * 50, 220, 40, n));
  nav[0].classList.add("is-on");
  tabs = TABS.map((n, k) => box(win, "k-dash-tab", 300 + k * 160, 22, 140, 36, n));
  filters = FILTERS.map((n, k) => box(win, "k-dash-filter", 300 + k * 190, 96, 170, 40, `${n}<i>▾</i>`));
  for (let k = 0; k < 4; k++) box(win, "k-dash-tile", 300 + k * 322, 164, 300, 126, `<span></span><b></b><i></i>`);
  const chart = box(win, "k-dash-chart", 300, 318, 820, 510, `<span></span>`);
  [0.42, 0.61, 0.38, 0.72, 0.55, 0.83, 0.47, 0.66, 0.58, 0.9, 0.5, 0.74].forEach((h, k) => {
    const bar = box(chart, "k-dash-bar", 48 + k * 62, 0, 34, null);
    bar.style.top = "auto";
    bar.style.bottom = "44px";
    bar.style.height = `${h * 370}px`;
  });
  const table = box(win, "k-dash-table", 1150, 318, 438, 300);
  for (let k = 0; k < 6; k++) el("div", "", table, `<i style="width:${30 + ((k * 37) % 40)}%"></i><i style="width:18%"></i>`);
  box(win, "k-dash-ai", 1150, 646, 438, 182, `<b>✦ AI assistant</b><em>Idle</em><span>Ask anything about your data…</span>`);
  menu = box(win, "k-dash-menu", 300, 142, 210, null);
  items = MENU.map((m) => el("div", "", menu, m));
  cursor = pointer(root);

  // where the pointer goes, and what lights up when it gets there (window coordinates)
  stops = [
    { t: 17.0, x: 900, y: 620 },
    { t: 17.55, x: 150, y: 316, el: nav[4] },
    { t: 18.15, x: 130, y: 466, el: nav[7] },
    { t: 18.7, x: 840, y: 40, el: tabs[3] },
    { t: 19.25, x: 400, y: 116, el: filters[0], menu: true },
    { t: 19.75, x: 390, y: 268, el: items[2], menu: true },
    { t: 20.25, x: 720, y: 116, el: filters[2] },
    { t: 20.9, x: 760, y: 130 },
  ];

  black = box(root, "k-black", 0, 0, 1920, 1080);
  tells = line(black, "k-mid k-on-dark k-center", "Nobody tells you this.", 0, 300, 1920);
  shows1 = line(black, "k-big k-on-dark k-center", "Nobody shows you", 0, 420, 1920);
  shows2 = line(black, "k-big k-on-dark k-center", "what's underneath.", 0, 566, 1920);
}

export function render(t) {
  // a slow push in on the window
  const z = lerp(1, 1.045, prog(t, from, BLACK));
  put(win, { s: z, x: -(z - 1) * 660, y: -(z - 1) * 340 });

  let k = 0;
  while (k < stops.length - 2 && t >= stops[k + 1].t) k++;
  const a = stops[k], b = stops[k + 1];
  const p = ease.inOutCubic(prog(t, a.t + (b.t - a.t) * 0.25, b.t)); // it rests a moment, then moves on
  const x = lerp(a.x, b.x, p), y = lerp(a.y, b.y, p);
  put(cursor, { o: t < BLACK ? 1 : 0, x: WX + x * z - (z - 1) * 660 - 6, y: WY + y * z - (z - 1) * 340 - 4 });
  const lit = p > 0.92 ? b.el : p < 0.35 ? a.el : null;
  for (const s of stops) if (s.el) s.el.classList.toggle("is-hover", s.el === lit);
  show(menu, (a.menu && p < 0.5) || (b.menu && p > 0.9) || (a.menu && b.menu));

  // black, and only text
  const on = t >= BLACK;
  show(black, on);
  if (!on) return;
  say(tells.words, t, saidAll(4, 13, 16));
  put(tells.el, { o: lerp(1, 0.45, prog(t, said(4, 18) - 0.2, said(4, 18) + 0.2)) });
  say(shows1.words, t, saidAll(4, 18, 20), { dy: 60 });
  say(shows2.words, t, saidAll(4, 21, 22), { dy: 60 });
}
