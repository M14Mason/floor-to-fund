// World data: people names, cities, sectors, fictional companies and firms.

export const FIRST = ["James","Maya","Ethan","Priya","Marcus","Sofia","Daniel","Aisha","Ryan","Elena","Kevin","Hannah","Omar","Grace","Lucas","Chloe","Andre","Nadia","Tyler","Mei","Jordan","Isabel","Victor","Leah","Samuel","Zoe","Hiro","Camila","Derek","Fatima","Connor","Ava","Rafael","Jasmine","Ben","Olivia","Ravi","Natalie","Theo","Lauren","Malik","Ingrid","Diego","Rachel","Kenji","Brooke","Felix","Simone","Grant","Yara","Wesley","Tessa","Arjun","Monica","Caleb","Vivian","Hugo","Claire","Desmond","Lena","Patrick","Amara","Spencer","Rosa","Elliot","Dana","Nikolai","Paige","Andrew","Quinn","Bianca","Trevor","Harper","Jamal","Ines","Russell","Eva","Colin","Talia","Mason","Gwen","Silas","Noor","Blake","Vera","Gabe","Lucia","Owen","Kira","Reed","Anya","Miles","Sasha","Phillip","Celeste","Rohan","Margo","Dante","Ruth"];
export const LAST = ["Chen","Patel","Morgan","Reyes","Kim","Walsh","Okafor","Nguyen","Schmidt","Rossi","Hale","Cohen","Park","Alvarez","Whitaker","Singh","Foster","Ivanova","Brennan","Tanaka","Mercer","Duarte","Lindqvist","Abara","Sterling","Romano","Fischer","Haddad","Vance","Moreau","Castillo","Byrne","Kowalski","Osei","Langford","Sato","Delgado","Hartman","Ng","Ferraro","Coleman","Bakshi","Novak","Ashford","Mendez","Quinlan","Yoon","Barrett","Volkov","Pruitt","Easton","Garza","Holloway","Iyer","Jansen","Kerr","Lowell","Mbeki","Nash","Ortega","Pike","Ruiz","Stroud","Thorne","Underwood","Vargas","Weller","Xu","Young","Zeller","Achebe","Blackwood","Carrow","Dunmore","Ellison","Fairchild","Gallo","Hargrove","Ito","Juarez"];

// rent = monthly 1BR baseline (2027 dollars), hpi = median home price, state tax key, cost = living cost multiplier
export const CITIES = {
  "New York":      { rent: 4300, home: 850000, state: "NY", nyc: true, cost: 1.35, finance: 1.0, tech: 0.6, propTax: 0.017 },
  "San Francisco": { rent: 3500, home: 1300000, state: "CA", cost: 1.35, finance: 0.5, tech: 1.0, propTax: 0.012 },
  "Los Angeles":   { rent: 2900, home: 1000000, state: "CA", cost: 1.25, finance: 0.4, tech: 0.5, propTax: 0.012 },
  "San Diego":     { rent: 2800, home: 950000, state: "CA", cost: 1.2, finance: 0.25, tech: 0.4, propTax: 0.012 },
  "Chicago":       { rent: 2300, home: 380000, state: "IL", cost: 1.05, finance: 0.6, tech: 0.4, propTax: 0.021 },
  "Boston":        { rent: 3300, home: 800000, state: "MA", cost: 1.25, finance: 0.6, tech: 0.6, propTax: 0.011 },
  "Houston":       { rent: 1500, home: 330000, state: "TX", cost: 0.92, finance: 0.4, tech: 0.3, propTax: 0.021 },
  "Dallas":        { rent: 1700, home: 410000, state: "TX", cost: 0.95, finance: 0.5, tech: 0.4, propTax: 0.020 },
  "Miami":         { rent: 2800, home: 600000, state: "FL", cost: 1.15, finance: 0.5, tech: 0.3, propTax: 0.018 },
  "Seattle":       { rent: 2500, home: 850000, state: "WA", cost: 1.2, finance: 0.3, tech: 0.9, propTax: 0.010 },
  "Charlotte":     { rent: 1650, home: 400000, state: "NC", cost: 0.95, finance: 0.6, tech: 0.2, propTax: 0.010 },
  "Denver":        { rent: 1900, home: 600000, state: "CO", cost: 1.05, finance: 0.3, tech: 0.4, propTax: 0.006 },
  "Washington DC": { rent: 2600, home: 700000, state: "DC", cost: 1.2, finance: 0.4, tech: 0.4, propTax: 0.009 },
  "Austin":        { rent: 1800, home: 520000, state: "TX", cost: 1.0, finance: 0.2, tech: 0.7, propTax: 0.019 },
  "Atlanta":       { rent: 1750, home: 420000, state: "GA", cost: 0.97, finance: 0.4, tech: 0.4, propTax: 0.010 },
  "Omaha":         { rent: 1200, home: 290000, state: "NE", cost: 0.85, finance: 0.3, tech: 0.1, propTax: 0.017 },
  "London":        { rent: 3200, home: 900000, state: "UK", cost: 1.3, finance: 0.9, tech: 0.5, propTax: 0.004 },
  "Hong Kong":     { rent: 3600, home: 1400000, state: "HK", cost: 1.35, finance: 0.8, tech: 0.3, propTax: 0.003 },
};

