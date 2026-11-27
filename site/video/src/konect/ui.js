// The drawn objects of the Konect ad, built once and reused at any size: the made-up wrapper products, the plain
// chat under them, the receipt, the dashboard, the legacy windows, the Konect chat, the approval card and the
// subscription cards. One fiction throughout: an operations team sending invoice batches.
import { clipImg, el, frameUrl, setSrc, setStyle } from "../lib.js";
import { box, mark, tile } from "./kit.js";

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
  const frost = clipImg(g, "r3-frost", 1120, 840, "k3-frost");
  box(g, "k3-veil", 0, 0, 1120, 840).style.background = "rgb(255 255 255 / 0.30)";
  const head = box(g, "k3-part", 0, 0, 1120, 96, `<i class="k3-ring" style="left:190px;top:30px;width:30px;height:30px;border-width:7.5px"></i><b class="k3-gname" style="left:232px;top:32px">Sales AI</b><span class="k3-gsub" style="left:368px;top:38px">Overview · Q3</span>`);
  const panel = box(g, "k3-part k3-pane", 190, 96, 520, 712, `<i class="k3-ring" style="left:22px;top:22px;width:32px;height:32px;border-width:6px"></i><b class="k3-ptitle" style="left:64px;top:30px">Sales AI Assistant</b>`);
  const you = box(panel, "k3-part k3-bub k3-bub--you", 0, 84, null, null, "Draft a follow-up to the client about the late invoice.");
  you.style.left = "auto";
  you.style.right = "22px";
  const reply = "Here’s a draft you can send: “Hi Dana, a quick note on invoice 0398…”";
  const ai = box(panel, "k3-part k3-bub k3-bub--ai", 22, 200, null, null, reply.split(" ").map((w) => `<span>${w}</span>`).join(" "));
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
    el: g, frost, head, panel, you, ai, input, kpis, plan, chart, bars,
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
    <i class="k3-sq on" style="left:48px"></i><i class="k3-sq" style="left:74px"></i><i class="k3-sq" style="left:100px"></i>
    <b class="k3-title">AI MODEL</b><i class="k3-rule"></i>
    <em class="k3-lab" style="top:136px">YOU</em><p class="k3-msg" style="top:164px">Draft a follow-up to the client about the late invoice.</p>
    <em class="k3-lab" style="top:274px">AI MODEL</em><p class="k3-msg" style="top:302px"><span class="k3-reply">Here’s a draft you can send: “Hi Dana, a quick note on invoice 0398…”</span></p>
    <em class="k3-lab" style="top:412px">YOU</em><p class="k3-msg" style="top:440px">Shorter, please.</p>
    <div class="k3-input"><i class="k3-caret"></i><span>Message</span><i class="k3-send"></i></div>`);
  const o = { el: c, reply: c.querySelector(".k3-reply"), caret: c.querySelector(".k3-caret") };
  o.backing = (b) => setStyle(c, "background", b === "card" ? "#fafaf7" : "transparent");
  o.backing(backing);
  return o;
}

/** The plain frosted sheet under the glass app: the same rect, the table under a paper veil, the bare chat on it. */
export function sheet(parent, { x = 0, y = 0, chat = true } = {}) {
  const s = box(parent, "k3-glass k3-sheet", x, y, 1120, 840);
  const frost = clipImg(s, "r3-frost", 1120, 840, "k3-frost");
  box(s, "k3-veil", 0, 0, 1120, 840).style.background = "rgb(250 250 247 / 0.88)";
  const c = chat ? plainChat2(s, { x: 190, y: 110 }) : null;
  box(s, "k3-rim k3-rim--sheet", 0, 0, 1120, 840);
  return { el: s, frost, chat: c };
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
