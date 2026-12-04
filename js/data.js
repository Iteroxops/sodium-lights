/* Sodium Lights: game data.
 * Numbers here are tuned by hand. If something feels off, change it here.
 */
"use strict";

const SKILLS = {
  tech:    { name: "Tech",    verb: "wire it" },
  muscle:  { name: "Muscle",  verb: "lean on it" },
  charm:   { name: "Charm",   verb: "talk it through" },
  cunning: { name: "Cunning", verb: "find the angle" },
};

const SLOTS = ["Morning", "Evening", "Night"];

/* ---------- where you sleep ---------- */
const HOMES = {
  bunk:      { name: "a bunk in the Sump",        rent: 0,    rest: 12, daily: -3, rep: 0,  req: 0 },
  capsule:   { name: "a capsule on Kettle Row",   rent: 15,   rest: 22, daily: 0,  rep: 0,  req: 0 },
  flat:      { name: "a one-room flat",           rent: 60,   rest: 30, daily: 1,  rep: 1,  req: 10 },
  loft:      { name: "a loft above the market",   rent: 280,  rest: 40, daily: 2,  rep: 2,  req: 30 },
  penthouse: { name: "a Glassline penthouse",     rent: 1800, rest: 55, daily: 3,  rep: 4,  req: 65 },
};

/* ---------- businesses you can own ---------- */
/* base = daily take at level 1 with a manager. need = skill you (or the
 * manager) must have at that level to run it at all. */
const HOLDINGS = {
  cart: {
    name: "Noodle cart", cost: 450, base: 55, need: null, repReq: 0,
    blurb: "Two burners, one umbrella, a battery older than you. Broth sells. Broth always sells.",
    dirty: "Pass packets under the bowls", pic: "food",
  },
  stall: {
    name: "Repair stall", cost: 1600, base: 150, need: ["tech", 3], repReq: 0,
    blurb: "A counter in Kettle Row where people bring cracked handsets and expect miracles by Thursday.",
    dirty: "Wipe and resell stolen handsets", pic: "market",
  },
  pawn: {
    name: "Pawn counter", cost: 4500, base: 320, need: ["cunning", 3], repReq: 5,
    blurb: "Everything in Varn ends up on a pawn shelf eventually. Including people's wedding rings and their excuses.",
    dirty: "Fence for whoever pays", pic: "market",
  },
  den: {
    name: "Data den", cost: 19000, base: 950, need: ["tech", 6], repReq: 15,
    blurb: "Rented racks in a basement that used to store fish. Still smells like fish. The data does not care.",
    dirty: "Rent racks to people you don't ask questions", pic: "den",
  },
  clinic: {
    name: "Back-alley clinic", cost: 14000, base: 780, need: ["tech", 5], repReq: 15,
    blurb: "A chair, a lamp, a license that is technically somebody's. Chrome goes in, money comes out.",
    dirty: "Strip chrome off whoever the Tallymen bring in", pic: "clinic",
  },
  club: {
    name: "Karaoke club", cost: 26000, base: 1300, need: ["charm", 5], repReq: 25,
    blurb: "Eleven booths, one good microphone, and a back room where the real business sings.",
    dirty: "Run a card game in the back room", pic: "club",
  },
  block: {
    name: "Tenement block", cost: 65000, base: 2700, need: null, repReq: 40,
    blurb: "Fourteen floors, two working lifts, three hundred tenants who will hate you no matter what you do.",
    dirty: "Squeeze the tenants", pic: "housing",
  },
  works: {
    name: "Fab works", cost: 160000, base: 6400, need: ["tech", 5], repReq: 55,
    blurb: "Printers that make printers. The kind of place OkLin buys when it gets nervous.",
    dirty: "Print untraceable guns on the night shift", pic: "servers",
  },
  floor: {
    name: "A floor of a Glassline tower", cost: 600000, base: 21000, need: null, repReq: 75,
    blurb: "A whole floor of glass, ninety stories over the Sump. From up here it looks orange and quiet.",
    dirty: "Launder for the Tallymen through shell leases", pic: "towers",
  },
};

