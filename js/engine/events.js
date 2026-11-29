// Event engine: templates with slots, conditions and choices. Nothing repeats:
// each template fires once per life, and repeatable "generator" templates use a
// unique key built from their remixed slots, so the exact same event never returns.
import { ALL_EVENTS } from "../data/events/index.js";
import { fmt, clamp, fill } from "./util.js";
import * as G from "./game.js";
import { FIRST, LAST, PRIV_A, PRIV_B, CITIES, COMPANIES, SECTORS } from "../data/world.js";
import { CAREER_BY_ID, CREDENTIALS } from "../data/careers.js";

const BY_ID = Object.fromEntries(ALL_EVENTS.map(e => [e.id, e]));
export const EVENT_COUNT = ALL_EVENTS.length;

export function helper(g, rng) {
  const h = {
    g, rng, fmt, E: g.E,
    get age() { return G.age(g); },
    get job() { return g.job; },
    get cid() { return g.job ? g.job.careerId : null; },
    get rank() { return g.job ? g.job.rank : -1; },
    get maxRank() { return g.job ? G.career(g).ranks.length - 1 : 0; },
    get title() { return G.title(g); },
    get firm() { return g.job ? g.job.firm : "your old firm"; },
    get salary() { return g.job ? g.job.salary : 0; },
    get income() { return G.annualIncome(g); },
    get nw() { return G.netWorth(g); },
    get liquid() { return G.liquid(g); },
    get cash() { return g.m.cash; },
    get married() { return g.life.rel === "married"; },
    get single() { return g.life.rel === "single" || g.life.rel === "divorced"; },
    get kids() { return g.life.kids.length; },
    get city() { return g.city; },
    get regime() { return g.E.regime; },
    get bad() { return ["recession", "crisis", "stagflation"].includes(g.E.regime); },
    get good() { return ["boom", "bubble", "expansion"].includes(g.E.regime); },
    get partner() { return g.life.partner ? g.life.partner.name : "your partner"; },
    get year() { return G.year(g); },
    inCareer: (...ids) => !!g.job && ids.includes(g.job.careerId),
    tag: t => !!g.job && G.career(g).tags.includes(t),
    expY: t => G.expYears(g, t),
    money(n) { if (n < 0) G.takeCash(g, -n); else g.m.cash += n; return n; },
    income_(n) { g.m.cash += n; g.ytd.wages += n; G.withhold(g); },
    gain(n) { g.m.cash += n; g.ytd.gains += n; },
    stat(k, d) { g.p[k] = clamp((g.p[k] || 0) + d, 0, k === "rep" || k === "network" ? 200 : 100); },
    skill(k, d) { g.p.skills[k] = clamp(g.p.skills[k] + d, 0, 100); },
    perf(d) { if (g.job) g.job.perf = clamp(g.job.perf + d, 0, 100); },
    flag(k, v = 1) { g.flags[k] = v; },
    has(k) { return !!g.flags[k]; },
    cred: k => !!g.p.creds[k],
    chance: p => rng.chance(p),
    pick: a => rng.pick(a),
    between: (a, b) => rng.float(a, b),
    int: (a, b) => rng.int(a, b),
    person: () => rng.pick(FIRST) + " " + rng.pick(LAST),
    first: () => rng.pick(FIRST),
    co: () => rng.pick(PRIV_A) + " " + rng.pick(PRIV_B),
    stock: () => { const s = rng.pick(Object.values(g.E.stocks).filter(x => x.alive)); return s; },
    log: (k, t) => G.log(g, k, t),
    mark(type, who, extra = {}) { g.marks = g.marks || []; g.marks.push({ type, who, m: g.month, ...extra }); if (g.marks.length > 200) g.marks.shift(); },
    fire(reason, text) { if (g.job) { G.log(g, "career", text); G.endJob(g, reason); } },
    promote() { if (g.job) G.promote(g, rng); },
    addSide(s) { g.side.push(s); },
    addDebt(name, bal, rate, months) { g.m.debt.other.push({ name, bal, rate, pay: bal * (rate / 12) / (1 - Math.pow(1 + rate / 12, -months)) }); },
    hold(id, dollars) { return G.trade(g, id, dollars); },
    end(kind) { G.endGame(g, kind); },
    cpi: () => g.E.cpi / 1.025,
    r: n => Math.round(n / 100) * 100,
    k: n => Math.round(n / 1000) * 1000,
  };
  return h;
}

