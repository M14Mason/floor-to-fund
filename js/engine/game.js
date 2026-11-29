// Core game state and the monthly turn.
import { makeRng } from "../rng.js";
import { CAREERS, CAREER_BY_ID, CROSSOVERS, SCHOOLS, CREDENTIALS, DEGREES } from "../data/careers.js";
import { CITIES, FIRST, LAST, FIRMS, PRIV_A, PRIV_B } from "../data/world.js";
import { initEconomy, stepEconomy, hysaRate, REGIMES } from "./economy.js";
import { incomeTax, capGainsTax } from "./tax.js";
import { fmt, clamp, MONTHS, roundTo } from "./util.js";
import { rollEvents } from "./events.js";
import { headlines } from "./news.js";
import { updateTraits, traitMods, has as hasTrait, TRAITS } from "./traits.js";
export { TRAITS, hasTrait };

export const START_YEAR = 2027;
export const HOUSING = {
  roommates: { name: "Apartment with roommates", mult: 0.55, happy: -2, rep: -1 },
  studio:    { name: "Studio / 1-bedroom", mult: 1.0, happy: 0, rep: 0 },
  nice:      { name: "Nice 2-bedroom", mult: 1.6, happy: 2, rep: 1 },
  luxury:    { name: "Luxury high-rise", mult: 3.0, happy: 3, rep: 3 },
  parents:   { name: "Back with your parents", mult: 0.0, happy: -4, rep: -3 },
};
export const LIFESTYLE = {
  frugal:  { name: "Frugal", base: 900, happy: -1.5 },
  normal:  { name: "Normal", base: 1600, happy: 0 },
  comfy:   { name: "Comfortable", base: 3000, happy: 1.2 },
  lavish:  { name: "Lavish", base: 7000, happy: 2.2 },
  baller:  { name: "Absurd", base: 25000, happy: 3 },
};
export const CARS = {
  none:   { name: "No car (transit)", pay: 130, ins: 0, happy: -0.5 },
  used:   { name: "Used sedan", pay: 280, ins: 160, happy: 0 },
  new:    { name: "New SUV", pay: 720, ins: 220, happy: 0.6 },
  luxury: { name: "German luxury car", pay: 1450, ins: 320, happy: 1.1 },
  exotic: { name: "Exotic sports car", pay: 4800, ins: 900, happy: 1.6 },
};
export const EFFORT = {
  coast: { name: "Coast", hours: -12, perf: -1.6, stress: -2.5, happy: 0.8 },
  steady: { name: "Steady", hours: 0, perf: 0, stress: 0, happy: 0 },
  grind: { name: "Grind", hours: 15, perf: 1.6, stress: 3.0, happy: -1.0 },
};

const ASSETS = {
  IDX: { name: "Total Stock Market Index Fund", short: "Index fund" },
  BND: { name: "Bond Fund", short: "Bonds" },
  GLD: { name: "Gold", short: "Gold" },
  CRY: { name: "Crypto", short: "Crypto" },
};
export { ASSETS };

// ---------------------------------------------------------------- setup
export function newGame(opts) {
  const seed = opts.seed ?? Math.floor(Math.random() * 1e9);
  const rngState = { s: seed };
  const rng = makeRng(rngState);
  const school = SCHOOLS[opts.school];
  const city = CITIES[opts.city] ? opts.city : "New York";
  const g = {
    v: 1, seed, rngState, month: 0,
    p: {
      name: opts.name || "You", first: (opts.name || "You").split(" ")[0], ageM: 22 * 12 + 3, degree: opts.degree, school: opts.school,
      health: 82, stress: 25, happy: 62, rep: 5 + school.network * 0.3, network: school.network, ethics: 60, burnout: 0,
      skills: { analysis: 20, sales: 20, leadership: 10, technical: 20, composure: 25 },
      creds: {}, studying: null, school_: null, gpa: opts.gpa || 3.4, flagsNote: [],
    },
    city, job: null, exp: {}, history: [], offers: [], apps: [],
    m: {
      cash: 4500, hysa: 0, hold: {}, k401: 0, k401pct: 0.06, ira: 0, iraYtd: 0, rsu: [], equity: null, collectibles: 0,
      debt: { student: school.debt > 0 ? { bal: school.debt, rate: 0.065, pay: Math.round(school.debt * 0.01135) } : null, cc: 0, car: null, mortgage: null, other: [] },
      home: null, rentals: [], creditScore: 690, taxDue: 0, taxNote: "",
    },
    life: { housing: "roommates", lifestyle: "normal", car: "used", rel: "single", partner: null, kids: [], pets: [], parents: { health: 85, support: 0 }, effort: "steady", charity: 0, hedonic: 0 },
    ytd: { wages: 0, pretax: 0, withheld: 0, gains: 0, partnerWages: 0, other: 0 },
    side: [], npc: {}, used: {}, flags: {}, counters: {}, inbox: [], log: [], news: [], hist: [], yearly: [], ended: null,
    theme: 0, seen: {}, traits: {}, tc: {}, marks: [],
  };
  g.E = initEconomy(rng);
  g.npc.mentor = person(rng); g.npc.rival = person(rng); g.npc.friend = person(rng); g.npc.friend2 = person(rng);
  g.npc.mom = "Mom"; g.npc.dad = "Dad"; g.npc.sibling = rng.pick(FIRST);
  g.m.debt.car = { bal: 12000, pay: CARS.used.pay, months: 48 };
  log(g, "life", `You graduate from ${school.name} with a ${degName(opts.degree)} degree, ${fmt(g.m.cash)} in the bank, and ${fmt(school.debt)} in student loans.`);
  g.offers = recruitingOffers(g, rng, true);
  snapshot(g);
  return g;
}

export const degName = id => (DEGREES.find(d => d.id === id) || {}).name || id;
export function person(rng) { return rng.pick(FIRST) + " " + rng.pick(LAST); }
export function privCo(rng) { return rng.pick(PRIV_A) + " " + rng.pick(PRIV_B); }
export const rngOf = g => makeRng(g.rngState);
export const age = g => Math.floor(g.p.ageM / 12);
export const year = g => START_YEAR + Math.floor(g.month / 12);
export const monthName = g => MONTHS[g.month % 12];
export const dateStr = g => `${monthName(g)} ${year(g)}`;
export const career = g => (g.job ? CAREER_BY_ID[g.job.careerId] : null);
export const rankInfo = g => (g.job ? career(g).ranks[g.job.rank] : null);
export const title = g => (g.job ? rankInfo(g).t : g.p.school_ ? "Student" : "Unemployed");
export const cityInfo = g => CITIES[g.city];

export function log(g, kind, text) {
  g.log.unshift({ m: g.month, kind, text });
  if (g.log.length > 400) g.log.length = 400;
}

// ---------------------------------------------------------------- prices / net worth
export function price(g, id) {
  const E = g.E;
  if (id === "IDX") return E.eq;
  if (id === "BND") return E.bond;
  if (id === "GLD") return E.gold;
  if (id === "CRY") return E.crypto;
  const s = E.stocks[id];
  return s ? s.price : 0;
}
export function holdValue(g) {
  return Object.entries(g.m.hold).reduce((a, [id, h]) => a + h.u * price(g, id), 0);
}
export function debtTotal(g) {
  const d = g.m.debt;
  return (d.student?.bal || 0) + d.cc + (d.car?.bal || 0) + (d.mortgage?.bal || 0) + d.other.reduce((a, o) => a + o.bal, 0);
}
export function homeValue(g) { return g.m.home ? g.m.home.value : 0; }
export function rentalValue(g) { return g.m.rentals.reduce((a, r) => a + r.value, 0) - g.m.rentals.reduce((a, r) => a + r.loan, 0); }
export function equityValue(g) {
  const e = g.m.equity; if (!e) return 0;
  if (e.kind === "options") return e.value * e.own * clamp((g.month - e.vestStart - 12) / 36 + (g.month - e.vestStart >= 12 ? 0.25 : 0), 0, 1) * 0.3; // vested only, heavily discounted: private and illiquid
  return e.value * e.own * (e.liquid ? 1 : 0.5);
}
export function sideValue(g) { return g.side.reduce((a, s) => a + (s.value || 0), 0); }
export function rsuValue(g) { return g.m.rsu.reduce((a, r) => a + r.unvested * price(g, r.tk), 0); }
export function netWorth(g) {
  return g.m.cash + g.m.hysa + holdValue(g) + g.m.k401 + g.m.ira + homeValue(g) + rentalValue(g) + equityValue(g) + sideValue(g) + g.m.collectibles - debtTotal(g);
}
export const liquid = g => g.m.cash + g.m.hysa + holdValue(g);

// ---------------------------------------------------------------- career helpers
export function cityOk(c, city) { return !c.cities || c.cities.includes(city); }
export function expYears(g, tag) { return (g.exp[tag] || 0) / 12; }
export function hasCred(g, id) { return !!g.p.creds[id]; }