/* ---------- chrome you can have put in ---------- */
const CHROME = {
  eyes:   { name: "Ocular overlay",    cost: 1200, skill: "cunning", amt: 1, hurt: 12, blurb: "Price tags float over everything. So do people." },
  vox:    { name: "Vox tuner",         cost: 1800, skill: "charm",   amt: 1, hurt: 10, blurb: "Your voice lands half a tone warmer. Nobody can say why they trust you." },
  myomer: { name: "Myomer weave",      cost: 2100, skill: "muscle",  amt: 1, hurt: 18, blurb: "Your forearms hum when you clench them." },
  lace:   { name: "Nerve lace",        cost: 2600, skill: "tech",    amt: 1, hurt: 15, blurb: "You stop typing. You start thinking at things." },
  plate:  { name: "Subdermal plating", cost: 3200, skill: null,      amt: 30, hurt: 20, blurb: "Max health +30. You clank a little going through doors." },
  ice:    { name: "Black ICE stack",   cost: 9500, skill: "tech",    amt: 2, hurt: 25, blurb: "Military surplus. It whispers at night. Needs Tech 5 to survive the install.", req: ["tech", 5] },
  jaw:    { name: "Grin of knives",    cost: 7000, skill: "muscle",  amt: 2, hurt: 25, blurb: "Ceramic teeth on a spring. Bad for dinner parties.", req: ["muscle", 5] },
};

/* ---------- crew ---------- */
const CREW_FIRST = ["Mo", "Ilka", "Danny", "Ruth", "Teo", "Sefa", "Bram", "Wen", "Ottilie", "Kwame", "Jun", "Pell",
  "Marisol", "Ade", "Hux", "Yusra", "Lio", "Greta", "Sunny", "Dov", "Nkem", "Castor", "Bee", "Rafferty", "Ama", "Piet"];
const CREW_HANDLE = ["Two-Spoons", "the Accountant", "Wet Paper", "Lucky", "Static", "Brick", "Tuesday", "Low Battery",
  "Halfprice", "the Saint", "Gristle", "Mothball", "Sixty", "Tin Ear", "Backdoor", "Cough", "Velvet", "Chalk", "Dog Years", "Paperclip"];
const CREW_QUIRK = [
  "hums sea shanties while working", "won't work Sundays, won't say why", "used to be a cop, maybe still is",
  "has a sister in the Choir", "owes the Tallymen and pretends not to", "steals pens, only pens",
  "cries at karaoke", "can't read but can count to a million", "was an OkLin intern for nine years",
  "keeps a pet eel in a jar", "is definitely older than they say", "knows every rooftop route in the Sump",
  "talks to machines more nicely than people", "has been banned from four noodle carts",
];

/* ---------- factions ---------- */
const FACTIONS = {
  corp: {
    name: "OkLin", full: "Okonkwo-Lindqvist Holdings",
    blurb: "Owns the power grid, the water, the police contract, and the word 'synergy'.",
    ranks: ["nobody", "contractor", "associate", "vice president", "board member"],
    contact: "Ms. Abara, a junior acquisitions manager with a very expensive umbrella",
  },
  tally: {
    name: "the Tallymen", full: "the Tallymen",
    blurb: "They count. Debts, favours, fingers. Grandmother Sept counts the counters.",
    ranks: ["nobody", "runner", "collector", "lieutenant", "underboss"],
    contact: "Fennick, who wears an abacus on a chain and does not smile",
  },
  choir: {
    name: "the Drowned Choir", full: "the Drowned Choir",
    blurb: "Hackers, union organisers, and people who lost homes when OkLin flooded the lower Sump to cool a server farm.",
    ranks: ["nobody", "listener", "voice", "cantor", "conductor"],
    contact: "a kid called Pip who speaks only in questions",
  },
  assembly: {
    name: "the Assembly", full: "the Varn City Assembly",
    blurb: "Ninety-one ward councillors. Most of them are for sale. The rest are expensive.",
    ranks: ["nobody", "volunteer", "ward fixer", "councillor", "speaker"],
    contact: "Councillor Oyelaran's aide, who has three phones and no patience",
  },
};
const RANK_AT = [0, 15, 40, 75, 120]; // standing needed for each rank

