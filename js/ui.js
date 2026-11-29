// Floor to Fund UI. Vanilla JS, one render function, event delegation.
import * as G from "./engine/game.js";
import { viewEvent, choose, EVENT_COUNT } from "./engine/events.js";
import { CAREERS, CAREER_BY_ID, CREDENTIALS, DEGREES, SCHOOLS, CROSSOVERS } from "./data/careers.js";
import { CITIES, SECTORS } from "./data/world.js";
import { REGIMES, hysaRate } from "./engine/economy.js";
import { incomeTax } from "./engine/tax.js";
import { fmt, pct, MONTHS, clamp } from "./engine/util.js";
import { worldScene } from "./scene.js";

const SAVE_KEY = "ftf_save_v1";
const app = document.getElementById("app");
let g = null, tab = "home", result = null, modal = null, jobFilter = "open", toastT = null, showAllJobs = false, recap = null, modalQ = [], walking = false;
const setup = { name: "", school: 1, degree: "finance", city: "New York", step: 0 };

// ------------------------------------------------------------------ persistence
function save() { try { if (g) localStorage.setItem(SAVE_KEY, JSON.stringify(g)); } catch (e) { /* storage full or blocked */ } }
function loadSave() { try { const s = localStorage.getItem(SAVE_KEY); return s ? JSON.parse(s) : null; } catch { return null; } }
function toast(msg) { const t = document.getElementById("toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), 2600); }
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

// ------------------------------------------------------------------ helpers
const ICONS = {
  home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  career: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18"/>',
  money: '<path d="M3 17l5-5 4 4 8-8"/><path d="M14 8h6v6"/>',
  life: '<path d="M12 21s-7-4.5-9.5-9A5.5 5.5 0 0 1 12 6a5.5 5.5 0 0 1 9.5 6c-2.5 4.5-9.5 9-9.5 9z"/>',
  world: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  log: '<path d="M5 4h14v16H5zM8 8h8M8 12h8M8 16h5"/>',
};
const icon = k => `<svg viewBox="0 0 24 24">${ICONS[k]}</svg>`;
function bar(v, bad) { return `<div class="bar ${bad ? "bad" : ""}"><i style="width:${clamp(v, 0, 100)}%"></i></div>`; }
const prand = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
function ring(v, label, bad) {
  const r = 15, C = 2 * Math.PI * r, f = clamp(v, 0, 100) / 100;
  return `<div class="ring"><svg viewBox="0 0 38 38"><circle cx="19" cy="19" r="${r}" fill="none" stroke="var(--chip)" stroke-width="4.5"/><circle cx="19" cy="19" r="${r}" fill="none" stroke="${bad ? "var(--neg)" : "var(--acc)"}" stroke-width="4.5" stroke-linecap="round" stroke-dasharray="${C * f} ${C}" style="transition:stroke-dasharray .6s"/></svg><div><div class="rv">${Math.round(v)}</div><div class="rk">${label}</div></div></div>`;
}
function oddsRing(p) {
  const r = 18, C = 2 * Math.PI * r;
  return `<div class="odds"><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="${r}" fill="none" stroke="var(--chip)" stroke-width="4"/>${p > 0 ? `<circle cx="22" cy="22" r="${r}" fill="none" stroke="var(--acc)" stroke-width="4" stroke-linecap="round" stroke-dasharray="${C * p} ${C}"/>` : ""}</svg><span>${p > 0 ? Math.round(p * 100) + "%" : "—"}</span></div>`;
}
// Procedural city: towers with lit windows. seed shifts the skyline.
function city(w, h, n, seed, win, body = "var(--ink)", op = 0.12) {
  let out = "", x = 0;
  for (let i = 0; i < n && x < w; i++) {
    const bw = 18 + prand(seed + i) * 30, bh = h * (0.25 + prand(seed + i * 3.1) * 0.72);
    out += `<rect x="${x.toFixed(1)}" y="${(h - bh).toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" fill="${body}" opacity="${(op + prand(seed + i * 7) * op).toFixed(2)}"/>`;
    if (prand(seed + i * 5) > 0.55) out += `<rect x="${(x + bw / 2 - 0.7).toFixed(1)}" y="${(h - bh - 10).toFixed(1)}" width="1.4" height="10" fill="${body}" opacity="${op * 2}"/>`;
    if (win) for (let yy = h - bh + 6; yy < h - 4; yy += 7) for (let xx = x + 4; xx < x + bw - 4; xx += 6) if (prand(xx * 3 + yy * 7 + seed) > 0.72) out += `<rect class="${prand(xx + yy) > 0.93 ? "win" : ""}" x="${xx.toFixed(1)}" y="${yy.toFixed(1)}" width="2.2" height="3" fill="${win}" opacity="${(0.35 + prand(xx + yy * 2) * 0.6).toFixed(2)}"/>`;
    x += bw + 2 + prand(seed + i * 11) * 4;
  }
  return out;
}
function scene(t) {
  const w = 520, h = 110;
  if (t === 0) { // cubicle: ceiling lights and partitions
    let s = ""; for (let i = 0; i < 6; i++) s += `<rect x="${20 + i * 85}" y="6" width="50" height="4" rx="2" fill="var(--acc)" opacity=".25"/>`;
    for (let i = 0; i < 9; i++) s += `<rect x="${i * 60}" y="${62 + prand(i) * 10}" width="54" height="${48 - prand(i) * 10}" rx="3" fill="var(--ink)" opacity=".06"/><rect x="${i * 60 + 16}" y="${50 + prand(i) * 10}" width="22" height="14" rx="2" fill="var(--ink)" opacity=".08"/>`;
    return `<svg class="scene" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMax slice">${s}</svg>`;
  }
  if (t === 2) { // terminal: grid and candles
    let s = ""; for (let x = 0; x < w; x += 26) s += `<line x1="${x}" y1="0" x2="${x}" y2="${h}" stroke="var(--acc)" opacity=".06"/>`;
    for (let y = 0; y < h; y += 22) s += `<line x1="0" y1="${y}" x2="${w}" y2="${y}" stroke="var(--acc)" opacity=".06"/>`;
    let px = 70; for (let i = 0; i < 40; i++) { const o = px, c = px + (prand(i * 3) - 0.47) * 14; const hi = Math.max(o, c) + prand(i) * 6, lo = Math.min(o, c) - prand(i + 9) * 6; const up = c >= o; const x = 8 + i * 13; s += `<line x1="${x}" x2="${x}" y1="${h - hi}" y2="${h - lo}" stroke="${up ? "var(--pos)" : "var(--neg)"}" opacity=".5"/><rect x="${x - 3}" y="${h - Math.max(o, c)}" width="6" height="${Math.max(1.5, Math.abs(c - o))}" fill="${up ? "var(--pos)" : "var(--neg)"}" opacity=".45"/>`; px = c; }
    return `<svg class="scene" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMax slice">${s}</svg>`;
  }
  const win = t === 3 ? "#f0dcae" : "#9fd8ff";
  return `<svg class="scene" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMax slice">${t === 3 ? `<circle cx="430" cy="26" r="12" fill="#f0dcae" opacity=".35"/>` : ""}${city(w, h, 40, t * 17 + 3, win, t === 3 ? "#3a3020" : "#8fb3ff", t === 3 ? 0.35 : 0.13)}</svg>`;
}
function ticker() {
  const st = Object.values(g.E.stocks).filter(s => s.alive);
  const items = [["MKT", g.E.eq, g.E.eqLast], ["10Y", g.E.y10, null], ["FED", g.E.fedRate, null], ...st.map(s => [s.tk, s.price, s.last])];
  const html = items.map(([k, v, c]) => `<span><b>${k}</b>${typeof v === "number" ? (k === "10Y" || k === "FED" ? v.toFixed(2) + "%" : v.toFixed(2)) : v}${c != null ? ` <i class="${c >= 0 ? "pos" : "neg"}" style="font-style:normal">${c >= 0 ? "▲" : "▼"}${Math.abs(c * 100).toFixed(1)}%</i>` : ""}</span>`).join("");
  return `<div class="ticker"><div class="tk">${html}</div></div>`;
}
const CAT_ICON = { career: ICONS.career, money: ICONS.money, life: ICONS.life, world: ICONS.world, ethics: '<path d="M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7z"/>', story: '<path d="M4 5h7v14H4zM13 5h7v14h-7z"/>' };
function spark(vals, cls = "spark", color = "var(--acc)") {
  if (!vals || vals.length < 2) return `<svg class="${cls}"></svg>`;
  const w = 300, h = cls === "chart" ? 140 : 56;
  const mn = Math.min(...vals), mx = Math.max(...vals), rg = mx - mn || 1;
  const pts = vals.map((v, i) => `${(i / (vals.length - 1)) * w},${h - 4 - ((v - mn) / rg) * (h - 8)}`).join(" ");
  const zero = mn < 0 && mx > 0 ? `<line x1="0" x2="${w}" y1="${h - 4 - ((0 - mn) / rg) * (h - 8)}" y2="${h - 4 - ((0 - mn) / rg) * (h - 8)}" stroke="var(--line)" stroke-dasharray="3 3"/>` : "";
  const gid = "gr" + cls + vals.length;
  const last = vals[vals.length - 1], ly = h - 4 - ((last - mn) / rg) * (h - 8);
  return `<svg class="${cls}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><defs><linearGradient id="${gid}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".32"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>${zero}<polygon points="0,${h} ${pts} ${w},${h}" fill="url(#${gid})"/><polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2.2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/><circle cx="${w}" cy="${ly}" r="3.5" fill="${color}" vector-effect="non-scaling-stroke"/></svg>`;
}
function monthlyNet(g) {
  const inc = g.job && G.career(g).pay === "commission" ? (g.job.lastGross || 0) * 12 : g.job && ["daytrade", "creator"].includes(G.career(g).pay) ? (g.job.lastGross || 0) * 12 : G.annualIncome(g);
  const o = G.taxOpts(g);
  const t = incomeTax(inc, { ...o, pretax: g.job ? g.job.salary * g.m.k401pct : 0 }).total;
  return { gross: inc / 12, tax: t / 12, k401: g.job ? Math.min(g.job.salary * g.m.k401pct, 24500 * g.E.cpi / 1.025) / 12 : 0, net: (inc - t - (g.job ? g.job.salary * g.m.k401pct : 0)) / 12 };
}
const spendTotal = g => Object.values(g.lastSpend || {}).reduce((a, b) => a + (b || 0), 0);

// ------------------------------------------------------------------ feedback: what changed
function snap() { return { cash: g.m.cash + g.m.hysa, nw: G.netWorth(g), happy: g.p.happy, stress: g.p.stress, health: g.p.health, rep: g.p.rep, perf: g.job ? g.job.perf : null, net: g.p.network, w: g.ytd.withheld, pt: g.ytd.pretax, k: g.m.k401 }; }
function diffChips(a, b) {
  const out = [];
  const money = (k, label) => { const d = b[k] - a[k]; if (Math.abs(d) >= 50) out.push({ t: `${d > 0 ? "+" : "−"}${fmt(Math.abs(d))} ${label}`, good: d > 0 }); };
  const stat = (k, label, invert) => { if (a[k] == null || b[k] == null) return; const d = b[k] - a[k]; if (Math.abs(d) >= 1) out.push({ t: `${d > 0 ? "+" : "−"}${Math.round(Math.abs(d))} ${label}`, good: invert ? d < 0 : d > 0 }); };
  money("cash", "cash"); if (Math.abs((b.nw - a.nw) - (b.cash - a.cash)) >= 500) money("nw", "net worth");
  stat("happy", "happiness"); stat("stress", "stress", true); stat("health", "health"); stat("rep", "reputation"); stat("perf", "performance"); stat("net", "network");
  return out;
}
const chipsHtml = cs => cs.length ? `<div class="chips">${cs.map((c, i) => `<span class="dchip ${c.good ? "up" : "down"}" style="animation-delay:${i * 70}ms">${esc(c.t)}</span>`).join("")}</div>` : "";
function flowBar(f) {
  if (!f || f.gross <= 0) return "";
  const parts = [["Taxes", f.tax, "#c2412d"], ["Housing", f.housing, "#4a8cff"], ["Living", f.life, "#e0608a"], ["Car", f.car, "#8a5bd6"], ["Debt", f.debt, "#e08a2c"], ["Other", f.other, "#7a7f87"], ["401(k)", f.k401, "#1fa86a"], ["Saved", Math.max(0, f.saved), "#2fb37a"]].filter(p => p[1] > 1);
  const tot = Math.max(f.gross, parts.reduce((a, p) => a + p[1], 0));
  return `<div class="flow">${parts.map(p => `<i style="width:${(p[1] / tot * 100).toFixed(2)}%;background:${p[2]}" title="${p[0]}"></i>`).join("")}</div>
    <div class="flowlegend">${parts.map(p => `<span><b style="background:${p[2]}"></b>${p[0]} ${fmt(p[1])}</span>`).join("")}${f.saved < 0 ? `<span class="neg"><b style="background:var(--neg)"></b>Short ${fmt(-f.saved)}</span>` : ""}</div>`;
}
function showNext() { if (!modal && modalQ.length) modal = modalQ.shift(); }

// ------------------------------------------------------------------ start screen
function skyline(n = 14) {
  let s = "", x = 0; const r = (i) => (Math.sin(i * 12.9898) * 43758.5453) % 1;
  for (let i = 0; i < n; i++) { const w = 14 + Math.abs(r(i)) * 22, h = 20 + Math.abs(r(i + 7)) * 66; s += `<rect x="${x}" y="${90 - h}" width="${w}" height="${h}" fill="var(--ink)" opacity="${0.08 + Math.abs(r(i + 3)) * 0.15}"/>`; x += w + 3; }
  return `<svg class="skyline" viewBox="0 0 ${x} 90" preserveAspectRatio="none">${s}</svg>`;
}
function renderStart() {
  document.body.className = "t3";
  const saved = loadSave();
  if (setup.step === 0) {
    app.innerHTML = `<div class="title-screen">
      <div class="glow"></div>
      <svg class="city" viewBox="0 0 520 300" preserveAspectRatio="xMidYMax slice"><circle cx="410" cy="60" r="22" fill="#f0dcae" opacity=".5"/>${city(520, 300, 30, 91, null, "#2a2318", 0.5)}${city(520, 300, 36, 7, "#f0dcae", "#15120c", 0.9)}</svg>
      <h1 class="logo">Floor <span>to</span><br>Fund</h1>
      <div class="sub">A whole life in money. Start at 22 with a degree and a loan. Every choice compounds.</div>
      ${saved && !saved.ended ? `<button class="btn block big" data-act="continue">Continue · ${esc(saved.p.name)}, ${Math.floor(saved.p.ageM / 12)}</button><div style="height:10px"></div>` : ""}
      <button class="btn ${saved && !saved.ended ? "ghost" : ""} block big" data-act="setup1">Begin a new life</button>
      <div class="statsline"><div><b>${CAREERS.length}</b><span>Careers</span></div><div><b>${CAREERS.reduce((a, c) => a + c.ranks.length, 0)}</b><span>Pay grades</span></div><div><b>${EVENT_COUNT}</b><span>Event types</span></div></div>
    </div>`;
    return;
  }
  document.body.className = "t0";
  app.innerHTML = `<div class="setup">
    <div class="chip">Age 22 · Graduation day</div>
    <h1 class="logo" style="font-size:44px;color:var(--ink)">Who are <span>you?</span></h1>
    <label class="lab">Name</label><input type="text" id="nm" value="${esc(setup.name)}" placeholder="Your name" maxlength="28">
    <label class="lab">School</label>
    <div class="pick">${SCHOOLS.map((s, i) => `<button class="${setup.school === i ? "on" : ""}" data-act="school" data-i="${i}"><b>${s.name}</b> <span class="mute small">· ${fmt(s.debt)} in loans</span><div class="small mute">${s.desc}</div></button>`).join("")}</div>
    <label class="lab">Major</label>
    <select id="deg">${DEGREES.map(d => `<option value="${d.id}" ${d.id === setup.degree ? "selected" : ""}>${d.name}</option>`).join("")}</select>
    <label class="lab">Starting city</label>
    <select id="city">${Object.entries(CITIES).map(([c, v]) => `<option value="${c}" ${c === setup.city ? "selected" : ""}>${c} · rent ~${fmt(v.rent)}/mo</option>`).join("")}</select>
    <div style="height:18px"></div>
    <button class="btn block big" data-act="begin">Graduate</button>
    <button class="btn ghost block" style="margin-top:8px" data-act="back0">Back</button>
  </div>`;
}

// ------------------------------------------------------------------ main render
function render() {
  if (!g) return renderStart();
  document.body.className = "t" + g.theme;
  if (g.ended) { document.body.className = "t3"; app.innerHTML = renderEnding(); return; }
  const inboxN = g.inbox.length;
  const nw = G.netWorth(g);
  const prev = g.hist.length > 12 ? g.hist[g.hist.length - 13].nw : g.hist[0].nw;
  const dNW = nw - prev;
  app.innerHTML = `
  <div class="top">
    <div class="row"><div class="avatar">${esc((g.p.name || "?").split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase())}</div>
      <div class="idblock"><div class="nm">${esc(g.p.name)} · ${G.age(g)}</div><div class="jt">${esc(G.title(g))}${g.job ? " · " + esc(g.job.firm) : ""}</div></div>
      <div class="datepill">${MONTHS[g.month % 12].toUpperCase()} ${G.year(g)}</div></div>
    <div class="nwwrap"><div><div class="nwlabel">Net worth</div><div class="nw">${fmt(nw)}</div><div class="delta ${dNW >= 0 ? "pos" : "neg"}">${dNW >= 0 ? "▲ +" : "▼ "}${fmt(dNW)} · 12 mo</div></div>
      <div style="width:40%;padding-bottom:6px">${g.hist.length >= 6 ? spark(g.hist.slice(-60).map(h => h.nw)) : ""}</div></div>
    ${ticker()}
  </div>
  <div class="pad">${({ home: homeTab, career: careerTab, money: moneyTab, life: lifeTab, world: worldTab, log: logTab })[tab]()}</div>
  <div class="nav"><div class="in">${["home", "career", "money", "life", "world", "log"].map(k => `<button class="${tab === k ? "on" : ""}" data-act="tab" data-t="${k}">${icon(k)}${k[0].toUpperCase() + k.slice(1)}${k === "home" && inboxN ? `<span class="badge">${inboxN}</span>` : ""}${k === "career" && g.offers.length ? `<span class="badge">${g.offers.length}</span>` : ""}</button>`).join("")}</div></div>
  ${modal ? `<div class="modal" data-act="closemodal"><div class="sheet" data-stop="1">${modal}</div></div>` : ""}`;
}

// ------------------------------------------------------------------ HOME
function homeTab() {
  const c = G.career(g), rf = g.job ? g.job.rank / Math.max(1, c.ranks.length - 1) : 0;
  const ws = worldScene(g, c, rf);
  let h = `<div class="worldwrap ${walking ? "go" : ""}">${ws.svg}<div class="worldlabels"><span>🏠 ${esc(ws.labels[0])}</span><span>🚗 ${esc(ws.labels[1])}</span><span>🏢 ${esc(ws.labels[2])}</span></div></div>`;
  const tr = Object.keys(g.traits || {});
  if (tr.length) h += `<div class="traits">${tr.map(t => `<button class="trait ${G.TRAITS[t].good === false ? "bad" : G.TRAITS[t].good ? "good" : ""}" data-act="trait" data-t="${t}">${G.TRAITS[t].icon} ${esc(G.TRAITS[t].name)}</button>`).join("")}</div>`;
  if (recap && !result && !g.inbox.length) { const f = recap.flow; h += `<div class="card recap"><div class="flex"><div class="chip" style="margin:0">${esc(recap.title)}</div><button class="x right" data-act="closerecap">×</button></div>
    <div class="recapline"><div><span>Earned</span><b>${fmt(f.gross)}</b></div><div><span>Spent & taxed</span><b>${fmt(f.gross - f.saved - f.k401)}</b></div><div><span>${f.saved >= 0 ? "Kept" : "Short"}</span><b class="${f.saved >= 0 ? "pos" : "neg"}">${fmt(Math.abs(f.saved) + (f.saved >= 0 ? f.k401 : 0))}</b></div></div>
    ${chipsHtml(recap.chips)}${flowBar(f)}</div>`; }
  if (result) h += `<div class="card res cat-${result.cat || "life"}"><div class="chip"><svg viewBox="0 0 24 24"><path d="M5 12l5 5 9-10"/></svg>What happened</div><h3 style="font-size:16px">${esc(result.title)}</h3><p>${esc(result.text)}</p>${chipsHtml(result.chips || [])}<button class="btn" data-act="dismiss">Continue</button></div>`;
  else if (g.inbox.length) {
    const v = viewEvent(g, g.inbox[0]);
    const cat = v.cat || "life";
    h += `<div class="card ev cat-${cat}"><div class="chip"><svg viewBox="0 0 24 24">${CAT_ICON[cat] || CAT_ICON.life}</svg>${esc(cat)}${g.inbox.length > 1 ? ` · 1 of ${g.inbox.length}` : ""}</div><h3>${esc(v.title)}</h3><p>${esc(v.text)}</p>
      <div class="choices">${v.choices.map(c => `<button class="choice" data-act="choose" data-i="${c.i}"><span>${esc(c.t)}</span></button>`).join("")}</div></div>`;
  }
  const mn = monthlyNet(g), sp = g.month === 0 || !g.lastSpend ? estSpend().total : spendTotal(g);
  const flow = g.lastFlow ? g.lastFlow.saved : mn.net - sp;
  h += `<div class="grid3">
    <div class="stat"><div class="k">Cash</div><div class="v">${fmt(g.m.cash + g.m.hysa)}</div></div>
    <div class="stat"><div class="k">Take-home/mo</div><div class="v">${fmt(mn.net)}</div></div>
    <div class="stat"><div class="k">${g.lastFlow ? "Kept last mo" : "Left over"}</div><div class="v ${flow >= 0 ? "pos" : "neg"}">${fmt(flow)}</div></div></div>`;
  h += `<div class="rings">${ring(g.p.health, "Health", g.p.health < 40)}${ring(g.p.stress, "Stress", g.p.stress > 70)}${ring(g.p.happy, "Happy", g.p.happy < 35)}</div>`;
  if (g.job) h += `<h2>How hard you work</h2><div class="seg">${Object.entries(G.EFFORT).map(([k, e]) => `<button class="${g.life.effort === k ? "on" : ""}" data-act="effort" data-k="${k}">${e.name}</button>`).join("")}</div>
    <div class="tiny mute" style="margin-top:6px">${{ coast: "Fewer hours, slower promotions, more life.", steady: "A normal pace.", grind: "More hours, faster promotions, more stress and less health." }[g.life.effort]} About ${G.rankInfo(g).hours + G.EFFORT[g.life.effort].hours} hours a week.</div>`;
  else if (!g.p.school_) h += `<div class="card" style="margin-top:12px"><b>You don't have a job.</b><div class="small mute" style="margin:4px 0 10px">${g.offers.length ? `You have ${g.offers.length} offer${g.offers.length > 1 ? "s" : ""} waiting.` : "Apply to jobs on the Career tab. Results come back next month."}</div><button class="btn sm" data-act="tab" data-t="career">Go to Career</button></div>`;
  else h += `<div class="card" style="margin-top:12px"><b>${CREDENTIALS[g.p.school_.id].name}</b><div class="small mute">${g.p.school_.left} months left.</div>${bar(100 - g.p.school_.left / g.p.school_.total * 100)}</div>`;
  h += `<h2>Headlines</h2><div class="card news">${g.news.map(n => `<div>${esc(n)}</div>`).join("") || "<div>Markets are quiet.</div>"}</div>`;
  const recent = g.log.filter(l => l.m === g.month).slice(0, 6);
  if (recent.length) h += `<h2>This month</h2><div class="card">${recent.map(l => `<div class="logline">${esc(l.text)}</div>`).join("")}</div>`;
  const can = G.canAdvance(g) && !result;
  if (can) h += `<button class="btn block big next" data-act="next">Next month → ${MONTHS[(g.month + 1) % 12]} ${G.year(g) + ((g.month + 1) % 12 === 0 ? 1 : 0)}</button>`;
  return h;
}

// ------------------------------------------------------------------ CAREER
function careerTab() {
  let h = "";
  if (g.job) {
    const c = G.career(g), j = g.job, rk = G.rankInfo(g);
    const next = c.ranks[j.rank + 1];
    h += `<div class="card jobcard"><div class="chip"><svg viewBox="0 0 24 24">${ICONS.career}</svg>${esc(c.name)}</div><h3>${esc(rk.t)}</h3><div class="small mute">${esc(j.firm)} · ${esc(g.city)} · ${Math.floor(j.mAtFirm / 12)}y ${j.mAtFirm % 12}m at firm</div>
      <div class="ladder">${c.ranks.map((r, i) => `<i class="${i < j.rank ? "done" : i === j.rank ? "cur" : ""}"></i>`).join("")}</div><div class="tiny mute">Rung ${j.rank + 1} of ${c.ranks.length}</div>
      <div class="hr"></div>
      <div class="nwlabel">Base salary</div><div class="salary">${fmt(j.salary, { full: true })}</div>
      ${rk.bonus[1] ? `<div class="kv"><span>Typical bonus</span><b>${rk.bonus[0]}–${rk.bonus[1]}% of base</b></div>` : ""}
      ${c.pay === "aum" ? `<div class="kv"><span>Client assets</span><b>${fmt(j.aum)} · ${j.clients} clients</b></div><div class="kv"><span>Your share of fees</span><b>~${fmt(j.aum * 0.0095 * (c.id === "ria" ? 0.85 : 0.4))}/yr</b></div>` : ""}
      ${rk.pnlShare ? `<div class="kv"><span>Capital you manage</span><b>${fmt(j.book)}</b></div><div class="kv"><span>P&L this year</span><b class="${j.ytdPnl >= 0 ? "pos" : "neg"}">${fmt(j.ytdPnl)}</b></div><div class="kv"><span>Your payout</span><b>${rk.pnlShare * 100}% of profits</b></div>` : ""}
      ${g.m.equity ? `<div class="kv"><span>${g.m.equity.kind === "founder" ? esc(g.m.equity.name) + " (you own)" : "Your options"}</span><b>${(g.m.equity.own * 100).toFixed(g.m.equity.own < 0.01 ? 2 : 1)}% · paper ${fmt(g.m.equity.value * g.m.equity.own)}</b></div>${g.m.equity.kind === "founder" ? `<div class="kv"><span>Company cash · traction</span><b>${fmt(g.m.equity.cash)} · ${Math.round(g.m.equity.traction)}/100</b></div>` : ""}` : ""}
      ${c.pay === "daytrade" ? `<div class="kv"><span>Trading capital (your cash)</span><b>${fmt(g.m.cash)}</b></div><div class="kv"><span>P&L this year</span><b class="${j.ytdPnl >= 0 ? "pos" : "neg"}">${fmt(j.ytdPnl)}</b></div>` : ""}
      ${c.pay === "creator" ? `<div class="kv"><span>Followers</span><b>${Math.round(j.followers || 0).toLocaleString()}</b></div><div class="kv"><span>Last month's income</span><b>${fmt(j.lastGross || 0)}</b></div>` : ""}
      <div class="kv"><span>Hours/week</span><b>${rk.hours + G.EFFORT[g.life.effort].hours}</b></div>
      <div style="margin-top:8px" class="small">Performance</div>${bar(j.perf, j.perf < 35)}
      <div class="tiny mute" style="margin-top:6px">${next ? `Next: <b>${esc(next.t)}</b> after about ${rk.years} years in rank (${Math.max(0, rk.years * 12 - j.mInRank)} months to go) with strong reviews${next.req ? `, plus the ${CREDENTIALS[next.req].name}` : ""}.` : "You are at the top of this ladder."}${j.licDue ? ` <b class="neg">Pass the ${CREDENTIALS[c.license].name} by ${MONTHS[j.licDue % 12]} ${G.START_YEAR + Math.floor(j.licDue / 12)}.</b>` : ""}</div>
      ${j.reviews.length ? `<div class="tiny mute" style="margin-top:6px">Reviews: ${j.reviews.slice(-4).map(esc).join(" · ")}</div>` : ""}
      <div class="flex" style="margin-top:12px"><button class="btn sm ghost" data-act="careerinfo" data-id="${c.id}">Ladder & pay</button><button class="btn sm ghost right" data-act="quit">Quit</button></div></div>`;
  }
  if (g.offers.length) {
    h += `<h2>Offers</h2>`;
    g.offers.forEach(o => { const c = CAREER_BY_ID[o.careerId]; h += `<div class="card offer"><div class="chip">${esc(o.src)} · expires ${MONTHS[o.expires % 12]}</div><h3>${esc(c.ranks[o.rank].t)}</h3><div class="small">${esc(c.name)} · ${esc(o.firm)} · ${esc(o.city)}</div>
      <div class="kv" style="margin-top:6px"><span>Base</span><b>${c.pay === "founder" || c.pay === "commission" || (c.pay === "aum" && !o.salary) ? "No salary" : fmt(o.salary, { full: true })}</b></div>
      ${c.ranks[o.rank].bonus[1] ? `<div class="kv"><span>Bonus range</span><b>${c.ranks[o.rank].bonus[0]}–${c.ranks[o.rank].bonus[1]}%</b></div>` : ""}
      <div class="kv"><span>Hours</span><b>~${c.ranks[o.rank].hours}/wk</b></div>
      ${o.city !== g.city ? `<div class="tiny mute">Requires moving to ${esc(o.city)} (rent there ~${fmt(CITIES[o.city].rent * g.E.cpi / 1.025)}).</div>` : ""}
      <div class="tiny mute" style="margin-top:4px">${esc(c.blurb)}</div>
      <div class="flex wrap" style="margin-top:10px"><button class="btn sm" data-act="accept" data-id="${o.id}">Accept</button>${!o.negotiated && o.salary ? `<button class="btn sm ghost" data-act="negotiate" data-id="${o.id}">Negotiate</button>` : ""}<button class="btn sm ghost" data-act="decline" data-id="${o.id}">Decline</button></div></div>`; });
  }
  if (g.apps.length) h += `<div class="small mute" style="margin:8px 0">Waiting to hear back: ${g.apps.map(a => esc(CAREER_BY_ID[a.careerId].name)).join(", ")}</div>`;
  // credentials
  h += `<h2>Credentials & school</h2><div class="card">`;
  const have = Object.keys(g.p.creds);
  h += have.length ? `<div class="flex wrap" style="margin-bottom:8px">${have.map(k => `<span class="pill">✓ ${esc(CREDENTIALS[k].name)}</span>`).join("")}</div>` : `<div class="small mute" style="margin-bottom:8px">No licenses yet. Many finance jobs require them.</div>`;
  if (g.p.studying) h += `<div class="small">Studying: <b>${esc(CREDENTIALS[g.p.studying.id].name)}</b>, exam in ${g.p.studying.left} months</div>${bar(100 - g.p.studying.left / g.p.studying.total * 100)}`;
  else if (!g.p.school_) h += `<details><summary>Study for something</summary>${Object.entries(CREDENTIALS).filter(([k, c]) => !g.p.creds[k] && (!c.needs || g.p.creds[c.needs])).map(([k, c]) => `<div class="opt" style="padding:8px 0;border-bottom:1px dashed var(--line)"><div class="l"><b class="small">${esc(c.name)}</b><div class="tiny mute">${esc(c.desc)} ${c.grad ? "" : `${c.months} mo · ~${Math.round(c.pass * 100)}% pass · `}${fmt(c.cost * (g.E.cpi / 1.025))}</div></div><button class="btn sm ${c.grad ? "ghost" : ""}" data-act="study" data-id="${k}">${c.grad ? "Apply" : "Start"}</button></div>`).join("")}</details>`;
  h += `</div>`;
  // job board
  h += `<h2>Job market</h2><div class="seg" style="margin-bottom:10px"><button class="${jobFilter === "open" ? "on" : ""}" data-act="jf" data-k="open">Open to you</button><button class="${jobFilter === "all" ? "on" : ""}" data-act="jf" data-k="all">All ${CAREERS.length} careers</button></div>`;
  const list = CAREERS.map(c => ({ c, f: G.jobFit(g, c) })).filter(x => jobFilter === "all" || x.f.p > 0).sort((a, b) => b.f.p - a.f.p);
  const shown = showAllJobs ? list : list.slice(0, 12);
  h += shown.map(({ c, f }) => {
    const rk = c.ranks[f.rank];
    const pay = rk.base[1] ? `${fmt(rk.base[0] * g.E.wage)}+` : ({ aum: "Fees", commission: "Commission", daytrade: "Your P&L", creator: "Audience", founder: "Equity", politics: "Salary" })[c.pay] || "Varies";
    const applied = g.apps.some(a => a.careerId === c.id);
    return `<button class="jobrow ${f.p <= 0 ? "closed" : ""}" data-act="careerinfo" data-id="${c.id}">${oddsRing(f.p)}<div class="l"><b>${esc(c.name)}</b><div class="s">${applied ? "✓ Applied · " : ""}${esc(rk.t)}${f.notes.length ? " · " + esc(f.notes[0]) : ""}</div></div><div class="pay">${pay}</div></button>`;
  }).join("");
  if (list.length > 12) h += `<button class="btn ghost block sm" data-act="morejobs">${showAllJobs ? "Show fewer" : `Show all ${list.length}`}</button>`;
  if (g.history.length) h += `<h2>Your career so far</h2><div class="card">${g.history.slice(0, 20).map(x => `<div class="logline"><span class="d">${G.START_YEAR + Math.floor(x.start / 12)}–${G.START_YEAR + Math.floor(x.end / 12)}</span>${esc(x.title)}, ${esc(CAREER_BY_ID[x.careerId].name)} · ${esc(x.firm)} <span class="mute">(${esc(x.reason)})</span></div>`).join("")}</div>`;
  h += `<div style="margin-top:16px"><button class="btn ghost block" data-act="retire">Retire</button></div>`;
  return h;
}
function careerInfo(id) {
  const c = CAREER_BY_ID[id];
  const into = CROSSOVERS.filter(x => x[0] === id), from = CROSSOVERS.filter(x => x[1] === id);
  return `<div class="chip">Career</div><h3>${esc(c.name)}</h3><p class="small">${esc(c.blurb)}</p>
    <h2 style="margin-top:12px">Ladder & pay grades (today's dollars)</h2>
    <div class="card rows">${c.ranks.map((r, i) => `<div class="r"><div><b class="small">${i + 1}. ${esc(r.t)}</b><div class="tiny mute">${r.hours} hrs/wk${i < c.ranks.length - 1 ? ` · ~${r.years} yrs to next` : ""}${r.req ? ` · needs ${esc(CREDENTIALS[r.req].name)}` : ""}${r.pnlShare ? ` · ${r.pnlShare * 100}% of profits` : ""}${r.carry ? " · carried interest" : ""}</div></div><div class="num small">${r.base[1] ? `${fmt(r.base[0] * g.E.wage)}–${fmt(r.base[1] * g.E.wage)}` : "varies"}${r.bonus[1] ? `<div class="tiny mute">+${r.bonus[0]}–${r.bonus[1]}% bonus</div>` : ""}</div></div>`).join("")}</div>
    <div class="small mute">${c.pay === "daytrade" ? "No salary. Your income is whatever you make or lose trading your own cash." : c.pay === "creator" ? "No salary. Ads and sponsors pay based on the size of your audience." : c.pay === "aum" ? "Pay comes from fees on the client money you manage (about 1% a year), split with your firm." : c.pay === "commission" ? "Pay is commission on what you sell." : c.pay === "pnl" ? "Pay at the top is a share of the profits you make, and you're fired if you lose too much." : c.pay === "founder" ? "You pay yourself only if the business can afford it." : "Salary plus a yearly bonus that depends on you, your firm and the economy."} ${c.cyc > 1.1 ? "Very sensitive to recessions." : c.cyc < 0.4 ? "Very stable in recessions." : ""}${c.pension ? " Comes with a pension." : ""}</div>
    ${into.length ? `<h2>Where people go next</h2>${into.map(x => `<div class="kv"><span>${esc(CAREER_BY_ID[x[1]].name)}</span><span class="tiny mute">${esc(x[3])}</span></div>`).join("")}` : ""}
    ${from.length ? `<h2>Where people come from</h2>${from.map(x => `<div class="kv"><span>${esc(CAREER_BY_ID[x[0]].name)}</span><span class="tiny mute">${esc(x[3])}</span></div>`).join("")}` : ""}
    ${(() => { const f = G.jobFit(g, c); const applied = g.apps.some(a => a.careerId === c.id); const cur = g.job && g.job.careerId === c.id; return cur ? "" : `<div class="card" style="margin-top:14px">${f.p > 0 ? `<div class="kv"><span>Your odds right now</span><b>${Math.round(f.p * 100)}%</b></div><div class="kv"><span>You'd start as</span><b>${esc(c.ranks[f.rank].t)}</b></div>` : ""}${f.notes.map(n => `<div class="tiny mute">• ${esc(n)}</div>`).join("")}<button class="btn block" style="margin-top:10px" data-act="apply" data-id="${c.id}" ${f.p <= 0 || applied ? "disabled" : ""}>${applied ? "Application sent" : c.special ? "Start this" : "Apply"}</button></div>`; })()}
    <button class="btn ghost block" style="margin-top:10px" data-act="closemodal">Close</button>`;
}

// ------------------------------------------------------------------ MONEY
function moneyTab() {
  const m = g.m, mn = monthlyNet(g), s = g.lastSpend || {};
  let h = "";
  const parts = [["Cash", m.cash], ["High-yield savings", m.hysa], ["Investments", G.holdValue(g)], ["401(k)", m.k401], ["Roth IRA", m.ira], ["Home equity", m.home ? m.home.value - (m.debt.mortgage?.bal || 0) : 0], ["Rental equity", G.rentalValue(g)], ["Startup equity (est.)", G.equityValue(g)], ["Businesses & funds", G.sideValue(g)], ["Collectibles", m.collectibles], ["Debt", -G.debtTotal(g)]].filter(p => Math.abs(p[1]) > 1);
  h += `<h2>Net worth</h2><div class="card rows">${parts.map(([k, v]) => `<div class="r"><span>${k}</span><span class="num ${v < 0 ? "neg" : ""}">${fmt(v)}</span></div>`).join("")}</div>`;
  h += `<div class="card">${spark(g.hist.map(x => x.nw), "chart")}<div class="tiny mute center">Net worth since age 22</div></div>`;
  // budget
  h += `<h2>Monthly budget</h2><div class="card rows">
    <div class="r"><span>Gross income</span><span class="num">${fmt(mn.gross)}</span></div>
    <div class="r"><span>Taxes (federal, state, FICA)</span><span class="num neg">-${fmt(mn.tax)}</span></div>
    ${mn.k401 ? `<div class="r"><span>401(k) contribution</span><span class="num">-${fmt(mn.k401)}</span></div>` : ""}
    <div class="r"><b>Take-home</b><b class="num">${fmt(mn.net)}</b></div>
    ${[["Housing", s.housing], ["Food, fun & everything else", s.lifestyle], ["Car & transport", s.car], ["Health insurance", s.healthIns], ["Kids", s.kids], ["Pets", s.pets], ["Supporting parents", s.parents], ["Charity", s.charity], ["Debt payments", s.debt], ["Advisor fee", s.advisor]].filter(x => x[1] > 1).map(([k, v]) => `<div class="r"><span>${k}</span><span class="num">-${fmt(v)}</span></div>`).join("")}
    ${g.side.filter(x => x.kind === "expense" || x.kind === "f529").map(x => `<div class="r"><span>${esc(x.name)}</span><span class="num">-${fmt(x.cost || x.contrib)}</span></div>`).join("")}
    <div class="r"><b>Left over</b><b class="num ${mn.net - spendTotal(g) >= 0 ? "pos" : "neg"}">${fmt(mn.net - spendTotal(g))}</b></div></div>
    <button class="btn sm ghost" style="margin:4px 0 8px" data-act="budget">Adjust spending</button>
    <div class="tiny mute">Your marginal tax rate: ${Math.round(marginal() * 100)}%. Each extra dollar you earn keeps about ${100 - Math.round(marginal() * 100)} cents.</div>`;
  // invest
  h += `<h2>Invest</h2><div class="card">
    <div class="opt"><div class="l"><b>Cash → savings / invest</b><div class="tiny mute">Checking pays 0%. High-yield savings pays ${hysaRate(g.E).toFixed(2)}%.</div></div></div>
    <div class="flex wrap" style="margin-top:8px"><button class="btn sm" data-act="move" data-k="tohysa">Cash → savings</button><button class="btn sm ghost" data-act="move" data-k="fromhysa">Savings → cash</button></div></div>`;
  const assets = [["IDX", "Total market index fund", "Owns every stock. Low cost, the default choice for most investors."], ["BND", "Bond fund", "Steadier. Falls when interest rates rise."], ["GLD", "Gold", "No income. Tends to hold up in crises."], ["CRY", "Crypto", "Wild swings in both directions."]];
  h += assets.map(([id, nm, d]) => { const hh = m.hold[id]; const v = hh ? hh.u * G.price(g, id) : 0; const gain = hh ? v - hh.basis : 0; return `<div class="card"><div class="opt"><div class="l"><b>${nm}</b><div class="tiny mute">${d}</div>${v ? `<div class="small">${fmt(v)} <span class="${gain >= 0 ? "pos" : "neg"}">(${gain >= 0 ? "+" : ""}${fmt(gain)})</span></div>` : ""}</div><div class="flex" style="flex-direction:column;gap:6px"><button class="btn sm" data-act="tradem" data-id="${id}" data-side="buy">Buy</button>${v ? `<button class="btn sm ghost" data-act="tradem" data-id="${id}" data-side="sell">Sell</button>` : ""}</div></div></div>`; }).join("");
  h += `<details class="card"><summary>Individual stocks (${Object.values(g.E.stocks).filter(s => s.alive).length})</summary>${Object.values(g.E.stocks).map(st => { const hh = m.hold[st.tk]; const v = hh ? hh.u * st.price : 0; return `<div class="opt" style="padding:7px 0;border-bottom:1px dashed var(--line)"><div class="l"><b class="small">${st.tk}</b> <span class="tiny mute">${esc(st.name)} · ${esc(SECTORS.find(x => x.id === st.sec).name)}</span><div class="tiny">${st.alive ? `$${st.price.toFixed(2)} <span class="${st.last >= 0 ? "pos" : "neg"}">${pct(st.last)}</span>` : '<span class="neg">Bankrupt</span>'}${v ? ` · you own ${fmt(v)}` : ""}</div></div>${st.alive ? `<button class="btn sm ghost" data-act="tradem" data-id="${st.tk}" data-side="buy">Buy</button>${v ? `<button class="btn sm ghost" data-act="tradem" data-id="${st.tk}" data-side="sell">Sell</button>` : ""}` : ""}</div>`; }).join("")}</details>`;
  // retirement
  h += `<h2>Retirement accounts</h2><div class="card">
    <div class="kv"><span>401(k) balance</span><b>${fmt(m.k401)}</b></div>
    ${g.job && G.career(g).match ? `<div class="tiny mute">Your employer matches up to ${Math.round(G.career(g).match * 100)}% of salary.</div>` : `<div class="tiny mute">${g.job ? "No employer match here." : "No job, no 401(k) contributions."}</div>`}
    <label class="lab">Contribute ${Math.round(m.k401pct * 100)}% of pay (pre-tax)</label><input type="range" min="0" max="30" step="1" value="${Math.round(m.k401pct * 100)}" data-act="k401">
    <div class="hr"></div><div class="kv"><span>Roth IRA</span><b>${fmt(m.ira)}</b></div><div class="tiny mute">Limit about ${fmt(7500 * g.E.cpi / 1.025)} a year. You've put in ${fmt(m.iraYtd)} this year.${G.annualIncome(g) > 165000 * g.E.cpi ? " Your income is above the Roth limit, so this uses the legal \"backdoor\" route." : ""}</div>
    <button class="btn sm" style="margin-top:8px" data-act="ira">Contribute the max</button></div>`;
  // debts
  const d = m.debt;
  const debts = [];
  if (d.student) debts.push(["Student loans", d.student.bal, d.student.rate, "student"]);
  if (d.cc > 1) debts.push(["Credit card", d.cc, 0.24, "cc"]);
  if (d.car) debts.push(["Car loan", d.car.bal, 0.07, "car"]);
  if (d.mortgage) debts.push(["Mortgage", d.mortgage.bal, d.mortgage.rate, "mortgage"]);
  d.other.forEach((o, i) => debts.push([o.name, o.bal, o.rate, "o" + i]));
  h += `<h2>Debt</h2><div class="card rows">${debts.length ? debts.map(([n, b, r, k]) => `<div class="r"><div><span>${esc(n)}</span><div class="tiny mute">${(r * 100).toFixed(1)}% interest</div></div><div class="flex"><span class="num">${fmt(b)}</span><button class="btn sm ghost" data-act="paydebt" data-k="${k}">Pay off</button></div></div>`).join("") : '<div class="small mute">Debt-free.</div>'}
    <div class="tiny mute" style="padding-top:6px">Credit score: <b>${m.creditScore}</b>. Paying off a debt is a guaranteed return equal to its interest rate.</div></div>`;
  // housing
  h += `<h2>Home</h2><div class="card">`;
  if (m.home) h += `<div class="kv"><span>Home value (${esc(m.home.city)})</span><b>${fmt(m.home.value)}</b></div><div class="kv"><span>Mortgage</span><b>${fmt(d.mortgage?.bal || 0)} at ${((d.mortgage?.rate || 0) * 100).toFixed(2)}%</b></div><div class="flex" style="margin-top:8px"><button class="btn sm ghost" data-act="refi">Refinance</button><button class="btn sm ghost" data-act="sellhome">Sell</button></div>`;
  else { const ci = CITIES[g.city]; const price = ci.home * g.E.homes[g.city]; h += `<div class="small">Typical home in ${esc(g.city)}: <b>${fmt(price)}</b>. Mortgage rates: <b>${g.E.mortgage.toFixed(2)}%</b>.</div><div class="tiny mute">20% down avoids PMI insurance. Banks want your total housing cost under about 43% of income.</div><div class="flex wrap" style="margin-top:8px"><button class="btn sm" data-act="buyhome" data-p="0.7" data-d="0.2">Starter home, 20% down</button><button class="btn sm ghost" data-act="buyhome" data-p="1" data-d="0.2">Typical, 20% down</button><button class="btn sm ghost" data-act="buyhome" data-p="1" data-d="0.05">Typical, 5% down</button><button class="btn sm ghost" data-act="buyhome" data-p="2.2" data-d="0.25">Luxury, 25% down</button></div>`; }
  h += `</div>`;
  // taxes
  const ly = g.yearly[g.yearly.length - 1];
  h += `<h2>Taxes</h2><div class="card rows"><div class="r"><span>Wages this year</span><span class="num">${fmt(g.ytd.wages)}</span></div><div class="r"><span>Withheld so far</span><span class="num">${fmt(g.ytd.withheld)}</span></div><div class="r"><span>Realized investment gains</span><span class="num">${fmt(g.ytd.gains)}</span></div>${m.taxDue ? `<div class="r"><span>Due in April for last year</span><span class="num ${m.taxDue > 0 ? "neg" : "pos"}">${fmt(m.taxDue)}</span></div>` : ""}${ly ? `<div class="r"><span>Last year: earned ${fmt(ly.wages)}, paid</span><span class="num">${fmt(ly.tax)} (${ly.wages ? Math.round(ly.tax / ly.wages * 100) : 0}%)</span></div>` : ""}</div>`;
  return h;
}
function marginal() { const inc = G.annualIncome(g), o = G.taxOpts(g); return (incomeTax(inc + 1000, o).total - incomeTax(inc, o).total) / 1000; }

// ------------------------------------------------------------------ LIFE
function lifeTab() {
  const L = g.life, p = g.p;
  let h = `<div class="grid2">
    <div class="stat"><div class="k">Health</div><div class="v">${Math.round(p.health)}</div>${bar(p.health, p.health < 40)}</div>
    <div class="stat"><div class="k">Stress</div><div class="v">${Math.round(p.stress)}</div>${bar(p.stress, p.stress > 70)}</div>
    <div class="stat"><div class="k">Happiness</div><div class="v">${Math.round(p.happy)}</div>${bar(p.happy, p.happy < 35)}</div>
    <div class="stat"><div class="k">Reputation · Network</div><div class="v">${Math.round(p.rep)} · ${Math.round(p.network)}</div></div></div>`;
  h += `<h2>Traits</h2><div class="card">${Object.keys(g.traits || {}).length ? Object.keys(g.traits).map(t => `<div class="kv"><span>${G.TRAITS[t].icon} ${esc(G.TRAITS[t].name)}</span></div><div class="tiny mute" style="margin-bottom:6px">${esc(G.TRAITS[t].desc)}</div>`).join("") : '<div class="small mute">None yet. Keep a habit for a couple of years and it becomes part of who you are: frugal or lavish living, grinding or coasting, investing, fitness, giving.</div>'}</div>`;
  h += `<h2>Skills</h2><div class="card">${Object.entries(p.skills).map(([k, v]) => `<div class="kv"><span>${k[0].toUpperCase() + k.slice(1)}</span><b>${Math.round(v)}</b></div>${bar(v)}`).join("")}</div>`;
  if (L.housing !== "own") h += `<h2>Housing</h2><div class="pick">${Object.entries(G.HOUSING).map(([k, x]) => `<button class="${L.housing === k ? "on" : ""}" data-act="housing" data-k="${k}"><div class="opt"><span>${x.name}</span><span class="num small">${k === "parents" ? "$0" : fmt(CITIES[g.city].rent * x.mult * (L.rentLvl || 1) * g.E.cpi / 1.025) + "/mo"}</span></div></button>`).join("")}</div>`;
  else h += `<h2>Housing</h2><div class="card small">You own your home in ${esc(g.m.home.city)}.</div>`;
  h += `<h2>Lifestyle</h2><div class="pick">${Object.entries(G.LIFESTYLE).map(([k, x]) => `<button class="${L.lifestyle === k ? "on" : ""}" data-act="lifestyle" data-k="${k}"><div class="opt"><span>${x.name}</span><span class="num small">~${fmt(x.base * CITIES[g.city].cost * g.E.cpi / 1.025 * (L.rel === "married" ? 1.6 : 1))}/mo</span></div></button>`).join("")}</div>
    <div class="tiny mute" style="margin-top:6px">Food, utilities, phone, clothes, fun, travel. Upgrades make you happier at first, then you get used to them.</div>`;
  h += `<h2>Car</h2><div class="pick">${Object.entries(G.CARS).map(([k, x]) => `<button class="${L.car === k ? "on" : ""}" data-act="car" data-k="${k}"><div class="opt"><span>${x.name}</span><span class="num small">${k === "none" ? fmt(x.pay) + "/mo transit" : fmt(x.pay) + "/mo + " + fmt(x.ins) + " ins."}</span></div></button>`).join("")}</div>`;
  h += `<h2>People</h2><div class="card">
    <div class="kv"><span>Relationship</span><b>${{ single: "Single", dating: "Dating", married: "Married", divorced: "Divorced" }[L.rel]}</b></div>
    ${L.partner ? `<div class="kv"><span>${esc(L.partner.name)}</span><b>${esc(L.partner.job || "")}</b></div><div class="small">Their happiness with you</div>${bar(L.partner.happy, L.partner.happy < 35)}` : ""}
    ${L.kids.length ? `<div class="hr"></div>${L.kids.map(k => `<div class="kv"><span>${esc(k.name)}</span><b>${Math.floor(k.ageM / 12)} yrs</b></div>`).join("")}` : ""}
    ${L.pets.length ? `<div class="kv"><span>Pets</span><b>${L.pets.map(x => esc(x.name)).join(", ")}</b></div>` : ""}
    <div class="hr"></div><div class="kv"><span>Mentor</span><b>${g.flags.mentor === 1 ? esc(g.npc.mentor) : "None"}</b></div><div class="kv"><span>Rival</span><b>${g.flags.rival ? esc(g.npc.rival) : "None yet"}</b></div></div>`;
  if (g.side.length) h += `<h2>Side projects & obligations</h2><div class="card rows">${g.side.map((s, i) => `<div class="r"><span>${esc(s.name)}${["biz", "income"].includes(s.kind) ? ` <button class="btn sm ghost" style="padding:2px 8px;font-size:11px" data-act="stopside" data-i="${i}">${s.kind === "biz" ? "Sell" : "Stop"}</button>` : ""}</span><span class="num small">${s.kind === "biz" ? `+${fmt(s.income || 0)}/mo · worth ${fmt(s.value)}` : s.kind === "angel" ? `worth ${fmt(s.value)}` : s.kind === "expense" ? `-${fmt(s.cost)}/mo` : s.kind === "f529" ? `${fmt(s.value)} saved` : `+${fmt(s.income)}/mo`}</span></div>`).join("")}</div>`;
  const MEM = { lent: m => `Lent ${m.who} ${fmt(m.amt)}`, refusedLoan: m => `Said no when ${m.who} asked for money`, gifted: m => `Gave ${m.who} a gift instead of a loan`, rivalFeud: m => `Called out ${m.who} in a meeting`, stoodUp: () => "Stood up for a junior colleague", lookedAway: () => "Looked away when it mattered", ownedMistake: () => "Owned a big mistake", protege: m => `Mentored ${m.who}`, keptFriend: m => `Made time for ${m.who}`, ghosted: m => `Kept canceling on ${m.who}`, helpedSibling: m => `Quietly helped ${m.who}`, ex: m => `Broke up with ${m.who}`, friendStartup: m => m.joined ? `Joined ${m.who}'s startup` : `Turned down ${m.who}'s startup`, passedOpp: m => `Passed on ${m.what}`, secondChance: m => `Gave ${m.who} a second chance`, busted: m => `Referred ${m.who} to enforcement`, exposed: m => `Exposed ${m.who}`, burnedCEO: m => `Downgraded ${m.who}`, defendedMentor: m => `Publicly defended ${m.who}`, abandonedMentor: m => `Distanced yourself from ${m.who}`, reportedBoss: m => `Reported ${m.who} to HR`, met: m => `Coffee with ${m.who}`, favorOwed: m => `${m.who} owes you one` };
  const mems = (g.marks || []).slice().reverse().slice(0, 30);
  if (mems.length) h += `<h2>Memories</h2><div class="card">${mems.map(m => `<div class="logline"><span class="d">${G.START_YEAR + Math.floor(m.m / 12)}</span>${esc((MEM[m.type] || (() => m.type))(m))}${m.done ? ' <span class="tag">came back</span>' : ""}</div>`).join("")}<div class="tiny mute" style="margin-top:6px">People remember. Some of these will come back.</div></div>`;
  h += `<h2>Side paths</h2>${G.SIDE_PATHS.map(sp => `<div class="card"><div class="opt"><div class="l"><b>${sp.name}</b><div class="tiny mute">${sp.desc}${sp.need(g) ? ` Needs ~${fmt(sp.need(g))}.` : ""}</div></div><button class="btn sm" data-act="side" data-id="${sp.id}" ${G.liquid(g) < sp.need(g) ? "disabled" : ""}>Start</button></div></div>`).join("")}`;
  if (g.m.rentals.length) h += `<div class="card"><div class="kv"><span>Rental properties</span><b>${g.m.rentals.length} · equity ${fmt(G.rentalValue(g))}</b></div><div class="kv"><span>Last month's cash flow</span><b>${fmt(g.m.rentals.reduce((a, r) => a + (r.lastNet || 0), 0))}</b></div><button class="btn sm ghost" style="margin-top:8px" data-act="sellrentals">Sell all rentals</button></div>`;
  h += `<h2>Giving</h2><div class="card"><div class="kv"><span>Monthly charity</span><b>${fmt(L.charity)}</b></div><div class="flex" style="margin-top:8px"><button class="btn sm ghost" data-act="charity" data-d="-1">Less</button><button class="btn sm ghost" data-act="charity" data-d="1">More</button></div></div>`;
  h += `<h2>Game</h2><div class="card flex wrap"><button class="btn sm ghost" data-act="export">Copy save code</button><button class="btn sm ghost" data-act="import">Load save code</button><button class="btn sm ghost" data-act="newgame">New life</button></div>`;
  return h;
}

// ------------------------------------------------------------------ WORLD
function worldTab() {
  const E = g.E;
  let h = `<div class="card"><div class="chip">Economy</div><h3>${REGIMES[E.regime].name}</h3>
    <div class="grid2" style="margin-top:8px">
      <div><div class="tiny mute">Fed funds rate</div><b class="num">${E.fedRate.toFixed(2)}%</b></div>
      <div><div class="tiny mute">Inflation</div><b class="num ${E.inflation > 4 ? "neg" : ""}">${E.inflation.toFixed(1)}%</b></div>
      <div><div class="tiny mute">Unemployment</div><b class="num ${E.unemp > 6 ? "neg" : ""}">${E.unemp.toFixed(1)}%</b></div>
      <div><div class="tiny mute">GDP growth</div><b class="num">${E.gdp.toFixed(1)}%</b></div>
      <div><div class="tiny mute">10-yr Treasury</div><b class="num">${E.y10.toFixed(2)}%</b></div>
      <div><div class="tiny mute">30-yr mortgage</div><b class="num">${E.mortgage.toFixed(2)}%</b></div>
      <div><div class="tiny mute">Savings accounts</div><b class="num">${hysaRate(E).toFixed(2)}%</b></div>
      <div><div class="tiny mute">Prices vs. ${G.START_YEAR}</div><b class="num">+${Math.round((E.cpi / 1.025 - 1) * 100)}%</b></div></div></div>`;
  h += `<h2>Stock market</h2><div class="card">${spark(E.eqHist.slice(-240), "chart")}<div class="flex"><span class="small">Index ${E.eq.toFixed(0)}</span><span class="small right ${E.eqLast >= 0 ? "pos" : "neg"}">${pct(E.eqLast)} this month</span></div><div class="tiny mute">${E.drawdown < -0.1 ? `Down ${Math.round(-E.drawdown * 100)}% from its peak.` : "Near its highs."}</div></div>`;
  h += `<h2>Sectors this month</h2><div class="card rows">${SECTORS.map(s => ({ s, r: E.sectors[s.id].last })).sort((a, b) => b.r - a.r).map(({ s, r }) => `<div class="r"><span>${s.name}</span><span class="num ${r >= 0 ? "pos" : "neg"}">${pct(r)}</span></div>`).join("")}</div>`;
  h += `<h2>Other assets</h2><div class="card rows"><div class="r"><span>Bond fund</span><span class="num ${E.bondLast >= 0 ? "pos" : "neg"}">${pct(E.bondLast)}</span></div><div class="r"><span>Crypto</span><span class="num ${E.cryptoLast >= 0 ? "pos" : "neg"}">${pct(E.cryptoLast)}</span></div><div class="r"><span>Home prices in ${esc(g.city)} (index)</span><span class="num">${(E.homes[g.city] * 100).toFixed(0)}</span></div></div>`;
  if (g.yearly.length) h += `<h2>Your years</h2><div class="card rows">${g.yearly.slice().reverse().slice(0, 30).map(y => `<div class="r"><div><b class="small">${y.y}</b> <span class="tiny mute">age ${y.age} · ${esc(y.title)}</span><div class="tiny mute">${REGIMES[y.regime].name}</div></div><div class="num small right">${fmt(y.nw)}<div class="tiny mute">earned ${fmt(y.wages)}, tax ${fmt(y.tax)}</div></div></div>`).join("")}</div>`;
  return h;
}

// ------------------------------------------------------------------ LOG
function logTab() {
  return `<h2>Life log</h2><div class="card">${g.log.slice(0, 200).map(l => `<div class="logline"><span class="d">${MONTHS[l.m % 12]} ${G.START_YEAR + Math.floor(l.m / 12)}</span>${esc(l.text)}</div>`).join("")}</div>`;
}

// ------------------------------------------------------------------ ENDING
function renderEnding() {
  const e = g.ended;
  const best = g.history.reduce((a, x) => a, null);
  const peak = Math.max(...g.hist.map(x => x.nw));
  const totalTax = g.yearly.reduce((a, y) => a + y.tax, 0), totalEarned = g.yearly.reduce((a, y) => a + y.wages, 0);
  const verdict = e.nw > 50e6 ? "A fortune." : e.nw > 10e6 ? "Truly wealthy." : e.nw > 3e6 ? "Comfortably rich." : e.nw > 1e6 ? "A millionaire." : e.nw > 250000 ? "Secure." : e.nw > 0 ? "Getting by." : "In the red.";
  return `<div class="pad ending" style="padding-top:calc(30px + var(--safe-t))">
    ${skyline(16)}
    <div class="chip">${e.kind === "death" ? "In memoriam" : "Retired"}</div>
    <h1 class="logo" style="font-size:32px">${esc(g.p.name)}</h1>
    <div class="mute">${G.START_YEAR + Math.floor(e.month / 12) - (e.age - 22)}–${G.START_YEAR + Math.floor(e.month / 12)} · finished as ${esc(e.title)}</div>
    <div class="nwlabel" style="margin-top:22px">Final net worth</div><div class="nw">${fmt(e.nw)}</div><div class="mute">${verdict}</div>
    <div class="card" style="text-align:left;margin-top:20px">
      <div class="kv"><span>Peak net worth</span><b>${fmt(peak)}</b></div>
      <div class="kv"><span>Lifetime earnings</span><b>${fmt(totalEarned)}</b></div>
      <div class="kv"><span>Lifetime taxes</span><b>${fmt(totalTax)}</b></div>
      <div class="kv"><span>Jobs held</span><b>${g.history.length}</b></div>
      <div class="kv"><span>Credentials</span><b>${Object.keys(g.p.creds).map(k => CREDENTIALS[k].name).join(", ") || "None"}</b></div>
      <div class="kv"><span>Family</span><b>${g.life.rel === "married" ? "Married" : g.life.rel === "divorced" ? "Divorced" : "Single"}${g.life.kids.length ? `, ${g.life.kids.length} kid${g.life.kids.length > 1 ? "s" : ""}` : ""}</b></div>
      <div class="kv"><span>Reputation</span><b>${Math.round(g.p.rep)}</b></div>
    </div>
    ${g.hist.length > 6 ? `<div class="card" style="text-align:left">${spark(g.hist.map(x => x.nw), "chart")}<div class="tiny mute center">Net worth over your life</div></div>` : ""}
    <div class="card" style="text-align:left"><b class="small">Career path</b>${g.history.length ? "" : '<div class="tiny mute">No jobs held.</div>'}${g.history.slice().reverse().map(x => `<div class="logline"><span class="d">${G.START_YEAR + Math.floor(x.start / 12)}</span>${esc(x.title)}, ${esc(CAREER_BY_ID[x.careerId].name)}</div>`).join("")}</div>
    <button class="btn block big" data-act="newgame">Live another life</button>
  </div>`;
}

// ------------------------------------------------------------------ actions
function tradeModal(id, side) {
  const isStock = !!g.E.stocks[id];
  const nm = isStock ? `${g.E.stocks[id].name} (${id})` : { IDX: "Index fund", BND: "Bond fund", GLD: "Gold", CRY: "Crypto" }[id];
  const have = g.m.hold[id] ? g.m.hold[id].u * G.price(g, id) : 0;
  const maxAmt = side === "buy" ? Math.max(0, g.m.cash) : have;
  const opts = [0.1, 0.25, 0.5, 1].map(f => Math.floor(maxAmt * f));
  return `<div class="chip">${side === "buy" ? "Buy" : "Sell"}</div><h3>${esc(nm)}</h3><div class="small mute">${side === "buy" ? `Cash available: ${fmt(g.m.cash)}${g.m.hysa ? ` (plus ${fmt(g.m.hysa)} in savings, move it first)` : ""}` : `You own ${fmt(have)}. Selling at a gain is taxable.`}</div>
    <div class="grid2" style="margin-top:12px">${opts.map((a, i) => `<button class="btn ${i === 3 ? "" : "ghost"}" data-act="dotrade" data-id="${id}" data-amt="${side === "buy" ? a : -a}" ${a <= 0 ? "disabled" : ""}>${["10%", "25%", "50%", "All"][i]} · ${fmt(a)}</button>`).join("")}</div>
    <button class="btn ghost block" style="margin-top:12px" data-act="closemodal">Cancel</button>`;
}

const ACT = {
  continue() { g = loadSave(); tab = "home"; render(); },
  setup1() { setup.step = 1; render(); },
  back0() { setup.step = 0; render(); },
  school(d) { setup.school = +d.i; syncSetup(); render(); },
  begin() {
    syncSetup();
    g = G.newGame({ name: setup.name.trim() || "Alex Morgan", school: setup.school, degree: setup.degree, city: setup.city });
    tab = g.offers.length ? "career" : "home";
    save(); render();
    toast(g.offers.length ? `${g.offers.length} job offer${g.offers.length > 1 ? "s" : ""} from campus recruiting` : "No offers yet. Time to apply.");
  },
  tab(d) { tab = d.t; modal = null; render(); window.scrollTo(0, 0); },
  choose(d) { const v = viewEvent(g, g.inbox[0]); const a = snap(); const r = choose(g, +d.i); const ch = diffChips(a, snap()); result = r || ch.length ? { text: r || "Done.", title: v.title, cat: v.cat, chips: ch } : null; save(); render(); },
  trait(d) { const t = G.TRAITS[d.t]; modal = `<div class="traitbig">${t.icon}</div><div class="chip">Trait</div><h3>${esc(t.name)}</h3><p>${esc(t.desc)}</p><div class="tiny mute">Earned ${MONTHS[g.traits[d.t] % 12]} ${G.START_YEAR + Math.floor(g.traits[d.t] / 12)}.</div><button class="btn block" style="margin-top:14px" data-act="closemodal">OK</button>`; render(); },
  closerecap() { recap = null; render(); },
  dismiss() { result = null; render(); },
  next() {
    if (!G.canAdvance(g) || walking) return;
    walking = true; render();
    setTimeout(() => { walking = false; ACT.doNext(); }, 650);
  },
  doNext() {
    const a = snap();
    const ytdReset = (g.month + 1) % 12 === 0;
    G.advance(g);
    const b = snap();
    const s_ = g.lastSpend || {};
    const gross = (g.job ? g.job.lastGross || 0 : 0) + (g.life.rel === "married" && g.life.partner ? g.life.partner.income / 12 : 0) + g.side.filter(x => x.kind === "income" || x.kind === "biz").reduce((t, x) => t + Math.max(0, x.income || 0), 0);
    const tax = ytdReset ? b.w : b.w - a.w, k401 = ytdReset ? b.pt : b.pt - a.pt;
    const extraExp = g.side.filter(x => x.kind === "expense" || x.kind === "f529").reduce((t, x) => t + (x.cost || x.contrib || 0), 0);
    const flow = { gross, tax: Math.max(0, tax), k401: Math.max(0, k401), housing: s_.housing || 0, life: s_.lifestyle || 0, car: s_.car || 0, debt: s_.debt || 0, other: (s_.healthIns || 0) + (s_.kids || 0) + (s_.pets || 0) + (s_.parents || 0) + (s_.charity || 0) + (s_.advisor || 0) + extraExp };
    flow.saved = gross - flow.tax - flow.k401 - flow.housing - flow.life - flow.car - flow.debt - flow.other;
    recap = { title: `${MONTHS[(g.month + 11) % 12]} recap`, chips: diffChips(a, b), flow };
    g.lastFlow = flow;
    (g.traitPop || []).forEach(tp => { const t = G.TRAITS[tp.t]; modalQ.push(`<div class="traitbig ${tp.gained ? "pop" : ""}">${t.icon}</div><div class="chip">${tp.gained ? "New trait" : "Trait lost"}</div><h3>${esc(t.name)}</h3><p>${esc(tp.gained ? t.desc : "This habit has faded.")}</p><button class="btn block" style="margin-top:14px" data-act="closemodal">${tp.gained ? "That's me now" : "OK"}</button>`); });
    g.traitPop = [];
    if (g.themeUp) { g.themeUp = false; toast(["", "You've moved up. The view changes.", "Serious money now. Welcome to the terminal.", "The penthouse."][g.theme]); }
    if (g.month % 12 === 0 && g.yearly.length) { const y = g.yearly[g.yearly.length - 1]; const pv = g.yearly[g.yearly.length - 2]; modal = `<div class="chip">Year in review</div><h3>${y.y} · age ${y.age}</h3><div class="nwlabel" style="margin-top:12px">Net worth</div><div class="bignum">${fmt(y.nw)}</div>${spark(g.hist.slice(-13).map(x => x.nw))}<div class="card rows" style="margin-top:10px"><div class="r"><span>You earned</span><span class="num">${fmt(y.wages)}</span></div><div class="r"><span>Taxes</span><span class="num">${fmt(y.tax)} (${y.wages ? Math.round(y.tax / y.wages * 100) : 0}%)</span></div><div class="r"><span>Net worth</span><span class="num">${fmt(y.nw)}${pv ? ` <span class="${y.nw >= pv.nw ? "pos" : "neg"}">(${y.nw >= pv.nw ? "+" : ""}${fmt(y.nw - pv.nw)})</span>` : ""}</span></div><div class="r"><span>Economy</span><span>${REGIMES[y.regime].name}</span></div><div class="r"><span>Prices vs. a year ago</span><span class="num">+${g.E.inflation.toFixed(1)}%</span></div></div><button class="btn block" data-act="closemodal">Keep going</button>`; modalQ.push(modal); modal = null; }
    showNext(); save(); render(); window.scrollTo(0, 0);
  },
  effort(d) { g.life.effort = d.k; save(); render(); },
  accept(d) { const o = g.offers.find(x => x.id === d.id); G.acceptOffer(g, d.id); tab = "home"; budgetCheck(); save(); render(); if (o) toast(`Welcome to ${o.firm}`); },
  quickfix(d) { if (d.k === "housing") g.life.housing = d.v; if (d.k === "lifestyle") g.life.lifestyle = d.v; if (d.k === "car") ACT.car({ k: d.v }); budgetCheck(true); save(); render(); },
  negotiate(d) { const r = G.negotiate(g, d.id); if (r) toast(r.length > 70 ? r.slice(0, 68) + "…" : r); save(); render(); },
  decline(d) { g.offers = g.offers.filter(o => o.id !== d.id); save(); render(); },
  apply(d) { const r = G.apply(g, d.id); toast(r); modal = null; save(); render(); },
  jf(d) { jobFilter = d.k; render(); },
  budget() { budgetCheck(true); render(); },
  side(d) { const r = G.startSide(g, d.id); toast(r); save(); render(); },
  stopside(d) { if (!confirm("Are you sure?")) return; G.stopSide(g, +d.i); save(); render(); },
  sellrentals() { if (!confirm("Sell all rentals? Agents and closing costs take about 6%.")) return; G.sellRentals(g); save(); render(); },
  morejobs() { showAllJobs = !showAllJobs; render(); },
  careerinfo(d) { modal = careerInfo(d.id); render(); },
  closemodal(d, el, ev) { if (ev && ev.target.closest("[data-stop]") && !ev.target.closest('[data-act="closemodal"]:not(.modal)')) return; modal = null; showNext(); render(); },
  study(d) { const c = CREDENTIALS[d.id]; if (c.grad && g.job && !confirm(`Starting the ${c.name} means quitting your job. Continue?`)) return; const r = G.startStudy(g, d.id); toast(r); save(); render(); },
  quit() { if (confirm("Quit your job? You won't get unemployment benefits if you quit.")) { G.quitJob(g); save(); render(); } },
  retire() { if (confirm("Retire and end this life's story?")) { const r = G.retire(g); if (r !== "Retired.") toast(r); save(); render(); } },
  move(d) { if (d.k === "tohysa") { const a = Math.max(0, g.m.cash - 1500); g.m.cash -= a; g.m.hysa += a; toast(`Moved ${fmt(a)} to savings. Kept ${fmt(1500)} in checking.`); } else { g.m.cash += g.m.hysa; toast(`Moved ${fmt(g.m.hysa)} to cash`); g.m.hysa = 0; } save(); render(); },
  tradem(d) { modal = tradeModal(d.id, d.side); render(); },
  dotrade(d) { const r = G.trade(g, d.id, +d.amt); modal = null; toast(r); save(); render(); },
  ira() { const lim = 7500 * g.E.cpi / 1.025 - g.m.iraYtd; const a = Math.min(lim, g.m.cash - 500); if (a <= 0) return toast(lim <= 0 ? "You've hit this year's limit." : "Not enough cash."); g.m.cash -= a; g.m.ira += a; g.m.iraYtd += a; toast(`${fmt(a)} into your Roth IRA`); save(); render(); },
  paydebt(d) {
    const D = g.m.debt; let bal = 0, set;
    if (d.k === "student") { bal = D.student.bal; set = () => (D.student = null); }
    else if (d.k === "cc") { bal = D.cc; set = () => (D.cc = 0); }
    else if (d.k === "car") { bal = D.car.bal; set = () => (D.car = null); }
    else if (d.k === "mortgage") { bal = D.mortgage.bal; set = () => { D.mortgage = null; if (g.m.home) g.m.home.pmi = 0; }; }
    else { const i = +d.k.slice(1); bal = D.other[i].bal; set = () => D.other.splice(i, 1); }
    const avail = g.m.cash + g.m.hysa;
    if (avail >= bal) { G.takeCash(g, bal); set(); toast("Paid off."); }
    else { const pay = Math.max(0, avail - 500); G.takeCash(g, pay); if (d.k === "student") D.student.bal -= pay; else if (d.k === "cc") D.cc -= pay; else if (d.k === "car") D.car.bal -= pay; else if (d.k === "mortgage") D.mortgage.bal -= pay; else D.other[+d.k.slice(1)].bal -= pay; toast(`Paid ${fmt(pay)} toward it.`); }
    save(); render();
  },
  buyhome(d) { const r = G.buyHome(g, +d.p, +d.d); toast(r.length > 80 ? r.slice(0, 78) + "…" : r); if (r !== "Bought.") { modal = `<div class="chip">Mortgage</div><p>${esc(r)}</p><button class="btn block" data-act="closemodal">OK</button>`; } save(); render(); },
  sellhome() { if (!confirm("Sell your home? Agents and closing costs take about 6%.")) return; const r = G.sellHome(g); modal = `<div class="chip">Sold</div><p>${esc(r)}</p><button class="btn block" data-act="closemodal">OK</button>`; save(); render(); },
  refi() { const r = G.refinance(g); modal = `<div class="chip">Refinance</div><p>${esc(r)}</p><button class="btn block" data-act="closemodal">OK</button>`; save(); render(); },
  housing(d) { g.life.housing = d.k; save(); render(); },
  lifestyle(d) {
    if (g.life.lifestyle === d.k) return;
    const order = Object.keys(G.LIFESTYLE), up = order.indexOf(d.k) > order.indexOf(g.life.lifestyle);
    if (up) { g.life.hedonic = 0; g.p.happy = clamp(g.p.happy + 4, 0, 100); toast("Upgrade! It feels great. For now."); }
    else { const pain = (g.traits && g.traits.spender ? 8 : g.traits && g.traits.saver ? 1 : 4) * (order.indexOf(g.life.lifestyle) - order.indexOf(d.k)); g.p.happy = clamp(g.p.happy - pain, 0, 100); toast(g.traits && g.traits.saver ? "Cutting back barely stings. You're used to it." : `Cutting back hurts: −${pain} happiness`); }
    g.life.lifestyle = d.k; save(); render();
  },
  car(d) {
    const L = g.life; if (L.car === d.k) return;
    const C = G.CARS[d.k];
    if (g.m.debt.car) { const resale = g.m.debt.car.bal * 0.8; g.m.cash += resale - g.m.debt.car.bal; g.m.debt.car = null; }
    if (d.k !== "none") { const price = C.pay * 48 * 0.85 * g.E.cpi / 1.025; g.m.debt.car = { bal: price, pay: C.pay * g.E.cpi / 1.025, months: 60 }; }
    L.car = d.k; save(); render();
  },
  charity(d) { g.life.charity = Math.max(0, g.life.charity + (+d.d) * 100 * Math.max(1, Math.round(G.annualIncome(g) / 100000))); save(); render(); },
  k401(d, el) { g.m.k401pct = (+el.value) / 100; save(); render(); },
  export() { const code = btoa(unescape(encodeURIComponent(JSON.stringify(g)))); navigator.clipboard?.writeText(code).then(() => toast("Save code copied"), () => prompt("Copy your save code:", code)); },
  import() { const code = prompt("Paste a save code:"); if (!code) return; try { g = JSON.parse(decodeURIComponent(escape(atob(code.trim())))); save(); render(); toast("Loaded"); } catch { toast("That code didn't work"); } },
  newgame() { if (g && !g.ended && !confirm("Start a new life? This one will be overwritten.")) return; g = null; localStorage.removeItem(SAVE_KEY); setup.step = 1; render(); },
};
// Shows what you'd have left each month and lets you fix it before it becomes credit card debt.
function estSpend() {
  const ci = CITIES[g.city], cpi = g.E.cpi / 1.025, L = g.life;
  const housing = L.housing === "own" ? (g.lastSpend?.housing || 0) : ci.rent * G.HOUSING[L.housing].mult * (L.rentLvl || 1) * cpi * (L.rel === "married" ? 1.15 : 1);
  const life = G.LIFESTYLE[L.lifestyle].base * ci.cost * cpi * (L.rel === "married" ? 1.6 : 1);
  const car = G.CARS[L.car].ins * cpi + (L.car === "none" ? G.CARS.none.pay * cpi : 0) + (g.m.debt.car ? g.m.debt.car.pay : 0);
  const debt = (g.m.debt.student?.pay || 0) + (g.m.debt.mortgage?.pay || 0) + g.m.debt.other.reduce((a, o) => a + (o.defer && g.month < o.defer ? 0 : o.pay), 0);
  const ins = (g.job ? 190 : 720) * cpi;
  return { housing, life, car, debt, ins, total: housing + life + car + debt + ins };
}
function budgetCheck(force) {
  if (!g.job) return;
  const net = monthlyNet(g).net, sp = estSpend(), left = net - sp.total;
  if (left >= 0 && !force) return;
  const opt = (k, v, label, cost) => `<button class="${(k === "housing" ? g.life.housing : k === "lifestyle" ? g.life.lifestyle : g.life.car) === v ? "on" : ""}" data-act="quickfix" data-k="${k}" data-v="${v}"><div class="opt"><span>${label}</span><span class="num small">${cost}</span></div></button>`;
  const ci = CITIES[g.city], cpi = g.E.cpi / 1.025;
  modal = `<div class="chip">Budget check</div><h3>${left >= 0 ? "You're in the green" : "You'll run out of money"}</h3>
    <div class="card rows" style="margin-top:10px"><div class="r"><span>Take-home pay</span><span class="num">${fmt(net)}</span></div><div class="r"><span>Housing</span><span class="num">-${fmt(sp.housing)}</span></div><div class="r"><span>Food, fun, everything</span><span class="num">-${fmt(sp.life)}</span></div><div class="r"><span>Car / transport</span><span class="num">-${fmt(sp.car)}</span></div><div class="r"><span>Loans</span><span class="num">-${fmt(sp.debt)}</span></div><div class="r"><span>Health insurance</span><span class="num">-${fmt(sp.ins)}</span></div><div class="r"><b>Each month</b><b class="num ${left >= 0 ? "pos" : "neg"}">${left >= 0 ? "+" : ""}${fmt(left)}</b></div></div>
    <div class="tiny mute">${left < 0 ? "Whatever you can't cover goes on a credit card at 24% interest. Most people starting out live with roommates, or with their parents, to save." : "Whatever's left over is yours to save and invest."}</div>
    <label class="lab">Housing</label><div class="pick">${g.life.housing === "own" ? "" : ["parents", "roommates", "studio", "nice"].map(k => opt("housing", k, G.HOUSING[k].name, k === "parents" ? "$0" : fmt(ci.rent * G.HOUSING[k].mult * cpi))).join("")}</div>
    <label class="lab">Lifestyle</label><div class="pick">${["frugal", "normal", "comfy"].map(k => opt("lifestyle", k, G.LIFESTYLE[k].name, fmt(G.LIFESTYLE[k].base * ci.cost * cpi))).join("")}</div>
    <label class="lab">Getting around</label><div class="pick">${["none", "used", "new"].map(k => opt("car", k, G.CARS[k].name, fmt((G.CARS[k].pay + G.CARS[k].ins) * cpi))).join("")}</div>
    <button class="btn block" style="margin-top:14px" data-act="closemodal">Done</button>`;
}
function syncSetup() {
  const nm = document.getElementById("nm"), deg = document.getElementById("deg"), city = document.getElementById("city");
  if (nm) setup.name = nm.value; if (deg) setup.degree = deg.value; if (city) setup.city = city.value;
}

app.addEventListener("click", ev => {
  const el = ev.target.closest("[data-act]");
  if (!el) return;
  if (el.classList.contains("modal") && ev.target !== el) return; // clicks inside the sheet
  const a = el.dataset.act;
  if (el.tagName === "INPUT") return;
  ACT[a] && ACT[a](el.dataset, el, ev);
});
app.addEventListener("change", ev => {
  const el = ev.target.closest("[data-act]");
  if (el && el.tagName === "INPUT") ACT[el.dataset.act] && ACT[el.dataset.act](el.dataset, el, ev);
  if (ev.target.id === "deg" || ev.target.id === "city") syncSetup();
});
app.addEventListener("input", ev => { if (ev.target.id === "nm") setup.name = ev.target.value; });

if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
render();
