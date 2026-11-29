// Long storylines: mentor, rival, temptation and consequence.
export default [
  // ---- mentor arc
  { id: "s_mentor_meet", cat: "story", job: true, after: 3, maxAge: 32, w: 5,
    title: "{mentor}",
    text: "{mentor}, a senior figure everyone respects, stops by your desk. \"I read your memo. It was good. Coffee Thursday?\"",
    choices: [
      { t: "Absolutely", fx: (g, h) => { g.flags.mentor = 1; g.flags.mentorActive = 1; h.stat("network", 4); return "Thursday coffee becomes a monthly thing. {mentor} tells you things nobody else will."; } },
      { t: "Too busy", fx: (g) => { g.flags.mentor = -1; return "{mentor} doesn't ask twice."; } },
    ] },
  { id: "s_mentor_advice", cat: "story", w: 3, when: g => g.flags.mentor === 1, after: 15,
    title: "{mentor}'s advice",
    text: "\"Here's what nobody tells you,\" {mentor} says. \"Your salary isn't what makes you rich. It's what you keep, and what you own.\"",
    choices: [
      { t: "Ask what they own", fx: (g, h) => { h.skill("analysis", 3); return "\"Index funds I never touch, a house I paid off early, a piece of a business. And I never bought a boat.\""; } },
      { t: "Ask about getting promoted", fx: (g, h) => { h.perf(4); return "\"Make your boss look good. Solve problems before they reach the top. And never surprise anyone senior.\""; } },
    ] },
  { id: "s_mentor_scandal", cat: "story", w: 3, when: g => g.flags.mentor === 1, after: 60,
    title: "{mentor} is under investigation",
    text: "The news says {mentor} is under investigation over trades made ahead of a merger. Reporters are calling people who know them, including you.",
    choices: [
      { t: "Publicly defend them", fx: (g, h) => { g.flags.mentorActive = 0; const guilty = h.chance(0.6); g.flags.mentorGuilty = guilty ? 1 : 0; h.mark("defendedMentor", g.npc.mentor, { guilty: guilty ? 1 : 0 }); if (guilty) { h.stat("rep", -8); return "{mentor} pleads guilty three months later. Your quote is in every article."; } h.stat("rep", 5); h.stat("network", 4); return "{mentor} is cleared. They never forget who stood by them."; } },
      { t: "No comment, and distance yourself", fx: (g, h) => { g.flags.mentorActive = 0; h.mark("abandonedMentor", g.npc.mentor); return "Safe. {mentor} notices who stopped calling."; } },
      { t: "Call {mentor} privately", fx: (g, h) => { g.flags.mentorActive = 0; h.stat("ethics", 2); return "They sound tired. \"Don't ever do anything you'd be ashamed to read about.\""; } },
    ] },
  // ---- rival arc
  { id: "s_rival_intro", cat: "story", job: true, maxAge: 30, w: 4,
    title: "{rival}",
    text: "{rival} started the same week as you. Same school year, same job, sharper suits. Everyone compares you two.",
    choices: [
      { t: "Compete", fx: (g, h) => { g.flags.rival = "compete"; h.perf(3); return "Competition makes you both better, and slightly worse people."; } },
      { t: "Make them an ally", fx: (g, h) => { g.flags.rival = "ally"; h.stat("network", 3); return "You team up. Two people watching each other's backs."; } },
    ] },
  { id: "s_rival_promo", cat: "story", w: 3, when: g => !!g.flags.rival, after: 30,
    title: "{rival} got promoted",
    text: "{rival} got promoted a year ahead of you. They post about it with a humble-brag caption.",
    choices: [
      { t: "Congratulate them sincerely", fx: (g, h) => { h.stat("happy", -2); h.skill("composure", 3); return "Comparison is the thief of joy. You run your own race."; } },
      { t: "Use it as fuel", fx: (g, h) => { g.life.effort = "grind"; h.perf(5); return "You start coming in earlier."; } },
    ] },
  { id: "s_rival_poach", cat: "story", w: 2, when: g => !!g.flags.rival && g.job, after: 70,
    title: "{rival} wants to hire you",
    text: "{rival} now runs their own firm and wants you as a partner.",
    choices: [
      { t: "Join them", fx: (g, h) => { const c = g.job.careerId; g.offers.push({ id: "o_rv" + g.month, careerId: c, rank: Math.min(g.job.rank + 1, 9), city: g.city, firm: "{rival}'s firm".replace("{rival}", g.npc.rival), salary: h.r(g.job.salary * 1.2), expires: g.month + 3, src: "Old rival" }); return g.flags.rival === "ally" ? "Years of alliance pay off. The offer is in your offers." : "Strange how things turn out. The offer is in your offers."; } },
      { t: "Decline", fx: () => "You prefer not to work for {rival}." },
    ] },
  // ---- insider trading chain
  { id: "s_insider_tip", cat: "ethics", minAge: 26, w: 1.5, when: (g, h) => h.liquid > 20000, ctx: (g, h) => { const s = h.stock(); return s ? { tk: s.tk, nm: s.name, src: h.pick([g.npc.friend, g.npc.friend2, "your brother-in-law", "a college roommate"]) } : null; },
    title: "A friendly tip",
    text: "Over drinks, {src}, who works in corporate development, says: \"Don't tell anyone, but {nm} is getting bought next month at a 40% premium.\"",
    choices: [
      { t: "Buy $30k of {tk}", if: (g, h) => h.cash > 30000, fx: (g, h, c) => { h.hold(c.tk, 30000); g.E.stocks[c.tk].price *= 1.38; h.hold(c.tk, -1e12); g.flags.insider = g.month; h.stat("ethics", -15); return "The deal is announced. You sell for a ~38% gain. The SEC runs software that flags trades right before mergers. Unusual trading ahead of deals gets reviewed."; } },
      { t: "Buy a little, through your partner's account", if: (g, h) => !!g.life.partner, fx: (g, h, c) => { h.gain(6000); g.flags.insider = g.month; g.flags.insiderPartner = 1; h.stat("ethics", -12); return "A smaller gain, in a different name. Investigators check family accounts first."; } },
      { t: "Do nothing, and tell them never to share that again", fx: (g, h) => { h.stat("ethics", 6); return "Trading on material, non-public information is a federal crime. You were never tempted. Mostly."; } },
    ] },
  { id: "s_insider_sec", cat: "ethics", w: 8, when: g => g.flags.insider && g.month - g.flags.insider > 9,
    title: "A letter from the SEC",
    text: "The SEC's Division of Enforcement is requesting \"information regarding your trading\" ahead of the merger. Your lawyer says to say nothing without counsel.",
    choices: [
      { t: "Cooperate and settle", fx: (g, h) => { g.flags.insider = 0; h.money(-h.k(120000 * h.cpi())); h.stat("rep", -20); g.flags.barred = 1; if (g.job && G_fin(g)) h.fire("Barred", "You're barred from the securities industry."); return "You pay back the profit plus a penalty and accept a lifetime industry bar. No prison."; } },
      { t: "Deny everything", fx: (g, h) => { g.flags.insider = 0; h.money(-h.k(250000 * h.cpi())); if (h.chance(0.55)) { g.flags.barred = 1; h.end("prison"); return "Phone records, texts and a cooperating friend. Convicted. 18 months in federal prison."; } h.stat("rep", -10); return "They can't prove it. $250k in legal fees. You don't sleep for a year."; } },
    ] },
  // ---- hiding losses
  { id: "s_hide_loss", cat: "ethics", careers: ["snt", "hf", "prop", "crypto"], w: 1.5,
    title: "A losing trade",
    text: "A trade went badly: you're down $4M. Booking it now ruins your year. You could hide it in an error account until it comes back.",
    choices: [
      { t: "Book the loss honestly", fx: (g, h) => { h.perf(-12); h.stat("ethics", 4); return "A terrible quarter, and nobody can ever say you lied."; } },
      { t: "Hide it until it recovers", fx: (g, h) => { g.flags.hidden = { m: g.month, size: 4 }; h.stat("ethics", -12); return "It doesn't recover. So you double it to win it back. This is exactly how rogue traders have taken down entire banks."; } },
    ] },
  { id: "s_hide_grow", cat: "ethics", w: 8, when: g => g.flags.hidden && g.month - g.flags.hidden.m > 4,
    title: "The hole gets deeper",
    text: (c, g) => `The hidden loss is now $${g.flags.hidden.size * 3}M. Auditors start their review in three weeks.`,
    choices: [
      { t: "Confess", fx: (g, h) => { g.flags.hidden = null; h.stat("rep", -25); g.flags.barred = 1; if (g.job) h.fire("Fired for cause", "Fired, and barred from the industry."); h.money(-h.k(60000 * h.cpi())); return "You avoid prison by confessing. Your career in markets is over."; } },
      { t: "One more big trade to fix it", fx: (g, h) => { const f = g.flags.hidden; g.flags.hidden = null; if (h.chance(0.15)) { h.stat("ethics", -5); return "It works. The hole is closed. Nobody ever knows. You will never be the same."; } g.flags.barred = 1; h.end("prison"); return "It goes wrong. The loss is now big enough to make the news. Fraud charges. 6 years."; } },
    ] },
  // ---- whistleblower
  { id: "s_whistle", cat: "ethics", job: true, minAge: 30, w: 1, when: g => g.job.rank >= 1,
    title: "You found something",
    text: "You discover {firm} has been overcharging clients on fees for years, quietly, about $200M total.",
    choices: [
      { t: "Report it to the SEC whistleblower program", fx: (g, h) => { h.stat("ethics", 10); const award = h.chance(0.25) ? h.k(h.between(5e6, 120e6) * h.between(0.1, 0.3)) : 0; if (award) { h.gain(award); h.fire("Left after whistleblowing", "You leave the firm."); h.stat("rep", 5); return `Two years later the SEC fines the firm. Whistleblowers can get 10 to 30% of sanctions over $1M. Your award: ${h.fmt(award)}.`; } h.perf(-10); return "The case drags on. You're frozen out at work, though retaliation is illegal."; } },
      { t: "Raise it internally", fx: (g, h) => { h.stat("ethics", 4); if (h.chance(0.4)) { h.stat("rep", 4); return "Compliance fixes it and refunds clients."; } h.perf(-5); return "It goes nowhere. You start to wonder about your firm."; } },
      { t: "Keep quiet", fx: (g, h) => { h.stat("ethics", -6); return "Not your problem. Except it is."; } },
    ] },
  // ---- legacy & late career
  { id: "s_board_seat", cat: "career", minAge: 45, w: 2, when: (g, h) => g.p.rep > 60,
    title: "Board seat",
    text: "A public company invites you to join its board of directors: about $280,000 a year in cash and stock for eight meetings.",
    choices: [
      { t: "Accept", fx: (g, h) => { h.addSide({ id: "board", kind: "income", name: "Board of directors", income: 23000 * h.cpi(), vol: 0.02, stress: 0.4 }); h.stat("rep", 6); return "Directors approve big decisions and hire and fire the CEO. You're legally responsible to shareholders."; } },
      { t: "Decline", fx: () => "Not enough time to do it right." },
    ] },
  { id: "s_book", cat: "career", minAge: 40, w: 1.2, when: (g, h) => g.p.rep > 50,
    title: "Write a book?",
    text: "A publisher offers a $120,000 advance for a book about your career and what you've learned.",
    choices: [
      { t: "Write it", fx: (g, h) => { h.income_(h.k(120000 * h.cpi())); h.stat("rep", 6); h.stat("stress", 6); if (h.chance(0.15)) { h.addSide({ id: "royalty", kind: "income", name: "Book royalties", income: 6000 * h.cpi(), vol: 0.3, months: 72 }); return "It becomes a bestseller. Royalties for years."; } return "It sells modestly. Your mom buys 40 copies."; } },
      { t: "No", fx: () => "Maybe after retirement." },
    ] },
  { id: "s_teach_class", cat: "career", minAge: 38, w: 1.2,
    title: "Teach a class",
    text: "Your old university asks you to teach one finance course a semester as an adjunct professor.",
    choices: [
      { t: "Do it", fx: (g, h) => { h.addSide({ id: "adjunct", kind: "income", name: "Adjunct professor", income: 1500 * h.cpi(), vol: 0.02, stress: 0.5 }); h.stat("happy", 4); h.stat("network", 3); return "Twenty-five hungry students. You remember being one."; } },
      { t: "Pass", fx: () => "No time." },
    ] },
  { id: "s_philanthropy", cat: "life", minAge: 45, w: 1.5, when: (g, h) => h.nw > 5e6,
    title: "Giving back",
    text: "You have more money than you'll ever spend. A donor-advised fund lets you give appreciated stock to charity, deduct its full value, and pay no capital gains tax on it.",
    choices: [
      { t: "Give $1M of stock", fx: (g, h) => { const v = 1e6; let left = v; for (const id of Object.keys(g.m.hold)) { if (left <= 0) break; const px = id === "IDX" ? g.E.eq : id === "BND" ? g.E.bond : id === "GLD" ? g.E.gold : id === "CRY" ? g.E.crypto : (g.E.stocks[id] || {}).price || 0; const val = g.m.hold[id].u * px; const t = Math.min(val, left); const f = val ? t / val : 0; g.m.hold[id].u *= 1 - f; g.m.hold[id].basis *= 1 - f; left -= t; } h.money(v * 0.37 * 0.6); h.stat("happy", 10); h.stat("rep", 8); return "A scholarship fund in your name at your old school. The tax deduction made it cost far less than $1M."; } },
      { t: "Not yet", fx: () => "You'll do it in your will." },
    ] },
  { id: "s_retire_number", cat: "money", minAge: 35, w: 3, when: (g, h) => h.nw > 25 * Math.max(60000, (g.lastSpend ? Object.values(g.lastSpend).reduce((a, b) => a + (b || 0), 0) : 4000) * 12),
    title: "You've hit your number",
    text: (c, g, h) => `A common rule of thumb says you can retire when your investments are 25 times your yearly spending. That lets you withdraw about 4% a year. You're past it.`,
    choices: [
      { t: "Retire early", fx: (g, h) => { g.flags.fire = 1; h.fire("Retired early", "You hand in your notice."); h.end("retired"); return "Financially independent. The rest of your life is yours."; } },
      { t: "Keep working, for the love of it", fx: (g, h) => { h.stat("happy", 3); return "Working because you want to, not because you have to, feels different."; } },
    ] },
];

function G_fin(g) { return ["ib", "snt", "hf", "wealth", "am", "pe", "ria", "boutique", "research", "prop", "crypto", "sportsagent", "family", "insurance"].includes(g.job.careerId); }