/* ---------- faction contracts ---------- */
/* tier = minimum rank to be offered it. approaches = ways in; any skill
 * can win, the dc just differs. hurts = standing lost with others. */
const CONTRACTS = [
  // ---- OkLin
  { fac: "corp", tier: 0, title: "Count the cameras",
    text: "OkLin wants to know how many of its own street cameras actually work on Lantern Street. It does not trust its own reports. Fair.",
    ways: [["cunning", "Walk the street and count", 5], ["tech", "Ping them all from a café", 6]],
    pay: 180, st: 6, heat: 0 },
  { fac: "corp", tier: 0, title: "Hand out the leaflets",
    text: "A stack of glossy leaflets explaining that the water price rise is 'an investment in you'. Someone has to put them in people's hands.",
    ways: [["charm", "Smile a lot", 5], ["muscle", "Stand very close until they take one", 6]],
    pay: 120, st: 5, heat: 0, hurts: { choir: 3 } },
  { fac: "corp", tier: 1, title: "Lose a union list",
    text: "A Choir organiser is carrying a paper list of names. Paper. OkLin wants it gone and wants nobody to know they wanted it.",
    ways: [["cunning", "Lift it from their bag", 7], ["charm", "Sign up and copy it", 7], ["muscle", "Take it", 6]],
    pay: 650, st: 9, heat: 6, hurts: { choir: 10 } },
  { fac: "corp", tier: 1, title: "Test the new firewall",
    text: "Ms. Abara has a firewall vendor she dislikes. Break their demo and she'll remember you at bonus time.",
    ways: [["tech", "Break it properly", 8], ["cunning", "Find the sticky note with the password", 7]],
    pay: 800, st: 9, heat: 2 },
  { fac: "corp", tier: 2, title: "Relocate a ward",
    text: "Ward Nine sits on land OkLin wants for a cooling plant. The tenants have a lawyer. The lawyer has a gambling problem.",
    ways: [["charm", "Buy the lawyer a better future", 9], ["cunning", "Dig up the lawyer's markers", 8], ["muscle", "Visit the lawyer", 8]],
    pay: 3200, st: 10, heat: 10, hurts: { choir: 12, assembly: 4 } },
  { fac: "corp", tier: 2, title: "Audit a rival",
    text: "Sunrise Kinetics is quietly beating OkLin on prosthetic arms. Find out how. Then make it stop.",
    ways: [["tech", "Crack their research server", 10], ["charm", "Hire their lead engineer away", 9]],
    pay: 4000, st: 11, heat: 6 },
  { fac: "corp", tier: 3, title: "Win the proxy fight",
    text: "Two board factions are counting votes for the spring meeting. Whoever you back, you're on their side forever.",
    ways: [["charm", "Work the minor shareholders", 11], ["cunning", "Find who's double voting", 10], ["tech", "Fix the count", 12]],
    pay: 15000, st: 12, heat: 4 },
  { fac: "corp", tier: 3, title: "Bury the flood report",
    text: "There is an engineering report proving the lower Sump flood was a choice. Three copies exist. OkLin wants zero.",
    ways: [["tech", "Wipe the backups", 11], ["cunning", "Swap the copies for forgeries", 11], ["muscle", "Burn the archive", 10]],
    pay: 20000, st: 14, heat: 15, hurts: { choir: 25 }, flag: "buriedReport" },

  // ---- Tallymen
  { fac: "tally", tier: 0, title: "Carry a bag",
    text: "Fennick hands you a gym bag that is heavier than a gym bag should be. 'Lantern Street. Ask for Oona. Don't look inside.'",
    ways: [["cunning", "Take the back routes", 5], ["muscle", "Walk straight through", 6]],
    pay: 150, st: 6, heat: 4 },
  { fac: "tally", tier: 0, title: "Remind a debtor",
    text: "A bakery owner is three weeks late. You are to remind him, in a way he remembers.",
    ways: [["charm", "Have a firm, polite chat", 6], ["muscle", "Break the ovens' thermostat", 5], ["cunning", "Find his hidden cash tin", 6]],
    pay: 200, st: 6, heat: 3, hurts: { assembly: 1 } },
  { fac: "tally", tier: 1, title: "Run a numbers book",
    text: "The dock workers bet on rat races. The Tallymen take the book. You take the bets for a week.",
    ways: [["cunning", "Keep the book straight", 7], ["charm", "Grow the clientele", 7]],
    pay: 900, st: 9, heat: 5 },
  { fac: "tally", tier: 1, title: "Unload a truck",
    text: "An OkLin truck full of medical chrome took a wrong turn. It needs to be empty before anybody notices.",
    ways: [["muscle", "Lift fast", 6], ["tech", "Kill the truck's tracker", 7]],
    pay: 750, st: 8, heat: 8, hurts: { corp: 6 } },
  { fac: "tally", tier: 2, title: "Take a corner from the Brass Hand",
    text: "A rival crew runs the pachinko halls on Fourth. Grandmother Sept would like them to run somewhere else.",
    ways: [["muscle", "Make it clear", 9], ["cunning", "Turn their dealers", 9], ["charm", "Negotiate a 'merger'", 10]],
    pay: 3500, st: 11, heat: 14 },
  { fac: "tally", tier: 2, title: "Squeeze a councillor",
    text: "Councillor Brandt has photos he shouldn't. Now the Tallymen have them too. Deliver the bad news.",
    ways: [["charm", "Lay it out kindly", 9], ["cunning", "Add some photos of your own", 9]],
    pay: 3000, st: 10, heat: 6, hurts: { assembly: 8 } },
  { fac: "tally", tier: 3, title: "Settle the Fennick question",
    text: "Fennick has been skimming. Sept knows. Sept wants to see what you do about it.",
    ways: [["muscle", "Do the obvious thing", 10], ["cunning", "Frame him for something worse", 11], ["charm", "Get him to confess and flee", 11]],
    pay: 12000, st: 14, heat: 12, flag: "fennickGone" },
  { fac: "tally", tier: 3, title: "Rob an OkLin payroll car",
    text: "Once a month, OkLin pays its tower guards in hard cash, because guards don't trust OkLin either.",
    ways: [["muscle", "Hit it hard", 11], ["tech", "Reroute it into an alley", 11], ["cunning", "Bribe the driver", 10]],
    pay: 22000, st: 13, heat: 22, hurts: { corp: 15 } },

  // ---- Drowned Choir
  { fac: "choir", tier: 0, title: "Hang posters",
    text: "Pip asks whether you can climb. Whether you can hold a brush. Whether you've ever wanted to write on an OkLin billboard.",
    ways: [["muscle", "Climb the scaffold", 5], ["cunning", "Find a way up inside", 5]],
    pay: 40, st: 7, heat: 4, hurts: { corp: 2 } },
  { fac: "choir", tier: 0, title: "Fix the pirate radio",
    text: "The Choir's transmitter is a car battery and a prayer. It keeps cutting out mid-song.",
    ways: [["tech", "Rewire it", 5], ["cunning", "Steal a better battery", 6]],
    pay: 60, st: 7, heat: 1 },
  { fac: "choir", tier: 1, title: "Organise the night shift",
    text: "The fab works night shift wants a union. They also want to not get fired. Help them have both.",
    ways: [["charm", "Run the meeting", 7], ["cunning", "Find the foreman's leverage", 7]],
    pay: 200, st: 10, heat: 5, hurts: { corp: 6 } },
  { fac: "choir", tier: 1, title: "Leak the water prices",
    text: "OkLin's internal pricing memo says 'whatever the Sump will bear'. People should read it.",
    ways: [["tech", "Pull it off their server", 8], ["charm", "Sweet-talk a secretary", 7]],
    pay: 150, st: 10, heat: 8, hurts: { corp: 8 } },
  { fac: "choir", tier: 2, title: "Free the pumps",
    text: "The Sump's drainage pumps run on OkLin's schedule. Rain comes, pumps sleep. Wake them up for good.",
    ways: [["tech", "Rewrite the pump controller", 10], ["muscle", "Hotwire them by hand in the dark", 9]],
    pay: 600, st: 12, heat: 12, hurts: { corp: 10 }, flag: "pumpsFree" },
  { fac: "choir", tier: 2, title: "Hide a whistleblower",
    text: "An OkLin engineer walked out with a drive and a conscience. Both need somewhere to sleep.",
    ways: [["cunning", "Move her every night", 9], ["charm", "Convince a landlord", 9], ["muscle", "Stand guard", 9]],
    pay: 500, st: 12, heat: 10, hurts: { corp: 10 }, flag: "whistle" },
  { fac: "choir", tier: 3, title: "Find the flood report",
    text: "Somewhere is proof the flood was deliberate. Find it before OkLin finds it first.",
    ways: [["tech", "Dig through dead archives", 11], ["cunning", "Follow the old engineers", 10]],
    pay: 1500, st: 15, heat: 14, hurts: { corp: 20 }, flag: "haveReport" },
  { fac: "choir", tier: 3, title: "Take the grid for one night",
    text: "A rehearsal. Lights out across Glassline, lights on in the Sump, for one hour. Just to show it can be done.",
    ways: [["tech", "Seize the substations", 12], ["cunning", "Bribe the shift engineers", 11]],
    pay: 1000, st: 14, heat: 20, hurts: { corp: 18 } },

  // ---- Assembly
  { fac: "assembly", tier: 0, title: "Knock on doors",
    text: "Oyelaran is up for re-election and needs people telling other people that she fixed the lifts. She did fix one lift.",
    ways: [["charm", "Knock and chat", 5], ["muscle", "Climb every stairwell in the ward", 6]],
    pay: 90, st: 6, heat: 0 },
  { fac: "assembly", tier: 0, title: "Find the missing ballots",
    text: "Two boxes of ballots from last year's ward vote have gone missing. The aide would prefer they stay missing, but would like to know where.",
    ways: [["cunning", "Ask the right janitor", 6], ["tech", "Trace the logistics log", 6]],
    pay: 160, st: 6, heat: 2 },
  { fac: "assembly", tier: 1, title: "Broker a ceasefire",
    text: "Two street crews are fighting over the tram stop. The Assembly wants it quiet before the inspectors visit.",
    ways: [["charm", "Get them at one table", 8], ["muscle", "Be scarier than both", 8]],
    pay: 700, st: 9, heat: 3, hurts: { tally: 3 } },
  { fac: "assembly", tier: 1, title: "Write a zoning amendment",
    text: "Nobody reads zoning amendments. That's what makes them powerful. Write one that helps whoever you like.",
    ways: [["cunning", "Bury it in clause 41(c)", 7], ["tech", "Model the land values", 7]],
    pay: 500, st: 9, heat: 0, flag: "zoning" },
  { fac: "assembly", tier: 2, title: "Run a ward campaign",
    text: "The Ward Eleven seat is open. Run someone. Or run yourself, and see how it feels.",
    ways: [["charm", "Give the speech of your life", 9], ["cunning", "Out-organise everyone", 9]],
    pay: 1500, st: 12, heat: 2 },
  { fac: "assembly", tier: 2, title: "Expose a bought councillor",
    text: "Councillor Brandt votes how OkLin tells him. Everyone knows. Nobody can prove it.",
    ways: [["tech", "Get his messages", 9], ["cunning", "Follow the money", 9], ["charm", "Get his ex to talk", 10]],
    pay: 1800, st: 12, heat: 8, hurts: { corp: 8 } },
  { fac: "assembly", tier: 3, title: "Whip the budget vote",
    text: "Forty-six votes to pass the city budget. You have thirty-nine. You have until Friday.",
    ways: [["charm", "Promise things", 11], ["cunning", "Threaten things", 10], ["tech", "Know things", 11]],
    pay: 8000, st: 14, heat: 4 },
  { fac: "assembly", tier: 3, title: "Rewrite the OkLin charter",
    text: "OkLin's city charter is up for renewal every fifty years. It's been forty-nine.",
    ways: [["charm", "Build the coalition", 12], ["cunning", "Find the loophole", 11]],
    pay: 10000, st: 15, heat: 10, hurts: { corp: 20 }, flag: "charter" },
];

