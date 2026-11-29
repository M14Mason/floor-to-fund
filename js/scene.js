// The world view: your street. Your home, ride, workplace, people and weather are drawn
// from the game state, so every upgrade, downgrade and promotion is visible.

const W = 400, H = 230, GROUND = 186;
const r = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

function sky(g) {
  const reg = g.E.regime, m = g.month % 12, night = g.theme >= 2;
  const storm = reg === "crisis", rain = reg === "recession" || reg === "stagflation", sunny = ["boom", "bubble", "recovery"].includes(reg);
  let top, bot;
  if (night) { top = storm ? "#0b0b10" : "#0c1024"; bot = storm ? "#1a1a22" : "#2a2440"; }
  else if (storm) { top = "#5d6470"; bot = "#9aa1aa"; }
  else if (rain) { top = "#8e9aa8"; bot = "#c9d1d8"; }
  else { top = sunny ? "#6db7ff" : "#8cc4f0"; bot = [11, 0, 1].includes(m) ? "#e8f1f8" : "#f4e7cf"; }
  let s = `<defs><linearGradient id="sky" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bot}"/></linearGradient></defs><rect width="${W}" height="${GROUND}" fill="url(#sky)"/>`;
  if (night) { for (let i = 0; i < 40; i++) s += `<circle cx="${r(i) * W}" cy="${r(i + 50) * 90}" r="${0.4 + r(i + 9) * 0.9}" fill="#fff" opacity="${0.3 + r(i + 3) * 0.6}"/>`; s += `<circle cx="340" cy="34" r="13" fill="#f6eed8" opacity=".9"/><circle cx="346" cy="30" r="12" fill="${top}"/>`; }
  else if (!rain && !storm) s += `<circle cx="345" cy="36" r="${sunny ? 18 : 14}" fill="#ffd66b" opacity=".95"/><circle cx="345" cy="36" r="${sunny ? 30 : 22}" fill="#ffd66b" opacity=".18"/>`;
  // clouds
  const nc = storm ? 6 : rain ? 5 : sunny ? 1 : 3;
  for (let i = 0; i < nc; i++) { const cx = 30 + ((i * 97 + g.month * 7) % 360), cy = 22 + (i % 3) * 14; const col = storm ? "#3c4048" : rain ? "#a7afb8" : "#ffffff"; s += `<g class="cloud" opacity="${night ? 0.25 : 0.9}"><ellipse cx="${cx}" cy="${cy}" rx="26" ry="9" fill="${col}"/><ellipse cx="${cx + 14}" cy="${cy - 6}" rx="16" ry="9" fill="${col}"/><ellipse cx="${cx - 12}" cy="${cy - 4}" rx="12" ry="7" fill="${col}"/></g>`; }
  if (rain || storm) { let d = ""; for (let i = 0; i < 70; i++) { const x = r(i * 3) * W, y = r(i * 7) * GROUND; d += `M${x.toFixed(0)} ${y.toFixed(0)}l-3 9`; } s += `<path class="rain" d="${d}" stroke="${night ? "#8aa" : "#5b6b7a"}" stroke-width="1" opacity=".55"/>`; }
  if (storm) s += `<path class="bolt" d="M120 10 l-10 26 h9 l-8 22 l20 -30 h-9 l8 -18z" fill="#ffe680"/>`;
  return s;
}

function skylineBack(g) {
  let s = "", x = 0, i = 0;
  const col = g.theme >= 2 ? "#1b1f33" : "#9fb1c4";
  while (x < W) { const w = 16 + r(i) * 22, h = 30 + r(i + 4) * 70; s += `<rect x="${x}" y="${GROUND - 40 - h}" width="${w}" height="${h + 40}" fill="${col}" opacity="${g.theme >= 2 ? 0.9 : 0.45}"/>`; if (g.theme >= 2) for (let yy = GROUND - 34 - h; yy < GROUND - 10; yy += 7) for (let xx = x + 3; xx < x + w - 3; xx += 5) if (r(xx * 3 + yy) > 0.7) s += `<rect x="${xx}" y="${yy}" width="2" height="3" fill="#ffd98a" opacity=".55"/>`; x += w + 2; i++; }
  return s;
}