export const SECTORS = [
  { id: "tech", name: "Technology", beta: 1.3, rateSens: -1.4, cyc: 1.1 },
  { id: "fin", name: "Financials", beta: 1.15, rateSens: 0.6, cyc: 1.3 },
  { id: "health", name: "Healthcare", beta: 0.75, rateSens: -0.3, cyc: 0.5 },
  { id: "energy", name: "Energy", beta: 1.0, rateSens: 0.3, cyc: 1.2 },
  { id: "consumer", name: "Consumer", beta: 1.05, rateSens: -0.6, cyc: 1.2 },
  { id: "staples", name: "Staples", beta: 0.6, rateSens: -0.2, cyc: 0.4 },
  { id: "indust", name: "Industrials", beta: 1.1, rateSens: -0.3, cyc: 1.2 },
  { id: "util", name: "Utilities", beta: 0.5, rateSens: -1.0, cyc: 0.3 },
  { id: "realestate", name: "Real Estate", beta: 1.0, rateSens: -1.6, cyc: 1.0 },
  { id: "materials", name: "Materials", beta: 1.1, rateSens: 0.0, cyc: 1.3 },
  { id: "comm", name: "Media & Telecom", beta: 0.95, rateSens: -0.6, cyc: 0.9 },
];

// Fictional listed companies. q = quality (affects drift and survival), v = idiosyncratic volatility
export const COMPANIES = [
  ["Halcyon Systems","HLCN","tech",0.8,0.09],["Vantor Semiconductor","VNTR","tech",0.7,0.13],["Cloudmere","CLDM","tech",0.5,0.14],["Quillbyte AI","QBYT","tech",0.4,0.2],["Ostrander Software","OSTR","tech",0.75,0.08],
  ["Granite Harbor Bank","GHB","fin",0.7,0.08],["Pellwood Capital Group","PWCG","fin",0.6,0.1],["Ardent Insurance","ARDI","fin",0.75,0.06],["Lumen Pay","LMPY","fin",0.45,0.16],
  ["Corvane Pharma","CRVN","health",0.6,0.12],["Medisphere Health","MDSP","health",0.8,0.06],["Helix Thera","HLXT","health",0.3,0.24],["Brightline Devices","BRLD","health",0.65,0.09],
  ["Tamarack Energy","TMRK","energy",0.6,0.11],["Solvane Power","SLVN","energy",0.45,0.15],["Northgate Pipelines","NGPL","energy",0.75,0.06],
  ["Rivet & Rye Apparel","RVRY","consumer",0.5,0.13],["Drivewell Motors","DRVW","consumer",0.5,0.14],["Plateful Restaurants","PLTF","consumer",0.6,0.1],["Wanderlane Travel","WNDR","consumer",0.55,0.13],
  ["Hearthstead Foods","HRTH","staples",0.8,0.05],["Clearbrook Beverages","CLBK","staples",0.8,0.05],["Everyday Goods Co","EVGD","staples",0.7,0.06],
  ["Ironvale Industries","IRVL","indust",0.7,0.08],["Skyward Aerospace","SKYW","indust",0.65,0.1],["Railmark Logistics","RLMK","indust",0.7,0.08],
  ["Bluewater Utilities","BLWU","util",0.85,0.04],["Prairie Grid","PRGD","util",0.8,0.045],
  ["Keystone Towers REIT","KSTR","realestate",0.65,0.08],["Meridian Malls","MRDM","realestate",0.35,0.13],
  ["Copperline Mining","CPLM","materials",0.5,0.14],["Arbor Chemicals","ARBC","materials",0.65,0.09],
  ["Signal Peak Media","SGPK","comm",0.5,0.12],["Tessellate Telecom","TSLT","comm",0.7,0.06],
];