// Probability of landing a job, and at what rank. Returns {p, rank, notes:[]}
export function jobFit(g, c, opts = {}) {
  const notes = [];
  let p = 0.3, rank = 0;
  const E = g.E;
  const hiring = { expansion: 1, boom: 1.15, bubble: 1.25, slowdown: 0.75, recession: 0.45, crisis: 0.25, recovery: 0.8, stagflation: 0.6 }[E.regime];
  const cycHit = 1 - (1 - hiring) * Math.min(1.5, c.cyc);
  p *= cycHit;
  if (cycHit < 0.7) notes.push("Hiring is frozen in this economy");
  if (c.id === "daytrader" && g.m.cash + g.m.hysa < 30000) return { p: 0, rank: 0, notes: ["You need at least $30k in cash to trade"] };
  if (c.id === "smallbiz" && !g.side.some(s => s.kind === "biz") && liquid(g) < 60000 * g.E.cpi) return { p: 0, rank: 0, notes: [`Needs about ${fmt(60000 * g.E.cpi)} cash for the 10% down payment an SBA loan requires`] };
  if (c.special && c.id !== "politics") return { p: 1, rank: 0, notes: ["You can start this any time"] };
  if (c.gradReq && !hasCred(g, c.gradReq)) return { p: 0, rank: 0, notes: [`Requires a ${CREDENTIALS[c.gradReq].name}`] };
  if (c.gradReq === "jd" && !hasCred(g, "bar")) return { p: 0, rank: 0, notes: ["You must pass the bar exam"] };
  const prev = g.job ? g.job.careerId : g.history.length ? g.history[0].careerId : null;
  const xo = CROSSOVERS.filter(x => x[1] === c.id && (g.exp["c_" + x[0]] || 0) >= 12);
  const xoBonus = xo.reduce((a, x) => a + x[2] * Math.min(1, (g.exp["c_" + x[0]] || 0) / 24), 0);
  const sameExp = (g.exp["c_" + c.id] || 0) / 12;
  // experience in related tags
  const tagYrs = c.tags.reduce((a, t) => a + Math.min(5, expYears(g, t)), 0) / c.tags.length;
  if (c.id === "politics") { const ok = Object.entries(c.minExp).some(([t, y]) => expYears(g, t) >= y) || g.p.rep > 50; if (!ok) return { p: 0, rank: 0, notes: ["Voters want a track record: years in law, government, business or finance, or a public reputation"] }; return { p: clamp(0.35 + g.p.network / 200 + g.p.rep / 200, 0.1, 0.8), rank: 0, notes: ["Campaigning for city council costs money and evenings"] }; }
  if (c.lateralOnly && sameExp < 1) {
    let ok = false;
    if (c.minExp) for (const [t, y] of Object.entries(c.minExp)) if (expYears(g, t) >= y) ok = true;
    if (xoBonus > 0.15) ok = true;
    if (c.id === "pe" && hasCred(g, "mba") && expYears(g, "finance") >= 2) ok = true;
    if (c.id === "hf" && hasCred(g, "cfa3") && expYears(g, "markets") >= 2) ok = true;
    if (!ok) return { p: 0, rank: 0, notes: ["Needs prior experience: " + Object.entries(c.minExp || {}).map(([t, y]) => `${y}+ yrs ${t}`).join(" or ")] };
  }
  // school / degree filter for entry level
  const freshish = sameExp < 0.5 && tagYrs < 1.5 && xoBonus < 0.1;
  if (freshish) {
    if (c.degrees && !c.degrees.includes(g.p.degree) && !hasCred(g, "mba") && !hasCred(g, "ms")) { p *= 0.25; notes.push("Your major is not what they recruit"); }
    const gap = c.school - g.p.school;
    if (gap > 0 && !hasCred(g, "mba")) { p *= gap === 1 ? 0.35 : 0.12; notes.push("They mostly recruit from target schools"); }
    if (g.p.gpa < 3.5 && c.school >= 1) p *= 0.75;
  }
  p += xoBonus + Math.min(0.25, tagYrs * 0.05) + Math.min(0.2, sameExp * 0.08);
  const SEL = { hf: 0.35, pe: 0.4, quant: 0.3, boutique: 0.5, vc: 0.3, ib: 0.65, consult: 0.55, family: 0.5, prop: 0.5, law: 0.75, fed: 0.6, crypto: 0.6, redev: 0.6 };
  if (SEL[c.id] && sameExp < 1) { p *= SEL[c.id] + Math.min(0.4, xoBonus); if (SEL[c.id] < 0.5) notes.push("Extremely selective"); }
  p += (g.p.network - 20) / 300 + (g.p.rep - 20) / 300;
  if (c.tags.includes("markets") || c.tags.includes("analysis")) p += (g.p.skills.analysis - 40) / 400;
  if (c.tags.includes("sales")) p += (g.p.skills.sales - 40) / 400;
  if (c.tags.includes("tech") || c.tags.includes("math")) p += (g.p.skills.technical - 40) / 350;
  if (hasCred(g, "cfa3") && c.tags.includes("markets")) { p += 0.08; notes.push("CFA charter helps"); }
  if (hasCred(g, "mba") && ["consult", "pe", "ib", "pm", "vc", "boutique", "am", "fpa"].includes(c.id)) { p += 0.15; notes.push("MBA recruiting pipeline"); }
  if (g.flags.blacklisted && c.tags.includes("finance")) { p *= 0.2; notes.push("Your scandal follows you"); }
  if (g.flags.barred && ["ib", "snt", "hf", "wealth", "am", "pe", "ria", "boutique", "research", "prop"].includes(c.id)) return { p: 0, rank: 0, notes: ["You are barred from the securities industry"] };
  if (!cityOk(c, opts.city || g.city)) { notes.push("Requires moving to " + c.cities.slice(0, 3).join(", ")); }
  // rank: experience-based lateral level
  const effYears = sameExp + xoBonus * 6 + (hasCred(g, "mba") && ["consult", "ib", "pe", "pm", "am", "fpa", "boutique"].includes(c.id) ? 2.5 : 0) + (c.lateralOnly ? Math.max(0, tagYrs - 1) * 0.6 : tagYrs * 0.25);
  let cum = 0;
  for (let i = 0; i < c.ranks.length - 1; i++) { cum += c.ranks[i].years; if (effYears >= cum) rank = i + 1; }
  rank = Math.min(rank, c.ranks.length - 2 >= 0 ? Math.max(0, c.ranks.length - 2) : 0);
  if (c.id === "consult" && hasCred(g, "mba")) rank = Math.max(rank, 2);
  if (c.id === "ib" && hasCred(g, "mba") && rank < 1) rank = 1;
  for (let i = 0; i <= rank; i++) if (c.ranks[i].req && !hasCred(g, c.ranks[i].req)) { rank = Math.max(0, i - 1); break; }
  if (c.license && rank === 0) notes.push(`Must pass ${CREDENTIALS[c.license].name} within 4 months`);
  return { p: clamp(p, 0.01, 0.95), rank, notes };
}

export function salaryFor(g, c, rank, rng) {
  const rk = c.ranks[rank];
  const base = rng ? rng.float(rk.base[0], rk.base[1]) : (rk.base[0] + rk.base[1]) / 2;
  const col = c.cities ? 1 : 0.8 + 0.25 * (cityInfo(g).cost - 0.85);
  return roundTo(base * g.E.wage * (c.cities ? 1 : col), 500);
}

function makeOffer(g, rng, c, rank, city, src) {
  const f = FIRMS[c.firm] || ["a firm"];
  return {
    id: "o" + g.month + "_" + Math.floor(rng.next() * 1e6), careerId: c.id, rank, city, firm: rng.pick(f),
    salary: salaryFor(g, c, rank, rng), expires: g.month + 2, src, negotiated: false,
  };
}

export function recruitingOffers(g, rng, campus) {
  const out = [];
  const pool = CAREERS.filter(c => !c.lateralOnly && !c.special && !c.gradReq);
  for (const c of rng.shuffle(pool)) {
    const fit = jobFit(g, c);
    if (fit.p <= 0) continue;
    const p = campus ? fit.p * 0.9 : fit.p * 0.35;
    if (rng.chance(p)) {
      const city = c.cities ? (c.cities.includes(g.city) ? g.city : rng.pick(c.cities)) : g.city;
      out.push(makeOffer(g, rng, c, 0, city, campus ? "On-campus recruiting" : "Application"));
    }
    if (out.length >= (campus ? 4 : 2)) break;
  }
  if (campus && out.length < 2) {
    for (const id of ["retailbank", "insurance", "commbank", "fpa", "audit", "teacher"]) {
      const c = CAREER_BY_ID[id];
      if (out.find(o => o.careerId === id)) continue;
      if (jobFit(g, c).p > 0 && out.length < 3) out.push(makeOffer(g, rng, c, 0, g.city, "Backup offer"));
    }
  }
  return out;
}

// ---------------------------------------------------------------- actions
export function acceptOffer(g, offerId) {
  const o = g.offers.find(x => x.id === offerId);
  if (!o) return;
  const c = CAREER_BY_ID[o.careerId];
  if (g.job) endJob(g, "Quit for a new job");
  if (o.city !== g.city) moveCity(g, o.city);
  g.job = {
    careerId: c.id, rank: o.rank, firm: o.firm, salary: o.salary, mInRank: 0, mAtFirm: 0, perf: 55, reviews: [], warn: 0,
    licDue: c.license && !hasCred(g, c.license) ? g.month + 4 : null, aum: 0, book: 0, ytdPnl: 0, clients: 0,
    start: g.month, raiseMonth: (g.month % 12),
  };
  if (c.pay === "aum") { g.job.aum = c.id === "ria" ? (g.flags.portableAum || 20e6) : c.id === "sportsagent" ? 15e6 : o.rank > 0 ? 20e6 * o.rank : 2e6; g.job.clients = Math.round(g.job.aum / 1.2e6); }
  if (c.pay === "pnl" && c.ranks[o.rank].pnlShare) g.job.book = 150e6;
  if (c.id === "founder" || c.id === "smallbiz") startBusiness(g, c.id);
  if (c.id === "fintech") g.m.equity = { name: o.firm === "a Series B startup" ? privCo(rngOf(g)) : o.firm, value: 400e6, own: 0.0008 * (o.rank + 1), liquid: false, kind: "options", vestStart: g.month };
  if (c.rsu || c.ranks[o.rank].rsu) grantRsu(g, c, o.rank);
  g.offers = g.offers.filter(x => x.id !== offerId);
  g.p.unemployedM = 0;
  log(g, "career", `You start as ${c.ranks[o.rank].t} at ${o.firm} (${c.name}) in ${g.city}. Base salary ${fmt(o.salary, { full: true })}.`);
}

export function grantRsu(g, c, rank) {
  const rk = c.ranks[rank];
  const mult = rk.rsu ?? c.rsu ?? 0;
  if (!mult) return;
  const rng = rngOf(g);
  const tks = { tech: ["HLCN", "CLDM", "OSTR", "QBYT", "VNTR"], corp: ["HRTH", "IRVL", "SKYW", "DRVW", "MDSP", "RLMK"] }[c.firm] || ["HLCN"];
  let tk = g.job?.rsuTk || rng.pick(tks);
  if (!g.E.stocks[tk]?.alive) tk = "OSTR";
  g.job.rsuTk = tk;
  const grantVal = g.job.salary * mult * 4;
  g.m.rsu.push({ tk, shares: 0, unvested: grantVal / price(g, tk), perM: grantVal / price(g, tk) / 48, start: g.month, cliff: g.month + 12 });
}

export function endJob(g, reason) {
  if (!g.job) return;
  const c = career(g);
  g.history.unshift({ careerId: c.id, firm: g.job.firm, title: rankInfo(g).t, start: g.job.start, end: g.month, reason, city: g.city });
  // unvested RSUs forfeited
  const lost = g.m.rsu.reduce((a, r) => a + r.unvested * price(g, r.tk), 0);
  g.m.rsu.forEach(r => (r.unvested = 0));
  if (lost > 5000) log(g, "money", `You forfeit ${fmt(lost)} of unvested stock by leaving.`);
  if (g.m.equity && !g.m.equity.liquid && c.id === "fintech") {
    const vestedFrac = clamp((g.month - g.m.equity.vestStart - 12) / 36, 0, 1);
    g.m.equity.own *= vestedFrac;
    if (g.m.equity.own <= 0) g.m.equity = null;
  }
  if (c.pay === "aum" && reason.startsWith("Quit")) g.flags.portableAum = g.job.aum * 0.6;
  g.job = null;
  g.p.unemployedM = 0;
}

