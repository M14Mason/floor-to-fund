// Macro economy + markets. One step = one month.
import { SECTORS, COMPANIES, CITIES } from "../data/world.js";

export const REGIMES = {
  expansion:   { name: "Expansion",   eq: 0.0085, gdp: 2.6, unempTarget: 3.9, infPush: 0.0, vol: 0.034 },
  boom:        { name: "Late-cycle boom", eq: 0.0095, gdp: 3.4, unempTarget: 3.5, infPush: 0.07, vol: 0.033 },
  slowdown:    { name: "Slowdown",    eq: 0.0, gdp: 1.0, unempTarget: 4.6, infPush: 0.0, vol: 0.042 },
  recession:   { name: "Recession",   eq: -0.011, gdp: -1.8, unempTarget: 8.0, infPush: -0.08, vol: 0.055 },
  crisis:      { name: "Financial crisis", eq: -0.028, gdp: -3.5, unempTarget: 9.8, infPush: -0.1, vol: 0.075 },
  recovery:    { name: "Recovery",    eq: 0.02, gdp: 3.0, unempTarget: 5.0, infPush: 0.02, vol: 0.045 },
  stagflation: { name: "Stagflation", eq: -0.004, gdp: 0.2, unempTarget: 6.5, infPush: 0.18, vol: 0.048 },
  bubble:      { name: "Speculative bubble", eq: 0.017, gdp: 3.2, unempTarget: 3.6, infPush: 0.05, vol: 0.04 },
};

// Monthly transition probabilities (rest = stay)
const TRANS = {
  expansion:   [["boom", .012], ["slowdown", .012], ["bubble", .004]],
  boom:        [["slowdown", .03], ["bubble", .012], ["stagflation", .006]],
  bubble:      [["crisis", .03], ["recession", .02]],
  slowdown:    [["recession", .05], ["expansion", .03]],
  recession:   [["recovery", .08], ["crisis", .01]],
  crisis:      [["recession", .1]],
  recovery:    [["expansion", .06]],
  stagflation: [["recession", .05], ["recovery", .015]],
};

export function initEconomy(rng) {
  const sectors = {}; SECTORS.forEach(s => (sectors[s.id] = { lvl: 100, last: 0 }));
  const stocks = {};
  COMPANIES.forEach(([name, tk, sec, q, v]) => {
    stocks[tk] = { name, tk, sec, q, v, price: Math.round(rng.float(20, 220) * 100) / 100, alive: true, last: 0, hist: [] };
  });
  const homes = {}; Object.keys(CITIES).forEach(c => (homes[c] = 1));
  return {
    regime: "expansion", regimeMonths: 18, inflation: 2.7, fedRate: 3.75, unemp: 4.3, gdp: 2.2,
    y10: 4.3, mortgage: 6.2, spread: 1.0, cpi: 1.025, wage: 1.0, eq: 100, fair: 100, eqLast: 0, eqHist: [100],
    bond: 100, bondLast: 0, gold: 100, crypto: 100, cryptoLast: 0, hpi: 1, homes, sectors, stocks,
    nwHist: [], drawdown: 0, peak: 100, shock: null, shockMonths: 0, history: [],
  };
}

const FOMC = [0, 2, 4, 5, 6, 8, 9, 11];