/* ---------- origins ---------- */
const ORIGINS = {
  sump: {
    name: "Sump-born",
    text: "You grew up below the waterline, where the pumps decide who sleeps dry. You know every rat run and which of the rats bite.",
    skills: { cunning: 2, muscle: 2, tech: 1, charm: 1 }, cash: 30, debt: 0, fac: { choir: 5 }, heat: 0, rep: 0,
  },
  oklin: {
    name: "Laid-off OkLin tech",
    text: "Nine years keeping OkLin's cooling loops alive, then a forty-word email. They kept your pension. You kept your toolkit and a grudge.",
    skills: { tech: 3, cunning: 1, muscle: 1, charm: 1 }, cash: 120, debt: 600, fac: { corp: 5 }, heat: 0, rep: 0,
  },
  tally: {
    name: "A Tallyman's kid",
    text: "Your mother collected for Grandmother Sept until her heart gave out on a stairwell. The Tallymen sent flowers and a bill.",
    skills: { muscle: 2, charm: 2, cunning: 1, tech: 1 }, cash: 50, debt: 0, fac: { tally: 10 }, heat: 8, rep: 3,
  },
  idol: {
    name: "A washed-up pop idol",
    text: "You had one song. It was everywhere for a summer. Now it plays in lifts and nobody recognises your face, which is fine, because the face was mostly the label's.",
    skills: { charm: 3, cunning: 1, muscle: 1, tech: 1 }, cash: 80, debt: 300, fac: {}, heat: 0, rep: 8,
  },
  choir: {
    name: "A Choir runaway",
    text: "You sang with the Drowned Choir until you didn't. Now you're not sure if they miss you or want you found.",
    skills: { tech: 2, charm: 2, cunning: 1, muscle: 1 }, cash: 20, debt: 0, fac: { choir: 12, corp: -5 }, heat: 4, rep: 2,
  },
};

