// More remix generators. Each draws from several parts so the combinations run into the thousands.
import { CAREERS } from "../careers.js";

const ASKERS = ["your boss", "a client", "the CFO", "a senior partner", "a junior colleague", "HR", "a regulator", "your biggest customer", "the CEO's chief of staff", "a board member"];
const ASKS = ["wants a 40-page deck by morning", "asks you to sit in on a negotiation", "wants your honest opinion on a bad idea", "asks you to take credit for a team failure", "wants you to mentor a struggling new hire", "asks you to cut a corner on a review", "wants you to present to the board", "asks you to cover for them while they interview elsewhere", "wants you on a project nobody else wants", "asks you to fly out tomorrow"];
const TRIPS = [["Tokyo", 7000], ["a hut in the Alps", 5500], ["Mexico City", 2500], ["a national park road trip", 1800], ["Lisbon", 3800], ["a Caribbean cruise", 4200], ["Vietnam", 4000], ["Iceland", 6000], ["a ski week in Utah", 5200], ["Patagonia", 8500], ["Morocco", 4500], ["a Napa long weekend", 3000]];
const HEALTH = [["back pain from sitting all day", "a standing desk and physical therapy", 900], ["migraines", "a neurologist visit and better sleep", 600], ["a sports injury", "physical therapy for 8 weeks", 1400], ["high cholesterol", "diet changes and a prescription", 300], ["insomnia", "a sleep clinic", 1100], ["a dental emergency", "a root canal and a crown", 2600], ["eye strain from screens", "new glasses and blue-light breaks", 450]];
const LEARN = [["a book on the history of financial crises", "analysis", 3, "Every bubble looks different and rhymes with the last one."], ["an online course on Python", "technical", 4, "You automate a report that used to take you four hours."], ["a public speaking class", "sales", 4, "You stop saying \"um\" in meetings."], ["a negotiation workshop", "sales", 3, "Whoever cares less about the outcome has the power."], ["a book on how great investors think", "analysis", 3, "Patience and humility show up in every story."], ["a meditation app, daily", "composure", 4, "Ten minutes a day. Your reaction to market drops gets calmer."], ["an accounting refresher", "analysis", 3, "Cash flow tells you the truth that earnings sometimes hide."], ["a leadership coach", "leadership", 4, "You learn to give feedback people can actually hear."], ["a statistics course", "technical", 3, "You start noticing how often people mistake luck for skill."], ["a course on reading financial statements", "analysis", 4, "The footnotes are where companies hide things."]];
const NEIGHBORS = ["bought a boat", "put in a pool", "leased two Range Rovers", "took the kids to Disney for a week", "redid the kitchen in marble", "joined the country club", "bought a vacation condo"];