export function moveCity(g, city) {
  if (city === g.city) return;
  const cost = Math.round(3500 * cityInfo(g).cost + (g.life.kids.length * 1500));
  g.m.cash -= cost;
  log(g, "life", `You move from ${g.city} to ${city}. Moving costs ${fmt(cost)}.`);
  g.city = city;
  if (g.m.home && g.m.home.city !== city) {
    const r = sellHome(g);
    log(g, "money", r);
  }
}

export function quitJob(g) { if (g.job) { endJob(g, "Quit"); log(g, "career", "You quit."); } }

export function apply(g, careerId, city) {
  const c = CAREER_BY_ID[careerId];
  if (g.apps.find(a => a.careerId === careerId)) return "Already applied.";
  if (c.special) { g.offers.push(makeOffer(g, rngOf(g), c, 0, city || g.city, "Your decision")); return "Ready to start."; }
  const cost = { 0: 0 }[0];
  g.apps.push({ careerId, city: city || (c.cities ? (c.cities.includes(g.city) ? g.city : c.cities[0]) : g.city), month: g.month });
  g.counters.apps = (g.counters.apps || 0) + 1;
  return "Application sent. You will hear back next month.";
}

export function negotiate(g, offerId) {
  const o = g.offers.find(x => x.id === offerId);
  if (!o || o.negotiated) return null;
  const rng = rngOf(g);
  o.negotiated = true;
  const p = 0.55 + (g.p.skills.sales - 30) / 200 + (o.src === "Headhunter" ? 0.15 : 0);
  if (rng.chance(0.06 * (g.E.regime === "recession" || g.E.regime === "crisis" ? 3 : 1))) {
    g.offers = g.offers.filter(x => x.id !== offerId);
    return "They pull the offer. It is rare, but in a tight market it happens.";
  }
  if (rng.chance(p)) {
    const bump = rng.float(0.04, 0.12);
    o.salary = roundTo(o.salary * (1 + bump), 500);
    return `They come back at ${fmt(o.salary, { full: true })} (+${(bump * 100).toFixed(0)}%). Asking cost you nothing.`;
  }
  return "They say the number is firm. The offer still stands.";
}

// Credentials and school
export function startStudy(g, id) {
  const c = CREDENTIALS[id];
  if (!c || g.p.studying || hasCred(g, id)) return "Not possible right now.";
  if (c.needs && !hasCred(g, c.needs)) return `You need ${CREDENTIALS[c.needs].name} first.`;
  if (c.grad) {
    if (id !== "ms" && !g.flags[id + "Admit"]) {
      const last = g.flags["applied_" + id];
      if (last != null && g.month - last < 12) return `You applied ${g.month - last} months ago. Admissions cycles are yearly.`;
      g.flags["applied_" + id] = g.month;
      const rng = rngOf(g);
      const p = { mba: 0.25 + g.p.rep / 200 + (g.p.school >= 2 ? 0.15 : 0) + Math.min(0.2, (g.job ? g.job.perf : 40) / 300) + Math.min(0.15, expYears(g, "finance") * 0.03), jd: 0.45 + g.p.gpa / 20 - 0.15 + g.p.skills.analysis / 300, phd: 0.15 + g.p.skills.analysis / 200 + (["econ", "math", "stats"].includes(g.p.degree) ? 0.15 : 0) }[id] || 0.5;
      if (!rng.chance(clamp(p, 0.05, 0.9))) return "Rejected this cycle. You can apply again in a year.";
      g.flags[id + "Admit"] = g.month;
    }
    g.p.school_ = { id, left: c.months, total: c.months };
    if (g.job) endJob(g, `Left for ${c.name}`);
    const tuition = c.cost * (g.E.cpi / 1.025);
    if (tuition > 0) {
      const fromCash = Math.min(Math.max(0, g.m.cash - 5000), tuition);
      g.m.cash -= fromCash;
      const loan = tuition - fromCash;
      if (loan > 0) g.m.debt.other.push({ name: c.name + " loans", bal: loan, rate: 0.085, pay: Math.round(loan * 0.0124), defer: g.month + c.months + 6 });
      log(g, "life", `You start the ${c.name}. Tuition ${fmt(tuition)}${loan > 0 ? `, ${fmt(loan)} of it borrowed at 8.5%` : ""}.`);
    } else log(g, "life", `You start the ${c.name}.`);
    return "Enrolled.";
  }
  g.m.cash -= c.cost;
  g.p.studying = { id, left: c.months, total: c.months };
  log(g, "life", `You start studying for the ${c.name}. ${c.desc}`);
  return "Studying.";
}

// Business start (founder / small biz)
function startBusiness(g, kind) {
  const rng = rngOf(g);
  if (kind === "founder") {
    g.m.equity = { name: privCo(rng), value: 0, own: 1, liquid: false, kind: "founder", stage: 0, cash: Math.min(liquid(g) * 0.3, 40000), burn: 6000, traction: 10, rounds: [] };
    log(g, "career", `You start ${g.m.equity.name}. No salary, a laptop, and a pitch deck.`);
  } else {
    if (g.side.some(s => s.kind === "biz")) { log(g, "career", "You go full-time running your own business."); return; }
    const price_ = roundTo(rng.float(400000, 900000) * g.E.cpi, 5000);
    const down = price_ * 0.1;
    g.m.cash -= Math.min(g.m.cash, down);
    g.m.debt.other.push({ name: "SBA business loan", bal: price_ * 0.9, rate: g.E.fedRate / 100 + 0.0575, pay: Math.round(price_ * 0.9 * 0.0118) });
    const type = rng.pick(["car wash", "HVAC company", "laundromat", "landscaping company", "self-storage facility", "pest control company", "dental lab", "plumbing company"]);
    g.side.push({ id: "biz", name: `Your ${type}`, kind: "biz", value: price_, revenue: price_ * 0.08, margin: 0.22, type });
    log(g, "career", `You buy a ${type} for ${fmt(price_)} with an SBA loan: 10% down, the rest borrowed. You now own a business, and its problems.`);
  }
}

export function sellHome(g) {
  const h = g.m.home; if (!h) return "";
  const proceeds = h.value * 0.94 - g.m.debt.mortgage.bal;
  const gain = h.value * 0.94 - h.basis;
  const excl = g.life.rel === "married" ? 500000 : 250000;
  const taxable = Math.max(0, gain - excl);
  g.ytd.gains += taxable;
  g.m.cash += proceeds;
  g.m.debt.mortgage = null; g.m.home = null;
  g.life.housing = "studio";
  return `You sell the house for ${fmt(h.value)}. After the 6% agent and closing costs and paying off the mortgage, you walk away with ${fmt(proceeds)}.${taxable > 0 ? ` ${fmt(taxable)} of the gain is taxable.` : " The gain is tax-free under the home sale exclusion."}`;
}

export function buyHome(g, priceMult = 1, downPct = 0.2) {
  const city = cityInfo(g);
  const value = roundTo(city.home * g.E.homes[g.city] * priceMult, 5000);
  const down = value * downPct, closing = value * 0.03;
  if (liquid(g) < down + closing) return `You need ${fmt(down + closing)} for the down payment and closing costs.`;
  const income = annualIncome(g);
  const loan = value - down;
  const r = g.E.mortgage / 1200;
  const pay = loan * r / (1 - Math.pow(1 + r, -360));
  const pmi = downPct < 0.2 ? loan * 0.007 / 12 : 0;
  const tax = value * city.propTax / 12, ins = value * 0.004 / 12;
  if ((pay + pmi + tax + ins) > income / 12 * 0.43) return `The bank says no. Your housing payment of ${fmt(pay + pmi + tax + ins)}/mo would be more than 43% of your income.`;
  takeCash(g, down + closing);
  g.m.home = { city: g.city, value, basis: value, bought: g.month, pmi };
  g.m.debt.mortgage = { bal: loan, rate: g.E.mortgage / 100, pay, start: g.month };
  g.life.housing = "own";
  log(g, "money", `You buy a home in ${g.city} for ${fmt(value)}. ${Math.round(downPct * 100)}% down, 30-year mortgage at ${g.E.mortgage.toFixed(2)}%. Payment ${fmt(pay)}/mo plus ${fmt(tax + ins + pmi)} for taxes${pmi ? ", PMI" : ""} and insurance.`);
  return "Bought.";
}

export function refinance(g) {
  const mg = g.m.debt.mortgage; if (!mg) return "No mortgage.";
  const newRate = g.E.mortgage / 100;
  if (newRate > mg.rate - 0.0075) return `Rates are ${g.E.mortgage.toFixed(2)}%. Refinancing only pays when you can cut your rate by about 0.75 points or more.`;
  const cost = mg.bal * 0.02;
  takeCash(g, cost);
  const r = newRate / 12;
  mg.pay = mg.bal * r / (1 - Math.pow(1 + r, -360)); mg.rate = newRate;
  return `Refinanced at ${g.E.mortgage.toFixed(2)}% for ${fmt(cost)} in fees. New payment ${fmt(mg.pay)}/mo.`;
}

export function takeCash(g, amt) {
  g.m.cash -= amt;
  if (g.m.cash < 0 && g.m.hysa > 0) { const t = Math.min(g.m.hysa, -g.m.cash); g.m.hysa -= t; g.m.cash += t; }
}

export function trade(g, id, dollars) {
  // dollars > 0 buy, < 0 sell
  const px = price(g, id);
  if (!px) return "Not tradable.";
  const h = g.m.hold[id] || (g.m.hold[id] = { u: 0, basis: 0 });
  if (dollars > 0) {
    const amt = Math.min(dollars, g.m.cash);
    if (amt <= 0) return "Not enough cash.";
    g.m.cash -= amt; h.u += amt / px; h.basis += amt;
    g.counters.trades = (g.counters.trades || 0) + 1;
    return `Bought ${fmt(amt)} of ${ASSETS[id]?.short || id}.`;
  }
  const val = h.u * px;
  const amt = Math.min(-dollars, val);
  if (amt <= 0) return "Nothing to sell.";
  const frac = amt / val;
  const basis = h.basis * frac;
  h.u -= h.u * frac; h.basis -= basis;
  g.m.cash += amt;
  g.ytd.gains += amt - basis;
  if (h.u < 1e-9) delete g.m.hold[id];
  g.counters.trades = (g.counters.trades || 0) + 1;
  return `Sold ${fmt(amt)}. ${amt - basis >= 0 ? "Taxable gain" : "Loss (offsets gains)"}: ${fmt(amt - basis)}.`;
}

