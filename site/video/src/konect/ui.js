// The drawn objects of the Konect ad, built once and reused at any size: the made-up wrapper products, the plain
// chat under them, the receipt, the dashboard, the legacy windows, the Konect chat, the approval card and the
// subscription cards. One fiction throughout: an operations team sending invoice batches.
import { el } from "../lib.js";
import { box, tile } from "./kit.js";

// Made-up products: category names only, each its own loud colour and picture.
export const WRAPPERS = [
  { name: "Sales AI", tag: "Close more deals. Instantly.", hue: "#6b4dff", ink: "#fff", clip: "sales", price: "$49" },
  { name: "Support AI", tag: "Answers on autopilot.", hue: "#ff4fa3", ink: "#fff", clip: "support", price: "$39" },
  { name: "HR AI", tag: "People ops, reimagined.", hue: "#1e6bff", ink: "#fff", clip: "hr", price: "$29" },
  { name: "Finance AI", tag: "Books that close themselves.", hue: "#19b8f0", ink: "#06202b", clip: "finance", price: "$59" },
  { name: "Ops AI", tag: "Workflows that think.", hue: "#ffcf33", ink: "#1d1600", clip: "ops", price: "$45" },
];

const STAR = `<svg viewBox="0 0 20 20" width="1em" height="1em"><path d="M10 0l2.6 7.4L20 10l-7.4 2.6L10 20l-2.6-7.4L0 10l7.4-2.6z" fill="currentColor"/></svg>`;

/** A product's app icon: a white rounded square with the sparkle in the product's colour. */
export function icon(parent, p, { x = 0, y = 0, size = 96 } = {}) {
  const e = box(parent, "k-icon", x, y, size, size, STAR);
  e.style.color = p.hue === "#ffcf33" ? "#1d1600" : p.hue;
  e.style.fontSize = `${size * 0.54}px`;
  return e;
}

/** The "AI-powered" sticker: yellow, die-cut white edge. font: its type size in px. */
export function badge(parent, { x = 0, y = 0, font = 40 } = {}) {
  const e = box(parent, "k-badge", x, y, null, null, `${STAR}<span>AI-powered</span>`);
  e.style.fontSize = `${font}px`;
  return e;
}

// A product band: the wrapper product as a tall die-cut sticker, 368 x 1000 (scale its parent to show it larger).
// Its face is the product's skin: a moving picture, the icon and name, a tagline, a price; the badge sits on top.
export const BAND = { w: 368, h: 1000 };
/** The row of five bands in beat 2 (and the end of beat 1): it fills the width exactly. */
export const ROW = { gap: 20, y: 330 };
export const slotX = (i) => i * (BAND.w + ROW.gap); // 0, 388, 776, 1164, 1552
export function skin(parent, p, { x = 0, y = 0, sizes, start = 0, offset = 0 } = {}) {
  const { w, h } = BAND;
  const root = box(parent, "k-sticker", x, y, w, h);
  const face = box(root, "k-skin", 0, 0, w, h);
  face.style.background = p.hue;
  face.style.color = p.ink;
  icon(face, p, { x: 24, y: 24, size: 60 });
  box(face, "k-skin-name", 98, 24, null, 60, p.name);
  const pic = tile(face, p.clip, { x: 20, y: 106, w: 328, h: 456, radius: 16, size: sizes[p.clip], start, offset, loop: true });
  box(face, "k-skin-price", 20, 586, null, null, `${p.price} / seat / mo`);
  const b = badge(root, { x: 118, y: 114, font: 22 }); // inside the band, so it never slips under a neighbour
  b.style.transform = "rotate(-8deg)";
  return { el: root, face, badge: b, pic, w, h };
}

/** The plain chat under every skin: the same AI model, no logo. 368 x 1000 like the bands. */
export function plain(parent, { x = 0, y = 0 } = {}) {
  const root = box(parent, "k-plain", x, y, BAND.w, BAND.h);
  root.innerHTML = `
    <header><i class="k-sq on"></i><i class="k-sq"></i><i class="k-sq"></i><b>AI model</b></header>
    <div class="k-pmsg"><em>You</em><p>Draft a follow-up to the client about the late invoice.</p></div>
    <div class="k-pmsg"><em>AI model</em><p class="k-reply"><span>Here’s a draft you can send: “Hi Dana, a quick note on invoice 0398…”</span></p></div>
    <div class="k-pmsg"><em>You</em><p>Shorter, please.</p></div>
    <footer><span>Message</span><i></i></footer>`;
  return root;
}

/** A price sticker for the monthly charge: white, the price in the product's colour, a month in the corner. */
export function priceSticker(parent, p, month, { x = 0, y = 0 } = {}) {
  const e = box(parent, "k-price", x, y, 860, 380, `<em>${month}</em><b>${p.price}</b><span>per seat<br>per month</span>`);
  e.style.color = p.hue;
  return e;
}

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
