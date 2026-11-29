// Remix generators: built from parts, so each one is different every time.
// The key of every fired combination is stored, so an exact repeat never happens.

const TASKS = {
  deals: ["rebuild a merger model the night before the board meeting", "write the risk section of a 300-page offering memo", "find twelve buyers for a family-owned trucking company", "explain to a CEO why her company is worth less than she thinks", "run due diligence on a target's customer contracts", "compare debt offers from five banks"],
  markets: ["explain a 2% bond move to an angry client", "rebalance a portfolio after a sector rotation", "hedge a position into an election", "figure out why a fund's returns lagged its benchmark", "size a position in a stock that just halved", "price a block trade for a nervous seller"],
  wealth: ["plan a client's retirement income", "talk a client out of putting everything in one stock", "set up a trust for a client's grandkids", "explain required minimum distributions to a retiree", "plan a business owner's exit"],
  corporate: ["cut 8% from next year's budget", "build the forecast for a new product launch", "explain a cash shortfall to the CFO", "negotiate payment terms with a supplier", "model whether to lease or buy a new headquarters"],
  tech: ["fix a production bug at 2 AM", "estimate how long a feature will take (it'll be wrong)", "review a junior's 1,200-line pull request", "migrate an old system nobody understands", "argue with product about scope"],
  government: ["write a briefing for a senior official", "testify in an enforcement case", "draft a new rule and read 3,000 public comments", "investigate a tip that might be nothing"],
  generic: ["present to leadership with two hours' notice", "train a new hire", "untangle a project that's three months late", "clean up after a coworker who quit"],
};
const TWISTS = ["the deadline just moved up two days", "your boss is on vacation and unreachable", "the key data turns out to be wrong", "a client is copied on every email", "two senior people want opposite things", "you're also sick with a fever", "it's the week of a family event", "the system you need is down", "a reporter is sniffing around", "the budget was just cut in half"];

const PURCHASES = [
  ["a Rolex", 14000, "watch"], ["a Patek Philippe", 85000, "watch"], ["a ski condo in Park City", 1.2e6, "home2"], ["a lake house", 650000, "home2"],
  ["a used boat", 45000, "toy"], ["a 40-foot yacht", 850000, "toy"], ["a piece by an emerging artist", 18000, "art"], ["a blue-chip painting", 900000, "art"],
  ["a first-class trip to Japan", 22000, "trip"], ["a two-week safari", 38000, "trip"], ["courtside season tickets", 60000, "fun"], ["a golf club membership", 120000, "club"],
  ["a vintage Porsche 911", 160000, "car"], ["designer wardrobe upgrade", 12000, "fun"], ["a home theater", 30000, "fun"], ["a pool for the backyard", 90000, "home"],
  ["a private jet card (25 hours)", 250000, "fun"], ["a home gym", 15000, "fun"], ["a rare bottle collection", 25000, "art"], ["a beach house in the Hamptons", 4.5e6, "home2"],
];

const OPPS = [
  ["a friend's new restaurant", 0.25, 2.5, "Most restaurants fail within a few years. A few become institutions."],
  ["a franchise of a popular burger chain", 0.55, 1.8, "Franchises sell you a proven system, and charge you for it every month."],
  ["vending machines in office buildings", 0.5, 1.6, "Small, boring, cash businesses. Some people love them."],
  ["a stake in a minor league baseball team", 0.4, 2.2, "Sports teams are trophy assets. Their values have tended to rise over time."],
  ["a music festival", 0.2, 4, "Weather, permits, headliners canceling. High risk, high fun."],
  ["a parking lot downtown", 0.6, 1.7, "Land plus cash flow. Ugly and steady."],
  ["a crypto mining operation", 0.25, 3.5, "Profit depends on crypto prices and power costs, both volatile."],
  ["a laundromat chain", 0.55, 1.7, "Everyone needs clean clothes, even in recessions."],
  ["a friend's clothing brand", 0.2, 5, "Most fashion brands never make a profit. A few become huge."],
  ["a self-storage facility", 0.6, 1.9, "People always have too much stuff."],
  ["a pickleball club", 0.4, 2.4, "Trendy. Trends end."],
  ["a dental practice roll-up", 0.55, 2.1, "Private equity loves these for a reason."],
];

const REPAIRS = [["the water heater dies", 1800], ["the roof leaks", 9500], ["the AC breaks in a heat wave", 6500], ["termites", 4200], ["the transmission goes", 4000], ["a tree falls on the garage", 12000], ["the sewer line backs up", 7800], ["your phone falls in a lake", 1100], ["your laptop dies the night before a deadline", 2300], ["a pipe bursts in winter", 5600]];

