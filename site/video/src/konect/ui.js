// The drawn objects of the Konect ad, built once and reused at any size: the made-up wrapper products, the plain
// chat under them, the receipt, the dashboard, the legacy windows, the Konect chat, the approval card and the
// subscription cards. One fiction throughout: an operations team sending invoice batches.
import { clamp, clipImg, el, frameUrl, put, setSrc, setStyle } from "../lib.js";
import { C, box, label, mark, outCubic, riseEase, tile } from "./kit.js";

// Made-up products: category names only, each its own loud colour and picture.
export const WRAPPERS = [
  { name: "Sales AI", tag: "Close more deals. Instantly.", hue: "#6b4dff", ink: "#fff", clip: "sales", price: "$49" },
  { name: "Support AI", tag: "Answers on autopilot.", hue: "#ff4fa3", ink: "#fff", clip: "support", price: "$39" },
  { name: "HR AI", tag: "People ops, reimagined.", hue: "#1e6bff", ink: "#fff", clip: "hr", price: "$29" },
  { name: "Finance AI", tag: "Books that close themselves.", hue: "#19b8f0", ink: "#06202b", clip: "finance", price: "$59" },
  { name: "Ops AI", tag: "Workflows that think.", hue: "#ffcf33", ink: "#1d1600", clip: "ops", price: "$45" },
];

const STAR = `<svg viewBox="0 0 20 20" width="1em" height="1em"><path d="M10 0l2.6 7.4L20 10l-7.4 2.6L10 20l-2.6-7.4L0 10l7.4-2.6z" fill="currentColor"/></svg>`;

/**
 * A wrapper product as a die-cut sticker, w x h. Returns {el, face, badge, pic}: `face` is what peels,
 * `badge` the "AI-powered" sticker on top of it, `pic` the footage tile in its picture window.
 */
export function wrapper(parent, p, { x = 0, y = 0, w = 600, h = 840, sizes, start = 0, offset = 0 } = {}) {
  const k = w / 600; // everything below is designed at 600 wide
  const root = box(parent, "k-sticker", x, y, w, h);
  const face = box(root, "k-wrapper", 0, 0, w, h);
  face.style.background = p.hue;
  face.style.color = p.ink;
  face.style.fontSize = `${k * 10}px`; // 1em = 10 design px
  const pic = tile(face, p.clip, { x: 36 * k, y: 36 * k, w: 528 * k, h: 330 * k, radius: 18 * k, size: sizes[p.clip], start, offset, loop: true });
  el("div", "k-sheen", face);
  box(face, "k-wrapper-mark", 36 * k, 402 * k, 64 * k, 64 * k);
  const name = box(face, "k-wrapper-name", 120 * k, 398 * k, null, null, p.name);
  name.style.fontSize = `${64 * k}px`;
  const tag = box(face, "k-wrapper-tag", 36 * k, 498 * k, 528 * k, null, p.tag);
  tag.style.fontSize = `${30 * k}px`;
  const feats = box(face, "k-wrapper-feats", 36 * k, 580 * k, 528 * k, null, ["Smart replies", "Auto-summaries", "Insights"].map((f) => `<span>${f}</span>`).join(""));
  feats.style.fontSize = `${22 * k}px`;
  const cta = box(face, "k-wrapper-cta", 36 * k, 700 * k, 528 * k, 104 * k, `<b>Start free trial</b><span>${p.price} / seat / mo</span>`);
  cta.style.fontSize = `${26 * k}px`;
  const badge = box(root, "k-badge", w - 250 * k, 40 * k, null, null, `${STAR}<span>AI-powered</span>`);
  badge.style.fontSize = `${26 * k}px`;
  return { el: root, face, badge, pic, w, h };
}

/** The plain chat under every wrapper: the same AI model, no logo. w x h, designed at 600 x 840. */
export function plainChat(parent, { x = 0, y = 0, w = 600, h = 840, model = 0 } = {}) {
  const k = w / 600;
  const root = box(parent, "k-chat", x, y, w, h);
  root.style.fontSize = `${k * 10}px`;
  root.innerHTML = `
    <header><i class="k-sq${model === 0 ? " on" : ""}"></i><i class="k-sq${model === 1 ? " on" : ""}"></i><i class="k-sq${model === 2 ? " on" : ""}"></i><b>AI MODEL</b></header>
    <div class="k-msg"><em>YOU</em><p>Draft a follow-up to the client about the late invoice.</p></div>
    <div class="k-msg"><em>AI MODEL</em><p>Here’s a draft you can send: “Hi Dana, a quick note on invoice 0398…”</p></div>
    <div class="k-msg"><em>YOU</em><p>Shorter, please.</p></div>
    <footer><span>Message</span><i></i></footer>`;
  return root;
}

/** The receipt: w x h paper, mono rows that print one by one. Returns {el, rows: [el...], total}. */
export function receipt(parent, { x = 0, y = 0, w = 760, h = 1080 } = {}) {
  const root = box(parent, "k-receipt", x, y, w, h);
  root.innerHTML = `<header><b>INVOICE</b><span>No. 0042 · MONTHLY</span></header>`;
  const rows = [
    ["01", "AI MODEL", "rented from a model provider", "INCLUDED"],
    ["02", "DASHBOARD", "put on top", "INCLUDED"],
    ["03", "SEATS", "25 × $49.00 per seat", "$1,225.00"],
  ].map(([n, a, b, c]) => el("div", "k-receipt-row", root, `<span>${n}</span><div><b>${a}</b><small>${b}</small></div><em>${c}</em>`));
  const total = el("div", "k-receipt-total", root, `<span>DUE EVERY MONTH</span><b>$1,225.00</b>`);
  el("div", "k-receipt-foot", root, `<span>Billed per seat, monthly</span><span>Auto-renews</span>`);
  return { el: root, rows, total };
}