function windows(x, y, w, h, cols, rows, lit, seed, colr = "#ffe29a", dark = "#3b4250") {
  let s = ""; const cw = w / cols, rh = h / rows;
  for (let c = 0; c < cols; c++) for (let rr = 0; rr < rows; rr++) { const on = r(seed + c * 13 + rr * 7) < lit; s += `<rect x="${(x + c * cw + cw * 0.22).toFixed(1)}" y="${(y + rr * rh + rh * 0.2).toFixed(1)}" width="${(cw * 0.56).toFixed(1)}" height="${(rh * 0.55).toFixed(1)}" fill="${on ? colr : dark}" opacity="${on ? 0.95 : 0.6}"/>`; }
  return s;
}

function home(g) {
  const L = g.life, x = 14, frugal = L.lifestyle === "frugal", lavish = L.lifestyle === "lavish" || L.lifestyle === "baller";
  const lit = frugal ? 0.25 : lavish ? 0.85 : 0.5;
  let s = "", label = "";
  if (L.housing === "own" && g.m.home) {
    const v = g.m.home.value, big = v > 2.5e6 ? 2 : v > 900000 ? 1 : 0;
    const w = [96, 120, 150][big], h = [50, 62, 74][big];
    s += `<rect x="${x}" y="${GROUND - h}" width="${w}" height="${h}" fill="${["#e9dcc4", "#d9c7a8", "#f3efe6"][big]}" stroke="#6b5a45" stroke-width="1"/>`;
    s += `<path d="M${x - 8} ${GROUND - h} L${x + w / 2} ${GROUND - h - 34 - big * 6} L${x + w + 8} ${GROUND - h} Z" fill="${["#8a4b3a", "#5c4a3a", "#2f3a46"][big]}"/>`;
    s += windows(x + 8, GROUND - h + 8, w - 16, h - 30, big + 3, 1, lit + 0.2, 3);
    s += `<rect x="${x + w / 2 - 8}" y="${GROUND - 24}" width="16" height="24" fill="#5b3b2a"/>`;
    s += `<path d="M${x - 6} ${GROUND} h${w + 12}" stroke="#4d7a3a" stroke-width="5"/>`;
    for (let i = 0; i < 6 + big * 4; i++) s += `<rect x="${x - 6 + i * ((w + 12) / (6 + big * 4))}" y="${GROUND - 9}" width="2" height="9" fill="#fff" opacity=".85"/>`;
    if (big === 2) s += `<rect x="${x + w + 10}" y="${GROUND - 6}" width="34" height="6" fill="#6fc3e8" opacity=".85"/>`;
    label = big === 2 ? "Your estate" : big ? "Your house" : "Your starter home";
  } else if (L.housing === "parents") {
    const w = 104, h = 52;
    s += `<rect x="${x}" y="${GROUND - h}" width="${w}" height="${h}" fill="#d8cdb6" stroke="#7a6a52"/><path d="M${x - 8} ${GROUND - h} L${x + w / 2} ${GROUND - h - 30} L${x + w + 8} ${GROUND - h} Z" fill="#7b5b45"/>`;
    s += windows(x + 8, GROUND - h + 8, w - 16, 20, 3, 1, 0.6, 5);
    s += `<rect x="${x + 44}" y="${GROUND - 24}" width="16" height="24" fill="#6b4a33"/><text x="${x + w / 2}" y="${GROUND - h - 6}" font-size="7" text-anchor="middle" fill="#fff" font-family="Inter,sans-serif">Mom & Dad's</text>`;
    label = "Your childhood bedroom";
  } else if (L.housing === "roommates") {
    const w = 84, h = 104;
    s += `<rect x="${x}" y="${GROUND - h}" width="${w}" height="${h}" fill="#9c5a44"/><rect x="${x}" y="${GROUND - h}" width="${w}" height="5" fill="#6d3a2b"/>`;
    s += windows(x + 4, GROUND - h + 10, w - 8, h - 30, 3, 4, lit, 7);
    for (let i = 0; i < 4; i++) s += `<path d="M${x + w} ${GROUND - h + 20 + i * 20} h10 v12 h-10" stroke="#2b2b2b" fill="none" stroke-width="1.2"/>`;
    s += `<path d="M${x + 8} ${GROUND - 44} q20 6 40 0" stroke="#ddd" fill="none"/><rect x="${x + 14}" y="${GROUND - 43}" width="6" height="8" fill="#e25"/><rect x="${x + 30}" y="${GROUND - 42}" width="7" height="7" fill="#39c"/>`;
    s += `<rect x="${x + w / 2 - 7}" y="${GROUND - 20}" width="14" height="20" fill="#3a2a22"/>`;
    label = "Walk-up with roommates";
  } else if (L.housing === "studio") {
    const w = 80, h = 122;
    s += `<rect x="${x}" y="${GROUND - h}" width="${w}" height="${h}" fill="#b07a5a"/><rect x="${x - 3}" y="${GROUND - h}" width="${w + 6}" height="6" fill="#7a4f39"/>`;
    s += windows(x + 4, GROUND - h + 12, w - 8, h - 34, 3, 5, lit, 9);
    s += `<rect x="${x + w / 2 - 8}" y="${GROUND - 22}" width="16" height="22" fill="#2f2f36"/><rect x="${x + w / 2 - 14}" y="${GROUND - 26}" width="28" height="4" fill="#1d6b4f"/>`;
    label = "Your studio";
  } else if (L.housing === "nice") {
    const w = 92, h = 140;
    s += `<rect x="${x}" y="${GROUND - h}" width="${w}" height="${h}" fill="#d6dbe0"/><rect x="${x}" y="${GROUND - h}" width="${w}" height="${h}" fill="url(#glass)" opacity=".3"/>`;
    s += windows(x + 4, GROUND - h + 8, w - 8, h - 30, 4, 7, lit, 11, "#ffe9b0", "#7e8ea0");
    for (let i = 0; i < 6; i++) s += `<rect x="${x - 4}" y="${GROUND - h + 24 + i * 16}" width="${w + 8}" height="2" fill="#8a96a3"/>`;
    s += `<rect x="${x + w / 2 - 10}" y="${GROUND - 24}" width="20" height="24" fill="#26323f"/>`;
    label = "Nice two-bedroom";
  } else {
    const w = 78, h = 176;
    s += `<rect x="${x}" y="${GROUND - h}" width="${w}" height="${h}" fill="#1e2a3a"/><rect x="${x}" y="${GROUND - h}" width="${w}" height="${h}" fill="url(#glass)"/>`;
    s += windows(x + 3, GROUND - h + 6, w - 6, h - 28, 5, 13, lit, 13, "#ffe2a0", "#2d3e55");
    s += `<rect x="${x + 6}" y="${GROUND - h - 8}" width="${w - 12}" height="8" fill="#c9a86a"/><rect x="${x + w / 2 - 1}" y="${GROUND - h - 22}" width="2" height="14" fill="#c9a86a"/>`;
    s += `<rect x="${x + w / 2 - 12}" y="${GROUND - 26}" width="24" height="26" fill="#c9a86a" opacity=".8"/>`;
    label = "Luxury tower";
  }
  if (lavish) s += `<path d="M${x} ${GROUND - 60} q${40} 14 ${100} 0" stroke="#ffd36b" fill="none" stroke-dasharray="2 4" stroke-width="2"/>`;
  return { s, label };
}