export function annualIncome(g) {
  let inc = 0;
  if (g.job) {
    const c = career(g);
    inc = g.job.salary;
    if (c.pay === "aum") inc = Math.max(g.job.salary, g.job.aum * 0.0095 * payout(g));
    if (c.pay === "commission") inc = g.job.trail || g.job.salary;
  }
  if (g.life.partner && g.life.rel === "married") inc += g.life.partner.income;
  return inc + g.side.reduce((a, s) => a + (s.income || 0) * 12, 0);
}
function payout(g) { const c = career(g); return c.id === "ria" ? 0.55 : c.id === "sportsagent" ? 0.45 : 0.4; }

// ---------------------------------------------------------------- monthly turn
export function canAdvance(g) { return !g.ended && g.inbox.length === 0; }

export function advance(g) {
  if (!canAdvance(g)) return;
  const rng = rngOf(g);
  const E = g.E;
  g.month++;
  g.p.ageM++;
  const mo = g.month % 12;
  const eco = stepEconomy(E, rng, g.month);
  if (eco.regimeChanged) log(g, "world", `The economy shifts into a ${REGIMES[E.regime].name.toLowerCase()}.`);
  if (mo === 0) { g.ytd = { wages: 0, pretax: 0, withheld: 0, gains: 0, partnerWages: 0, other: 0 }; g.m.iraYtd = 0; }

  workMonth(g, rng);
  moneyMonth(g, rng);
  lifeMonth(g, rng);
  sideMonth(g, rng);
  studyMonth(g, rng);
  jobMarketMonth(g, rng);
  if (mo === 11) yearEnd(g, rng);
  g.news = headlines(g, rng, eco);
  updateTraits(g, log);
  rollEvents(g, rng);
  updateTheme(g);
  checkEnd(g, rng);
  snapshot(g);
}

function snapshot(g) {
  g.hist.push({ m: g.month, nw: Math.round(netWorth(g)), eq: Math.round(g.E.eq * 10) / 10, inc: Math.round(annualIncome(g)) });
  if (g.hist.length > 700) g.hist.shift();
}

function skillGain(g, k, amt) { g.p.skills[k] = clamp(g.p.skills[k] + amt * (1 - g.p.skills[k] / 110), 0, 100); }

const TAG_SKILL = { finance: "analysis", deals: "analysis", modeling: "technical", markets: "analysis", analysis: "analysis", sales: "sales", credit: "analysis", wealth: "sales", networking: "sales", risk: "composure", math: "technical", tech: "technical", engineering: "technical", strategy: "leadership", operations: "leadership", corporate: "leadership", accounting: "analysis", law: "analysis", writing: "sales", government: "leadership", econ: "analysis", startups: "leadership", business: "leadership", realestate: "sales", education: "leadership", banking: "sales" };

function workMonth(g, rng) {
  const E = g.E;
  if (!g.job) {
    g.p.unemployedM = (g.p.unemployedM || 0) + 1;
    if (!g.p.school_) {
      // unemployment insurance for ~6 months, if laid off
      if (g.flags.uiMonths > 0) { g.flags.uiMonths--; const ui = 1950 * E.cpi / 1.03; g.m.cash += ui; g.ytd.other += ui; }
      g.p.stress = clamp(g.p.stress + 1.5, 0, 100);
      g.p.happy = clamp(g.p.happy - 1.2, 0, 100);
    }
    return;
  }
  const c = career(g), rk = rankInfo(g), j = g.job;
  const ef = EFFORT[g.life.effort];
  j.mInRank++; j.mAtFirm++;
  c.tags.forEach(t => (g.exp[t] = (g.exp[t] || 0) + 1));
  g.exp["c_" + c.id] = (g.exp["c_" + c.id] || 0) + 1;
  c.tags.forEach(t => TAG_SKILL[t] && skillGain(g, TAG_SKILL[t], 0.25 * (g.life.effort === "grind" ? 1.4 : g.life.effort === "coast" ? 0.6 : 1)));
  if (j.rank >= 2) skillGain(g, "leadership", 0.2);
  skillGain(g, "composure", 0.08);

  // performance: effort, fit, health, randomness, regression to 50
  const fitSkill = c.tags.map(t => g.p.skills[TAG_SKILL[t]] || 30).reduce((a, b) => a + b, 0) / c.tags.length;
  const healthPen = g.p.health < 40 ? -1.5 : 0, stressPen = g.p.stress > 85 ? -1.5 : 0;
  j.perf = clamp(j.perf + ef.perf + traitMods(g).perf + (fitSkill - 45) / 40 + healthPen + stressPen + rng.normal(0, 2.2) + (50 - j.perf) * 0.04 + (g.flags.mentorActive ? 0.4 : 0), 0, 100);

  // pay
  let gross = 0;
  if (c.pay === "salary" || c.pay === "politics") gross = j.salary / 12;
  else if (c.pay === "aum") {
    // AUM grows with markets (70% equity) and new clients; clients leave if neglected
    j.aum *= 1 + 0.7 * E.eqLast + 0.3 * E.bondLast;
    const wins = (g.p.skills.sales / 100) * (0.6 + g.p.network / 100) * (g.life.effort === "grind" ? 1.5 : g.life.effort === "coast" ? 0.5 : 1);
    if (rng.chance(clamp(wins * 0.5, 0.02, 0.9))) { const add = rng.float(0.4, 2.5) * 1e6 * (1 + j.rank) * (g.p.rep / 40 + 0.5); j.aum += add; j.clients++; }
    if (rng.chance(0.03 + (g.life.effort === "coast" ? 0.04 : 0))) { const loss = j.aum / Math.max(1, j.clients) * rng.float(0.5, 1.5); j.aum = Math.max(0, j.aum - loss); j.clients = Math.max(0, j.clients - 1); }
    const fee = j.aum * 0.0095 / 12;
    gross = Math.max(j.salary / 12, fee * payout(g));
    if (c.id === "ria") { const overhead = 3500 * (1 + j.rank * 1.5) + j.aum * 0.0008 / 12; gross = Math.max(-overhead, fee * 0.85 - overhead); }
    j.perf = clamp(j.perf + (j.aum > 20e6 * (j.rank + 1) ? 0.5 : -0.3), 0, 100);
  } else if (c.pay === "commission") {
    const regimeMult = c.id === "reagent" ? clamp(1.6 - (E.mortgage - 5) * 0.15, 0.3, 1.6) * ({ recession: 0.6, crisis: 0.4, bubble: 1.4 }[E.regime] || 1) : 1;
    const deals = Math.max(0, Math.round(rng.normal((g.p.skills.sales / 35) * (g.p.network / 40 + 0.4) * regimeMult * (1 + j.rank * 0.5) * (g.life.effort === "grind" ? 1.4 : g.life.effort === "coast" ? 0.6 : 1), 0.8)));
    const each = c.id === "reagent" ? cityInfo(g).home * E.homes[g.city] * 0.025 * 0.7 : 2500 * E.cpi * (1 + j.rank * 0.3);
    gross = j.salary / 12 + deals * each * (c.id === "reagent" ? 0.65 : 1);
    j.trail = (j.trail || 0) * 0.9 + gross * 12 * 0.1;
    j.perf = clamp(j.perf + (deals - 1) * 1.2, 0, 100);
  } else if (c.pay === "pnl") {
    gross = j.salary / 12;
    if (rk.pnlShare) {
      const alpha = (g.p.skills.analysis - 50) / 4000 + (g.life.effort === "grind" ? 0.0008 : 0);
      const pnl = j.book * (alpha + E.eqLast * 0.1 + rng.normal(0.002, 0.012));
      j.ytdPnl += pnl; j.perf = clamp(j.perf + pnl / j.book * 300, 0, 100);
      if (j.ytdPnl < -j.book * 0.07) { log(g, "career", `Your book is down ${fmt(-j.ytdPnl)} this year, past the 7% stop. Risk shuts you down and you are let go the same afternoon.`); endJob(g, "Stopped out"); g.flags.uiMonths = 6; return; }
    }
  } else if (c.pay === "founder") gross = j.salary / 12;
  else if (c.pay === "daytrade") {
    // trading capital is your cash. Fees, spreads and overtrading give most people a negative edge.
    const capital = Math.max(0, g.m.cash);
    const edge = (g.p.skills.analysis - 60) / 2500 + (g.p.skills.composure - 60) / 3500 - 0.006 + (g.life.effort === "grind" ? 0.001 : 0);
    const r = rng.normal(edge, 0.075) + E.eqLast * 0.6;
    const pnl = capital * clamp(r, -0.45, 0.6);
    g.m.cash += pnl; g.ytd.other += pnl; j.ytdPnl += pnl;
    j.perf = clamp(j.perf + r * 120, 0, 100);
    j.lastPnl = pnl;
    if (capital < 5000) { log(g, "career", "Your trading account is nearly empty. You stop day trading."); endJob(g, "Blew up account"); return; }
    if (j.mInRank >= 36 && j.perf > 60 && j.rank < 2) { j.rank++; j.mInRank = 0; log(g, "career", "Three years in and still profitable. That puts you in a small minority of day traders."); }
  } else if (c.pay === "creator") {
    j.followers = j.followers || 800;
    const mult = (g.life.effort === "grind" ? 1.5 : g.life.effort === "coast" ? 0.5 : 1) * (0.5 + g.p.skills.sales / 100 + g.p.rep / 300);
    let gr = rng.normal(0.025 * mult, 0.07);
    if (rng.chance(0.03)) { gr += rng.float(0.5, 2.5); log(g, "career", "One of your videos goes viral. Your audience jumps overnight."); }
    j.followers = Math.max(100, j.followers * (1 + Math.max(-0.08, gr)));
    gross = j.followers * 0.003 + (j.followers > 50000 ? j.followers * 0.012 : 0) + (j.followers > 500000 ? j.followers * 0.01 : 0);
    gross *= g.E.cpi / 1.025 * ({ recession: 0.7, crisis: 0.6, boom: 1.15, bubble: 1.25 }[E.regime] || 1);
    const th = [10000, 100000, 1000000];
    if (j.rank < 3 && j.followers >= th[j.rank]) { j.rank++; j.mInRank = 0; log(g, "career", `You pass ${th[j.rank - 1].toLocaleString()} followers.`); g.p.rep += 3; }
    j.perf = clamp(50 + gr * 300, 0, 100);
  }

  g.ytd.wages += gross;
  g.m.cash += gross;
  j.lastGross = gross;
  // 401k
  if (c.match !== undefined && gross > 0 && !c.own) {
    const cap = 24500 * E.cpi / 1.025;
    const want = Math.min(gross * g.m.k401pct, Math.max(0, cap - g.ytd.pretax));
    g.ytd.pretax += want; g.m.cash -= want; g.m.k401 += want;
    const match = Math.min(want, gross * c.match);
    g.m.k401 += match;
  }
  // withholding: cumulative tax on YTD minus already withheld
  withhold(g);

  // RSU vesting
  g.m.rsu.forEach(r => {
    if (r.unvested > 0 && g.month >= r.cliff) {
      const v = g.month === r.cliff ? Math.min(r.unvested, r.perM * 12) : Math.min(r.unvested, r.perM);
      r.unvested -= v;
      const val = v * price(g, r.tk);
      g.ytd.wages += val; // taxed as ordinary income at vest
      withhold(g);
      const hh = g.m.hold[r.tk] || (g.m.hold[r.tk] = { u: 0, basis: 0 });
      hh.u += v; hh.basis += val; // vested shares land in your brokerage
      if (val > 2000) j.lastVest = val;
    }
  });

  // layoffs: recession * cyclicality * poor performance
  const regimeRisk = { expansion: 0.002, boom: 0.0015, bubble: 0.0015, slowdown: 0.005, recession: 0.014, crisis: 0.03, recovery: 0.004, stagflation: 0.008 }[E.regime];
  let layoffP = regimeRisk * c.cyc * (j.perf < 35 ? 2.5 : j.perf > 75 ? 0.4 : 1) * (j.rank >= c.ranks.length - 1 ? 1.3 : 1);
  if (g.flags.firmTrouble) layoffP *= 3;
  if (!c.own && c.pay !== "politics" && rng.chance(layoffP)) {
    const sev = j.salary / 52 * Math.min(26, 2 + Math.floor(j.mAtFirm / 12) * 2);
    g.m.cash += sev; g.ytd.wages += sev; withhold(g);
    log(g, "career", `${j.firm} cuts staff and you are on the list. You get ${fmt(sev)} in severance${E.regime === "recession" || E.regime === "crisis" ? ", in the worst possible job market" : ""}.`);
    g.flags.uiMonths = 6;
    g.p.happy = clamp(g.p.happy - 12, 0, 100); g.p.stress = clamp(g.p.stress + 10, 0, 100);
    endJob(g, "Laid off");
    return;
  }
  // licensing deadline
  if (j.licDue && g.month >= j.licDue && !hasCred(g, c.license)) {
    log(g, "career", `You did not pass the ${CREDENTIALS[c.license].name} in time. The firm lets you go. Most firms give you two attempts at most.`);
    endJob(g, "Failed licensing"); g.flags.uiMonths = 0; return;
  }
  if (j.licDue && hasCred(g, c.license)) j.licDue = null;
  if (c.id === "wealth" && j.rank === 0 && j.mAtFirm >= 24 && j.aum < 10e6) {
    log(g, "career", `Two years in, you have ${fmt(j.aum)} in client assets. The trainee program needs $10M. You are cut, like most trainees.`);
    endJob(g, "Missed production targets"); return;
  }
  // founder company dynamics
  if (c.id === "founder") founderMonth(g, rng);
  // hours -> stress/health
  const hours = rk.hours + ef.hours;
  g.p.hours = hours; g.p.jobStress = c.stress;
  g.p.happy = clamp(g.p.happy + ef.happy * 0.5 - Math.max(0, hours - 65) / 20, 0, 100);
  // annual raise on anniversary month
  if (j.mAtFirm % 12 === 0 && c.pay !== "politics" && c.pay !== "founder") {
    const raise = clamp(E.inflation / 100 * 0.6 + (j.perf - 50) / 1000 + 0.01, 0, 0.09);
    j.salary = roundTo(j.salary * (1 + raise), 100);
    if (c.rsu || rk.rsu) grantRsu(g, c, j.rank);
  }
}

