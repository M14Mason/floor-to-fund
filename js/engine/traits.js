// Habits become traits. Behaviors are counted every month; keep one up long enough and it
// becomes part of who you are, with real effects. Stop for long enough and some fade.

export const TRAITS = {
  saver:      { name: "Saver", icon: "🪙", desc: "Two years of frugal living. Cutting back barely bothers you now, and you save without thinking. Some friends think you're cheap.", good: true },
  spender:    { name: "Big Spender", icon: "💳", desc: "Two years of expensive living. Luxury stops feeling special, and downgrading hurts twice as much.", good: false },
  workaholic: { name: "Workaholic", icon: "⏱", desc: "Two years of grinding. Bosses love you. Your body and relationships are paying for it.", good: null },
  coaster:    { name: "Coaster", icon: "🛋", desc: "Two years of coasting. You're relaxed, and leadership has stopped seeing you as a future leader.", good: null },
  investor:   { name: "Long-term Investor", icon: "📈", desc: "Three years invested without panic-selling. Market crashes don't rattle you anymore.", good: true },
  paperhands: { name: "Panic Seller", icon: "🧻", desc: "You've sold in a panic more than once. Every future crash will tempt you to do it again.", good: false },
  debtor:     { name: "Living on Credit", icon: "⛓", desc: "A year of carrying credit card debt. Stress follows you, and lenders see the risk.", good: false },
  networker:  { name: "Connector", icon: "🤝", desc: "You know everyone. Headhunters call you first.", good: true },
  fit:        { name: "Athlete", icon: "🥊", desc: "Training is part of your life. Better health and calmer nerves.", good: true },
  homeowner:  { name: "Homeowner", icon: "🏠", desc: "Three years in your own home. Roots, stability, and a lot of weekend repairs.", good: true },
  family:     { name: "Family First", icon: "👨‍👧", desc: "You keep choosing your family over work. They know it.", good: true },
  absent:     { name: "Absent Parent", icon: "🕳", desc: "You keep missing the moments. Your kids have noticed.", good: false },
  straight:   { name: "Straight Shooter", icon: "⚖", desc: "Known for doing the right thing even when it costs you. People trust you with sensitive work.", good: true },
  shady:      { name: "Corner Cutter", icon: "🎭", desc: "You've cut corners enough that people talk. Shady offers find you more often.", good: false },
  felon:      { name: "Ex-Con", icon: "🔒", desc: "You did time. Most finance doors are closed for good.", good: false },
  founder:    { name: "Builder", icon: "🛠", desc: "You've started something from nothing. Investors and founders take your calls.", good: true },
  burnout:    { name: "Burned Out", icon: "🔥", desc: "Running on empty for too long. Everything feels harder until you rest.", good: false },
  generous:   { name: "Generous", icon: "🎁", desc: "You give a lot, consistently. It comes back in ways you don't expect.", good: true },
};

export const has = (g, t) => !!(g.traits && g.traits[t]);

function gain(g, t, log) {
  if (has(g, t)) return;
  g.traits[t] = g.month;
  g.traitPop = g.traitPop || [];
  g.traitPop.push({ t, gained: true });
  log(g, "trait", `New trait: ${TRAITS[t].name}. ${TRAITS[t].desc}`);
}
function lose(g, t, log, why) {
  if (!has(g, t)) return;
  delete g.traits[t];
  g.traitPop = g.traitPop || [];
  g.traitPop.push({ t, gained: false });
  log(g, "trait", `Trait faded: ${TRAITS[t].name}. ${why}`);
}

