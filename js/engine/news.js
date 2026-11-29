// Monthly headlines generated from what actually happened in the simulated economy.
import { SECTORS } from "../data/world.js";
import { REGIMES } from "./economy.js";

export function headlines(g, rng, eco) {
  const E = g.E, out = [];
  if (eco.fedMove > 0) out.push(rng.pick([
    `Fed raises rates ${(eco.fedMove * 100).toFixed(0)} bp to ${E.fedRate.toFixed(2)}%, citing ${E.inflation.toFixed(1)}% inflation`,
    `Fed hikes again. Mortgage rates climb to ${E.mortgage.toFixed(2)}%`,
    `"Inflation is too high": Fed lifts rates to ${E.fedRate.toFixed(2)}%`]));
  if (eco.fedMove < 0) out.push(rng.pick([
    `Fed cuts rates to ${E.fedRate.toFixed(2)}% as unemployment hits ${E.unemp.toFixed(1)}%`,
    `Fed eases: savers earn less, borrowers cheer`,
    `Rate cut sends homebuilders and tech stocks higher`]));
  if (eco.regimeChanged) out.push({
    recession: "Economists: the U.S. is officially in recession", crisis: "Credit markets freeze as banks stop lending to each other",
    recovery: "Hiring picks up. Is the worst over?", boom: "Help wanted signs everywhere: labor market red-hot",
    bubble: "Retail traders pile in; valuations at record highs", slowdown: "Growth stalls; CEOs cautious on outlook",
    stagflation: "Prices up, growth down: stagflation fears return", expansion: "Steady growth, steady jobs: a quiet economy",
  }[E.regime]);
  const m = E.eqLast;
  if (m < -0.08) out.push(`Stocks crash ${(m * 100).toFixed(1)}% this month, the worst since the last crisis`);
  else if (m < -0.04) out.push(`Rough month for stocks: market down ${(-m * 100).toFixed(1)}%`);
  else if (m > 0.06) out.push(`Stocks rip ${(m * 100).toFixed(1)}% higher in a huge month`);
  const secs = SECTORS.map(s => ({ s, r: E.sectors[s.id].last })).sort((a, b) => b.r - a.r);
  if (rng.chance(0.7)) out.push(`${secs[0].s.name} leads the market (+${(secs[0].r * 100).toFixed(1)}%), ${secs[secs.length - 1].s.name} lags (${(secs[secs.length - 1].r * 100).toFixed(1)}%)`);
  const movers = Object.values(E.stocks).filter(s => s.alive).sort((a, b) => Math.abs(b.last) - Math.abs(a.last));
  const mv = movers[0];
  if (mv && Math.abs(mv.last) > 0.12) out.push(`${mv.name} (${mv.tk}) ${mv.last > 0 ? "soars" : "plunges"} ${(Math.abs(mv.last) * 100).toFixed(0)}% ${rng.pick(mv.last > 0 ? ["on blowout earnings", "on takeover rumors", "after a big contract win", "as short sellers get squeezed"] : ["after missing earnings", "after the CEO resigns", "on an accounting probe", "after cutting guidance"])}`);
  Object.values(E.stocks).forEach(s => { if (s.bankrupt && !s.newsDone) { s.newsDone = 1; out.unshift(`${s.name} files for bankruptcy. Shareholders are wiped out`); } });
  if (E.inflation > 5 && rng.chance(0.4)) out.push(`Groceries, rent, insurance: inflation at ${E.inflation.toFixed(1)}% squeezes households`);
  if (E.unemp > 7 && rng.chance(0.4)) out.push(`Unemployment at ${E.unemp.toFixed(1)}%; layoffs spread beyond Wall Street`);
  if (Math.abs(E.cryptoLast) > 0.3) out.push(`Crypto ${E.cryptoLast > 0 ? "explodes" : "collapses"} ${(Math.abs(E.cryptoLast) * 100).toFixed(0)}% in a month`);
  const filler = [
    `10-year Treasury yield at ${E.y10.toFixed(2)}%`, `Average 30-year mortgage: ${E.mortgage.toFixed(2)}%`, `Unemployment rate: ${E.unemp.toFixed(1)}%`,
    `Consumer prices up ${E.inflation.toFixed(1)}% from a year ago`, `High-yield savings accounts now pay about ${Math.max(0.05, E.fedRate - 0.45).toFixed(2)}%`,
    `Economy: ${REGIMES[E.regime].name.toLowerCase()}`,
  ];
  while (out.length < 3) out.push(rng.pick(filler));
  return out.slice(0, 4);
}