function vehicle(g) {
  const c = g.life.car, x = 150, y = GROUND - 2;
  const wheel = (cx) => `<circle cx="${cx}" cy="${y}" r="6" fill="#1a1a1a"/><circle cx="${cx}" cy="${y}" r="2.4" fill="#aaa"/>`;
  if (c === "none") return { s: `<rect x="${x + 8}" y="${GROUND - 60}" width="3" height="60" fill="#556"/><rect x="${x - 2}" y="${GROUND - 64}" width="24" height="14" rx="2" fill="#2c6fc2"/><text x="${x + 10}" y="${GROUND - 54}" font-size="7" text-anchor="middle" fill="#fff" font-family="Inter,sans-serif" font-weight="700">BUS</text>`, label: "Bus stop" };
  const spec = { used: ["#8d8f8a", 52, 18, "Used sedan"], new: ["#2f5d8a", 58, 24, "New SUV"], luxury: ["#111318", 62, 18, "German luxury car"], exotic: ["#d22a1e", 66, 14, "Exotic sports car"] }[c];
  const [col, w, h, label] = spec;
  let s = `<rect x="${x}" y="${y - h - 4}" width="${w}" height="${h}" rx="${c === "exotic" ? 7 : 5}" fill="${col}"/>`;
  s += `<path d="M${x + w * 0.22} ${y - h - 4} L${x + w * 0.32} ${y - h - 4 - (c === "exotic" ? 8 : 12)} L${x + w * 0.7} ${y - h - 4 - (c === "exotic" ? 8 : 12)} L${x + w * 0.82} ${y - h - 4} Z" fill="${col}"/><path d="M${x + w * 0.35} ${y - h - 6} L${x + w * 0.4} ${y - h - 2 - (c === "exotic" ? 8 : 12)} L${x + w * 0.66} ${y - h - 2 - (c === "exotic" ? 8 : 12)} L${x + w * 0.7} ${y - h - 6} Z" fill="#bfe0f5" opacity=".8"/>`;
  s += wheel(x + w * 0.22) + wheel(x + w * 0.8);
  if (c === "used" && g.m.debt.car == null) s += `<rect x="${x + 8}" y="${y - h + 2}" width="8" height="5" fill="#a5642e" opacity=".7"/>`;
  return { s, label };
}