/** The Sales AI dashboard, drawn once at 1920 x 1080. Returns its parts for the cursor to visit. */
export function dashboard(parent, { x = 0, y = 0 } = {}) {
  const root = box(parent, "k-dash", x, y, 1920, 1080);
  const nav = ["Overview", "Leads", "Pipelines", "Sequences", "Forecasts", "Reports", "Automations", "Integrations", "Billing", "Workspace", "Settings"];
  root.innerHTML = `
    <aside><div class="k-dash-brand"><i></i><b>Sales AI</b></div>${nav.map((n, i) => `<div class="k-dash-nav${i === 0 ? " on" : ""}">${n}</div>`).join("")}</aside>
    <div class="k-dash-top"><b>Overview</b><span>Q3 · All teams</span></div>
    <div class="k-dash-filters">${["Date range", "Owner", "Stage", "Region"].map((f) => `<div class="k-dash-filter">${f}<i></i></div>`).join("")}</div>
    <div class="k-dash-kpis">${[["Pipeline", "$1.24M", "+4.1%"], ["Win rate", "23.4%", "−1.2%"], ["Open deals", "148", "+12"], ["Avg cycle", "41 d", "+3 d"]].map(([a, b, c]) => `<div class="k-dash-kpi"><span>${a}</span><b>${b}</b><em>${c}</em></div>`).join("")}</div>
    <div class="k-dash-chart"><span>Revenue by month</span><div>${[42, 55, 48, 61, 58, 70, 66, 74, 69, 81, 77, 88].map((v) => `<i style="height:${v * 3.2}px"></i>`).join("")}</div><footer>${["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"].map((m) => `<span>${m}</span>`).join("")}</footer></div>
    <div class="k-dash-table"><span>Deals</span>${[["Northwind", "Proposal", "$84,000"], ["Globex", "Negotiation", "$61,500"], ["Initech", "Qualified", "$38,200"], ["Umbrella", "Proposal", "$27,900"], ["Hooli", "Discovery", "$19,400"]].map(([a, b, c]) => `<div><b>${a}</b><span>${b}</span><em>${c}</em></div>`).join("")}</div>
    <div class="k-dash-ai"><b>AI assistant</b><span>Ask anything about your data…</span><em>Last used 23 days ago</em></div>
    <div class="k-dash-menu"><div>Last 7 days</div><div>Last 30 days</div><div class="on">This quarter</div><div>Custom range…</div><div>Compare to…</div></div>`;
  return { el: root, nav: root.querySelectorAll(".k-dash-nav"), filters: root.querySelectorAll(".k-dash-filter"), menu: root.querySelector(".k-dash-menu"), ai: root.querySelector(".k-dash-ai") };
}

