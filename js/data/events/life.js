// Relationships, family, health, friends.
export default [
  { id: "l_dating_app", cat: "life", maxAge: 45, w: 3, repeat: 4, gap: 10, when: (g, h) => h.single, ctx: (g, h) => ({ date: h.person(), job: h.pick(["a nurse", "a public defender", "a pilot", "a product designer", "a high school teacher", "a dermatologist", "a chef", "a startup founder", "an architect", "a PhD student", "a firefighter", "an equity research analyst"]), inc: h.pick([65000, 80000, 110000, 140000, 52000, 300000, 75000, 40000, 120000, 38000, 95000, 160000]) }), key: c => c.date,
    title: "A good first date",
    text: "You meet {date}, {job}, on a dating app. Three hours at a wine bar feels like twenty minutes.",
    choices: [
      { t: "See where it goes", fx: (g, h, c) => { if (h.chance(0.55)) { g.life.rel = "dating"; g.life.partner = { name: c.date, job: c.job, income: c.inc * h.cpi(), happy: 72, since: g.month }; h.stat("happy", 8); return "It goes somewhere. You're seeing someone."; } return "Two more dates, then it fizzles. Dating is a numbers game too."; } },
      { t: "Too busy right now", fx: (g, h) => { h.stat("happy", -1); return "Work wins again."; } },
    ] },
  { id: "l_move_in", cat: "life", w: 4, when: g => g.life.rel === "dating" && g.month - g.life.partner.since > 10 && !g.flags.livingTogether,
    title: "Move in together?",
    text: "{partner} suggests moving in together. One rent instead of two.",
    choices: [
      { t: "Yes", fx: (g, h) => { g.flags.livingTogether = 1; g.life.partner.happy += 8; if (g.life.housing === "roommates") g.life.housing = "studio"; h.stat("happy", 4); return "Splitting rent is the first financial merger. You also learn how they load a dishwasher."; } },
      { t: "Not yet", fx: (g) => { g.life.partner.happy -= 8; return "{partner} says it's fine. It's not entirely fine."; } },
    ] },
  { id: "l_propose", cat: "life", w: 4, when: g => g.life.rel === "dating" && g.month - g.life.partner.since > 20,
    title: "The ring",
    text: (c, g, h) => `You've been with {partner} for ${Math.floor((g.month - g.life.partner.since) / 12)} years. A ring would cost anywhere from ${h.fmt(3000)} to ${h.fmt(30000)}. A wedding averages ${h.fmt(35000 * h.cpi())}.`,
    choices: [
      { t: "Propose, small wedding", fx: (g, h) => { if (h.chance(0.82 + (g.life.partner.happy - 60) / 200)) { h.money(-h.k(18000 * h.cpi())); g.life.rel = "married"; g.flags.marriedAt = g.month; g.flags.nwAtMarriage = h.nw; h.stat("happy", 12); g.life.partner.happy = 85; return "They say yes. A small wedding with the people who matter. You now file taxes jointly, which often lowers the bill for couples with different incomes."; } g.life.rel = "single"; g.life.partner = null; h.stat("happy", -15); return "They say they're not ready. It ends a few weeks later."; } },
      { t: "Propose, big wedding", fx: (g, h) => { if (h.chance(0.85)) { h.money(-h.k(75000 * h.cpi())); g.life.rel = "married"; g.flags.marriedAt = g.month; g.flags.nwAtMarriage = h.nw; h.stat("happy", 14); g.life.partner.happy = 88; h.stat("network", 3); return "250 guests, a band, a photographer who costs more than your first car. A great day."; } g.life.rel = "single"; g.life.partner = null; h.stat("happy", -15); return "They say no. It's over."; } },
      { t: "Not yet", fx: (g) => { g.life.partner.happy -= 10; return "They start to wonder what you're waiting for."; } },
    ] },
  { id: "l_prenup", cat: "money", w: 3, when: (g, h) => g.life.rel === "dating" && g.month - g.life.partner.since > 18 && h.nw > 1e6,
    title: "The prenup talk",
    text: (c, g, h) => `You're worth ${h.fmt(h.nw)} and getting serious with {partner}. Your lawyer says a prenup protects assets you had before the marriage.`,
    choices: [
      { t: "Bring it up", fx: (g, h) => { g.flags.prenup = 1; g.life.partner.happy -= h.chance(0.5) ? 15 : 2; return "An awkward conversation. Signed."; } },
      { t: "Skip it, it's love", fx: () => "Romantic. Also a financial decision." },
    ] },
  { id: "l_breakup", cat: "life", w: 4, when: g => g.life.rel === "dating" && g.life.partner.happy < 35,
    title: "It's over",
    text: "{partner} says you're never present: always at work or on your phone. They're leaving.",
    choices: [{ t: "Let them go", fx: (g, h) => { h.mark("ex", g.life.partner.name); g.life.rel = "single"; g.life.partner = null; g.flags.livingTogether = 0; h.stat("happy", -12); return "The apartment is quiet now."; } }] },
  { id: "l_divorce", cat: "life", w: 5, when: g => g.life.rel === "married" && g.life.partner.happy < 25,
    title: "Divorce",
    text: "{partner} files for divorce. In most states, what you built during the marriage gets split.",
    choices: [
      { t: "Mediate", fx: (g, h) => { const gained = Math.max(0, h.nw - (g.flags.prenup ? (g.flags.nwAtMarriage || 0) : 0) - (g.flags.prenup ? 0 : 0)); const split = Math.max(0, (h.nw - (g.flags.prenup ? (g.flags.nwAtMarriage || 0) : 0)) * 0.5); const legal = h.k(25000 * h.cpi()); payDivorce(g, h, split + legal); g.life.rel = "divorced"; g.life.partner = null; h.stat("happy", -20); if (g.life.kids.length) h.addSide({ id: "cs", kind: "expense", name: "Child support", cost: h.income * 0.17 / 12 }); return `You split about ${h.fmt(split)} of assets and pay ${h.fmt(legal)} in legal fees.${g.life.kids.length ? " Child support starts next month." : ""}${g.flags.prenup ? " The prenup protected what you had before." : ""}`; } },
      { t: "Fight in court", fx: (g, h) => { const split = Math.max(0, h.nw * h.between(0.35, 0.6)); const legal = h.k(150000 * h.cpi()); payDivorce(g, h, split + legal); g.life.rel = "divorced"; g.life.partner = null; h.stat("happy", -28); h.stat("stress", 20); if (g.life.kids.length) h.addSide({ id: "cs", kind: "expense", name: "Child support", cost: h.income * 0.17 / 12 }); return `Two years of lawyers. ${h.fmt(legal)} in fees and ${h.fmt(split)} to your ex. Only the lawyers won.`; } },
      { t: "Try couples therapy first", fx: (g, h) => { h.money(-h.k(6000 * h.cpi())); if (h.chance(0.45)) { g.life.partner.happy = 60; return "It's hard work, and it works. You stay together."; } g.life.partner.happy = 10; return "You try. It doesn't save it."; } },
    ] },
  { id: "l_baby", cat: "life", maxAge: 46, w: 3, repeat: 4, gap: 24, when: (g, h) => g.life.rel === "married" && (g.flags.wantKids !== false), ctx: (g, h) => ({ kn: h.first() }), key: c => c.kn,
    title: (c, g) => g.life.kids.length ? "Another one?" : "Kids?",
    text: (c, g, h) => g.life.kids.length ? `You have ${g.life.kids.length} kid${g.life.kids.length > 1 ? "s" : ""}. {partner} brings up having another.` : "{partner} brings up having kids. Childcare alone costs $1,500 to $3,000 a month in most cities.",
    choices: [
      { t: "Yes", fx: (g, h, c) => { g.life.kids.push({ name: c.kn, ageM: 0 }); h.stat("happy", 10); h.stat("stress", 8); h.money(-h.k(5000 * h.cpi())); g.life.partner.happy += 10; return `${c.kn} is born. Your life, sleep and budget will never be the same.`; } },
      { t: "Not now", fx: g => { if (!g.life.kids.length) g.life.partner.happy -= 6; return "You wait."; } },
      { t: "We're done / not for us", fx: g => { g.flags.wantKids = false; return "You agree. It's settled."; } },
    ] },
  { id: "l_kid_milestone", cat: "life", w: 3, repeat: 8, gap: 18, when: g => g.life.kids.some(k => k.ageM > 48), ctx: (g, h) => { const k = h.pick(g.life.kids.filter(k => k.ageM > 48)); return { kn: k.name, moment: h.pick(["has a school play on a Tuesday at 2 PM", "has a championship game on Saturday", "is struggling in math and needs help every night", "asks why you're never home for dinner", "wins the science fair", "is being bullied at school"]) }; }, key: c => c.kn + c.moment,
    title: "{kn}",
    text: "{kn} {moment}.",
    choices: [
      { t: "Be there, whatever it takes", fx: (g, h) => { g.tc.familyWins = (g.tc.familyWins || 0) + 1; h.stat("happy", 6); h.perf(-3); return "Work can wait. This can't."; } },
      { t: "Work comes first this time", fx: (g, h) => { g.tc.missed = (g.tc.missed || 0) + 1; h.stat("happy", -5); h.perf(2); if (g.life.partner) g.life.partner.happy -= 4; return "You miss it. There will be other times, you tell yourself."; } },
    ] },
  { id: "l_kid_college", cat: "money", w: 5, repeat: 6, gap: 12, when: g => g.life.kids.some(k => k.ageM >= 210 && k.ageM < 216 && !k.collegeDecided), ctx: (g, h) => { const k = g.life.kids.find(k => k.ageM >= 210 && k.ageM < 216 && !k.collegeDecided); return { kn: k.name, idx: g.life.kids.indexOf(k) }; }, key: c => c.kn,
    title: "{kn} got into college",
    text: (c, g, h) => `{kn} got into a private university (about ${h.fmt(90000 * Math.pow(1.045, g.month / 12))} a year with housing) and the state school (about ${h.fmt(35000 * Math.pow(1.045, g.month / 12))}).`,
    choices: [
      { t: "Private school, we'll pay", fx: (g, h, c) => { const k = g.life.kids[c.idx]; k.collegeDecided = 1; k.college = true; k.cmult = 2.6; return "Four years, a world-class network, and a very large bill."; } },
      { t: "State school", fx: (g, h, c) => { const k = g.life.kids[c.idx]; k.collegeDecided = 1; k.college = true; return "A great education at a third of the price."; } },
      { t: "They take loans, like you did", fx: (g, h, c) => { const k = g.life.kids[c.idx]; k.collegeDecided = 1; k.college = false; h.stat("happy", -2); return "{kn} graduates with debt and an understanding of interest rates."; } },
    ] },
  { id: "l_parent_sick", cat: "life", minAge: 38, w: 3, when: g => g.life.parents.health < 50 && !g.flags.parentCare,
    title: "Your mom's diagnosis",
    text: "Your mom calls. The diagnosis is serious. Your parents' savings won't cover long-term care, which can cost $8,000 to $12,000 a month.",
    choices: [
      { t: "Pay for care", fx: (g, h) => { g.flags.parentCare = 1; g.life.parents.support = 6000 * h.cpi(); h.stat("stress", 8); return "You become part of the sandwich generation: paying for kids and parents at the same time."; } },
      { t: "Move closer and help in person", fx: (g, h) => { g.flags.parentCare = 1; g.life.parents.support = 1500 * h.cpi(); h.perf(-6); h.stat("happy", 3); return "You take more time off than your career likes. You'll never regret it."; } },
      { t: "Let your sibling handle it", fx: (g, h) => { g.flags.parentCare = 1; h.stat("happy", -6); g.npc.siblingAngry = 1; return "{sibling} handles it. Thanksgiving is tense for a decade."; } },
    ] },
  { id: "l_parent_dies", cat: "life", minAge: 45, w: 4, when: g => g.life.parents.health < 20 && !g.flags.parentDied,
    title: "Saying goodbye",
    text: "Your mom passes away peacefully, with family around her.",
    choices: [{ t: "Grieve", fx: (g, h) => { g.flags.parentDied = 1; g.life.parents.support = 0; g.life.parents.health = 60; h.stat("happy", -18); const inh = h.k(h.between(0, 250000) * h.cpi()); if (inh > 0) h.money(inh); return inh > 0 ? `She left you ${h.fmt(inh)}. You'd give it all back.` : "There's no money left after her care. That was always the point of saving it."; } }] },
  { id: "l_health_scare", cat: "life", minAge: 35, w: 2, when: g => g.p.health < 60,
    title: "Health scare",
    text: (c, g, h) => `Your annual physical: high blood pressure, prediabetes, and a doctor who looks at you over her glasses. "How many hours do you work?"`,
    choices: [
      { t: "Overhaul your habits", fx: (g, h) => { g.flags.fitness = 1; h.stat("health", 12); h.addSide({ id: "gym", kind: "expense", name: "Trainer and gym", cost: 350 * h.cpi() }); h.stat("stress", -5); return "A trainer, a sleep schedule, fewer client steak dinners. Your numbers improve in six months."; } },
      { t: "Medication and move on", fx: (g, h) => { h.stat("health", 3); return "The pills help. The causes stay."; } },
    ] },
  { id: "l_medical_bill", cat: "money", w: 1.5, repeat: 2, gap: 36, ctx: (g, h) => ({ what: h.pick(["a broken wrist from a ski trip", "appendicitis", "a kidney stone", "a torn ACL in a pickup basketball game"]), amt: h.k(h.between(3000, 9000) * h.cpi()) }), key: c => c.what,
    title: "The bill",
    text: (c, g, h) => `After ${c.what}, you get the bill: ${h.fmt(c.amt * 6)} billed, insurance pays most, you owe ${h.fmt(c.amt)}: your deductible and coinsurance.`,
    choices: [
      { t: "Pay it", fx: (g, h, c) => { h.money(-c.amt); return "Paid. In the U.S., even good insurance has a deductible."; } },
      { t: "Call and negotiate", fx: (g, h, c) => { h.money(-c.amt * 0.65); h.skill("sales", 1); return "You ask for an itemized bill and dispute two charges. They knock off 35%. Always ask."; } },
    ] },
  { id: "l_friend_wedding", cat: "life", maxAge: 40, w: 2, repeat: 3, gap: 14, ctx: (g, h) => ({ fr: h.pick([g.npc.friend, g.npc.friend2, h.person()]), place: h.pick(["Tulum", "Napa", "Lake Como", "Charleston", "Maui"]) }), key: c => c.fr,
    title: "Destination wedding",
    text: (c, g, h) => `${c.fr} is getting married in ${c.place}. Flights, hotel, bachelor party, gift: about ${h.fmt(4200 * h.cpi())}.`,
    choices: [
      { t: "Go", fx: (g, h) => { h.money(-h.k(4200 * h.cpi())); h.stat("happy", 5); h.stat("network", 1); return "A great weekend with old friends."; } },
      { t: "Send a gift instead", fx: (g, h) => { h.money(-300); h.stat("happy", -1); return "They understand. Mostly."; } },
    ] },
  { id: "l_pet", cat: "life", w: 1.5, when: g => g.life.pets.length === 0,
    title: "A dog?",
    text: "A shelter has a goofy one-year-old lab mix who looks at you like you hung the moon.",
    choices: [
      { t: "Adopt", fx: (g, h) => { g.life.pets.push({ name: h.pick(["Bear", "Penny", "Mochi", "Ziggy", "Biscuit", "Luna", "Moose"]) }); h.stat("happy", 6); return "A dog. About $150 a month, plus vet bills, and worth it."; } },
      { t: "Not with your hours", fx: () => "You're realistic about your schedule." },
    ] },
  { id: "l_old_friend", cat: "life", w: 1.5, minAge: 30,
    title: "Old friend",
    text: "{friend} texts after two years: \"Miss you. Dinner?\" You've canceled on them four times.",
    choices: [
      { t: "Make it happen", fx: (g, h) => { h.mark("keptFriend", g.npc.friend); h.stat("happy", 5); return "Three hours that feel like college again. Studies of long lives consistently point to close relationships as one of the strongest predictors of happiness."; } },
      { t: "\"Crazy busy, soon!\"", fx: (g, h) => { h.mark("ghosted", g.npc.friend); h.stat("happy", -2); return "Soon never comes."; } },
    ] },
  { id: "l_sabbatical", cat: "life", minAge: 32, w: 1.5, when: (g, h) => h.liquid > 80000 && g.job,
    title: "Take a year off?",
    text: "You have enough saved to take a year off and travel the world. Your career would pause, maybe restart lower.",
    choices: [
      { t: "Do it", fx: (g, h) => { h.money(-h.k(45000 * h.cpi())); h.fire("Sabbatical", "You quit to travel for a year."); g.flags.sabbatical = g.month; h.stat("happy", 15); h.stat("stress", -40); h.stat("health", 8); g.p.burnout = 0; g.p.ageM += 0; return "Lisbon, Hanoi, Patagonia, Kyoto. You come back with a different idea of what matters."; } },
      { t: "Maybe someday", fx: () => "Someday is a common day for dreams." },
    ] },
  { id: "l_therapy", cat: "life", w: 1.5, when: g => g.p.happy < 35,
    title: "Low",
    text: "You've felt flat for months. Not sad exactly. Nothing feels like anything.",
    choices: [
      { t: "See a therapist", fx: (g, h) => { h.addSide({ id: "therapy2", kind: "expense", name: "Therapy", cost: 500 * h.cpi() }); h.stat("happy", 12); return "It helps more than you expected. Strong people ask for help."; } },
      { t: "Push through", fx: (g, h) => { h.stat("happy", -3); return "It doesn't go away on its own."; } },
    ] },
  { id: "l_marathon", cat: "life", w: 1, maxAge: 55,
    title: "Marathon",
    text: "Your coworker dares you to sign up for a marathon in six months.",
    choices: [
      { t: "Train for it", fx: (g, h) => { g.flags.fitness = 1; h.stat("health", 8); h.stat("stress", -5); h.skill("composure", 3); return "Mile 20 is the hardest thing you've ever done. Mile 26.2 is the best feeling."; } },
      { t: "Pass", fx: () => "Your knees thank you." },
    ] },
  { id: "l_midlife", cat: "life", minAge: 44, maxAge: 54, w: 2, when: (g, h) => h.nw > 1e6,
    title: "Is this it?",
    text: "You have everything you thought you wanted at 22. You wake up at 4 AM wondering if any of it matters.",
    choices: [
      { t: "Buy a Porsche", fx: (g, h) => { g.life.car = "exotic"; g.m.debt.car = { bal: 180000 * h.cpi(), pay: 3200 * h.cpi(), months: 60 }; h.stat("happy", 5); return "It's fun for about four months."; } },
      { t: "Volunteer and mentor", fx: (g, h) => { g.life.charity += 500 * h.cpi(); h.stat("happy", 10); h.stat("ethics", 4); return "Teaching financial literacy to kids from your old neighborhood. It matters."; } },
      { t: "Plan an early exit", fx: g => { g.flags.planExit = 1; return "You start calculating your number."; } },
    ] },
  { id: "l_sibling_money", cat: "life", minAge: 30, w: 1.5, when: (g, h) => h.nw > 300000,
    title: "{sibling} is struggling",
    text: "{sibling} lost their job and is behind on the mortgage. They'd never ask, but your mom told you.",
    choices: [
      { t: "Quietly help with a few months of payments", fx: (g, h) => { h.mark("helpedSibling", g.npc.sibling); h.money(-h.k(12000 * h.cpi())); h.stat("happy", 3); return "You don't make it a big deal. Neither do they."; } },
      { t: "Help them update their resume and network", fx: (g, h) => { h.stat("network", -1); return "Your intro lands them an interview. They get the job."; } },
      { t: "Stay out of it", fx: () => "It's their life." },
    ] },
];