// Private-company name parts for deals, clients, startups
export const PRIV_A = ["Blue","Iron","North","Silver","Red","Summit","Harbor","Cedar","Atlas","Pioneer","Copper","Orchard","Falcon","Granite","Linden","Beacon","Crescent","Evergreen","Juniper","Keystone","Lighthouse","Maple","Nimbus","Onyx","Pinnacle","Quarry","Ridge","Sable","Tidal","Vertex","Willow","Zenith","Ember","Frontier","Hollow","Lark"];
export const PRIV_B = ["Logistics","Dental Group","Software","Foods","Robotics","Analytics","Freight","Labs","Brewing","Health","Outdoor","Fitness","Payments","Media","Security","Solar","Plastics","Pet Care","Home Services","Biotech","Insurance Partners","Auto Parts","HVAC","Packaging","Data","Hotels","Apparel","Learning","Water","Marine"];

export const FIRMS = {
  bulge: ["Goldfield Sachsworth","Morgan Stanwell","J.P. Morrow","Barclay Hart","Citadel Ridge Bank","Bancroft of America"],
  boutique: ["Evercrest Partners","Lazard Lane","Centerview Hill","Moelis Grant","PJT Harbor","Perella Stone"],
  pe: ["Blackrock Ridge Capital","Kohlberg Vance","Apollo Crest","Carlyle Point","Bain Harbor","TPG Northgate","Vista Meridian"],
  hf: ["Citrine Capital","Two Sigmas Research","Bridgeline Associates","Millbrook Partners","Pointcrest Capital","D.E. Shawcross"],
  vc: ["Sequoia Pine","Andreessen Hale","Benchmark Ridge","Lightspeed Harbor","Founders Fieldworks","Accel Point"],
  am: ["Fidelis Investments","Vanguardian","T. Rowe Ashford","Capital Grove","Wellingham Management","PIMCOast"],
  wealth: ["Merrill Lane","Morgan Stanwell Wealth","UBX Wealth","Edward Jonas","Raymond Jamison","a boutique RIA"],
  bank: ["Wells Fargate","Chase Harbor","U.S. Bankcorp West","PNC Ridge","Truist Lane","Regions Hartley"],
  big4: ["Deloitte Crane","PwC Ashby","EY Mercer","KPMG Holloway"],
  consult: ["McKinley & Company","Boston Strategy Group","Bain Harbor Consulting","Oliver Wyndham","Kearney Lane"],
  law: ["Wachtell Crane","Cravath Hale","Sullivan Ashby","Skadden Ross","Kirkland Mercer","Davis Polkham"],
  tech: ["Halcyon Systems","Cloudmere","Ostrander Software","Quillbyte AI","a Series B startup","Vantor Semiconductor"],
  corp: ["Hearthstead Foods","Ironvale Industries","Skyward Aerospace","Drivewell Motors","Medisphere Health","Railmark Logistics"],
  gov: ["the SEC","the Federal Reserve Bank","the U.S. Treasury","the FDIC","the CFTC"],
  media: ["The Wall Street Ledger","Bloomfield News","Financial Thames","Reutersby","MarketBeat Daily"],
  insurance: ["Ardent Insurance","Northern Mutual","Pellwood Life","Statefield Insurance"],
  re: ["Keystone Realty","Compass Rose Realty","Sotheby Lane","a local brokerage"],
  quant: ["Jane Streetwise","Two Sigmas Research","Renaissance Hollow","Hudson Riverbend","Citrine Securities"],
  prop: ["Jane Streetwise","SIG Lane","Optiver North","IMC Harbor","DRW Point"],
  school: ["your old high school","a public middle school","a charter school"],
  smallbiz: ["your own shop"],
  startup: ["your startup"],
  politics: ["City Hall","the State Capitol","Capitol Hill"],
  rating: ["S&P Ashford","Moody Lane","Fitch Harbor"],
  family: ["a single-family office"],
  sports: ["Apex Sports Group","a solo agency"],
};