export function withhold(g) {
  const o = taxOpts(g);
  const t = incomeTax(g.ytd.wages + g.ytd.partnerWages, { ...o, pretax: g.ytd.pretax }).total;
  const due = t - g.ytd.withheld;
  if (due > 0) { g.m.cash -= due; g.ytd.withheld += due; }
}
export function taxOpts(g) {
  const ci = cityInfo(g);
  return { state: ci.state, nyc: !!ci.nyc, married: g.life.rel === "married", idx: g.E.cpi / 1.025 };
}

function founderMonth(g, rng) {
  const e = g.m.equity; if (!e || e.kind !== "founder") return;
  const j = g.job;
  const E = g.E;
  const push = (g.p.skills.leadership + g.p.skills.technical + g.p.skills.sales) / 300;
  e.traction = clamp(e.traction + rng.normal(push * 2.2 - 0.8 + (g.life.effort === "grind" ? 0.8 : -0.3), 3.2) + ({ bubble: 0.8, crisis: -1.2, recession: -0.6 }[E.regime] || 0), 0, 100);
  e.cash -= e.burn - j.salary / 12 * 0; // burn includes your salary
  e.months = (e.months || 0) + 1;
  const stage = e.stage;
  const thresholds = [25, 45, 65, 82];
  const sizes = [1.5e6, 4e6, 15e6, 50e6], posts = [8e6, 25e6, 90e6, 400e6];
  const fundEnv = { bubble: 1.6, boom: 1.2, expansion: 1, recovery: 0.8, slowdown: 0.6, stagflation: 0.5, recession: 0.35, crisis: 0.15 }[E.regime];
  if (stage < 4 && e.traction >= thresholds[stage] && rng.chance(0.25 * fundEnv)) {
    const post = posts[stage] * rng.float(0.6, 1.6) * fundEnv;
    const raise = sizes[stage] * rng.float(0.8, 1.3);
    const dil = raise / post;
    e.own *= 1 - dil; e.cash += raise; e.value = post; e.stage++;
    e.burn = [9000, 120000, 450000, 1500000][stage] * rng.float(0.8, 1.2);
    e.rounds.push({ m: g.month, stage: ["Pre-seed", "Seed", "Series A", "Series B"][stage], raise, post });
    if (j.rank < 3) { j.rank = Math.min(3, j.rank + 1); j.salary = salaryFor(g, career(g), j.rank); j.mInRank = 0; }
    log(g, "career", `${e.name} raises ${fmt(raise)} at a ${fmt(post)} valuation. You own ${(e.own * 100).toFixed(1)}% now. On paper you are worth ${fmt(e.own * post)}. In your bank account, nothing changed.`);
    g.p.rep += 4; g.p.network += 3;
  }
  if (e.stage >= 3 && e.traction > 88 && rng.chance(0.03 * fundEnv)) {
    const mult = rng.float(1.5, 5);
    const exit = e.value * mult;
    const take = exit * e.own;
    g.m.cash += take; g.ytd.gains += take * 0.5; // QSBS-style partial exclusion, simplified
    log(g, "career", `${e.name} is acquired for ${fmt(exit)}. Your ${(e.own * 100).toFixed(1)}% is worth ${fmt(take)}. After years of ramen, you are rich.`);
    g.flags.exited = (g.flags.exited || 0) + 1; g.p.rep += 15;
    g.m.equity = null; endJob(g, "Sold the company"); return;
  }
  if (e.cash < 0) {
    if (rng.chance(0.4 * fundEnv) && e.traction > 30) {
      e.cash += e.burn * 6; e.own *= 0.8; log(g, "career", `${e.name} runs out of money but survives on a painful bridge round. You give up 20% of what you own.`);
    } else {
      log(g, "career", `${e.name} runs out of money. You lay off the team and shut it down. ${e.stage > 0 ? "Investors lose everything." : ""} You learned more than any job would have taught you, and you have nothing to show for it on paper.`);
      g.m.equity = null; g.flags.failedStartups = (g.flags.failedStartups || 0) + 1;
      endJob(g, "Startup failed"); return;
    }
  }
  if (e.value) e.value *= 1 + E.eqLast * 1.5;
}