const DINNER = [
  ["gold is the only real money", "Gold has held value over centuries but pays no income and can stay flat for decades."],
  ["real estate never goes down", "It does. In 2008, U.S. home prices fell about a third from the peak."],
  ["you should pay off your mortgage before investing", "It depends on your rate. Paying off a 3% loan is a guaranteed 3%. Stocks have averaged more, with risk."],
  ["index funds are a bubble", "Index funds just own the market. If the market is overpriced, so are they, but they're not a bubble on their own."],
  ["the stock market is just gambling", "Over long periods stocks have returned about 7% a year after inflation, because companies earn profits. Gambling has a negative expected return."],
  ["renting is throwing money away", "Mortgage interest, property tax and maintenance are thrown away too. Renting can win when prices are high relative to rents."],
  ["a strong dollar is always good", "Good for tourists and importers, bad for exporters and companies that earn abroad."],
  ["the national debt will cause a collapse", "It matters, but the U.S. borrows in its own currency. The real risk is higher interest costs crowding out other spending."],
  ["minimum wage hikes kill jobs", "Economists still argue about it. Small increases show small effects. Big jumps are less clear."],
  ["crypto is the future of money", "Maybe. So far it acts more like a high-risk asset than money: prices swing too much for daily use."],
  ["tariffs protect American jobs", "They protect some jobs in protected industries and cost jobs in industries that use imported parts. Consumers pay higher prices."],
  ["the Fed prints money and causes inflation", "The Fed sets interest rates and can buy bonds. Inflation comes from too much demand chasing too few goods, which money creation can feed."],
];
const DINNER_WHO = ["your uncle", "a hedge fund guy at a wedding", "your partner's dad", "a startup founder at a party", "your dentist", "a podcast host you met at a bar", "your old roommate", "a retired banker at the golf club"];