function eligible(g, h, e) {
  if (e.repeat) { if ((g.counters["ev_" + e.id] || 0) >= e.repeat) return false; if (e.gap && g.flags["evlast_" + e.id] && g.month - g.flags["evlast_" + e.id] < e.gap) return false; }
  else if (g.used[e.id]) return false;
  if (e.minAge && h.age < e.minAge) return false;
  if (e.maxAge && h.age > e.maxAge) return false;
  if (e.job === true && !g.job) return false;
  if (e.job === false && g.job) return false;
  if (e.careers && !(g.job && e.careers.includes(g.job.careerId))) return false;
  if (e.after && g.month < e.after) return false;
  if (e.needs && !g.flags[e.needs]) return false;
  try { return !e.when || !!e.when(g, h); } catch (err) { console.warn("event when error", e.id, err); return false; }
}

export function rollEvents(g, rng) {
  if (g.ended) return;
  const h = helper(g, rng);
  // forced story beats come first
  const forced = ALL_EVENTS.filter(e => e.forced && eligible(g, h, e));
  let n = forced.length ? 0 : rng.chance(0.62) ? 1 : 0;
  if (rng.chance(0.14)) n++;
  if (g.month <= 2) n = 1;
  const picks = forced.slice(0, 1);
  for (let i = 0; i < n; i++) {
    const pool = ALL_EVENTS.filter(e => !e.forced && eligible(g, h, e) && !picks.includes(e));
    const e = rng.weighted(pool, x => (x.w ?? 1) * (x.cat && g.job && x.careers ? 1.6 : 1));
    if (e) picks.push(e);
  }
  for (const e of picks) {
    const ctx = e.ctx ? e.ctx(g, h) : {};
    if (ctx === null) continue;
    Object.assign(ctx, baseCtx(g, h), ctx);
    if (e.repeat) {
      const key = e.id + ":" + (e.key ? e.key(ctx) : JSON.stringify(ctx).slice(0, 80));
      if (g.used[key]) continue;
      g.used[key] = 1;
      g.counters["ev_" + e.id] = (g.counters["ev_" + e.id] || 0) + 1;
      g.flags["evlast_" + e.id] = g.month;
    } else g.used[e.id] = 1;
    if (!e.choices || !e.choices.length) {
      // passive event: apply immediately and log
      const res = e.fx ? e.fx(g, h, ctx) : "";
      const text = fill(typeof e.text === "function" ? e.text(ctx, g, h) : e.text, ctx);
      G.log(g, e.cat || "life", text + (res ? " " + res : ""));
      g.inbox.push({ id: e.id, ctx, passive: true, text: text + (res ? " " + res : ""), title: fill(e.title, ctx) });
      continue;
    }
    g.inbox.push({ id: e.id, ctx });
  }
}

function baseCtx(g, h) {
  return {
    mentor: g.npc.mentor, rival: g.npc.rival, friend: g.npc.friend, friend2: g.npc.friend2, sibling: g.npc.sibling,
    partner: h.partner, firm: h.firm, city: g.city, title: h.title, boss: g.npc.boss || (g.npc.boss = h.person()),
    me: g.p.first, year: h.year,
  };
}

export function viewEvent(g, item) {
  if (item.passive) return { title: item.title, text: item.text, choices: [{ t: "OK", i: -1 }] };
  const e = BY_ID[item.id];
  if (!e) return { title: "", text: "", choices: [{ t: "OK", i: -1 }] };
  const h = helper(g, G.rngOf(g));
  const ctx = item.ctx;
  const text = fill(typeof e.text === "function" ? e.text(ctx, g, h) : e.text, ctx);
  const safeIf = c => { try { return !c.if || c.if(g, h, ctx); } catch { return false; } };
  const choices = e.choices.map((c, i) => ({ c, i })).filter(({ c }) => safeIf(c)).map(({ c, i }) => ({
    t: fill(typeof c.t === "function" ? c.t(ctx, g, h) : c.t, ctx), i, hint: c.hint ? fill(typeof c.hint === "function" ? c.hint(ctx, g, h) : c.hint, ctx) : null,
  }));
  if (!choices.length) choices.push({ t: "Continue", i: -1 });
  return { title: fill(typeof e.title === "function" ? e.title(ctx, g, h) : e.title, ctx), text, choices, cat: e.cat };
}

export function choose(g, idx) {
  const item = g.inbox[0];
  if (!item) return null;
  g.inbox.shift();
  if (item.passive || idx < 0) return null;
  const e = BY_ID[item.id];
  const rng = G.rngOf(g);
  const h = helper(g, rng);
  const c = e.choices[idx];
  let res = "";
  try { res = c.fx ? c.fx(g, h, item.ctx) || "" : ""; } catch (err) { console.error("event fx error", e.id, err); res = ""; }
  res = fill(res, item.ctx);
  const title = fill(typeof e.title === "function" ? e.title(item.ctx, g, h) : e.title, item.ctx);
  G.log(g, e.cat || "life", `${title}: ${fill(typeof c.t === "function" ? c.t(item.ctx, g, h) : c.t, item.ctx)}. ${res}`);
  return res;
}