function moneyMonth(g, rng) {
  const E = g.E, m = g.m, ci = cityInfo(g), L = g.life;
  const cpi = E.cpi / 1.025;
  // partner income
  if (L.partner && L.rel === "married" && L.partner.income > 0) {
    const pg = L.partner.income / 12;
    g.ytd.partnerWages += pg; m.cash += pg; withhold(g);
  }
  // housing
  let housing = 0;
  if (L.housing === "own" && m.home) {
    housing = m.debt.mortgage ? m.debt.mortgage.pay + (m.home.pmi || 0) : 0;
    housing += m.home.value * (ci.propTax + 0.004 + 0.01) / 12; // tax, insurance, maintenance
  } else {
    L.rentLvl = L.rentLvl || 1;
    housing = ci.rent * HOUSING[L.housing].mult * L.rentLvl * cpi * (1 + 0.25 * Math.min(2, L.kids.length) * (L.housing === "roommates" ? 0 : 1));
    if (L.rel === "married") housing *= 1.15;
  }
  const lifestyle = LIFESTYLE[L.lifestyle].base * ci.cost * cpi * (L.rel === "married" ? 1.6 : 1);
  const car = CARS[L.car].ins * cpi + (L.car === "none" ? CARS.none.pay * cpi : 0);
  const healthIns = (g.job && !career(g).own ? (L.rel === "married" || L.kids.length ? 520 : 190) : g.p.school_ ? 220 : (L.rel === "married" || L.kids.length ? 1900 : 720)) * cpi;
  let kids = L.kids.reduce((a, k) => a + (k.ageM < 60 ? 2100 : k.ageM < 216 ? 1150 : 0), 0) * cpi * ci.cost;
  let college = L.kids.reduce((a, k) => a + (k.ageM >= 216 && k.ageM < 264 && k.college !== false ? 3400 * (k.cmult || 1) * Math.pow(1.045, g.month / 12) : 0), 0);
  const f529 = g.side.find(s => s.kind === "f529");
  if (college && f529 && f529.value > 0) { const t = Math.min(f529.value, college); f529.value -= t; college -= t; }
  kids += college;
  const pets = L.pets.length * 160 * cpi;
  const parents = L.parents.support;
  const charity = L.charity;
  let spend = housing + lifestyle + car + healthIns + kids + pets + parents + charity;
  m.cash -= spend;
  g.lastSpend = { housing, lifestyle, car, healthIns, kids, pets, parents, charity };
  // debts
  const d = m.debt;
  let debtPay = 0;
  if (d.student) {
    const interest = d.student.bal * d.student.rate / 12;
    const pay = Math.min(d.student.pay, d.student.bal + interest);
    d.student.bal += interest - pay; debtPay += pay;
    if (d.student.bal < 1) { d.student = null; log(g, "money", "You make your last student loan payment. Debt-free from school."); }
  }
  if (d.car) {
    const pay = Math.min(d.car.pay, d.car.bal); d.car.bal -= pay * 0.85; debtPay += pay; d.car.months--;
    if (d.car.bal <= 1 || d.car.months <= 0) { d.car = null; log(g, "money", "The car is paid off."); }
  } else if (L.car !== "none") {
    // replace the car every ~8 years: modelled as a sinking cost when no loan
    debtPay += CARS[L.car].pay * 0.35 * cpi;
  }
  if (d.mortgage) {
    const mg = d.mortgage; const interest = mg.bal * mg.rate / 12;
    mg.bal = Math.max(0, mg.bal - (mg.pay - interest)); g.ytd.mortInt = (g.ytd.mortInt || 0) + interest;
    if (mg.bal < 1) { d.mortgage = null; log(g, "money", "You pay off your mortgage. You own your home outright."); }
    if (m.home && m.home.pmi && mg.bal < m.home.value * 0.78) { m.home.pmi = 0; log(g, "money", "Your loan drops below 78% of the home's value. PMI goes away."); }
  }
  d.other = d.other.filter(o => {
    const interest = o.bal * o.rate / 12;
    if (o.defer && g.month < o.defer) { o.bal += interest; return true; }
    const pay = Math.min(o.pay, o.bal + interest); o.bal += interest - pay; debtPay += pay;
    if (o.bal < 1) { log(g, "money", `You pay off the ${o.name}.`); return false; }
    return true;
  });
  m.cash -= debtPay;
  g.lastSpend.debt = debtPay;
  // credit card: interest at 24% if carrying a balance
  if (d.cc > 0) { d.cc *= 1 + 0.24 / 12; const pay = Math.min(d.cc, Math.max(0, m.cash - 1000)); d.cc -= pay; m.cash -= pay; }
  if (m.cash < 0) {
    const need = -m.cash;
    if (m.hysa > 0) { const t = Math.min(m.hysa, need); m.hysa -= t; m.cash += t; }
  }
  if (m.cash < 0 && holdValue(g) > 0) {
    // sell investments before borrowing
    const need = -m.cash;
    for (const id of Object.keys(m.hold)) { if (m.cash >= 0) break; trade(g, id, -(need * 1.02)); }
    if (!g.flags.soldToCover) { g.flags.soldToCover = 1; log(g, "money", "You run short of cash and have to sell investments to cover bills, whatever the market is doing that month."); }
  }
  if (m.cash < 0) {
    d.cc += -m.cash; m.cash = 0;
    if (!g.flags.ccWarned) { g.flags.ccWarned = 1; log(g, "money", "You spend more than you have. The difference lands on your credit card at 24% APR."); }
  }
  const limit = clamp(annualIncome(g) * 0.3, 4000, 120000) * (m.creditScore > 700 ? 1 : 0.6);
  if (d.cc > limit) {
    const excess = d.cc - limit * 0.5;
    d.cc = limit * 0.5;
    const col = d.other.find(o => o.name === "Debt in collections");
    if (col) { col.bal += excess; col.pay = col.bal / 36; } else d.other.push({ name: "Debt in collections", bal: excess, rate: 0.08, pay: excess / 36 });
    m.creditScore = Math.max(300, m.creditScore - 90);
    g.flags.distress = g.month;
    log(g, "money", `Your cards are maxed out. ${fmt(excess)} goes to a collections agency. Your credit score crashes.`);
  }
  // HYSA interest
  const hi = m.hysa * hysaRate(E) / 1200; m.hysa += hi; g.ytd.other += hi;
  // 401k and IRA returns (age-based mix)
  const eqW = clamp((110 - age(g)) / 100, 0.4, 0.9);
  m.k401 *= 1 + eqW * E.eqLast + (1 - eqW) * E.bondLast;
  m.ira *= 1 + 0.9 * E.eqLast + 0.1 * E.bondLast;
  // home value
  if (m.home) m.home.value = m.home.value * (E.homes[m.home.city] / (m.home.lastIdx || E.homes[m.home.city]));
  if (m.home) m.home.lastIdx = E.homes[m.home.city];
  // rentals
  m.rentals.forEach(r => {
    r.value *= E.homes[r.city] / (r.lastIdx || E.homes[r.city]); r.lastIdx = E.homes[r.city];
    const rent = r.rent * cpi * (rng.chance(0.04) ? 0 : 1);
    const interest = r.loan * r.rate / 12;
    const pay = r.loanPay; r.loan = Math.max(0, r.loan - (pay - interest));
    const net = rent - pay - r.value * 0.02 / 12 - r.value * 0.012 / 12;
    m.cash += net; g.ytd.other += Math.max(0, rent - interest - r.value * 0.032 / 12 - r.value / 27.5 / 12);
    r.lastNet = net;
  });
  // dividends on index fund (~1.4%/yr) and stocks
  const div = holdValue(g) * 0.014 / 12; m.cash += div; g.ytd.other += div;
  if (g.flags.advisor) { const fee = (holdValue(g) + m.ira) * 0.01 / 12; m.cash -= fee; g.lastSpend.advisor = fee; }
  // credit score
  m.creditScore = clamp(Math.round(m.creditScore + (d.cc > 0 ? -2 : 1.2) + traitMods(g).credit), 300, 850);
  // April: tax bill or refund for last year
  if (g.month % 12 === 3 && m.taxDue) {
    if (m.taxDue > 0) { takeCash(g, m.taxDue); log(g, "money", `Tax day. You owe ${fmt(m.taxDue)} more to the IRS for last year${m.taxNote}.`); }
    else { m.cash += -m.taxDue; log(g, "money", `Tax refund: ${fmt(-m.taxDue)}. It was your own money all along, lent to the government at 0%.`); }
    m.taxDue = 0;
  }
}

function lifeMonth(g, rng) {
  const L = g.life, p = g.p;
  // happiness drivers with hedonic adaptation
  const tm = traitMods(g);
  const lsH = LIFESTYLE[L.lifestyle].happy;
  const target = 55 + tm.happy + HOUSING[L.housing === "own" ? "nice" : L.housing].happy * (L.housing === "roommates" || L.housing === "parents" ? tm.frugalPain : 1) + (lsH < 0 ? lsH * tm.frugalPain : lsH * (1 - L.hedonic) * tm.lifestyleJoy) + CARS[L.car].happy
    + (L.rel === "married" ? 6 : L.rel === "dating" ? 3 : 0) + Math.min(3, L.kids.length) * 2 + L.pets.length * 1.5
    - (p.stress - 40) / 6 + (p.health - 70) / 10 + (liquid(g) > 6 * monthlyBurn(g) ? 3 : liquid(g) < monthlyBurn(g) ? -5 : 0) - (g.m.debt.cc > 2000 ? 5 : 0);
  p.happy = clamp(p.happy + (target - p.happy) * 0.08 + rng.normal(0, 1), 0, 100);
  L.hedonic = clamp(L.hedonic + 0.01, 0, 0.75); // you get used to luxury
  // stress and health drift toward levels set by your life, instead of piling up forever
  const hours = g.job ? (p.hours || 50) : 0;
  const stressTarget = 22 + (g.job ? Math.max(0, hours - 42) * 1.1 * (p.jobStress || 1) : (g.p.school_ ? 25 : 18 + Math.min(25, (p.unemployedM || 0) * 2.5)))
    + (g.m.debt.cc > 3000 ? 8 : 0) + (g.flags.distress && g.month - g.flags.distress < 12 ? 10 : 0) + Math.min(3, L.kids.length) * 3
    + (liquid(g) < monthlyBurn(g) ? 8 : 0) - (L.rel === "married" ? 3 : 0) + (p.studying ? 6 : 0) + tm.stressTarget;
  p.stress = clamp(p.stress + (Math.min(97, stressTarget) - p.stress) * 0.15 + rng.normal(0, 1), 0, 100);
  const healthTarget = 80 - Math.max(0, hours - 55) * 0.6 - Math.max(0, p.stress - 65) * 0.35 - Math.max(0, age(g) - 45) * 0.45 - (L.lifestyle === "baller" ? 4 : 0) + (g.flags.fitness ? 6 : 0) + tm.healthTarget;
  p.health = clamp(p.health + (healthTarget - p.health) * 0.03 + rng.normal(0, 0.4), 0, 100);
  if (p.stress > 85) p.burnout = (p.burnout || 0) + 1; else p.burnout = Math.max(0, (p.burnout || 0) - 0.5);
  L.kids.forEach(k => k.ageM++);
  if (L.partner) {
    L.partner.happy = clamp((L.partner.happy ?? 65) + tm.partner + (g.job ? -Math.max(0, rankInfo(g).hours + EFFORT[L.effort].hours - 60) / 15 : 0.2) + (p.happy - 55) / 40 + rng.normal(0, 1), 0, 100);
    if (L.rel === "married" && L.partner.job) L.partner.income *= 1 + g.E.inflation / 1200 + 0.0015;
  }
  L.parents.health = clamp(L.parents.health - 0.08 - Math.max(0, age(g) - 40) * 0.006 + rng.normal(0, 0.3), 0, 100);
}

function monthlyBurn(g) { const s = g.lastSpend || {}; return Object.values(s).reduce((a, b) => a + (b || 0), 0) || 3000; }
export { monthlyBurn };

function sideMonth(g, rng) {
  const E = g.E;
  g.side = g.side.filter(s => {
    if (s.kind === "biz") {
      const cyc = { recession: 0.85, crisis: 0.75, boom: 1.08, bubble: 1.1 }[E.regime] || 1;
      const mgr = g.job && g.job.careerId === "smallbiz" ? 1 : 0.85;
      const rev = s.revenue * cyc * (1 + rng.normal(0, 0.06)) * mgr;
      const profit = rev * s.margin * (g.life.effort === "grind" && g.job?.careerId === "smallbiz" ? 1.15 : 1);
      s.revenue *= 1 + E.inflation / 1200 + (g.job?.careerId === "smallbiz" ? (g.p.skills.leadership - 40) / 6000 : -0.001);
      s.value = s.revenue * 12 * 0.9;
      s.income = profit; g.m.cash += profit; g.ytd.wages += profit; withhold(g);
      return true;
    }
    if (s.kind === "angel") {
      s.value *= 1 + E.eqLast * 1.8 + rng.normal(0, 0.03);
      if (rng.chance(0.006)) { const x = s.cost * rng.float(5, 40); g.m.cash += x; g.ytd.gains += x - s.cost * 0.2; log(g, "money", `One of your angel bets is acquired. You turn a small check into ${fmt(x)}.`); s.value *= 0.8; }
      if (rng.chance(0.01)) { s.value *= 0.75; }
      return s.value > 100;
    }
    if (s.kind === "f529") { g.m.cash -= s.contrib; s.value = (s.value + s.contrib) * (1 + 0.7 * E.eqLast + 0.3 * E.bondLast); return true; }
    if (s.kind === "expense") { g.m.cash -= s.cost * (1 + g.E.inflation / 1200); s.cost *= 1 + g.E.inflation / 1200; return true; }
    if (s.kind === "income") {
      if (s.months != null) { s.months--; if (s.months <= 0) { log(g, "life", `${s.name} winds down.`); return false; } }
      const inc = s.income * (1 + rng.normal(0, s.vol || 0.1));
      g.m.cash += inc; g.ytd.wages += inc; withhold(g);
      g.p.stress = clamp(g.p.stress + (s.stress || 0), 0, 100);
      if (s.grow) { if (!s.cap) s.cap = Math.abs(s.income) * 12; s.income *= 1 + s.grow * (1 - s.income / s.cap) + (rng.chance(0.02) ? -0.25 : 0); }
      return true;
    }
    return true;
  });
}