/** The six windows that crowd the screen in beat 5, each a real-looking app window (designed sizes). */
export const WINDOWS = [
  { key: "CRM", title: "CRM · Accounts", w: 620, h: 380, body: () => `<table>${[["Northwind Ltd", "Active", "$84,000"], ["Globex", "Renewal", "$61,500"], ["Initech", "Active", "$38,200"], ["Umbrella", "At risk", "$27,900"]].map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</table>` },
  { key: "Admin panel", title: "Admin panel · Permissions", w: 560, h: 360, body: () => ["Invoices: send", "Invoices: approve", "Payments: release", "Exports: bulk"].map((r, i) => `<div class="k-win-toggle"><span>${r}</span><i class="${i % 2 ? "" : "on"}"></i></div>`).join("") },
  { key: "Spreadsheet", title: "Batches.xlsx", w: 640, h: 400, body: () => `<table class="k-win-sheet"><tr><th></th><th>A</th><th>B</th><th>C</th></tr>${[["Batch", "Items", "Total"], ["#399", "41", "$13,020"], ["#400", "36", "$11,870"], ["#401", "44", "$14,310"], ["#402", "38", "$12,480"]].map((r, i) => `<tr class="${i === 4 ? "hl" : ""}"><th>${i + 1}</th>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</table>` },
  { key: "Email", title: "Inbox", w: 580, h: 360, body: () => [["Dana Ortiz", "RE: Batch #402 invoice", "Can you send it today?"], ["Finance", "Month-end close", "Reminder: approvals due Friday"], ["Sales AI", "Your seat count changed", "25 seats · $1,225 / month"]].map(([a, b, c]) => `<div class="k-win-mail"><b>${a}</b><span>${b}</span><small>${c}</small></div>`).join("") },
  { key: "Sales AI", title: "Sales AI · Overview", w: 600, h: 370, body: () => `<div class="k-win-kpis"><div><span>Pipeline</span><b>$1.24M</b></div><div><span>Win rate</span><b>23.4%</b></div></div><div class="k-win-bars">${[42, 55, 48, 61, 58, 70, 66, 74].map((v) => `<i style="height:${v * 1.6}px"></i>`).join("")}</div>` },
  { key: "Export", title: "Export", w: 460, h: 300, body: () => `<div class="k-win-export"><div><span>Format</span><b>CSV</b></div><div><span>Rows</span><b>38</b></div><div><span>Destination</span><b>Billing</b></div><footer><i>Cancel</i><b>Export</b></footer></div>` },
];
export function win(parent, wd, { x = 0, y = 0 } = {}) {
  return box(parent, "k-win", x, y, wd.w, wd.h, `<header><i></i><i></i><i></i><b>${wd.title}</b></header><div class="k-win-body">${wd.body()}</div>`);
}

/** The Konect chat, w x h (designed at 750 x 1334, a phone screen). rows: the connected systems. */
export function konectChat(parent, { x = 0, y = 0, w = 750, h = 1334 } = {}) {
  const root = box(parent, "k-kchat", x, y, w, h);
  root.innerHTML = `
    <header><img src="assets/konect/icon.png" alt=""><div><b>Konect</b><span class="k-kchat-sub">Same AI model</span></div><i class="k-sq on"></i></header>
    <div class="k-kchat-rows"></div>
    <div class="k-kchat-thread"></div>
    <footer><span class="k-kchat-input"></span><i></i></footer>`;
  return { el: root, sub: root.querySelector(".k-kchat-sub"), rows: root.querySelector(".k-kchat-rows"), thread: root.querySelector(".k-kchat-thread"), input: root.querySelector(".k-kchat-input") };
}

/** The approval card, designed 1254 wide. Returns its parts so the scene can build and flip it. */
export function approval(parent, { x = 0, y = 0, w = 1254 } = {}) {
  const root = box(parent, "k-card", x, y, w, null);
  root.innerHTML = `
    <div class="k-card-title">Invoice · Batch #402</div>
    <div class="k-card-meta">38 line items · $12,480.00 · to Northwind Ltd</div>
    <div class="k-card-tag"><i></i><span>Needs approval</span></div>
    <div class="k-card-done"><i></i><span>Sent · Logged to audit trail</span></div>
    <div class="k-card-button">Approve</div>`;
  return { el: root, title: root.querySelector(".k-card-title"), meta: root.querySelector(".k-card-meta"), tag: root.querySelector(".k-card-tag"), done: root.querySelector(".k-card-done"), button: root.querySelector(".k-card-button") };
}

/** Subscription cards for beat 7: a picture strip, a category name and an orange per-seat price. */
export const SUBS = [
  ["AI writing assistant", "$30 / seat", "sales"],
  ["AI meeting notes", "$18 / seat", "support"],
  ["AI support bot", "$45 / seat", "hr"],
  ["AI sales assistant", "$49 / seat", "finance"],
  ["AI research tool", "$25 / seat", "ops"],
  ["Automation credits", "$60 / month", "keyboard"],
  ["AI image tool", "$14 / seat", "bills"],
];
export function subCard(parent, [name, price, clip], { x = 0, y = 0, w = 640, h = 150, sizes, start = 0 } = {}) {
  const root = box(parent, "k-sub", x, y, w, h);
  const pic = tile(root, clip, { x: 14, y: 14, w: 200, h: h - 28, radius: 12, size: sizes[clip], start, loop: true });
  box(root, "k-sub-name", 240, 0, w - 260, h, `<b>${name}</b><span>${price}</span>`);
  return { el: root, pic };
}

// ---------- round 3 (beats 1–2): Sales AI's glass app on the team's table, the plain chat, the other skins ----------

/** The made-up products, by key: category names only. */
export const PRODUCTS = {
  sales: { name: "Sales AI", hue: "#6b4dff" },
  support: { name: "Support AI", hue: "#ff4fa3" },
  hr: { name: "HR AI", hue: "#1e6bff" },
  finance: { name: "Finance AI", hue: "#19b8f0" },
  ops: { name: "Ops AI", hue: "#ffcf33" },
};
const VIOLET = PRODUCTS.sales.hue;
const SPARK = (c, s) => `<svg viewBox="0 0 20 20" width="${s}" height="${s}"><path d="M10 0l2.6 7.4L20 10l-7.4 2.6L10 20l-2.6-7.4L0 10l7.4-2.6z" fill="${c}"/></svg>`;
/** Frame i (0-based) of a prepared clip. */
export const clipFrame = (slug, i) => frameUrl(slug, i / 30);

/** The one "AI-powered" badge: a white pill ringed in Sales AI's violet. size: "hero" (its ad) or "glass" (on the app). */
export function badge2(parent, size, { x = 0, y = 0 } = {}) {
  return box(parent, `k3-badge k3-badge--${size}`, x, y, null, null, `${SPARK(VIOLET, size === "hero" ? 22 : 18)}<span>AI-powered</span>`);
}

const tileHTML = (label, value, note) => `<span class="k3-l">${label}</span><b class="k3-v">${value}</b><span class="k3-n">${note}</span>`;

/**
 * Sales AI in use: its dashboard as a frosted pane (1120 x 840) lying on the team's table. Under its veil is the
 * table itself, blurred (the prepared r3-frost frame for the same moment, set by the caller). No sidebar: the pane's
 * left 70 px are always off frame. Returns the parts that animate.
 */
export function salesGlass(parent, { x = 0, y = 0 } = {}) {
  const g = box(parent, "k3-glass", x, y, 1120, 840);
  const frost = clipImg(g, "r4-frost", 1120, 840, "k3-frost");
  box(g, "k3-veil", 0, 0, 1120, 840).style.background = "rgb(255 255 255 / 0.1)";
  const head = box(g, "k3-part", 0, 0, 1120, 96, `<i class="k3-ring" style="left:190px;top:30px;width:30px;height:30px;border-width:7.5px"></i><b class="k3-gname" style="left:232px;top:32px">Sales AI</b><span class="k3-gsub" style="left:368px;top:38px">Overview · Q3</span>`);
  const panel = box(g, "k3-part k3-pane", 190, 96, 520, 712, `<i class="k3-ring" style="left:22px;top:22px;width:32px;height:32px;border-width:6px"></i><b class="k3-ptitle" style="left:64px;top:30px">Sales AI Assistant</b>`);
  const you = box(panel, "k3-part k3-bub k3-bub--you", 0, 84, null, null, "Draft a follow-up to the client about the late invoice.");
  you.style.left = "auto";
  you.style.right = "22px";
  const reply = "Here’s a draft you can send: “Hi Dana, a quick note on invoice 0398…”";
  const ai = box(panel, "k3-part k3-bub k3-bub--ai", 22, 200, null, null, reply.split(" ").map((w) => `<span>${w}</span>`).join(" "));
  // round 4: the thread ends as the plain chat's does, so the sheet revealed in S4 holds the same three messages
  const you2 = box(panel, "k3-part k3-bub k3-bub--you", 0, 316, null, null, "Shorter, please.");
  you2.style.left = "auto";
  you2.style.right = "22px";
  const input = box(panel, "k3-part k3-ask", 22, 638, 476, 52, `<span>Ask Sales AI anything…</span><i style="background:${VIOLET}">↑</i>`);
  const KPI = [
    [736, 96, "Pipeline", 1.24, (v) => `$${v.toFixed(2)}M`, "+4.1% on Q2"],
    [920, 96, "Win rate", 23.4, (v) => `${v.toFixed(1)}%`, "−1.2 pts"],
    [736, 220, "Open deals", 148, (v) => `${Math.round(v)}`, "+12 this week"],
    [920, 220, "Seats", 25, (v) => `${Math.round(v)}`, "of 25 used"],
  ];
  const kpis = KPI.map(([kx, ky, l, v, fmt, n]) => {
    const e = box(g, "k3-part k3-tile", kx, ky, 172, 112, tileHTML(l, fmt(v), n));
    return { el: e, value: e.querySelector(".k3-v"), target: v, fmt };
  });
  const plan = box(g, "k3-part k3-tile", 736, 344, 356, 150, `<span class="k3-l">Team plan</span><span class="k3-seats">$49 × 25 seats</span><b class="k3-price">$1,225 / mo</b><span class="k3-renew">Renews <i class="k3-odo"><em>Dec 1</em><em>Jan 1</em></i></span>`);
  const chart = box(g, "k3-part k3-tile", 736, 506, 356, 302, `<span class="k3-l">Seats used</span>`);
  const bars = [96, 110, 104, 128, 140, 150, 158, 176].map((h, i) => {
    const b = box(chart, "k3-bar", 24 + 40 * i, 272 - h, 24, h);
    if (i === 7) b.style.background = VIOLET;
    return b;
  });
  box(g, "k3-rim", 0, 0, 1120, 840);
  return {
    el: g, frost, head, panel, you, ai, you2, input, kpis, plan, chart, bars,
    words: [...ai.querySelectorAll("span")],
    print: [plan.querySelector(".k3-seats"), plan.querySelector(".k3-price")],
    odo: [...plan.querySelectorAll(".k3-odo em")],
  };
}

/**
 * The plain chat under every product (880 x 660): the same AI model, no logo, the same conversation.
 * backing "none" (it lies on the frosted sheet) or "card" (opaque paper). The logo slot is filled only in S6.
 */
export function plainChat2(parent, { x = 0, y = 0, backing = "none" } = {}) {
  const c = box(parent, "k3-chat", x, y, 880, 660, `
    <i class="k3-back"></i>
    <i class="k3-sq on" style="left:48px"></i><i class="k3-sq" style="left:74px"></i><i class="k3-sq" style="left:100px"></i>
    <b class="k3-title">AI MODEL</b><i class="k3-rule"></i>
    <em class="k3-lab" style="top:136px">YOU</em><p class="k3-msg" style="top:164px">Draft a follow-up to the client about the late invoice.</p>
    <em class="k3-lab" style="top:274px">AI MODEL</em><p class="k3-msg" style="top:302px"><span class="k3-reply">Here’s a draft you can send: “Hi Dana, a quick note on invoice 0398…”</span></p>
    <em class="k3-lab" style="top:412px">YOU</em><p class="k3-msg" style="top:440px">Shorter, please.</p>
    <div class="k3-input"><i class="k3-caret"></i><span>Message</span><i class="k3-send"></i></div>`);
  const o = { el: c, reply: c.querySelector(".k3-reply"), caret: c.querySelector(".k3-caret"), back: c.querySelector(".k3-back") };
  // round 4: the paper card is a child layer, so the ink wipe can lay it in from the right: card(x0) shows the
  // paper for chat-local x >= x0 (0: the whole card; 880 or more: none)
  o.card = (x0) => {
    setStyle(o.back, "visibility", x0 < 880 ? "visible" : "hidden");
    setStyle(o.back, "clip-path", x0 > 0 ? `inset(0 0 0 ${x0.toFixed(1)}px)` : "none");
  };
  o.backing = (b) => o.card(b === "card" ? 0 : 880);
  o.backing(backing);
  return o;
}

/** The plain frosted sheet under the glass app: the same rect, the table under a paper veil, the bare chat on it. */
export function sheet(parent, { x = 0, y = 0, chat = true } = {}) {
  const s = box(parent, "k3-glass k3-sheet", x, y, 1120, 840);
  const frost = clipImg(s, "r4-frost", 1120, 840, "k3-frost");
  box(s, "k3-veil", 0, 0, 1120, 840).style.background = "rgb(250 250 247 / 0.34)";
  const c = chat ? plainChat2(s, { x: 190, y: 110 }) : null;
  box(s, "k3-rim k3-rim--sheet", 0, 0, 1120, 840);
  return { el: s, frost, chat: c };
}

/**
 * round 4, S6: the plain chat's card as frosted glass lying on the table: a w x h card (r24) showing `slug` (the
 * prepared blur of the plate under it) under a paper veil, with the sheet's rim and contact shadow. frame(i) shows
 * clip frame i (the same index as r3-meet).
 */
export function frostCard(parent, slug, { x = 0, y = 0, w = 880, h = 660, veil = 0.4 } = {}) {
  const e = box(parent, "k3-glass k3-sheet k3-card6", x, y, w, h);
  const img = clipImg(e, slug, w, h, "k3-frost");
  box(e, "k3-veil", 0, 0, w, h).style.background = `rgb(250 250 247 / ${veil})`;
  box(e, "k3-rim k3-rim--sheet", 0, 0, w, h);
  return { el: e, frame: (i) => setSrc(img, clipFrame(slug, i)) };
}

/**
 * Another made-up product's skin for the plain chat (880 x 660): its own moving picture full-bleed, its logo pill,
 * and a frosted input bar (a blurred copy of the picture under a paper veil). frame(i) shows clip frame i.
 */
export function skin2(parent, key, { x = 0, y = 0 } = {}) {
  const p = PRODUCTS[key];
  const slug = `r3-${key}`;
  const e = box(parent, "k3-skin", x, y, 880, 660);
  const img = clipImg(e, slug, 880, 660, "k3-skin-img");
  box(e, "k3-skin-pill", 32, 32, null, 64, `${mark(key, 28, p.hue)}<span>${p.name}</span>`);
  const bar = box(e, "k3-skin-bar", 32, 564, 816, 64);
  const blur = box(bar, "k3-skin-blur", 0, 0, 816, 64);
  const bimg = clipImg(blur, slug, 880, 660, "k3-skin-bimg");
  box(bar, "k3-skin-veil", 0, 0, 816, 64);
  box(bar, "k3-skin-ask", 28, 16, null, null, `Ask ${p.name} anything…`);
  box(bar, "k3-skin-send", 764, 10, 44, 44, "↑").style.background = p.hue;
  return {
    el: e,
    frame(i) {
      const u = clipFrame(slug, i);
      setSrc(img, u);
      setSrc(bimg, u);
    },
  };
}

/** A product's logo as a white pill (S6's logo flick in the chat's header). */
export function logoPill(parent, key, { x = 0, y = 0 } = {}) {
  const p = PRODUCTS[key];
  return box(parent, "k3-logo", x, y, null, 48, `${mark(key, 24, p.hue)}<span>${p.name}</span>`);
}

// ---------- round 4 (kit-r4.md §3): the shared components of beats 3–9 ----------
// State methods show and hide parts with put() (o 0/1), the same call the kit's settle, rise and slap use, so a
// scene can animate the same parts; carets use setStyle("visibility") like b1's caret(). Mixing the two on one
// element confuses their caches.

const setText = (e, s) => {
  if (e._t !== s) e.textContent = e._t = s;
};
const setHTML = (e, s) => {
  if (e._h !== s) e.innerHTML = e._h = s;
};
const ICON = "assets/konect/icon.png";

const D4_NAV = ["Overview", "Leads", "Pipelines", "Sequences", "Forecasts", "Reports", "Automations", "Integrations", "Billing", "Workspace", "Settings"];
const D4_TABS = ["All 148", "Mine 12", "Closing 9", "Won 31"];
/** The Deals card's five rows under each tab (design-b4 §3.1): name, stage, amount. */
const D4_ROWS = [
  [["Northwind Ltd", "Proposal", "$84,000"], ["Halden & Co", "Negotiation", "$61,500"], ["Brightwater Foods", "Qualified", "$38,200"], ["Kestrel Freight", "Proposal", "$27,900"], ["Marlow Dental", "Discovery", "$19,400"]],
  [["Northwind Ltd", "Proposal", "$84,000"], ["Corran Labs", "Discovery", "$14,200"], ["Teague Outdoor", "Qualified", "$11,800"], ["Pine & Ash", "Proposal", "$9,650"], ["Oriel Health", "Discovery", "$7,300"]],
  [["Northwind Ltd", "Proposal", "$84,000"], ["Halden & Co", "Negotiation", "$61,500"], ["Vesta Clinics", "Negotiation", "$33,100"], ["Kestrel Freight", "Proposal", "$27,900"], ["Lune Interiors", "Contract out", "$16,750"]],
  [["Arden Clinics", "Won", "$22,400"], ["Pellow & Sons", "Won", "$18,900"], ["Cobalt Studio", "Won", "$15,300"], ["Northfield Dairy", "Won", "$12,750"], ["Ridge Analytics", "Won", "$9,800"]],
];
const D4_MENU = ["Last 7 days", "Last 30 days", "This quarter", "Last quarter", "Custom range…", "Compare to…"];
const D4_SPARK = SPARK("#c4bdf2", 24);
let D4_TABX = null;
/** Each Deals tab's [left, width] in card px with that tab active (600), measured once off stage, untransformed. */
function d4TabX() {
  if (D4_TABX) return D4_TABX;
  const probe = el("div", "d4-tabs", document.body, D4_TABS.map((t) => `<span>${t}</span>`).join(""));
  probe.style.cssText += ";position:absolute;left:-9999px;top:0;visibility:hidden;font-feature-settings:normal";
  const spans = [...probe.children];
  D4_TABX = D4_TABS.map((_, i) => {
    spans.forEach((s, j) => s.classList.toggle("on", i === j));
    const r0 = probe.getBoundingClientRect(), r = spans[i].getBoundingClientRect();
    return [28 + (r.left - r0.left), r.width];
  });
  probe.remove();
  return D4_TABX;
}

/**
 * dash4 (kit-r4.md §3.1): Sales AI's one dashboard, design-b4 §3.1 at 1920 x 1080 world px (b3's row-02 thumbnail at
 * 0.05, b4's full frame). The AI panel's text is darkened (spec §5) and nothing is green.
 * - hover(i): the nav row under the cursor (−1 for none). chipOpen(on): the Date range chip's open ring.
 * - open(on): shows the date menu (display; the scene slaps it); menuHover(i): its hovered item (−1 for none).
 * - tab(i): swaps the five rows' text and the active tab's style at once. The scene animates the rows' 8 → 0 rise
 *   and slides `underline` (a child of the Deals card, placed by left/width in card px) to tabX(i) = [x, w].
 * - aiHover(on): the AI input's hover ring.
 * - reset(): Overview active, no hover, menu closed, chip closed, tab 0 with its underline, AI hover off, and the
 *   rows', underline's and menu's transforms cleared. b3's thumbnail and b4's f483 both call it.
 */
export function dash4(parent, { x = 0, y = 0 } = {}) {
  const d = box(parent, "d4", x, y);
  el("div", "d4-side", d);
  el("i", "d4-ring", d);
  el("b", "d4-brand", d, "Sales AI");
  const nav = D4_NAV.map((n, i) => box(d, `d4-nav${i === 0 ? " on" : ""}`, 20, 128 + 66 * i, null, null, n));
  el("div", "d4-team", d, "<i></i>Ops team · 25 seats");
  el("b", "d4-title", d, "Overview");
  el("span", "d4-sub", d, "Q3 · All teams");
  el("div", "d4-search", d, "Search deals, contacts, reports…");
  el("div", "d4-avatar", d, "MK");
  const filters = el("div", "d4-filters", d);
  const chips = [["Date range: ", "This quarter"], ["Owner: ", "All"], ["Stage: ", "All"], ["Region: ", "EMEA"]].map(([a, b]) => el("div", "d4-chip", filters, `${a}<b>${b}</b>`));
  chips.push(el("div", "d4-chip add", filters, "+ Add filter"));
  [["Pipeline", "$1.24M", "+4.1% on Q2"], ["Win rate", "23.4%", "−1.2 pts"], ["Open deals", "148", "+12 this week"], ["Seats", "25", "of 25 used"]].forEach(([l, v, n], i) => {
    const c = box(d, "d4-card", 368 + 376 * i, 206, 356, 150);
    el("span", "d4-kl", c, l);
    el("b", "d4-kv", c, v);
    el("span", "d4-kn", c, n);
  });
  const ch = box(d, "d4-card", 368, 382, 900, 668);
  el("b", "d4-ct", ch, "Pipeline by month");
  el("span", "d4-cs", ch, "Weighted value, all owners");
  el("i", "d4-axis", ch);
  const V = [42, 55, 48, 61, 58, 70, 66, 74, 69, 81, 77, 88], MON = ["Oct", "Nov", "Dec", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep"];
  V.forEach((v, i) => {
    const h = v * 5.2;
    box(ch, `d4-bar${i === 11 ? " now" : ""}`, 60 + 68 * i, 600 - h, 44, h);
    box(ch, "d4-mon", 60 + 68 * i, 618, null, null, MON[i]);
  });
  const dl = box(d, "d4-card", 1296, 382, 556, 400);
  el("b", "d4-ct", dl, "Deals").style.left = "28px";
  const tabRow = el("div", "d4-tabs", dl, D4_TABS.map((t) => `<span>${t}</span>`).join(""));
  const tabs = [...tabRow.children];
  el("i", "d4-rule", dl);
  const rows = D4_ROWS[0].map((_, i) => box(dl, "d4-row", 28, 112 + 54 * i, null, null, "<b></b><span></span><em></em>"));
  const underline = el("i", "d4-ul", dl);
  const ai = box(d, "d4-ai", 1296, 806, 556, 244);
  el("b", "d4-aih", ai, `${D4_SPARK}AI assistant`);
  const aiIn = el("div", "d4-aiin", ai, "Ask anything about your data…<i>↑</i>");
  el("span", "d4-aiw", ai, "Last used 23 days ago");
  const menu = el("div", "d4-menu", d);
  const menuItems = D4_MENU.map((t, i) => el("div", i === 2 ? "sel" : "", menu, t));

  const TABX = d4TabX();
  const o = { el: d, nav, chips, menu, menuItems, tabs, underline, rows, ai, aiInput: aiIn, current: -1 };
  o.hover = (i) => nav.forEach((n, j) => n.classList.toggle("hover", j === i));
  o.chipOpen = (on) => chips[0].classList.toggle("open", !!on);
  o.open = (on) => setStyle(menu, "display", on ? "block" : "none");
  o.menuHover = (i) => menuItems.forEach((m, j) => m.classList.toggle("hover", j === i));
  o.tabX = (i) => [TABX[i][0], TABX[i][1]];
  o.tab = (i) => {
    tabs.forEach((s, j) => s.classList.toggle("on", j === i));
    rows.forEach((r, j) => D4_ROWS[i][j].forEach((s, k) => setText(r.children[k], s)));
    o.current = i;
  };
  o.aiHover = (on) => aiIn.classList.toggle("hover", !!on);
  o.reset = () => {
    o.hover(-1);
    o.chipOpen(false);
    o.open(false);
    o.menuHover(-1);
    o.tab(0);
    o.aiHover(false);
    const [ux, uw] = o.tabX(0);
    setStyle(underline, "left", `${ux}px`);
    setStyle(underline, "width", `${uw}px`);
    for (const e of [...rows, underline, menu]) put(e, {});
  };
  o.reset();
  return o;
}

/**
 * chat5 (kit-r4.md §3.2): Konect's chat card, design-b5 §3.5 at its shown size (b5, b6). `el` holds the card (`face`)
 * and its #008746 slab at +18, +18, so they move as one (slap and jolt `el`; its origin is the card's centre).
 * Built in b5's f774 state: sub-line empty, empty state shown, rows hidden, no summary, no message, the composer's
 * placeholder, caret hidden.
 * - subText(n): the first n characters of "SAME AI MODEL"; highlight(p): its #f2e7a2 highlight, 0..1 of its width.
 * - rowState(i, "hidden" | "linking" | "connected"): row i's static state (connected: green marker, CONNECTED).
 * - compress(p): p = the compress's linear progress (b5: fprog(t, 938, 946)), or null / negative before it starts.
 *   Each row's height is 86·(1 − outCubic(p)), stacked from y 172 and clipped; the summary "■■■■ 4 SYSTEMS
 *   CONNECTED" shows from p = 0 and settles (rise 8 → 0 px, riseEase) over its first 5 frames (p 0 → 5/8).
 * - msg(n): the message's first n words (typedWords), the KONECT label with them (hidden while n = 0).
 * - final(): b5's f962 state at once (b6's S1): sub-line complete and highlighted, rows compressed, summary shown,
 *   message complete, no empty state, the composer's placeholder, caret on.
 */
export function chat5(parent, { x = 1240, y = 190, w = 500, h = 890 } = {}) {
  const g = box(parent, "k5", x, y, w, h);
  const slab = box(g, "k5-slab", 18, 18, w, h);
  const c = box(g, "k5-card", 0, 0, w, h);
  const icon = el("img", "k5-icon", c);
  icon.alt = "";
  icon.draggable = false;
  setSrc(icon, ICON);
  const word = el("div", "k5-word", c, "Konect");
  const sub = el("div", "k5-sub", c, "<i></i><span></span>");
  const subSpan = sub.querySelector("span");
  const rule = box(c, "k5-rule", 36, 154, w - 72, 3);
  const empty = el("div", "k5-empty", c, "No systems connected yet");
  const rows = ["CRM", "Admin panel", "Spreadsheet", "Email"].map((n, i) => {
    const r = box(c, "k5-row", 36, 172 + 86 * i, w - 72, 86);
    const inner = el("div", "k5-rowin", r, `<i class="k5-mark"></i><b class="k5-name">${n}</b><em class="k5-stat">LINKING</em>`);
    return { el: r, marker: inner.children[0], name: inner.children[1], status: inner.children[2] };
  });
  const summary = box(c, "k5-sum", 36, 172, w - 72, null, "<i></i><i></i><i></i><i></i><span>4 SYSTEMS CONNECTED</span>");
  const MSG = "Connected to your CRM, admin panel, Batches.xlsx and inbox. What do you need?";
  const msgBox = box(c, "k5-msg", 36, 236, w - 72, null, `<small>KONECT</small>${MSG.split(" ").map((s) => `<span>${s}</span>`).join(" ")}`);
  const msgLabel = msgBox.querySelector("small");
  const words = [...msgBox.querySelectorAll("span")];
  const composer = box(c, "k5-comp", 24, h - 130, w - 48, 96, "<i class=\"k5-caret\"></i><span>Ask for what you need</span><i class=\"k5-send\"></i>");
  const [caret, placeholder, send] = composer.children;

  const o = { el: g, face: c, slab, icon, word, sub, rule, empty, rows, summary, msgBox, msgLabel, composer, placeholder, caret, send };
  o.subText = (n) => setText(subSpan, "SAME AI MODEL".slice(0, Math.max(0, n)));
  o.highlight = (p) => setStyle(subSpan, "background-size", `${(clamp(p) * 100).toFixed(2)}% 100%`);
  o.rowState = (i, s) => {
    const r = rows[i];
    setStyle(r.el, "visibility", s === "hidden" ? "hidden" : "visible");
    r.el.classList.toggle("on", s === "connected");
    setText(r.status, s === "connected" ? "CONNECTED" : "LINKING");
  };
  o.compress = (p) => {
    const on = p != null && p >= 0;
    const e = on ? outCubic(clamp(p)) : 0;
    let top = 172;
    for (const r of rows) {
      const rh = 86 * (1 - e);
      setStyle(r.el, "top", `${top.toFixed(3)}px`);
      setStyle(r.el, "height", `${rh.toFixed(3)}px`);
      top += rh;
    }
    if (on) put(summary, { y: 8 * (1 - riseEase(clamp((p * 8) / 5))) });
    else put(summary, { o: 0 });
  };
  o.msg = (n) => {
    setStyle(msgBox, "visibility", n > 0 ? "visible" : "hidden");
    words.forEach((s, i) => setStyle(s, "visibility", i < n ? "visible" : "hidden"));
  };
  o.final = () => {
    o.subText(13);
    o.highlight(1);
    rows.forEach((_, i) => o.rowState(i, "connected"));
    o.compress(1);
    put(empty, { o: 0 });
    o.msg(words.length);
    for (const e of [composer, placeholder, send]) put(e, {});
    setStyle(caret, "visibility", "visible");
  };
  o.subText(0);
  o.highlight(0);
  rows.forEach((_, i) => o.rowState(i, "hidden"));
  o.compress(null);
  o.msg(0);
  setStyle(caret, "visibility", "hidden");
  return o;
}

const CHECK = `<svg viewBox="0 0 40 40" width="46" height="46"><path d="M8 21l8 8L33 11" fill="none" stroke="#fafaf7" stroke-width="6" stroke-linecap="square"/></svg><span>Approved</span>`;
/**
 * replyCard (kit-r4.md §3.3): the approval card, design-b6 §4.3 at 960 x 600, r24, paper, padding 48 (b6, b7).
 * set() puts static states only; every animation is the scene's:
 * - "empty": the shell, nothing inside; "building": the three working squares (the first filled);
 * - "armed": everything built, "Needs approval", the key raised off its ink offset, "Approve";
 * - "approved": everything visible, the quote highlighted (ink), the green tag face up, the key flat on its offset
 *   (+10, +10) reading a check and "Approved", the squares hidden. Built in "empty".
 * quoteHl(p): p null or negative: off (the quote in rgb(10 10 10 / .62)); else the #f2e7a2 sweep at p of its width,
 * the quote in ink. keyLabel(html) sets the key's content.
 */
export function replyCard(parent, { x = 840, y = 360, w = 960 } = {}) {
  const c = box(parent, "k6", x, y, w, 600);
  const header = box(c, "k6-head", 0, 0, w, 120);
  const icon = el("img", "k6-icon", header);
  icon.alt = "";
  icon.draggable = false;
  setSrc(icon, ICON);
  el("b", "k6-name", header, "Konect");
  const quote = el("span", "k6-quote", header, "RE: SEND THE BATCH #402 INVOICE");
  const rule = box(c, "k6-rule", 48, 110, w - 96, 2);
  const title = box(c, "k6-title", 46, 136, null, null, "Invoice · Batch #402");
  const meta = box(c, "k6-meta", 48, 222, null, null, "38 line items · <b>$12,480.00</b>");
  const chipRow = box(c, "k6-chips", 48, 292);
  const chips = ["BATCHES.XLSX", "CRM · NORTHWIND", "EMAIL · DANA"].map((s) => el("div", "k6-chip", chipRow, `<i></i><span>${s}</span>`));
  const tagRow = box(c, "k6-tagrow", 48, 364, w - 96, 84);
  const tagNeed = el("div", "k6-tag k6-need", tagRow, "<i></i><span>Needs approval</span>");
  const tagDone = el("div", "k6-tag k6-done", tagRow, "<i></i><span>Sent · Logged to audit trail</span>");
  const keyWrap = box(c, "k6-keywrap", 48, 470, 854, 104);
  const keyUnder = box(keyWrap, "k6-keyunder", 10, 10, 854, 104);
  const key = box(keyWrap, "k6-key", 0, 0, 854, 104);
  const dots = box(c, "k6-dots", (w - 94) / 2, 289, null, null, "<i></i><i></i><i></i>");

  const o = { el: c, header, icon, quote, rule, title, meta, chips, chipRow, tagRow, tagNeed, tagDone, keyWrap, keyUnder, key, dots };
  o.quoteHl = (p) => {
    const on = p != null && p >= 0;
    quote.classList.toggle("hl", on);
    setStyle(quote, "background-size", `${on ? (clamp(p) * 100).toFixed(2) : 0}% 100%`);
  };
  o.keyLabel = (html) => setHTML(key, html);
  o.set = (s) => {
    const built = s === "armed" || s === "approved";
    for (const e of [header, rule, title, meta, ...chips, keyWrap]) put(e, { o: built ? 1 : 0 });
    put(tagNeed, { o: s === "armed" ? 1 : 0 });
    put(tagDone, { o: s === "approved" ? 1 : 0 });
    put(dots, { o: s === "building" ? 1 : 0 });
    [...dots.children].forEach((d, j) => d.classList.toggle("on", j === 0));
    o.quoteHl(s === "approved" ? 1 : null);
    put(key, s === "approved" ? { x: 10, y: 10 } : {});
    o.keyLabel(s === "approved" ? CHECK : "<span>Approve</span>");
  };
  o.set("empty");
  return o;
}

/**
 * hiLabel (kit-r4.md §3.4): a kit label in paper at (x, y) on an ink #0a0a0a tab, with the film's highlighter
 * (b8, b9). set(e): e null or negative hides the highlight; else the #f2e7a2 bar at (hl[0], hl[1]), hl[2] tall and
 * 14 + hlMax·e wide, under an ink copy of the label clipped to it (inset right = labelWidth − (hl[0] − x + 14 +
 * hlMax·e)). b8 sweeps e over f1604–f1612 (outCubic); b9 builds it at e = 1. Built with the highlight hidden.
 */
export function hiLabel(parent, text, { x = 120, y = 96, tab = [96, 74, 685, 84], hl = [144, 86, 60], hlMax = 345.6 } = {}) {
  const g = box(parent, "k8-group", 0, 0);
  const tabEl = box(g, "k8-tab", tab[0], tab[1], tab[2], tab[3]);
  const lab = label(g, text, { x, y, color: C.paper });
  const bar = box(g, "k8-hl", hl[0], hl[1], 14, hl[2]);
  const ink = label(g, text, { x, y, color: C.ink });
  ink.querySelector("i").style.visibility = "hidden";
  const lw = lab.offsetWidth; // layout px: unaffected by any transform on the stage
  const o = { el: g, label: lab, tab: tabEl, bar, ink, width: lw };
  o.set = (e) => {
    const on = e != null && e >= 0;
    setStyle(bar, "visibility", on ? "visible" : "hidden");
    setStyle(ink, "visibility", on ? "visible" : "hidden");
    if (!on) return;
    const bw = 14 + hlMax * e;
    setStyle(bar, "width", `${bw.toFixed(2)}px`);
    setStyle(ink, "clip-path", `inset(-12px ${(lw - (hl[0] - x + bw)).toFixed(1)}px -12px 0)`);
  };
  o.set(null);
  return o;
}