export default [
  { id: "g2_ask", cat: "career", job: true, w: 2, repeat: 40, gap: 3,
    ctx: (g, h) => ({ who: h.pick(ASKERS), ask: h.pick(ASKS) }), key: c => c.who + c.ask,
    title: "A request",
    text: (c) => `${c.who[0].toUpperCase() + c.who.slice(1)} ${c.ask}.`,
    choices: [
      { t: "Say yes", fx: (g, h, c) => { const shady = /credit for|cut a corner|cover for/.test(c.ask); if (shady) { h.stat("ethics", -3); h.perf(2); return "You go along with it. Small compromises add up."; } h.perf(3); h.stat("stress", 3); return h.pick(["It's extra work, and it gets noticed.", "You do it well. People start asking for you by name.", "It goes fine. Saying yes builds goodwill, up to a point."]); } },
      { t: "Say no, politely", fx: (g, h, c) => { const shady = /credit for|cut a corner|cover for/.test(c.ask); if (shady) { h.stat("ethics", 3); h.perf(-1); return "You decline. They respect it, eventually."; } h.perf(-2); h.stat("stress", -2); return "You protect your time. Not everyone loves it."; } },
    ] },
  { id: "g2_trip", cat: "life", w: 1.2, repeat: 15, gap: 8,
    ctx: (g, h) => { const t = h.pick(TRIPS); return { place: t[0], cost: Math.round(t[1] * h.cpi() * (g.life.rel === "married" ? 1.8 : 1) * (1 + g.life.kids.length * 0.5)) }; }, key: c => c.place,
    title: "Vacation?",
    text: (c, g, h) => `You could take a week in ${c.place} for about ${h.fmt(c.cost)}.`,
    choices: [
      { t: "Go", fx: (g, h, c) => { h.money(-c.cost); h.stat("happy", 6); h.stat("stress", -12); if (g.life.partner) g.life.partner.happy += 5; return h.pick(["You come back rested, with stories.", "Best week of the year.", "You actually turn your phone off. Nothing burns down."]); } },
      { t: "Not this year", fx: (g, h) => { h.stat("stress", 2); return "You stay home. Your unused vacation days quietly expire."; } },
    ] },
  { id: "g2_health", cat: "life", w: 1, repeat: 10, gap: 10, minAge: 25,
    ctx: (g, h) => { const x = h.pick(HEALTH); return { prob: x[0], fix: x[1], cost: Math.round(x[2] * h.cpi()) }; }, key: c => c.prob,
    title: "Your body sends a memo",
    text: "You've been dealing with {prob}.",
    choices: [
      { t: "Get it treated", fx: (g, h, c) => { h.money(-c.cost); h.stat("health", 5); return `${c.fix[0].toUpperCase() + c.fix.slice(1)}. Out of pocket: ${h.fmt(c.cost)}. Much better.`; } },
      { t: "Ignore it", fx: (g, h) => { h.stat("health", -4); return "It doesn't go away."; } },
    ] },
  { id: "g2_learn", cat: "career", w: 1, repeat: 10, gap: 6,
    ctx: (g, h) => { const x = h.pick(LEARN); return { what: x[0], sk: x[1], amt: x[2], lesson: x[3] }; }, key: c => c.what,
    title: "Getting better",
    text: "You could spend your evenings on {what}.",
    choices: [
      { t: "Do it", fx: (g, h, c) => { h.skill(c.sk, c.amt); h.stat("stress", 2); return c.lesson; } },
      { t: "Rest instead", fx: (g, h) => { h.stat("stress", -3); return "Rest is productive too."; } },
    ] },
  { id: "g2_neighbors", cat: "life", w: 0.8, repeat: 6, gap: 12, minAge: 30, when: g => g.life.housing === "own" || g.life.housing === "nice" || g.life.housing === "luxury",
    ctx: (g, h) => ({ nb: h.pick(["The Hendersons", "The Parks", "The Russos", "The Abernathys", "The Kowalskis", "The Mendozas"]), did: h.pick(NEIGHBORS) }), key: c => c.nb + c.did,
    title: "Keeping up",
    text: "{nb} next door just {did}. Your partner noticed. So did you.",
    choices: [
      { t: "Keep up", fx: (g, h) => { h.money(-h.k(h.between(20000, 80000) * h.cpi())); h.stat("happy", 2); return "Many people who look rich are deeply in debt. Some of your neighbors probably are."; } },
      { t: "Let them", fx: (g, h) => { h.skill("composure", 2); return "Wealth is what you don't see: the money not spent."; } },
    ] },
  { id: "g2_coffee", cat: "career", w: 1.3, repeat: 25, gap: 4, minAge: 23,
    ctx: (g, h) => { const c = h.pick(CAREERS.filter(x => !x.special)); return { cid: c.id, cname: c.name, rk: h.pick(c.ranks.slice(1)).t, who: h.person() }; }, key: c => c.who,
    title: "Coffee with a {rk}",
    text: "Through a friend, you get 30 minutes with {who}, a {rk} in {cname}.",
    choices: [
      { t: "Ask what the job is really like", fx: (g, h, c) => { const car = CAREERS.find(x => x.id === c.cid); h.stat("network", 2); return `"${car.blurb}" They also say the people who do well are the ones who genuinely like the work.`; } },
      { t: "Ask for a referral", fx: (g, h, c) => { h.mark("met", c.who, { cid: c.cid, cname: c.cname }); h.stat("network", 1); g.exp[c.cid === "hf" || c.cid === "pe" ? "networking" : "networking"] = (g.exp.networking || 0) + 3; if (h.chance(0.15 + g.p.skills.sales / 400)) { g.apps.push({ careerId: c.cid, city: g.city, month: g.month }); return "They refer you internally. An application is in, and a referral is the best way into most firms."; } return "\"Let's stay in touch.\" Sometimes that means something."; } },
    ] },
  { id: "g2_market_reaction", cat: "money", w: 2.5, repeat: 30, gap: 3, when: g => Math.abs(g.E.eqLast) > 0.06 && (Object.keys(g.m.hold).length || g.m.k401 > 20000),
    ctx: g => ({ dir: g.E.eqLast > 0 ? "up" : "down", pctv: Math.abs(g.E.eqLast * 100).toFixed(1), n: g.month }), key: c => String(c.n),
    title: "Markets {dir} {pctv}%",
    text: (c, g, h) => `The stock market moved ${c.dir} ${c.pctv}% this month. Your 401(k) and investments moved with it. ${c.dir === "down" ? "Your coworkers are talking about selling." : "Your coworkers are talking about buying more."}`,
    choices: [
      { t: "Do nothing", fx: (g, h) => { h.skill("composure", 2); return "Doing nothing is the hardest strategy, and over decades usually one of the best."; } },
      { t: c => c.dir === "down" ? "Sell to stop the bleeding" : "Go all in", fx: (g, h, c) => { if (c.dir === "down") { Object.keys(g.m.hold).forEach(id => h.hold(id, -1e12)); g.flags.panicSold = g.month; return "You sell. The biggest up days often come right after the worst down days, and you'll miss them."; } h.hold("IDX", Math.max(0, h.cash - 2000)); return "You put everything in after a big run. Sometimes that's the top."; } },
    ] },
  { id: "g2_ethic_small", cat: "ethics", w: 0.8, repeat: 12, gap: 8,
    ctx: (g, h) => ({ sit: h.pick(["A cashier gives you $50 too much in change.", "You find a coworker's bonus letter on the printer.", "A vendor offers you Super Bowl tickets right before a contract renewal.", "A friend asks you to be a reference for a job they're not qualified for.", "Your expense report could include your spouse's dinner.", "You could round your billable hours up by 10% and nobody would know."]) }), key: c => c.sit,
    title: "Small choice",
    text: "{sit}",
    choices: [
      { t: "Do the right thing", fx: (g, h) => { h.stat("ethics", 3); h.stat("happy", 1); return "Nobody saw it. You did."; } },
      { t: "Take the easy path", fx: (g, h) => { h.stat("ethics", -4); h.money(h.between(30, 400)); return "A small win. Character is mostly small choices."; } },
    ] },
];