// Called once a month after everything else. c = counters
export function updateTraits(g, log) {
  g.traits = g.traits || {};
  const c = (g.tc = g.tc || {});
  const inc = (k, on, decay = 1) => { c[k] = on ? (c[k] || 0) + 1 : Math.max(0, (c[k] || 0) - decay); };
  const L = g.life;
  if (g.flags.panicSold && g.flags.panicSold !== c.lastPanic) { c.lastPanic = g.flags.panicSold; g.counters.panicSells = (g.counters.panicSells || 0) + 1; }
  inc("frugal", L.lifestyle === "frugal" || (L.housing === "parents" && L.lifestyle !== "lavish" && L.lifestyle !== "baller"), 2);
  inc("lavish", L.lifestyle === "lavish" || L.lifestyle === "baller", 2);
  inc("grind", !!g.job && L.effort === "grind", 2);
  inc("coast", !!g.job && L.effort === "coast", 2);
  const invested = Object.values(g.m.hold).length > 0 && (Object.keys(g.m.hold).length > 1 || g.m.ira > 5000 || g.m.hold.IDX);
  inc("invested", invested && !(g.flags.panicSold && g.month - g.flags.panicSold < 36), 3);
  inc("cc", g.m.debt.cc > 1000, 2);
  inc("fit", !!g.flags.fitness, 1);
  inc("home", !!g.m.home, 6);
  inc("stress", g.p.stress > 80, 2);
  inc("give", L.charity > 0, 1);

  if (c.frugal >= 24) gain(g, "saver", log); else if (c.frugal === 0 && has(g, "saver") && c.lavish >= 12) lose(g, "saver", log, "Your spending crept back up.");
  if (c.lavish >= 24) gain(g, "spender", log); else if (c.lavish === 0 && has(g, "spender") && c.frugal >= 18) lose(g, "spender", log, "You learned to live on less again.");
  if (c.grind >= 24) gain(g, "workaholic", log); else if (has(g, "workaholic") && (c.grind || 0) === 0 && (c.coast || 0) >= 6) lose(g, "workaholic", log, "You finally learned to log off.");
  if (c.coast >= 24) gain(g, "coaster", log); else if (has(g, "coaster") && (c.grind || 0) >= 8) lose(g, "coaster", log, "People noticed you're hungry again.");
  if (c.invested >= 36) gain(g, "investor", log);
  if ((g.counters.panicSells || 0) >= 2) gain(g, "paperhands", log);
  if (has(g, "paperhands") && c.invested >= 60) lose(g, "paperhands", log, "Five calm years rebuilt your nerve.");
  if (c.cc >= 12) gain(g, "debtor", log); else if (has(g, "debtor") && g.m.debt.cc < 100) lose(g, "debtor", log, "The cards are paid off.");
  if (g.p.network >= 60) gain(g, "networker", log);
  if (c.fit >= 24) gain(g, "fit", log);
  if (c.home >= 36) gain(g, "homeowner", log); else if (has(g, "homeowner") && !g.m.home) lose(g, "homeowner", log, "You sold the house.");
  if ((g.tc.familyWins || 0) >= 4) gain(g, "family", log);
  if ((g.tc.missed || 0) >= 4) gain(g, "absent", log);
  if (g.p.ethics >= 80) gain(g, "straight", log); else if (has(g, "straight") && g.p.ethics < 60) lose(g, "straight", log, "Your record isn't so clean anymore.");
  if (g.p.ethics <= 35) gain(g, "shady", log); else if (has(g, "shady") && g.p.ethics > 55) lose(g, "shady", log, "You cleaned up your act.");
  if (g.flags.felon) gain(g, "felon", log);
  if ((g.flags.exited || 0) + (g.flags.failedStartups || 0) >= 1 || (g.job && g.job.careerId === "founder" && g.job.mAtFirm >= 18)) gain(g, "founder", log);
  if (c.stress >= 10) gain(g, "burnout", log); else if (has(g, "burnout") && g.p.stress < 45) lose(g, "burnout", log, "You recovered.");
  if (c.give >= 36) gain(g, "generous", log);
}

// Mechanical effects, read by the game engine
export function traitMods(g) {
  const t = g.traits || {};
  return {
    frugalPain: t.saver ? 0.3 : 1,          // how much frugal living hurts happiness
    downgradePain: t.spender ? 2 : 1,
    lifestyleJoy: t.spender ? 0.5 : 1,
    perf: (t.workaholic ? 0.6 : 0) + (t.coaster ? -0.5 : 0) + (t.burnout ? -0.8 : 0),
    promo: (t.workaholic ? 0.08 : 0) + (t.coaster ? -0.15 : 0) + (t.straight ? 0.03 : 0),
    healthTarget: (t.workaholic ? -6 : 0) + (t.fit ? 5 : 0) + (t.burnout ? -4 : 0),
    stressTarget: (t.debtor ? 6 : 0) + (t.fit ? -4 : 0) + (t.investor ? -2 : 0) + (t.homeowner ? -2 : 0),
    partner: (t.workaholic ? -0.6 : 0) + (t.family ? 0.5 : 0) + (t.absent ? -0.4 : 0),
    happy: (t.coaster ? 2 : 0) + (t.family ? 3 : 0) + (t.generous ? 2 : 0) + (t.burnout ? -6 : 0) + (t.saver ? 1 : 0),
    headhunt: (t.networker ? 0.04 : 0) + (t.founder ? 0.01 : 0) - (t.felon ? 0.03 : 0),
    credit: t.debtor ? -1.5 : 0,
  };
}
