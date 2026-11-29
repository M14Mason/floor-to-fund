// Income tax engine. 2026 US federal brackets (indexed each year by the game's CPI),
// FICA, and approximate state/local brackets. Married filing jointly roughly doubles brackets.

const FED_SINGLE = [[12400, .10], [50400, .12], [105700, .22], [201775, .24], [256225, .32], [640600, .35], [Infinity, .37]];
const FED_MFJ = [[24800, .10], [100800, .12], [211400, .22], [403550, .24], [512450, .32], [768700, .35], [Infinity, .37]];
const STD = { single: 16100, mfj: 32200 };
const SS_BASE = 184500;

const STATES = {
  CA: { std: 5540, b: [[11079, .01], [26264, .02], [41452, .04], [57542, .06], [72724, .08], [371479, .093], [445771, .103], [742953, .113], [1000000, .123], [Infinity, .133]] },
  NY: { std: 8000, b: [[8500, .04], [11700, .045], [13900, .0525], [80650, .055], [215400, .06], [1077550, .0685], [5000000, .0965], [25000000, .103], [Infinity, .109]] },
  NYC: { std: 0, b: [[12000, .03078], [25000, .03762], [50000, .03819], [Infinity, .03876]] },
  IL: { std: 2850, b: [[Infinity, .0495]] },
  MA: { std: 4400, b: [[1083150, .05], [Infinity, .09]] },
  NC: { std: 12750, b: [[Infinity, .0399]] },
  CO: { std: 0, b: [[Infinity, .044]] },
  GA: { std: 12000, b: [[Infinity, .0519]] },
  NE: { std: 8600, b: [[4030, .0246], [24120, .0351], [38870, .0501], [Infinity, .052]] },
  DC: { std: 16100, b: [[10000, .04], [40000, .06], [60000, .065], [250000, .085], [500000, .0925], [1000000, .0975], [Infinity, .1075]] },
  TX: null, FL: null, WA: null,
};

function bracketTax(income, brackets, scale = 1, mult = 1) {
  let tax = 0, prev = 0;
  for (const [top, rate] of brackets) {
    const t = top === Infinity ? Infinity : top * scale * mult;
    if (income <= prev) break;
    tax += (Math.min(income, t) - prev) * rate;
    prev = t;
  }
  return Math.max(0, tax);
}

// Annual ordinary income tax. idx = CPI index relative to 2026 (1.0 = 2026 dollars).
export function incomeTax(wages, opts) {
  const { state, nyc, married, idx = 1, pretax = 0 } = opts;
  const taxable = Math.max(0, wages - pretax);
  if (state === "UK") {
    const pa = 16000 * idx, basic = 63000 * idx, higher = 160000 * idx;
    const it = bracketTax(taxable, [[pa, 0], [basic, .2], [higher, .4], [Infinity, .45]]);
    const ni = Math.max(0, Math.min(wages, basic) - pa) * .08 + Math.max(0, wages - basic) * .02;
    return { federal: it, state: 0, local: 0, fica: ni, total: it + ni };
  }
  if (state === "HK") {
    const t = Math.min(Math.max(0, taxable - 50000 * idx) * .17, taxable * .15);
    return { federal: t, state: 0, local: 0, fica: Math.min(wages, 46000) * .05, total: t + Math.min(wages, 46000) * .05 };
  }
  const fedB = married ? FED_MFJ : FED_SINGLE;
  const std = (married ? STD.mfj : STD.single) * idx;
  const federal = bracketTax(Math.max(0, taxable - std), fedB, idx);
  let st = 0, local = 0;
  const S = STATES[state];
  if (S) st = bracketTax(Math.max(0, taxable - S.std * idx * (married ? 2 : 1)), S.b, idx, married ? 2 : 1);
  if (nyc) local = bracketTax(taxable, STATES.NYC.b, idx, married ? 2 : 1);
  const ss = Math.min(wages, SS_BASE * idx) * .062;
  const med = wages * .0145 + Math.max(0, wages - (married ? 250000 : 200000)) * .009;
  return { federal, state: st, local, fica: ss + med, total: federal + st + local + ss + med };
}

// Long-term capital gains tax on top of ordinary taxable income.
export function capGainsTax(gains, ordinary, opts) {
  if (gains <= 0) return 0;
  const { married, idx = 1, state } = opts;
  if (state === "UK") return Math.max(0, gains - 3000 * idx) * .24;
  if (state === "HK") return 0;
  const z = (married ? 98900 : 49450) * idx, f = (married ? 613700 : 545500) * idx;
  let tax = 0, base = ordinary, g = gains;
  const take = (cap, rate) => { const room = Math.max(0, cap - base); const amt = Math.min(room, g); tax += amt * rate; g -= amt; base += amt; };
  take(z, 0); take(f, .15); tax += g * .2;
  const niitT = married ? 250000 : 200000;
  tax += Math.max(0, Math.min(gains, ordinary + gains - niitT)) * .038;
  const S = STATES[state];
  if (S) tax += gains * S.b[S.b.length - 1][1] * 0.75; // approx marginal state rate
  return tax;
}

// Effective marginal rate (for UI explanations)
export function marginalRate(wages, opts) {
  const a = incomeTax(wages, opts).total, b = incomeTax(wages + 1000, opts).total;
  return (b - a) / 1000;
}