const OFFICE = {
  bulge: ["#283a52", 5, 14, "#ffd98a"], boutique: ["#3a3530", 4, 9, "#ffe1a8"], pe: ["#1f2a24", 4, 12, "#e6d39c"], hf: ["#16181d", 5, 12, "#9fe0ff"], vc: ["#e8e2d6", 4, 6, "#ffd98a"], am: ["#2d3d4d", 5, 11, "#ffe3a3"],
  wealth: ["#4a3d2f", 4, 8, "#ffe9b5"], bank: ["#5a6b7a", 4, 7, "#fff0c2"], big4: ["#3b4a63", 5, 10, "#ffe4a1"], consult: ["#26364d", 5, 11, "#ffe4a1"], law: ["#3d3328", 4, 10, "#ffe6b0"],
  tech: ["#cfd8e3", 6, 6, "#7fd3ff"], corp: ["#6b7580", 5, 8, "#ffe9b5"], gov: ["#e8e4da", 6, 4, "#fff3c9"], media: ["#a33b2c", 4, 7, "#ffe7a6"], insurance: ["#4c5d6e", 5, 9, "#fff0c2"], re: ["#7c6a55", 3, 3, "#ffe7a6"],
  quant: ["#0f1418", 5, 11, "#8ff0c8"], prop: ["#121212", 4, 10, "#ffb000"], school: ["#b56b4f", 6, 3, "#ffe9b5"], smallbiz: ["#c98b4a", 3, 2, "#fff0c2"], startup: ["#8c8f94", 3, 2, "#ffffff"], politics: ["#efebe3", 5, 4, "#fff6d6"], rating: ["#2e3b4a", 5, 10, "#ffe4a1"], family: ["#2a2520", 4, 6, "#ffe1a8"], sports: ["#1f3d2a", 4, 6, "#ffe1a8"],
};