/* ---------- photos ---------- */
/* Real photographs by real people, all freely licensed. See CREDITS.md. */
Object.assign(Pics.list, {
  street:  { file: "street.jpg",  caption: "Lantern Street, the night you arrived." },
  alley:   { file: "alley.jpg", lift: 1.4,   caption: "The back way. There is always a back way." },
  sump:    { file: "sump.jpg", lift: 1.5,    caption: "The Sump. Mind the drip." },
  aerial:  { file: "aerial.jpg",  caption: "Varn from the tram bridge. Sixty thousand roofs, all leaking." },
  market:  { file: "market.jpg",  caption: "Kettle Row. Everything for sale, some of it yours." },
  food:    { file: "food.jpg",    caption: "Smoke and grease and the best skewers in the ward." },
  den:     { file: "den.jpg", lift: 1.3,     caption: "The racks hum. The basement still smells of fish." },
  servers: { file: "servers.jpg", caption: "Clean rooms. Somebody else's money, humming." },
  towers:  { file: "towers.jpg", lift: 1.5,  caption: "Glassline. They built it tall so they wouldn't have to see us." },
  club:    { file: "club.jpg",    caption: "Somebody is murdering a ballad. Everybody is cheering." },
  clinic:  { file: "clinic.jpg",  caption: "The chair. Try not to think about who sat in it before you." },
  train:   { file: "train.jpg", lift: 1.2,   caption: "Last tram out of Glassline. Nobody talks." },
  gate:    { file: "gate.jpg", lift: 1.1,    caption: "Tallymen turf. Count your fingers on the way out." },
  uptown:  { file: "uptown.jpg",  caption: "Where the Assembly drinks." },
  housing: { file: "housing.jpg", caption: "Home, for three hundred people at once." },
  crowd:   { file: "crowd.jpg", lift: 1.8,   caption: "Where the Choir meets. Bring your own candle." },
  office:  { file: "office.jpg", lift: 1.9,  caption: "The view from OkLin's forty-first floor. Nice carpet, too." },
  walled:  { file: "walled.jpg",  caption: "The old city. Nobody planned it. It grew." },
});