function payDivorce(g, h, amt) {
  // take from liquid first, then retirement (split via court order), then home
  let left = amt;
  const take = (k) => { const t = Math.min(g.m[k], left); g.m[k] -= t; left -= t; };
  take("cash"); take("hysa");
  for (const id of Object.keys(g.m.hold)) { if (left <= 0) break; const px = id === "IDX" ? g.E.eq : id === "BND" ? g.E.bond : id === "GLD" ? g.E.gold : id === "CRY" ? g.E.crypto : (g.E.stocks[id] || {}).price || 0; const v = g.m.hold[id].u * px; const t = Math.min(v, left); const f = v > 0 ? t / v : 0; g.m.hold[id].u *= 1 - f; g.m.hold[id].basis *= 1 - f; left -= t; }
  take("k401"); take("ira");
  if (left > 0 && g.m.home) { const eq = g.m.home.value - (g.m.debt.mortgage?.bal || 0); if (eq > 0) { const r = h.g; g.m.cash += eq; g.m.debt.mortgage = null; g.m.home = null; g.life.housing = "studio"; const t = Math.min(g.m.cash, left); g.m.cash -= t; left -= t; } }
  if (left > 0) g.m.debt.other.push({ name: "Divorce settlement", bal: left, rate: 0.05, pay: left / 60 });
}