function studyMonth(g, rng) {
  const st = g.p.studying;
  if (st) {
    st.left--;
    g.p.stress = clamp(g.p.stress + 1.2, 0, 100);
    if (st.left <= 0) {
      const c = CREDENTIALS[st.id];
      const p = c.pass + (g.p.skills.analysis - 40) / 250 + (g.life.effort === "coast" ? 0.05 : g.life.effort === "grind" ? -0.06 : 0);
      if (rng.chance(clamp(p, 0.1, 0.97))) {
        g.p.creds[st.id] = g.month; log(g, "career", `You pass the ${c.name}.`);
        g.p.rep += 2; skillGain(g, "analysis", 3);
        if (st.id === "fsa" && g.job?.careerId === "actuary" && g.job.rank === 1) g.flags.promoReady = 1;
      } else {
        log(g, "career", `You fail the ${c.name}. ${c.pass < 0.55 ? "Most people do, the first time." : ""}`);
        g.flags["failed_" + st.id] = (g.flags["failed_" + st.id] || 0) + 1;
      }
      g.p.studying = null;
    }
  }
  const sc = g.p.school_;
  if (sc) {
    sc.left--;
    const c = CREDENTIALS[sc.id];
    if (c.stipend) { const s = c.stipend * g.E.cpi / 1.025 / 12; g.m.cash += s; g.ytd.wages += s; }
    skillGain(g, sc.id === "phd" ? "analysis" : sc.id === "jd" ? "analysis" : "leadership", 0.6);
    g.p.network += sc.id === "mba" ? 0.9 : 0.25;
    if (sc.left <= 0) {
      g.p.creds[sc.id] = g.month; g.p.school_ = null;
      log(g, "career", `You finish the ${c.name}.`);
      if (sc.id === "jd") { g.p.studying = { id: "bar", left: 3, total: 3 }; log(g, "career", "Next: the bar exam."); }
      g.offers.push(...recruitingOffers(g, rng, true));
    }
  }
}

function jobMarketMonth(g, rng) {
  g.offers = g.offers.filter(o => o.expires >= g.month);
  // application results
  const done = [];
  g.apps.forEach(a => {
    if (g.month - a.month < 1) return;
    done.push(a);
    const c = CAREER_BY_ID[a.careerId];
    const fit = jobFit(g, c, { city: a.city });
    if (rng.chance(fit.p)) {
      g.offers.push(makeOffer(g, rng, c, fit.rank, a.city, "Application"));
      log(g, "career", `Offer: ${c.ranks[fit.rank].t}, ${c.name}.`);
    } else log(g, "career", `Rejected by ${c.name} firms${g.E.regime === "recession" || g.E.regime === "crisis" ? ". Nobody is hiring" : ""}.`);
  });
  g.apps = g.apps.filter(a => !done.includes(a));
  // headhunters call people who are doing well
  const pHH = (g.job ? 0.03 + g.p.rep / 1500 + g.p.network / 2500 + (g.job.perf > 70 ? 0.03 : 0) : 0.02) + (g.flags.looking ? 0.05 : 0) + traitMods(g).headhunt;
  if (rng.chance(pHH) && g.offers.length < 4) {
    const cur = g.job ? g.job.careerId : null;
    const cands = CROSSOVERS.filter(x => x[0] === cur).map(x => CAREER_BY_ID[x[1]]);
    if (cur) cands.push(CAREER_BY_ID[cur], CAREER_BY_ID[cur]);
    const c = cands.length ? rng.pick(cands) : rng.pick(CAREERS.filter(x => !x.special));
    const fit = jobFit(g, c);
    if (fit.p > 0) {
      let rank = fit.rank;
      if (c.id === cur) rank = Math.min(c.ranks.length - 1, g.job.rank + (rng.chance(0.35) ? 1 : 0));
      const city = c.cities ? (c.cities.includes(g.city) && rng.chance(0.6) ? g.city : rng.pick(c.cities)) : g.city;
      const o = makeOffer(g, rng, c, rank, city, "Headhunter");
      if (g.job && c.id === cur) o.salary = Math.max(o.salary, roundTo(g.job.salary * rng.float(1.08, 1.25), 500));
      if (c.id === cur && g.job && o.firm === g.job.firm) o.firm = rng.pick(FIRMS[c.firm].filter(f => f !== g.job.firm)) || o.firm;
      g.offers.push(o);
      log(g, "career", `A headhunter calls about a ${c.ranks[rank].t} role (${c.name}) at ${o.firm} in ${city}.`);
    }
  }
}

function yearEnd(g, rng) {
  const E = g.E;
  // bonus + review, paid in December for simplicity
  if (g.job) {
    const c = career(g), j = g.job, rk = rankInfo(g);
    const env = { expansion: 1, boom: 1.25, bubble: 1.4, slowdown: 0.75, recession: 0.45, crisis: 0.2, recovery: 0.85, stagflation: 0.7 }[E.regime];
    const envAdj = 1 - (1 - env) * c.cyc;
    let bonus = 0;
    const partYear = Math.min(1, j.mAtFirm / 12);
    if (rk.bonus[1] > 0) {
      const pctB = (rk.bonus[0] + (rk.bonus[1] - rk.bonus[0]) * clamp(j.perf / 100, 0, 1)) / 100;
      bonus = j.salary * pctB * Math.max(0.05, envAdj) * partYear;
    }
    if (rk.pnlShare) bonus = Math.max(0, j.ytdPnl) * rk.pnlShare;
    if (c.pay === "politics") bonus = 0;
    if (bonus > 0) {
      bonus = roundTo(bonus, 100);
      const deferred = bonus > 300000 ? bonus * 0.3 : 0;
      g.m.cash += bonus - deferred; g.ytd.wages += bonus - deferred; withhold(g);
      if (deferred) { g.m.debt.other; g.flags.deferred = (g.flags.deferred || []); g.flags.deferred.push({ amt: deferred, m: g.month + 36 }); }
      log(g, "money", `Year-end bonus: ${fmt(bonus)}${deferred ? ` (${fmt(deferred)} of it deferred for 3 years, forfeited if you leave)` : ""}. ${envAdj < 0.7 ? "Bonuses are way down across the industry." : envAdj > 1.15 ? "A banner year for the whole industry." : ""}`);
    }
    j.ytdPnl = 0;
    if (j.book) j.book *= j.perf > 65 ? 1.3 : j.perf < 40 ? 0.7 : 1;
    // review
    const review = j.perf >= 80 ? "Top performer" : j.perf >= 62 ? "Strong" : j.perf >= 40 ? "Meets expectations" : j.perf >= 25 ? "Below expectations" : "Needs improvement";
    j.reviews.push(review);
    const maxRank = c.ranks.length - 1;
    const needMonths = rk.years * 12;
    const reqOk = !(c.ranks[j.rank + 1]?.req) || hasCred(g, c.ranks[j.rank + 1].req);
    if (j.rank < maxRank && j.mInRank >= needMonths - 2 && j.perf >= 48 && reqOk && c.pay !== "politics" && c.id !== "founder") {
      const pPromo = clamp(0.32 + traitMods(g).promo + (j.perf - 48) / 45 + g.p.rep / 400 + (g.flags.mentorActive ? 0.1 : 0) + Math.max(0, j.mInRank - needMonths) / 60 - (j.rank >= maxRank - 1 ? 0.2 : 0), 0.05, 0.95);
      if (rng.chance(pPromo)) promote(g, rng);
      else log(g, "career", `Review: ${review}. Promotion passed over this year. "${rng.pick(["Next year is your year.", "It's a numbers thing, not a you thing.", "We need to see more leadership.", "The committee wanted one more cycle."])}"`);
    } else if (j.rank < maxRank && !reqOk && j.mInRank >= needMonths) {
      log(g, "career", `Review: ${review}. You cannot be promoted without the ${CREDENTIALS[c.ranks[j.rank + 1].req].name}.`);
    } else log(g, "career", `Annual review: ${review}.`);
    if (j.perf < 30) {
      j.warn++;
      if (j.warn >= 2 && !c.own) { log(g, "career", "A second bad review. HR schedules a 15-minute meeting with no agenda. You are fired."); endJob(g, "Fired for performance"); }
      else if (!c.own) log(g, "career", "You are put on a performance improvement plan (PIP). Another bad year and you are out.");
    } else j.warn = 0;
    // up or out
    if (g.job && ["ib", "consult", "law", "boutique", "audit"].includes(c.id) && j.rank < maxRank - 1 && j.mInRank > needMonths * 2 + 12) {
      log(g, "career", `It is made clear you are not on track. In an up-or-out culture, that means it is time to find something else. You get 6 months.`);
      g.flags.outplace = g.month + 6;
    }
  }
  if (g.flags.outplace && g.month >= g.flags.outplace && g.job) { endJob(g, "Counseled out"); g.flags.outplace = null; }
  // deferred comp release
  if (g.flags.deferred) g.flags.deferred = g.flags.deferred.filter(d => { if (g.month >= d.m && g.job) { g.m.cash += d.amt; g.ytd.wages += d.amt; withhold(g); log(g, "money", `${fmt(d.amt)} of deferred bonus vests.`); return false; } return g.job ? true : false; });

  // taxes: settle capital gains, other income, and mortgage interest deduction
  const o = taxOpts(g);
  const ordinary = g.ytd.wages + g.ytd.partnerWages + g.ytd.other - g.ytd.pretax;
  const ordTax = incomeTax(g.ytd.wages + g.ytd.partnerWages + g.ytd.other, { ...o, pretax: g.ytd.pretax }).total;
  const otherTax = ordTax - incomeTax(g.ytd.wages + g.ytd.partnerWages, { ...o, pretax: g.ytd.pretax }).total;
  const cg = capGainsTax(Math.max(-3000, g.ytd.gains), ordinary, o);
  let mortDed = 0;
  if (g.ytd.mortInt) { const itemized = g.ytd.mortInt + Math.min(40000, ordinary * 0.08); const std = (o.married ? 32200 : 16100) * o.idx; if (itemized > std) mortDed = (itemized - std) * 0.3; }
  g.m.taxDue = Math.round(otherTax + Math.max(0, cg) - mortDed + (g.ytd.gains < 0 ? Math.max(-3000, g.ytd.gains) * 0.3 : 0));
  g.m.taxNote = g.ytd.gains > 1000 ? ", mostly on investment gains" : g.ytd.other > 2000 ? " on interest, dividends and side income" : "";
  g.yearly.push({ y: year(g), age: age(g), wages: Math.round(g.ytd.wages), tax: Math.round(g.ytd.withheld + g.m.taxDue), nw: Math.round(netWorth(g)), title: title(g), regime: E.regime });
  g.ytd.mortInt = 0;
}