export function stepEconomy(E, rng, month) {
  // Regime transitions
  E.regimeMonths++;
  const opts = TRANS[E.regime];
  let changed = null;
  for (const [to, p] of opts) {
    const press = to === "recession" && E.fedRate > E.inflation + 2 ? 1.6 : 1; // tight money breaks things
    if (rng.chance(p * press * (E.regimeMonths > 6 ? 1 : 0.3))) { changed = to; break; }
  }
  if (E.shock && E.shockMonths > 0) {
    E.shockMonths--;
    if (E.shock.forceRegime && E.regime !== E.shock.forceRegime) changed = E.shock.forceRegime;
    if (E.shockMonths <= 0) E.shock = null;
  }
  if (changed) { E.regime = changed; E.regimeMonths = 0; }
  const R = REGIMES[E.regime];

  // Real economy drifts toward regime targets
  E.unemp += (R.unempTarget - E.unemp) * (E.regime === "recession" || E.regime === "crisis" ? 0.12 : 0.05) + rng.normal(0, 0.05);
  E.unemp = Math.max(3.2, Math.min(14, E.unemp));
  E.gdp += (R.gdp - E.gdp) * 0.2 + rng.normal(0, 0.15);
  const infTarget = 2.4 + 0.35 * (4.4 - E.unemp) + R.infPush * 12 + (E.shock?.inflation || 0);
  E.inflation += (infTarget - E.inflation) * 0.06 + rng.normal(0, 0.08);
  E.inflation = Math.max(-1.5, Math.min(14, E.inflation));

  // Fed: a Taylor-style rule, moved in 25bp steps at meetings
  let fedMove = 0;
  if (FOMC.includes(month % 12)) {
    const target = 2.6 + 1.5 * (E.inflation - 2) - 1.0 * (E.unemp - 4.2) + (E.regime === "crisis" ? -3 : 0);
    const gap = Math.max(0, target) - E.fedRate;
    if (Math.abs(gap) > 0.2) fedMove = Math.sign(gap) * (Math.abs(gap) > 1.5 ? (E.regime === "crisis" ? 0.75 : 0.5) : 0.25);
    E.fedRate = Math.max(0, Math.round((E.fedRate + fedMove) * 100) / 100);
  }
  const oldY10 = E.y10;
  E.y10 += ((E.fedRate * 0.7 + 1.4 + E.inflation * 0.15) - E.y10) * 0.15 + rng.normal(0, 0.07);
  E.y10 = Math.max(0.5, E.y10);
  const dY = E.y10 - oldY10;
  E.mortgage = E.y10 + 1.75 + (E.regime === "crisis" ? 0.8 : 0);
  E.spread += (({ crisis: 5, recession: 3, slowdown: 1.6, stagflation: 2.2 })[E.regime] || 1.0) * 0.15 - E.spread * 0.15;

  // Prices
  E.cpi *= 1 + E.inflation / 1200;
  E.wage *= 1 + Math.max(0, E.inflation + 0.8 - Math.max(0, E.unemp - 5) * 0.4) / 1200;

  // Equity market: regime drift + rate shock + fat-tailed noise
  // stocks are anchored to earnings: fair value grows with inflation plus real growth
  E.fair = (E.fair || 100) * (1 + E.inflation / 1200 + 0.0045);
  let mret = R.eq - dY * 0.04 + rng.normal(0, R.vol) - 0.012 * Math.log(E.eq / E.fair);
  if (rng.chance(0.003)) mret -= rng.float(0.07, 0.16); // rare crash month
  if (E.shock?.eq) mret += E.shock.eq;
  E.eqLast = mret;
  E.eq *= 1 + mret;
  E.peak = Math.max(E.peak, E.eq);
  E.drawdown = E.eq / E.peak - 1;
  E.eqHist.push(Math.round(E.eq * 100) / 100); if (E.eqHist.length > 600) E.eqHist.shift();

  // Sectors
  const cycTilt = { expansion: 0.002, boom: 0.004, bubble: 0.006, slowdown: -0.004, recession: -0.01, crisis: -0.015, recovery: 0.008, stagflation: -0.006 }[E.regime];
  SECTORS.forEach(s => {
    let r = s.beta * mret + (s.cyc - 1) * cycTilt + s.rateSens * dY * 0.03 + rng.normal(0, 0.02);
    if (s.id === "energy" && E.regime === "stagflation") r += 0.01;
    if (E.shock?.sector && E.shock.sector[s.id]) r += E.shock.sector[s.id];
    E.sectors[s.id].lvl *= 1 + r; E.sectors[s.id].last = r;
  });

  // Individual stocks
  Object.values(E.stocks).forEach(st => {
    if (!st.alive) return;
    const sr = E.sectors[st.sec].last;
    let r = sr + (st.q - 0.55) * 0.006 + rng.normal(0, st.v);
    if (month % 3 === 1 && rng.chance(0.33)) r += rng.normal(0, st.v * 1.2); // earnings
    st.last = r;
    st.price = Math.max(0.05, st.price * (1 + r));
    if (st.price < 2 && st.q < 0.5 && (E.regime === "recession" || E.regime === "crisis") && rng.chance(0.08)) { st.alive = false; st.price = 0; st.bankrupt = true; }
    if (st.price > 900) { st.price /= 4; st.split = (st.split || 1) * 4; }
  });

  // Bonds: carry minus duration * yield change
  E.bondLast = E.y10 / 1200 - 6.5 * dY / 100;
  E.bond *= 1 + E.bondLast;
  E.gold *= 1 + (E.inflation - E.fedRate) / 2400 + (E.regime === "crisis" ? 0.012 : 0) + rng.normal(0, 0.035);
  let cr = 0.012 + mret * 2 + rng.normal(0, 0.16) + (E.regime === "bubble" ? 0.05 : 0) - (E.fedRate > 4 ? 0.01 : 0);
  if (rng.chance(0.01)) cr -= 0.4;
  E.cryptoLast = Math.max(-0.75, cr); E.crypto *= 1 + E.cryptoLast;

  // Housing: inflation + small real growth, hurt by mortgage rate jumps and recessions
  const hReal = 0.0008 - Math.max(0, E.mortgage - 6.5) * 0.0006 - (E.regime === "crisis" ? 0.012 : E.regime === "recession" ? 0.004 : 0) + (E.regime === "bubble" ? 0.006 : 0);
  E.hpi *= 1 + E.inflation / 1200 + hReal + rng.normal(0, 0.003);
  Object.keys(E.homes).forEach(c => (E.homes[c] *= 1 + E.inflation / 1200 + hReal + rng.normal(0.0002, 0.004)));

  return { mret, fedMove, regimeChanged: changed };
}

export const hysaRate = E => Math.max(0.05, E.fedRate - 0.45);
export const cdRate = E => Math.max(0.1, E.fedRate - 0.2);