function workplace(g, career, rankFrac) {
  const x0 = 262;
  if (!career) {
    if (g.p.school_) return { s: `<rect x="${x0}" y="${GROUND - 80}" width="118" height="80" fill="#c9b8a0"/><path d="M${x0 - 6} ${GROUND - 80} L${x0 + 59} ${GROUND - 112} L${x0 + 124} ${GROUND - 80}Z" fill="#8a7a62"/>${[0, 1, 2, 3, 4].map(i => `<rect x="${x0 + 10 + i * 22}" y="${GROUND - 74}" width="7" height="74" fill="#e9e1d3"/>`).join("")}`, label: "Grad school" };
    return { s: `<rect x="${x0 + 20}" y="${GROUND - 56}" width="90" height="56" fill="#8d8b86"/><rect x="${x0 + 28}" y="${GROUND - 50}" width="74" height="14" fill="#fff"/><text x="${x0 + 65}" y="${GROUND - 40}" font-size="8" text-anchor="middle" font-family="Inter,sans-serif" font-weight="800" fill="#c33">NOW HIRING?</text>${windows(x0 + 28, GROUND - 32, 74, 14, 4, 1, 0.2, 21)}`, label: "Job hunting" };
  }
  const [col, cols, baseRows, lit] = OFFICE[career.firm] || OFFICE.corp;
  if (career.firm === "startup" || career.id === "founder") {
    return { s: `<rect x="${x0 + 18}" y="${GROUND - 58}" width="96" height="58" fill="#9a9ea4"/><path d="M${x0 + 12} ${GROUND - 58} h108 l-8 -12 h-92z" fill="#6f747b"/>${[0, 1, 2, 3, 4, 5, 6].map(i => `<rect x="${x0 + 22}" y="${GROUND - 50 + i * 7}" width="88" height="3" fill="#7e838a"/>`).join("")}<text x="${x0 + 66}" y="${GROUND - 62}" font-size="7" text-anchor="middle" fill="#fff" font-family="Inter,sans-serif" font-weight="700">GARAGE HQ</text>`, label: "Garage startup" };
  }
  if (career.firm === "politics") return { s: `<rect x="${x0 + 6}" y="${GROUND - 60}" width="120" height="60" fill="#efebe3"/>${[0, 1, 2, 3, 4, 5].map(i => `<rect x="${x0 + 14 + i * 19}" y="${GROUND - 56}" width="6" height="56" fill="#d8d2c4"/>`).join("")}<ellipse cx="${x0 + 66}" cy="${GROUND - 66}" rx="${24 + rankFrac * 14}" ry="${16 + rankFrac * 10}" fill="#f4f0e6"/><rect x="${x0 + 64}" y="${GROUND - 98 - rankFrac * 10}" width="4" height="18" fill="#d8d2c4"/>`, label: "Capitol" };
  const rows = Math.max(2, Math.round(baseRows * (0.5 + rankFrac * 0.8)));
  const h = 30 + rows * 11, w = 96;
  let s = `<rect x="${x0 + 16}" y="${GROUND - h}" width="${w}" height="${h}" fill="${col}"/>`;
  s += windows(x0 + 19, GROUND - h + 6, w - 6, h - 28, cols, rows, 0.45 + rankFrac * 0.4, 31 + rows, lit, "#3a4656");
  // your floor glows
  const myRow = Math.max(0, Math.round((1 - rankFrac) * (rows - 1)));
  const rh = (h - 28) / rows;
  s += `<rect x="${x0 + 17}" y="${(GROUND - h + 6 + myRow * rh).toFixed(1)}" width="${w - 2}" height="${rh.toFixed(1)}" fill="none" stroke="#ffd36b" stroke-width="1.6" class="myfloor"/>`;
  s += `<rect x="${x0 + 16 + w / 2 - 10}" y="${GROUND - 20}" width="20" height="20" fill="#1c232c"/>`;
  if (rankFrac > 0.8) s += `<rect x="${x0 + 16 + w / 2 - 1}" y="${GROUND - h - 16}" width="2" height="16" fill="#c9c9c9"/><circle cx="${x0 + 16 + w / 2}" cy="${GROUND - h - 17}" r="2" fill="#f33" class="blink"/>`;
  return { s, label: career.name };
}