export function promote(g, rng) {
  const c = career(g), j = g.job;
  if (j.rank >= c.ranks.length - 1) return;
  j.rank++; j.mInRank = 0;
  const newBase = salaryFor(g, c, j.rank, rng);
  j.salary = Math.max(newBase, roundTo(j.salary * 1.1, 500));
  if (c.pay === "pnl" && c.ranks[j.rank].pnlShare && !j.book) j.book = 150e6;
  if (c.rsu || c.ranks[j.rank].rsu) grantRsu(g, c, j.rank);
  g.p.rep += 4; g.p.happy = clamp(g.p.happy + 8, 0, 100);
  log(g, "career", `Promoted to ${c.ranks[j.rank].t}. New base salary ${fmt(j.salary, { full: true })}.`);
}

function updateTheme(g) {
  const nw = netWorth(g);
  const rk = g.job ? g.job.rank / Math.max(1, career(g).ranks.length - 1) : 0;
  let t = 0;
  if (nw > 250000 || rk >= 0.4) t = 1;
  if (nw > 2e6 || rk >= 0.75) t = 2;
  if (nw > 15e6) t = 3;
  if (t > g.theme) { g.theme = t; g.themeUp = true; }
}

function checkEnd(g, rng) {
  const a = age(g);
  const deathP = a < 50 ? 0.00008 : a < 65 ? 0.0004 : a < 75 ? 0.0012 : 0.003;
  if (rng.chance(deathP * (g.p.health < 30 ? 6 : g.p.health < 50 ? 2 : 1))) return endGame(g, "death");
  if (g.p.health <= 0) return endGame(g, "death");
  if (a >= 80) return endGame(g, "retired");
}

export function serveTime(g, months) {
  const rng = rngOf(g);
  if (g.job) endJob(g, "Convicted");
  g.flags.barred = 1; g.flags.blacklisted = 1; g.flags.felon = 1;
  log(g, "life", `You are sentenced to ${Math.round(months / 12 * 10) / 10} years in federal prison.`);
  if (g.life.rel === "married" && rng.chance(0.55)) { log(g, "life", `${g.life.partner.name} files for divorce while you are inside.`); g.life.rel = "divorced"; g.life.partner = null; g.m.cash *= 0.5; g.m.k401 *= 0.5; }
  if (g.m.home) { g.m.cash += g.m.home.value * 0.94 - (g.m.debt.mortgage?.bal || 0); g.m.home = null; g.m.debt.mortgage = null; }
  g.life.housing = "parents"; g.life.lifestyle = "frugal"; g.life.car = "none"; g.m.debt.car = null;
  for (let i = 0; i < months; i++) {
    g.month++; g.p.ageM++;
    stepEconomy(g.E, rng, g.month);
    g.m.k401 *= 1 + 0.8 * g.E.eqLast; g.m.ira *= 1 + 0.9 * g.E.eqLast;
    g.m.hysa *= 1 + hysaRate(g.E) / 1200;
    if (g.m.debt.student) g.m.debt.student.bal *= 1 + g.m.debt.student.rate / 12;
    g.m.debt.other.forEach(o => (o.bal *= 1 + o.rate / 12));
    g.life.kids.forEach(k => k.ageM++);
    if (g.month % 12 === 0) g.ytd = { wages: 0, pretax: 0, withheld: 0, gains: 0, partnerWages: 0, other: 0 };
    snapshot(g);
  }
  g.p.happy = 30; g.p.stress = 60; g.p.health = clamp(g.p.health - 10, 10, 100); g.p.rep = 0; g.p.network = Math.max(0, g.p.network * 0.4);
  g.side = g.side.filter(s => s.kind !== "income" && s.kind !== "expense");
  g.offers = []; g.apps = []; g.inbox = [];
  log(g, "life", `You are released at ${age(g)}. Your record follows you to every job application. You start over.`);
}

export function endGame(g, kind) {
  if (kind === "prison") return serveTime(g, 12 + Math.floor(rngOf(g).next() * 60));
  if (g.ended) return;
  g.ended = { kind, month: g.month, age: age(g), nw: netWorth(g), title: title(g) };
  log(g, "life", kind === "death" ? "Your story ends here." : kind === "prison" ? "The doors close behind you." : "You retire.");
}

export function retire(g) {
  if (age(g) < 30) return "Too young to retire.";
  if (g.job) endJob(g, "Retired");
  endGame(g, "retired");
  return "Retired.";
}

// Side paths you can start yourself from the Life tab
export const SIDE_PATHS = [
  { id: "rental", name: "Buy a rental property", desc: "A duplex with 25% down. Rent covers the mortgage, barely. You're the landlord.", need: g => 120000 * g.E.cpi / 1.025 },
  { id: "angel", name: "Angel invest $25k", desc: "Back a startup. Most go to zero. A few return 50x.", need: () => 25000 },
  { id: "newsletter", name: "Start a paid newsletter", desc: "Write on weekends. Most never earn much. A few do.", need: () => 0 },
  { id: "bizside", name: "Buy a small business (keep your job)", desc: "An SBA loan for 90%. A hired manager runs it for thinner margins.", need: g => 90000 * g.E.cpi / 1.025 },
  { id: "tutor", name: "Tutor on weekends", desc: "Steady extra cash. Costs you your Saturdays.", need: () => 0 },
];
export function startSide(g, id) {
  const rng = rngOf(g), cpi = g.E.cpi / 1.025;
  const sp = SIDE_PATHS.find(x => x.id === id);
  if (!sp) return "";
  if (liquid(g) < sp.need(g)) return `You need about ${fmt(sp.need(g))} available first.`;
  if (id === "rental") {
    const v = g.E.homes[g.city] * 420000 * 1.025 * (CITIES[g.city].home / 600000) ** 0.6;
    takeCash(g, v * 0.28);
    const loan = v * 0.75, r = (g.E.mortgage + 0.75) / 1200;
    g.m.rentals.push({ city: g.city, value: v, loan, rate: r * 12, loanPay: loan * r / (1 - Math.pow(1 + r, -360)), rent: v * 0.0068, lastIdx: g.E.homes[g.city] });
    log(g, "money", `You buy a rental property in ${g.city} for ${fmt(v)}: 25% down plus closing costs, mortgage at ${(g.E.mortgage + 0.75).toFixed(2)}% (investment properties cost more to borrow for).`);
    return "You're a landlord now.";
  }
  if (id === "angel") {
    takeCash(g, 25000);
    const a = g.side.find(x => x.kind === "angel");
    if (a) { a.value += 25000; a.cost += 25000; } else g.side.push({ id: "angel", kind: "angel", name: "Angel investments", value: 25000, cost: 25000 });
    log(g, "money", "You write a $25,000 check to a startup.");
    return "Invested.";
  }
  if (id === "newsletter") {
    if (g.side.some(x => x.id === "news")) return "You already write one.";
    g.side.push({ id: "news", kind: "income", name: "Paid newsletter", income: 150 * cpi, cap: rng.float(800, 5000) * (rng.chance(0.1) ? 5 : 1) * cpi, grow: 0.06, vol: 0.2, stress: 0.5 });
    log(g, "life", "You launch a paid newsletter.");
    return "Launched.";
  }
  if (id === "tutor") {
    if (g.side.some(x => x.id === "tutor2")) return "You already tutor.";
    g.side.push({ id: "tutor2", kind: "income", name: "Weekend tutoring", income: 700 * cpi, vol: 0.1, stress: 0.4 });
    return "You start tutoring on Saturdays.";
  }
  if (id === "bizside") {
    if (g.side.some(x => x.kind === "biz")) return "You already own a business.";
    const price_ = roundTo(rng.float(500000, 900000) * g.E.cpi, 5000);
    takeCash(g, price_ * 0.1);
    g.m.debt.other.push({ name: "SBA business loan", bal: price_ * 0.9, rate: g.E.fedRate / 100 + 0.0575, pay: Math.round(price_ * 0.9 * 0.0118) });
    const type = rng.pick(["car wash", "laundromat", "landscaping company", "self-storage facility", "pest control company"]);
    g.side.push({ id: "biz", name: `Your ${type}`, kind: "biz", value: price_, revenue: price_ * 0.075, margin: 0.17, type });
    log(g, "money", `You buy a ${type} for ${fmt(price_)} with an SBA loan and hire a manager.`);
    return "You own a business.";
  }
  return "";
}
export function stopSide(g, idx) {
  const s_ = g.side[idx]; if (!s_) return;
  if (s_.kind === "biz") { const loan = g.m.debt.other.filter(d => /SBA|Expansion/.test(d.name)).reduce((a, d) => a + d.bal, 0); g.m.debt.other = g.m.debt.other.filter(d => !/SBA|Expansion/.test(d.name)); const price_ = s_.revenue * 12 * s_.margin * 4; g.m.cash += price_ - loan; g.ytd.gains += Math.max(0, price_ - s_.value * 0.8); log(g, "money", `You sell ${s_.name} for ${fmt(price_)}.`); }
  else if (s_.kind === "angel") { log(g, "money", "Angel stakes are illiquid. You hold them until the companies sell or fail."); return; }
  else log(g, "life", `You stop: ${s_.name}.`);
  g.side.splice(idx, 1);
}
export function sellRentals(g) {
  let net = 0; g.m.rentals.forEach(r => { net += r.value * 0.94 - r.loan; g.ytd.gains += Math.max(0, r.value * 0.94 - r.value * 0.8); });
  g.m.rentals = []; g.m.cash += net;
  log(g, "money", `You sell your rental properties and net ${fmt(net)} before taxes.`);
}

export function save(g) { return JSON.stringify(g); }
export function load(s) { return JSON.parse(s); }