export default [
  { id: "g_work", cat: "career", job: true, w: 3, repeat: 60, gap: 2,
    ctx: (g, h) => {
      const c = h.g.job.careerId;
      const fam = ["ib", "boutique", "pe", "vc", "redev", "law"].includes(c) ? "deals" : ["snt", "research", "am", "hf", "quant", "prop", "family", "crypto", "ratings"].includes(c) ? "markets" : ["wealth", "ria", "insurance", "sportsagent"].includes(c) ? "wealth" : ["fpa", "treasury", "audit", "tax", "consult", "commbank", "actuary", "smallbiz"].includes(c) ? "corporate" : ["swe", "ds", "pm", "fintech", "founder"].includes(c) ? "tech" : ["regulator", "fed", "politics", "journalist", "teacher"].includes(c) ? "government" : "generic";
      return { task: h.pick(TASKS[fam].concat(TASKS.generic)), twist: h.pick(TWISTS) };
    }, key: c => c.task + c.twist,
    title: "This week",
    text: "You need to {task}, and {twist}.",
    choices: [
      { t: "Own it and overdeliver", fx: (g, h) => { h.perf(4); h.stat("stress", 4); h.stat("health", -1); return h.pick(["It gets noticed.", "It lands well. People start bringing you the hard problems.", "Good work. Nobody says thanks, but they remember."]); } },
      { t: "Do a solid job, go home on time", fx: (g, h) => { h.perf(1); h.stat("happy", 1); return h.pick(["Fine work, sane week.", "Good enough is often good enough.", "Done. Dinner at home for once."]); } },
      { t: "Push back on the timeline", fx: (g, h) => { const ok = h.chance(0.5 + g.p.skills.sales / 300); h.perf(ok ? 2 : -3); return ok ? "They agree. Most deadlines are softer than they sound." : "They don't agree, and now they think you're difficult."; } },
      { t: "Delegate it", if: g => g.job.rank >= 2, fx: (g, h) => { h.skill("leadership", 2); const ok = h.chance(0.6); h.perf(ok ? 2 : -4); return ok ? "Your team handles it. Leading is getting work done through other people." : "It comes back half-done. You fix it at midnight."; } },
    ] },
  { id: "g_buy", cat: "money", w: 1.6, repeat: 30, gap: 4,
    when: (g, h) => h.nw > 80000,
    ctx: (g, h) => { const affordable = PURCHASES.filter(p => p[1] * h.cpi() < Math.max(h.nw * 0.25, 15000)); if (!affordable.length) return null; const p = h.pick(affordable); return { item: p[0], price: Math.round(p[1] * h.cpi()), kind: p[2] }; }, key: c => c.item,
    title: "Tempted",
    text: (c, g, h) => `You find yourself looking at ${c.item} for ${h.fmt(c.price)}. You could afford it.`,
    choices: [
      { t: "Buy it", fx: (g, h, c) => { if (h.liquid < c.price) return "You don't actually have that much cash available."; h.money(-c.price); h.stat("happy", c.price > 100000 ? 6 : 4); g.life.hedonic = Math.max(0, g.life.hedonic - 0.1); if (["art", "watch"].includes(c.kind)) g.m.collectibles += c.price * h.between(0.5, 1.1); if (c.kind === "home2") { g.m.collectibles += c.price; h.addSide({ id: "h2" + g.month, kind: "expense", name: "Second home upkeep", cost: c.price * 0.035 / 12 }); } if (c.kind === "toy") h.addSide({ id: "boat" + g.month, kind: "expense", name: "Boat slip, fuel, repairs", cost: c.price * 0.12 / 12 }); if (c.kind === "club") h.addSide({ id: "club" + g.month, kind: "expense", name: "Club dues", cost: 1500 * h.cpi() }); return h.pick(["It feels great for a while.", "Worth it. Probably.", "The joy fades faster than the payment, which is called hedonic adaptation.", "You love it."]); } },
      { t: "Invest the money instead", fx: (g, h, c) => { const a = Math.min(c.price, Math.max(0, h.cash - 2000)); if (a > 0) h.hold("IDX", a); return `${h.fmt(a)} into the index fund instead. In 20 years at 7%, that's about ${h.fmt(a * 3.87)}.`; } },
      { t: "Walk away", fx: () => "You don't think about it again." },
    ] },
  { id: "g_opp", cat: "money", w: 1.3, repeat: 25, gap: 6, minAge: 26,
    when: (g, h) => h.liquid > 30000,
    ctx: (g, h) => { const o = h.pick(OPPS); const amt = Math.round(Math.min(h.liquid * 0.2, h.between(15000, 250000)) / 1000) * 1000; return { what: o[0], p: o[1], mult: o[2], lesson: o[3], amt, who: h.person() }; }, key: c => c.what + c.who,
    title: "An opportunity",
    text: (c, g, h) => `${c.who} invites you to put ${h.fmt(c.amt)} into ${c.what}.`,
    choices: [
      { t: "Invest", fx: (g, h, c) => { h.money(-c.amt); if (h.chance(c.p)) { const back = c.amt * h.between(1.1, c.mult); h.addSide({ id: "opp" + g.month, kind: "income", name: c.what.replace(/^a |^an /, "Stake in "), income: (back - c.amt) / 48 + c.amt / 60, months: 60, vol: 0.25 }); return `It works out. ${c.lesson}`; } if (h.chance(0.4)) { h.money(c.amt * 0.4); return `It struggles. You get back ${h.fmt(c.amt * 0.4)}. ${c.lesson}`; } return `It fails and the money is gone. ${c.lesson}`; } },
      { t: "Pass", fx: (g, h, c) => { h.mark("passedOpp", c.who, { what: c.what, amt: c.amt }); return c.lesson; } },
    ] },
  { id: "g_repair", cat: "money", w: 1.2, repeat: 20, gap: 5,
    ctx: (g, h) => { const r = h.pick(REPAIRS); return { what: r[0], cost: Math.round(r[1] * h.cpi() * (g.m.home ? 1 : 0.4)) }; }, key: c => c.what + c.cost,
    title: "Unexpected bill",
    text: (c, g, h) => `${c.what[0].toUpperCase() + c.what.slice(1)}. ${g.m.home ? "" : "Your landlord covers most of it. "}Your share: ${h.fmt(c.cost)}.`,
    choices: [
      { t: "Pay it", fx: (g, h, c) => { h.money(-c.cost); return h.liquid > c.cost * 3 ? "Annoying, not a crisis. That's what an emergency fund is for." : "It hurts. An emergency fund of 3 to 6 months of expenses turns these from crises into annoyances."; } },
    ] },
  { id: "g_dinner", cat: "life", w: 1.2, repeat: 12, gap: 6,
    ctx: (g, h) => { const d = h.pick(DINNER); return { claim: d[0], truth: d[1], who: h.pick(DINNER_WHO) }; }, key: c => c.claim,
    title: "Dinner table debate",
    text: "At dinner, {who} loudly insists that {claim}.",
    choices: [
      { t: "Push back with facts", fx: (g, h, c) => { h.skill("analysis", 1); return c.truth; } },
      { t: "Smile and pass the potatoes", fx: (g, h, c) => { h.stat("happy", 1); return "Peace at the table. For the record: " + c.truth.charAt(0).toLowerCase() + c.truth.slice(1); } },
    ] },
  { id: "g_stocknews", cat: "money", w: 2, repeat: 30, gap: 3,
    when: g => Object.keys(g.m.hold).some(k => g.E.stocks[k] && g.E.stocks[k].alive),
    ctx: (g, h) => { const owned = Object.keys(g.m.hold).filter(k => g.E.stocks[k] && g.E.stocks[k].alive); if (!owned.length) return null; const tk = h.pick(owned); const s = g.E.stocks[tk]; const good = h.chance(0.5); const what = good ? h.pick(["beats earnings by 30%", "wins a huge government contract", "announces a $10B buyback", "gets an upgrade from a top analyst", "is rumored to be a takeover target"]) : h.pick(["misses earnings and cuts guidance", "loses its CEO in a scandal", "faces a federal lawsuit", "warns about falling demand", "is hit by a short-seller report"]); return { tk, nm: s.name, what, good: good ? 1 : 0, n: g.month }; }, key: c => c.tk + c.what,
    title: "{nm} {what}",
    text: (c, g, h) => `${c.nm} (${c.tk}), which you own, ${c.what}. The stock moves ${c.good ? "up" : "down"} sharply after hours.`,
    choices: [
      { t: "Buy more", if: (g, h) => h.cash > 3000, fx: (g, h, c) => { const s = g.E.stocks[c.tk]; s.price *= c.good ? 1.12 : 0.85; h.hold(c.tk, Math.min(10000, h.cash - 2000)); s.price *= h.chance(0.5) ? 1.06 : 0.95; return c.good ? "Chasing good news. Sometimes momentum continues." : "Buying the dip. Sometimes it's a dip, sometimes a cliff."; } },
      { t: "Sell it all", fx: (g, h, c) => { const s = g.E.stocks[c.tk]; s.price *= c.good ? 1.12 : 0.85; return h.hold(c.tk, -1e12); } },
      { t: "Hold", fx: (g, h, c) => { const s = g.E.stocks[c.tk]; s.price *= c.good ? 1.12 : 0.85; return "You hold. One headline rarely changes a long-term thesis. Owning single stocks means riding these swings."; } },
    ] },
  { id: "g_charity", cat: "life", w: 0.8, repeat: 10, gap: 10, minAge: 28,
    ctx: (g, h) => ({ cause: h.pick(["a children's hospital", "a local food bank", "your old high school", "a cancer research foundation", "an animal shelter", "a scholarship for first-gen college students", "disaster relief", "a public library"]), amt: Math.round(Math.max(500, h.income * h.between(0.005, 0.02)) / 100) * 100 }), key: c => c.cause,
    title: "A donation request",
    text: (c, g, h) => `${c.cause[0].toUpperCase() + c.cause.slice(1)} asks if you'd give ${h.fmt(c.amt)}.`,
    choices: [
      { t: "Give", fx: (g, h, c) => { h.money(-c.amt); h.stat("happy", 3); h.stat("ethics", 2); return "Studies on happiness consistently find spending on others feels better than spending on yourself."; } },
      { t: "Volunteer time instead", fx: (g, h) => { h.stat("happy", 2); h.stat("network", 1); return "A Saturday well spent."; } },
      { t: "Not this time", fx: () => "Maybe next year." },
    ] },
  { id: "g_social", cat: "life", w: 1.2, repeat: 20, gap: 4,
    ctx: (g, h) => ({ ev: h.pick(["a rooftop party", "a charity gala", "a poker night", "a ski trip", "a golf outing", "a wine tasting", "a fantasy football draft", "a tailgate", "a gallery opening", "a book club"]), host: h.pick([g.npc.friend, g.npc.friend2, h.person(), h.person()]), cost: Math.round(h.between(80, 1500) * h.cpi()) }), key: c => c.ev + c.host,
    title: "Invitation",
    text: (c, g, h) => `${c.host} invites you to ${c.ev}. It'll cost you about ${h.fmt(c.cost)} and an evening.`,
    choices: [
      { t: "Go", fx: (g, h, c) => { h.money(-c.cost); h.stat("happy", 2); h.stat("network", h.chance(0.3) ? 3 : 1); return h.pick(["A great night.", "You meet someone interesting.", "Fun. Expensive. Fun.", "You end up talking business, which is the whole point for half the room."]); } },
      { t: "Stay in", fx: (g, h) => { h.stat("stress", -2); return "Sweatpants and a movie."; } },
    ] },
];