function person(x, opts = {}) {
  const { shirt = "#2c5aa0", skin = "#e0b08a", h = 1, bag, kid } = opts;
  const s = kid ? 0.62 : h;
  const y = GROUND;
  return `<g transform="translate(${x} ${y}) scale(${s})"><g class="legs"><rect x="-3.5" y="-16" width="3" height="16" fill="#26303c"/><rect x="0.5" y="-16" width="3" height="16" fill="#26303c"/></g><rect x="-5" y="-32" width="10" height="17" rx="3" fill="${shirt}"/><circle cx="0" cy="-37" r="5" fill="${skin}"/>${bag ? `<rect x="5" y="-22" width="7" height="8" rx="1" fill="${bag}"/>` : ""}</g>`;
}

export function worldScene(g, career, rankFrac) {
  const hm = home(g), car = vehicle(g), work = workplace(g, career, rankFrac);
  const L = g.life;
  const suit = !career ? "#7a7f87" : rankFrac > 0.7 ? "#1d1f24" : rankFrac > 0.35 ? "#2d3e5c" : "#3e6fb0";
  let people = person(130, { shirt: suit, bag: L.lifestyle === "lavish" || L.lifestyle === "baller" ? "#d4a24c" : L.lifestyle === "frugal" ? "#b9a27c" : null });
  if (L.partner && L.rel !== "single") people += person(118, { shirt: "#b04a6a", skin: "#c99a76" });
  L.kids.slice(0, 3).forEach((k, i) => { people += person(105 - i * 10, { shirt: ["#e3a72f", "#3fa36b", "#8a5bd6"][i], kid: k.ageM < 216 }); });
  if (L.pets.length) people += `<g transform="translate(140 ${GROUND})"><rect x="0" y="-7" width="11" height="5" rx="2" fill="#b07a45"/><circle cx="12" cy="-8" r="3" fill="#b07a45"/><rect x="1" y="-3" width="2" height="3" fill="#b07a45"/><rect x="8" y="-3" width="2" height="3" fill="#b07a45"/></g>`;
  const ground = g.theme >= 2 ? "#14161c" : "#7d8794";
  const svg = `<svg class="world" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">
    <defs><linearGradient id="glass" x1="0" x2="1"><stop offset="0" stop-color="#9fd0ff" stop-opacity=".25"/><stop offset=".5" stop-color="#fff" stop-opacity=".05"/><stop offset="1" stop-color="#9fd0ff" stop-opacity=".2"/></linearGradient></defs>
    ${sky(g)}${skylineBack(g)}
    <rect y="${GROUND}" width="${W}" height="${H - GROUND}" fill="${ground}"/><rect y="${GROUND}" width="${W}" height="6" fill="${g.theme >= 2 ? "#2a2d36" : "#b8bfc8"}"/>
    ${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<rect x="${i * 54 + 6}" y="${GROUND + 24}" width="26" height="3" fill="#f4e7a1" opacity=".7"/>`).join("")}
    <g class="hit" data-act="tab" data-t="life">${hm.s}</g>
    <g class="hit" data-act="tab" data-t="money">${car.s}</g>
    <g class="hit" data-act="tab" data-t="career">${work.s}</g>
    <g class="walker">${people}</g>
  </svg>`;
  return { svg, labels: [hm.label, car.label, work.label] };
}
