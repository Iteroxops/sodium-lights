/* Sodium Lights: the city, the conscience, the habit, the careers.
 * Loaded after passages.js. Adds districts you unlock as you rise, a
 * morality that people react to, cut drugs that kill, addiction, jobs
 * with the police and OkLin, and a lot more ways for it all to end.
 */
"use strict";

/* ============================================================
 * Districts
 * ============================================================ */
/* pay: multiplier on street work. police: how often you get stopped.
 * price: what drugs fetch here. access(s) returns null or the reason. */
const REGIONS = {
  sump: {
    name: "The Sump", pics: ["sump", "alley", "alley"], pay: 1, police: 0.9, price: 0.8, fare: 0,
    text: ["The Sump in daylight: washing lines, pump noise, kids racing paper boats down the gutters.",
      "The lamps come on and the Sump turns the colour of weak tea. Generators start up one by one.",
      "Night in the Sump. Radios, arguments, the Choir's station leaking out of a window."],
    jobs: ["courier", "scav", "soup", "fight", "deal"], places: ["Bar", "Clinic", "Loans", "SoupKitchen"],
    access: () => null,
  },
  kettle: {
    name: "Kettle Row", pics: ["market", "food", "food"], pay: 1, police: 1, price: 1, fare: 2,
    text: ["Kettle Row is rolling up its shutters. Fish, diesel, frying dough. A child sells weather forecasts.",
      "Evening on Kettle Row. Steam from the noodle carts hangs at head height.",
      "The Row never quite closes. Under the flyover, the night market is just getting started."],
    jobs: ["courier", "mark", "skim", "evict", "deal"], places: ["Realty", "Flyover", "Train", "Housing", "Shares"],
    access: () => null,
  },
  docks: {
    name: "The Docks", pics: ["docks", "docks", "docks"], pay: 1.2, police: 0.7, price: 1.1, fare: 3,
    text: ["Cranes, containers, gulls the size of dogs. Everything that comes into Varn comes through here, and some of it gets lost.",
      "Shift change at the docks. Four thousand people walk out of the gates and none of them saw anything.",
      "The docks at night belong to the Tallymen. The cranes keep working. So do they."],
    jobs: ["unload", "smuggle", "deal"], places: [],
    access: s => (repN(s) >= 10 || s.fac.tally.rank >= 1 || ["sump", "tally"].includes(s.origin)) ? null : "street name 10, or a Tallymen introduction",
  },
  lantern: {
    name: "Lantern Street", pics: ["street", "street", "club"], pay: 1.6, police: 1.4, price: 1.3, fare: 3,
    text: ["Lantern Street sleeps till noon. The signs are off and the pavements are being hosed down.",
      "Lantern Street wakes up. Hawkers, touts, karaoke through every second door.",
      "Lantern Street at night: money, noise, and Sergeant Kipp's beat. Watch your pockets and his."],
    jobs: ["mark", "door", "cards", "deal"], places: ["Bar"],
    access: s => (repN(s) >= 20 || s.cash >= 2000 || s.origin === "idol" || (s.pastKnown && s.past === "idol")) ? null : "street name 20, or £2,000 in your pocket for the doormen",
  },
  oldcity: {
    name: "The Old City", pics: ["walled", "crowd", "crowd"], pay: 1, police: 0.6, price: 0.9, fare: 2,
    text: ["The Old City: nobody planned it, it grew. Stairs between buildings, rooms built on rooms.",
      "Candles in the windows of the Old City. The Choir meets somewhere in here. You'd never find it alone.",
      "Night in the Old City. Somebody is singing, very quietly, about water."],
    jobs: ["scav", "school", "pirate", "deal"], places: ["ChoirHall", "Train"],
    access: s => (s.fac.choir.rank >= 1 || s.skills.cunning >= 50 || s.origin === "choir" || (s.pastKnown && s.past === "choir")) ? null : "the Choir has to let you in, or Cunning 50 to find the way",
  },
  uptown: {
    name: "Uptown", pics: ["uptown", "uptown", "uptown"], pay: 2, police: 1.6, price: 1.5, fare: 4,
    text: ["Uptown: the Assembly's marble, the police headquarters, cafés where a coffee costs a Sump week.",
      "Councillors' cars double-park outside restaurants with no prices on the menu.",
      "Uptown at night is quiet the way money is quiet. Police cars idle on every corner."],
    jobs: ["lobby", "dirt", "deal"], places: ["AssemblyHall", "PoliceHQ"],
    access: s => (repN(s) >= 35 || s.fac.assembly.rank >= 1 || s.fac.police.rank >= 1 || s.career) ? null : "street name 35, or friends in the Assembly or the police",
  },
  glassline: {
    name: "Glassline", pics: ["towers", "office", "office"], pay: 2.5, police: 2, price: 1.8, fare: 8,
    text: ["Glassline. Towers so tall the street is always in shade. Security drones at every crossing.",
      "Glassline's office workers pour into the trams going down. You're going the other way.",
      "Glassline at night: every window lit, nobody visible. OkLin never sleeps. It doesn't need to."],
    jobs: ["spy", "consult", "deal"], places: ["OkLinHQ", "Shares"],
    access: s => (repN(s) >= 50 || s.fac.corp.rank >= 2 || netWorth(s) >= 150000 || s.career === "agent") ? null : "street name 50, associate at OkLin, or £150k to your name",
  },
};
const HOME_REGION = { rough: "sump", bunk: "sump", capsule: "kettle", flat: "kettle", loft: "lantern", penthouse: "glassline" };
function homeRegion(s) { return HOME_REGION[s.home] || "sump"; }
function regionPay(s) { return (REGIONS[s.loc] || REGIONS.sump).pay; }

/* District work. The classic street jobs are functions in passages.js. */
const JOBS = {
  soup: { label: "Help out at Mama Joon's soup kitchen", skill: "charm", dc: 0, pay: [0, 0], moral: 2, fac: { choir: 1 }, pic: "food",
    win: "You peel a mountain of potatoes and ladle soup for three hours. Nobody pays you. An old man tells you a long story about his wife. You stay to hear the end." },
  evict: { label: "Serve eviction notices for a landlord", skill: "muscle", dc: 7, pay: [80, 150], moral: -3, fac: { corp: 1 }, pic: "housing",
    win: "Fourteen doors. Eleven people cry. One man thanks you, because now he can stop pretending.",
    lose: "A family's eldest son meets you on the stairs. You leave without serving anything." },
  unload: { label: "Unload a container ship", skill: "muscle", dc: 8, pay: [100, 180], pic: "docks",
    win: "Twelve hours of crates, cranes and shouting. Your shoulders will remember this tomorrow.",
    lose: "A crate swings loose and you get out of the way, mostly. The foreman docks your pay.", hurt: [6, 14] },
  smuggle: { label: "Walk something off the boats", skill: "cunning", dc: 10, pay: [280, 520], heat: 6, case: 3, fac: { tally: 2 }, moral: -1, pic: "docks",
    win: "A crate that isn't on any manifest, a van that isn't on any register. The Tallymen's harbourmaster tips his cap.",
    lose: "Customs are awake tonight, for once. You drop it in the harbour and walk away whistling." },
  door: { label: "Work the door at the Paper Moon", skill: "charm", dc: 9, pay: [160, 280], pic: "club",
    win: "You decide who gets in. It turns out everyone in Varn is desperate to be told yes.",
    lose: "You turn away a councillor's son. The manager sends you home without pay." },
  cards: { label: "Run a crooked card game", skill: "cunning", dc: 10, pay: [240, 480], heat: 4, moral: -1, pic: "club",
    win: "A deck with a memory and three tourists without one. You let them win the first hand.",
    lose: "One of the tourists is a card sharp from upriver. You lose the stake and most of your pride.", hurt: [4, 10] },
  school: { label: "Teach at the Choir's night school", skill: "charm", dc: 6, pay: [20, 40], moral: 3, fac: { choir: 3 }, pic: "crowd",
    win: "Twelve kids, one blackboard, a lesson on reading tenancy agreements. Half of them laugh at your jokes.",
    lose: "The kids run rings round you. You learn more than they do." },
  pirate: { label: "Keep the pirate radio network alive", skill: "tech", dc: 9, pay: [40, 90], heat: 3, moral: 1, fac: { choir: 4, corp: -1 }, pic: "den",
    win: "Rooftop to rooftop with a soldering iron. By midnight the Choir's station reaches six more wards.",
    lose: "An OkLin tracker van turns into the street. You leave the antenna and the ladder." },
  lobby: { label: "Lobby a councillor for a developer", skill: "charm", dc: 11, pay: [550, 950], fac: { assembly: 2 }, pic: "uptown",
    win: "Lunch, a long walk, a vague promise. The developer's money moves one vote. That's all it ever takes.",
    lose: "The councillor has already been bought, by someone with better wine." },
  dirt: { label: "Dig up dirt for a political fixer", skill: "cunning", dc: 11, pay: [650, 1150], heat: 3, moral: -2, pic: "uptown",
    win: "Hotel receipts, a second phone, a name that shouldn't be in that diary. The fixer pays in cash and doesn't ask how.",
    lose: "You follow the wrong car for three hours. It belongs to a dentist." },
  spy: { label: "Steal research from a rival tower", skill: "tech", dc: 13, pay: [1600, 3400], heat: 10, moral: -1, fac: { corp: 1 }, pic: "servers",
    win: "Forty floors up, a cleaner's lanyard, a drive the size of a fingernail. Somebody in OkLin pays a fortune for it.",
    lose: "The tower's ICE wakes up. You walk out through the lobby with security watching every step.", hurt: [5, 15] },
  consult: { label: "Consult for a Glassline start-up", skill: "charm", dc: 12, pay: [1000, 2000], pic: "office",
    win: "You tell four founders in identical jumpers what the Sump actually wants. They pay you more for an afternoon than your mother made in a year.",
    lose: "They wanted someone to agree with them. You didn't." },
};

function runJob(s, id) {
  const J = JOBS[id];
  s.pic = J.pic || null;
  let ok = true, margin = 0;
  if (J.dc) {
    const r = check(s, J.skill, J.dc + (s.withdrawal ? 1 : 0));
    say(s, r.line); ok = r.ok; margin = r.margin;
  }
  if (ok) {
    const pay = Math.round(rnd(J.pay[0], J.pay[1]) * (1 + Math.max(0, margin) * 0.05) * (id === "smuggle" && isFriend(s, "rook") ? 1.4 : 1));
    if (pay) money(s, pay);
    heat(s, J.heat || 0);
    if (J.case) addCase(s, J.case);
    for (const f in J.fac || {}) standing(s, f, J.fac[f]);
    if (J.moral) conscience(s, J.moral);
    say(s, `<p>${J.win}</p>${pay ? `<p>You make ${gbp(pay)}.</p>` : ""}`);
    train(s, J.skill, 1);
  } else {
    heat(s, Math.ceil((J.heat || 0) * 1.5));
    let line = J.lose;
    if (J.hurt) line += ` It costs you ${hurt(s, rnd(J.hurt[0], J.hurt[1]), "job")} health.`;
    say(s, `<p>${line}</p>`);
  }
  maybeStop(s, J.heat ? 0.04 : 0);
  spend(s);
}

/* ============================================================
 * Conscience
 * ============================================================ */
function conscience(s, n) {
  s.moral = clamp(s.moral + n, -100, 100);
  if (Math.abs(n) >= 3 && s.out) say(s, `<p class="moral-note">${n > 0 ? "That was a kind thing to do." : "That will be remembered, and not fondly."}</p>`);
}
function moralKey(s) {
  const m = s.moral;
  return m <= -60 ? "cruel" : m <= -20 ? "hard" : m < 20 ? "grey" : m < 60 ? "decent" : "kind";
}
function moralLabel(s) {
  return { cruel: "Cruel", hard: "Hard", grey: "Nobody special", decent: "Decent", kind: "Kind" }[moralKey(s)];
}
const REACTIONS = {
  kind: ["People nod when you pass. A woman at a noodle cart won't take your money.", "A kid you don't know waves at you from a balcony."],
  decent: ["A couple of people say hello. One of them means it.", "The man at the newsstand saves you a paper."],
  grey: ["Nobody looks at you twice.", "You're just another face under the lamps."],
  hard: ["People step aside a little faster than they used to.", "Conversations stop when you walk into a shop, then start again quietly."],
  cruel: ["Doors close when you come down the street. A mother pulls her kid inside.", "Someone has scratched your name into a wall, with a word after it."],
};

/* Contracts and how they sit on your conscience. */
const CONTRACT_MORAL = {
  "Hand out the leaflets": -1, "Lose a union list": -3, "Relocate a ward": -6, "Bury the flood report": -8,
  "Remind a debtor": -2, "Unload a truck": -1, "Take a corner from the Brass Hand": -3, "Squeeze a councillor": -3,
  "Settle the Fennick question": -5, "Rob an OkLin payroll car": -2,
  "Hang posters": 2, "Fix the pirate radio": 2, "Organise the night shift": 4, "Leak the water prices": 3,
  "Free the pumps": 6, "Hide a whistleblower": 6, "Find the flood report": 5, "Take the grid for one night": 3,
  "Knock on doors": 1, "Broker a ceasefire": 3, "Expose a bought councillor": 3, "Rewrite the OkLin charter": 4,
  "Name a dealer": -2, "Carry the evidence bag": -1, "Collect the pavement tax": -4, "Plant a package": -6,
  "Lose the evidence": -2, "Break the strike": -7, "Deal with Marlow": -3,
};
for (const c of CONTRACTS) if (CONTRACT_MORAL[c.title] !== undefined) c.moral = CONTRACT_MORAL[c.title];

/* ============================================================
 * Cutting your product
 * ============================================================ */
const CUTS = [
  { name: "Clean", short: "clean", mult: 1, od: 0,
    desc: "Sell it as it comes. Nobody dies of your product." },
  { name: "Cut", short: "cut", mult: 1.35, od: 0.003,
    desc: "Bulked out with talc and baby laxative. A third more money. Now and then, somebody has a very bad night." },
  { name: "Stepped on hard", short: "stepped on", mult: 1.75, od: 0.009,
    desc: "Filler that comes off the boats in unmarked drums. Nearly double the money. People will die." },
];
function overdoses(s, d, n) {
  if (!s.cut) return 0;
  const p = CUTS[s.cut].od * (d === "blackwater" ? 2 : d === "drift" ? 1.3 : 1);
  let dead = 0;
  for (let i = 0; i < n; i++) if (Math.random() < p) dead++;
  conscience(s, -0.03 * n * s.cut);
  if (dead) {
    s.deaths += dead;
    s.newDeaths = (s.newDeaths || 0) + dead;
    conscience(s, -6 * dead);
    addCase(s, 8 * dead);
    standing(s, "choir", -3 * dead);
  }
  return dead;
}
function cutLinks(s, back) {
  return `<p class="meta">How you cut your product: ${CUTS.map((C, i) => i === s.cut ? `<b>${C.name}</b>` :
    link(C.name, back, s => { s.cut = i; })).join(" · ")}. <i>${CUTS[s.cut].desc}</i></p>`;
}

/* ============================================================
 * Using
 * ============================================================ */
const HIGHS = {
  glint: { add: 6, text: "Your heart goes like a drum. The day stretches out in front of you, longer than it was. (One extra action today.)" },
  drift: { add: 8, text: "Twenty minutes of blue sleep that feels like a week by the sea. You wake up mended, and wanting more. (+20 health.)" },
  blackwater: { add: 12, text: "The world goes sharp and slow and obvious. You can see every angle. (+2 to everything, until tomorrow.)" },
};
const OD_SELF = [0.004, 0.05, 0.12];

function useDrug(id) {
  const s = State.v;
  if (!have(s, id)) return;
  take(s, id, 1);
  const H = HIGHS[id];
  let msg = H.text;
  if (id === "glint") { if (s.glintDay !== s.day && s.slot > 0) { s.slot--; s.glintDay = s.day; } else msg = "Your heart goes like a drum, but there's no more day left to fill. You lie awake grinding your teeth."; }
  if (id === "drift") heal(s, 20);
  if (id === "blackwater") { s.highDay = s.day; heal(s, 10); }
  s.addict = clamp(s.addict + H.add * (s.addict >= 50 ? 0.7 : 1), 0, 100);
  s.usedDay = s.day; s.withdrawal = false;
  cheer(s, { glint: 10, drift: 18, blackwater: 22 }[id]);
  const od = OD_SELF[s.cut] * (id === "blackwater" ? 1.5 : 1);
  if (Math.random() < od) {
    const h = hurt(s, rnd(35, 60), "overdose");
    msg = `Something in it was wrong. Your own product, cut your own way. You wake up on the floor with no idea how long you were gone. (${h} health.)`;
  }
  const g = Engine.guard(s);
  if (g) { Dialog.close(); Engine.go(g); return; }
  Engine.render(); Save.auto();
  bagDialog();
  document.getElementById("dlg-body").insertAdjacentHTML("afterbegin", `<p class="hand">${msg}</p>`);
}

/* ============================================================
 * Careers
 * ============================================================ */
const CAREERS = {
  police: { name: "Constable", pay: r => 60 + 45 * r },
  agent: { name: "OkLin field agent", pay: r => 120 + 90 * r },
};

function beat(s, how) {
  s.pic = "street";
  if (how === "tax") {
    const t = Math.round(rnd(80, 200) * regionPay(s));
    money(s, t); conscience(s, -3); standing(s, "police", 2); rep(s, -0.5);
    say(s, `<p>You walk your beat with Constable Obi and collect the "pavement tax" from every stall. The noodle woman pays in coins and doesn't look at you. Your share is ${gbp(t)}.</p>`);
  } else if (how === "help") {
    conscience(s, 3); rep(s, 1); standing(s, "police", 0.5);
    say(s, `<p>You walk your beat and actually do the job: a lost kid, a gas leak, a man having a heart attack on the tram steps. Obi watches you like you've grown a second head.</p>`);
  } else if (how === "shake") {
    const r = check(s, "muscle", 8);
    say(s, r.line);
    if (r.ok) { const n = rnd(3, 8); give(s, "drift", n); conscience(s, -2); standing(s, "police", 1); standing(s, "tally", -2);
      say(s, `<p>You corner a dealer by the tram station and "confiscate" ${n} Drift. It goes in your coat, not an evidence bag. You're learning.</p>`); }
    else say(s, `<p>The dealer runs, and he's faster than you. Obi pretends not to have seen.</p>`);
  } else if (how === "arrest") {
    const r = check(s, "cunning", 9);
    say(s, r.line);
    if (r.ok) { standing(s, "police", 3); standing(s, "tally", -4); conscience(s, 2); money(s, 50);
      say(s, `<p>A real arrest: a man who's been robbing pensioners on Kettle Row. The charge might even stick. The station pays a ${gbp(50)} arrest bonus.</p>`); }
    else say(s, `<p>Your suspect has a cousin in the Assembly. He's out before you've finished the paperwork.</p>`);
  }
  maybeStop(s);
  spend(s);
}

function assignment(s, kind) {
  s.pic = "servers";
  const r0 = s.fac.corp.rank;
  const opts = {
    data: ["tech", 9 + r0, "You walk into a Sunrise Kinetics lab with a fake badge and walk out with eleven terabytes. Vesper reads the summary and says, 'Fine.'", 0],
    asset: ["muscle", 9 + r0, "An OkLin scientist wants to defect to a rival. You spend three days making sure he changes his mind, politely.", -1],
    vanish: ["cunning", 10 + r0, "A Choir organiser who knew too much takes a job upriver, suddenly, and doesn't tell anyone. You arranged the job. You don't ask about the rest.", -6],
  }[kind];
  const r = check(s, opts[0], opts[1]);
  say(s, r.line);
  if (r.ok) {
    const pay = 300 * (1 + r0);
    money(s, pay); s.ops++; standing(s, "corp", 3); heat(s, 3);
    if (opts[3]) conscience(s, opts[3]);
    if (kind === "vanish") standing(s, "choir", -6);
    say(s, `<p>${opts[2]}</p><p>${gbp(pay)} on top of your salary. Operations completed: ${s.ops}.</p>`);
  } else {
    heat(s, 8); standing(s, "corp", -2);
    say(s, `<p>It goes wrong in a way that ends up in somebody's report. Vesper's message is one word: "Again."</p>`);
    if (opts[0] === "muscle") say(s, `<p>${hurt(s, rnd(10, 20), "corp")} health.</p>`);
  }
  spend(s);
}

/* ============================================================
 * The night, city edition
 * ============================================================ */
function nightlyCity(s, R) {
  // wages for the day job
  if (s.career) {
    const C = CAREERS[s.career], f = s.career === "police" ? "police" : "corp";
    const p = C.pay(s.fac[f].rank);
    money(s, p); standing(s, f, 0.5);
    R.push(["line", `${C.name}'s pay: ${gbp(p)}.`]);
  }
  // the dead
  if (s.newDeaths) {
    R.push(["bad", s.newDeaths === 1 ? "Someone died on your product today. A name you'll hear about tomorrow, whether you want to or not."
      : `${s.newDeaths} people died on your product today. The Sump is counting, even if you aren't.`]);
    s.newDeaths = 0;
  }
  // the habit
  if (s.usedDay === s.day) { s.addict = clamp(s.addict + 1, 0, 100); s.withdrawal = false; }
  else if (s.addict >= 25) {
    s.withdrawal = true;
    const h = hurt(s, Math.round(s.addict / 10), "withdrawal");
    s.addict = clamp(s.addict - 2, 0, 100);
    R.push(["bad", `You didn't use today. Your body has opinions about that: sweats, shakes, ${h} health, and everything's harder tomorrow.`]);
  } else { s.withdrawal = false; s.addict = clamp(s.addict - 3, 0, 100); }
  // what your businesses do to your soul
  for (const h of s.holdings) if (h.dirty) conscience(s, h.type === "block" ? -1 : -0.3);
}

/* ============================================================
 * Passages: the district hub and its places
 * ============================================================ */
const JOB_FN = { courier, scav, mark, skim, fight, deal };
const JOB_LABEL = {
  courier: ["Run courier jobs", "Safe, tiring, poor"], scav: ["Pick through the ruins for scrap", "Cunning"],
  mark: ["Work a mark", "Charm. Draws heat."], skim: ["Skim a wallet node", "Tech. Draws more heat."],
  fight: ["Fight in the pit under the tram depot", "Muscle. It hurts."], deal: ["Deal on a corner", "Charm. Sells fast, draws the police."],
};
const PLACE_LINK = {
  Bar: "The Drowned Lamp (bar)", Clinic: "Doc Sorrel's clinic", Loans: "Fennick's back room (loans)",
  SoupKitchen: "Mama Joon's soup kitchen", Realty: "Mother Ilse's realty", Flyover: "The market under the flyover",
  Train: "Train", Housing: "Find somewhere else to live", Shares: "OkLin share terminal",
  ChoirHall: "The Choir's meeting room", AssemblyHall: "The Assembly chamber", PoliceHQ: "Civic Police headquarters",
  OkLinHQ: "OkLin tower, forty-first floor",
};

function jobLink(s, id) {
  const night = s.slot === 2;
  if (id === "fight" && !night) return dead("Fight in the pit", "nights only");
  if (id === "deal" && !drugUnits(s)) return dead("Deal on a corner", "nothing to sell");
  if (JOB_FN[id]) { const [t, tip] = JOB_LABEL[id]; return doIt(t, JOB_FN[id], { title: tip }); }
  const J = JOBS[id];
  return doIt(`${J.label}${J.dc ? ` <small>(${SKILLS[J.skill].name}, need ${J.dc})</small>` : ""}`, s => runJob(s, id));
}

function careerLinks(s) {
  if (s.career === "police") return [
    doIt("Walk your beat: collect the pavement tax", s => beat(s, "tax")),
    doIt("Walk your beat: actually help people", s => beat(s, "help")),
    doIt("Shake down a dealer <small>(Muscle, need 8)</small>", s => beat(s, "shake")),
    doIt("Make an honest arrest <small>(Cunning, need 9)</small>", s => beat(s, "arrest")),
  ];
  if (s.career === "agent") return [
    doIt(`Field op: recover stolen data <small>(Tech, need ${9 + s.fac.corp.rank})</small>`, s => assignment(s, "data")),
    doIt(`Field op: protect an asset <small>(Muscle, need ${9 + s.fac.corp.rank})</small>`, s => assignment(s, "asset")),
    doIt(`Field op: make a troublemaker disappear <small>(Cunning, need ${10 + s.fac.corp.rank})</small>`, s => assignment(s, "vanish")),
  ];
  return [];
}

const FINALE_LINKS = [
  ["corp", "Call the board together", "Finale_corp"], ["tally", "Visit Grandmother Sept", "Finale_tally"],
  ["choir", "Tell Pip it's time", "Finale_choir"], ["assembly", "Announce your run for Speaker", "Finale_assembly"],
  ["root", "Answer the voice in the wires", "Finale_root"], ["owner", "Buy the skyline", "Finale_owner"],
  ["police", "Go and see the precinct captains", "Finale_police"], ["agent", "Ask Vesper for the keys", "Finale_agent"],
  ["kingpin", "Call every crew in Varn to one table", "Finale_kingpin"], ["saint", "Go to the meeting in the Sump", "Finale_saint"],
  ["butcher", "Make Varn kneel", "Finale_butcher"],
];

Story.add("Street", {
  img: s => (REGIONS[s.loc] || REGIONS.sump).pics[Math.min(s.slot, 2)],
  render: (s) => {
    const R = REGIONS[s.loc] || REGIONS.sump;
    const g = goals(s);
    const finales = FINALE_LINKS.filter(f => g[f[0]]).map(f => link(f[1], f[2], null, { cls: "gold" }));
    const career = careerLinks(s).concat(workLinks(s));
    return `
    <h2>${R.name}</h2>
    <p>${R.text[Math.min(s.slot, 2)]} <span class="react">${REACTIONS[moralKey(s)][s.day % 2]}</span></p>
    ${finales.length ? `<div class="finale"><h3>The top is right there</h3>${choices(finales)}</div>` : ""}
    <div class="cols">
    <section><h3>Work here</h3>${choices(R.jobs.map(id => jobLink(s, id)))}
      ${career.length ? `<h3>Your job</h3>${choices(dayOver(s) ? [dead("Clock in", "too late today")] : career)}` : ""}</section>
    <section><h3>Around here</h3>${choices([
      link(`Go home <small>(${HOMES[s.home].name}${homeRegion(s) !== s.loc ? ", " + REGIONS[homeRegion(s)].name : ""})</small>`, "Home", s => { s.loc = homeRegion(s); }),
      ...R.places.map(p => link(PLACE_LINK[p], p)),
      s.crew.length ? link(`Your crew (${s.crew.length})`, "Crew") : null,
      s.holdings.length ? link(`Your businesses (${s.holdings.length})`, "Holdings") : null,
    ])}${peopleLinks(s)}
    <h3>Move</h3>${choices([link("Take the tram somewhere else", "Tram")])}</section>
    <section><h3>Yourself</h3>${choices([
      doIt(`Go home and sleep it off <small>(+${HOMES[s.home].rest} health)</small>`, restAct),
      s.heat >= 20 ? doIt("Lie low for a while", lieLow, { title: "Heat down, nothing earned" }) : null,
    ])}${s.health < 45 ? `<p class="meta">You're hurt. Sleep heals more in a better home. Doc Sorrel in the Sump patches you up for money. Painkillers (corner shop), med kits (the flyover) and Drift work from your Bag. Good food helps a little every night.</p>` : ""}${lifeLinks(s)}</section>
    </div>
    ${choices([
      link("Call it a day", "Nightfall", endOfDay, { cls: "quiet" }),
      netWorth(s) >= 50000 ? link("Walk away from all of it", "Retire", null, { cls: "quiet" }) : null,
    ])}`;
  },
});

Story.add("Tram", {
  img: "train",
  render: (s) => {
    const list = Object.keys(REGIONS).filter(k => k !== s.loc).map(k => {
      const R = REGIONS[k];
      const why = R.access(s);
      const fare = (s.work && s.work.id === "tram") || isFriend(s, "niko") ? 0 : R.fare || 1;
      if (why) {
        if (k === "glassline" && have(s, "fakeid")) return link(`${R.name} <small>(use your fake ID at the checkpoint)</small>`, "Street", s => { take(s, "fakeid", 1); s.loc = k; s.visited[k] = 1; s.cash -= fare; });
        return dead(R.name, why);
      }
      if (s.cash < fare) return dead(R.name, "you can't afford the fare");
      return link(`${R.name} <small>(${fare ? gbp(fare) : "free"})</small>`, "Street", s => { s.cash -= fare; s.loc = k; s.visited[k] = 1; });
    });
    return `<h2>The tram</h2>
      <p>The trams run on OkLin power, on OkLin rails, past OkLin billboards. They're the one thing in Varn that's always on time.
      Better districts pay better and watch you closer.</p>
      ${choices(list)}${choices([link("Stay where you are", "Street")])}`;
  },
});

Story.add("SoupKitchen", {
  img: "food", meets: ["joon"],
  render: (s) => {
    const gift = (n) => s.cash >= n ? link(`Give ${gbp(n)}`, "SoupKitchen", s => {
      s.cash -= n; s.given += n; conscience(s, Math.min(8, 1 + Math.log10(n) * 1.5)); rep(s, Math.min(4, n / 1000)); standing(s, "choir", Math.min(5, n / 500));
    }) : dead(`Give ${gbp(n)}`, "you don't have it");
    return `<h2>Mama Joon's soup kitchen</h2>
      <p>A church that lost its god and kept its kitchen. Mama Joon runs it with a ladle in one hand and a ledger in the other.
      ${s.moral <= -60 ? `She serves you soup like anyone else, and watches you the whole time you eat it.` : s.moral >= 60 ? `She calls you "love" and gives you the end of the loaf.` : `She nods at you and keeps stirring.`}</p>
      <p>You've given ${gbp(s.given)} so far.</p>
      ${choices([gift(50), gift(500), gift(5000), gift(25000)])}
      ${choices([link("Back to the street", "Street")])}`;
  },
});

Story.add("ChoirHall", {
  img: "crowd", meets: ["pip", "choir", "hollis"],
  render: (s) => `<h2>The Choir's meeting room</h2>
    <p>Up four flights, through a laundry, into a room full of candles and people sitting on the floor. ${s.moral <= -60
      ? "The singing stops when you walk in. Pip looks at you for a long time. \"Do you know what people say about you?\" she asks. Nobody offers you a seat."
      : "Someone shifts along to make room for you. Pip is in the corner, asking somebody a question."}</p>
    ${choices([s.moral <= -60 ? dead("Ask for work", "the Choir won't work with someone like you") : link("Ask what needs doing", "Board", s => { s.sel = "choir"; }),
      link("Back to the street", "Street")])}`,
});

Story.add("AssemblyHall", {
  img: "uptown", meets: ["assembly", "dami", "oyelaran"],
  render: () => `<h2>The Assembly chamber</h2>
    <p>Marble floors, a ceiling painted with a sunrise, buckets placed carefully where the roof leaks. Dami waves you over with a phone in each hand.</p>
    ${choices([link("Ask Dami what needs doing", "Board", s => { s.sel = "assembly"; }), link("Back to the street", "Street")])}`,
});

Story.add("PoliceHQ", {
  img: "uptown", meets: ["police", "kipp"],
  render: (s) => {
    const canJoin = !s.career && s.fac.police.st >= 10 && s.case <= 30;
    const why = s.career ? "you've already got a job" : s.case > 30 ? "your file's too thick (30 or less)" : "they don't know you yet (police standing 10)";
    return `<h2>Civic Police headquarters</h2>
      <p>A concrete block with OkLin's sun over the door and a recruitment poster that says SERVE YOUR CITY. Someone has added "for a fee".
      ${s.career === "police" ? "The desk sergeant nods you through. You're one of them now." : ""}</p>
      ${choices([
        link("Find Sergeant Kipp", "Board", s => { s.sel = "police"; }),
        s.career === "police" ? link("Hand in your badge", "PoliceHQ", s => { s.career = null; standing(s, "police", -10); }, { cls: "quiet" })
          : canJoin ? link("Sign up as a constable", "Joined", s => { s.career = "police"; standing(s, "police", 5); standing(s, "tally", -10); standing(s, "choir", -5); addCase(s, -15); meet(s, "obi"); })
          : dead("Sign up as a constable", why),
        link("Back to the street", "Street"),
      ])}`;
  },
});

Story.add("OkLinHQ", {
  img: "office", meets: ["oklin", "abara"],
  render: (s) => {
    const canJoin = !s.career && s.fac.corp.rank >= 1 && s.case <= 50;
    const why = s.career ? "you've already got a job" : s.case > 50 ? "your police file worries them" : "OkLin has to know you first (contractor rank)";
    return `<h2>The forty-first floor</h2>
      <p>Carpet so thick your shoes sink. A receptionist who already knows your name. Ms. Abara's office has a view of the whole Sump,
      ${s.fac.corp.rank >= 2 ? "and she offers you coffee from a machine that costs more than a tram." : "and she doesn't offer you a chair."}</p>
      ${choices([
        link("See Ms. Abara about work", "Board", s => { s.sel = "corp"; }),
        s.career === "agent" ? link("Resign from Special Projects", "OkLinHQ", s => { s.career = null; standing(s, "corp", -10); }, { cls: "quiet" })
          : canJoin ? link("Accept the offer from Special Projects", "Joined", s => { s.career = "agent"; standing(s, "corp", 5); standing(s, "choir", -8); meet(s, "vesper"); })
          : dead("Join OkLin's Special Projects", why),
        link("Back to the street", "Street"),
      ])}`;
  },
});

Story.add("Joined", {
  img: s => s.career === "police" ? "uptown" : "office",
  render: (s) => s.career === "police"
    ? `<h2>Constable ${esc(s.name)}</h2><p>They give you a badge, a baton, a uniform you have to pay for in instalments, and a partner: Constable Adaeze Obi,
      who reads the rule book on her breaks. Kipp claps you on the back. "Welcome to the business," he says.</p>
      <p class="meta">You get paid every night. The police won't stop you in the street any more. The Tallymen and the Choir like you less.
      New options under "Your job" on every street.</p>${choices([link("Out you go", "Street", null, { cls: "big" })])}`
    : `<h2>Special Projects</h2><p>A woman called Vesper, who has no other name and no visible desk, gives you a phone that only receives.
      "We fix things the company can't be seen to fix," she says. "You'll be paid well. You won't be thanked. Is that clear?"</p>
      <p class="meta">You get paid every night, and field operations appear under "Your job" on every street. The Choir likes you less.</p>
      ${choices([link("Out you go", "Street", null, { cls: "big" })])}`,
});

/* ============================================================
 * Events
 * ============================================================ */
Story.add("Ev_beggar", {
  img: "alley",
  render: (s) => evPage("A hand out", `<p>A man in an OkLin laundry uniform, two sizes too big, asks if you can spare anything for his kids.
    ${s.moral <= -60 ? "When he sees who you are he steps back, like he's made a mistake." : ""}</p>`, [
    s.cash >= 20 ? evDo("Give him £20", s => { s.cash -= 20; conscience(s, 2); say(s, `<p>He folds it very small and puts it in his shoe.</p>`); }) : null,
    s.cash >= 200 ? evDo("Give him £200", s => { s.cash -= 200; s.given += 200; conscience(s, 5); rep(s, 1); say(s, `<p>He looks at it, then at you, and can't think of anything to say. Neither can you.</p>`); }) : null,
    evDo("Tell him to get a job", s => { conscience(s, -1); say(s, `<p>"I've got two," he says, and walks off.</p>`); }),
    evDo("Take his coat as well", s => { conscience(s, -5); rep(s, 1); say(s, `<p>He doesn't fight you. Nobody watching says anything. That's what being feared is like.</p>`); }),
  ]),
});

Story.add("Ev_grief", {
  img: "sump",
  render: (s) => evPage("A mother", `<p>A woman is waiting outside your door with a photograph of a boy, maybe seventeen. "He bought it from your people," she says.
    "It had something in it. He was going to be an electrician." She isn't crying. That's worse.</p>`, [
    s.cash >= 1000 ? evDo("Give her £1,000 for the funeral", s => { s.cash -= 1000; conscience(s, 3); say(s, `<p>She takes it, because funerals cost money. She doesn't say thank you, and you don't expect her to.</p>`); }) : null,
    evDo("Promise to sell it clean from now on", s => { s.cut = 0; conscience(s, 4); say(s, `<p>You mean it, tonight. Your product is clean from now on. (You can change that back. She'll never know.)</p>`); }),
    evDo("Tell her to keep her mouth shut", s => { conscience(s, -6); addCase(s, -3); say(s, `<p>She looks at you for a long time and walks away. She won't talk. People like her never do, until they do.</p>`); }),
    evDo("Shut the door", s => { conscience(s, -2); say(s, `<p>She stands there for an hour. You can hear her breathing through the door.</p>`); }),
  ]),
});

Story.add("Ev_revenge", {
  img: "alley", tags: ["night"],
  render: (s) => {
    const dc = 9 + Math.min(4, Math.floor(s.deaths / 2));
    return evPage("A father", `<p>He's waiting in the stairwell with a gun that shakes in his hand. You don't know his name. You know his son's, probably,
      from the night report. "Say something," he says. "Say anything."</p>`, [
      evDo(`Take the gun off him <small>(Muscle, need ${dc})</small>`, s => {
        const r = check(s, "muscle", dc);
        say(s, r.line);
        if (r.ok) { rep(s, 1); say(s, `<p>He's not a fighter. He goes down crying. You leave him there with his gun in pieces.</p>`); }
        else { const h = hurt(s, rnd(40, 70), "revenge"); say(s, `<p>He's not a fighter, but he doesn't have to be. ${h} health.</p>`); }
      }),
      evDo(`Talk him down <small>(Charm, need ${dc}${s.moral >= 20 ? ", easier because you mean it" : ""})</small>`, s => {
        const r = check(s, "charm", dc, s.moral >= 20 ? 2 : 0);
        say(s, r.line);
        if (r.ok) { conscience(s, 3); say(s, `<p>You say the boy's name. You say you're sorry, and it turns out you are. He lowers the gun and sits down on the stairs and you sit with him until it's light.</p>`); }
        else { const h = hurt(s, rnd(40, 70), "revenge"); say(s, `<p>The words come out wrong. ${h} health.</p>`); }
      }),
      evDo(`Run <small>(Cunning, need ${dc})</small>`, s => {
        const r = check(s, "cunning", dc);
        say(s, r.line);
        if (r.ok) say(s, `<p>Down the stairs, out through the bins. He doesn't follow. He'll be back.</p>`);
        else { const h = hurt(s, rnd(35, 60), "revenge"); say(s, `<p>He's between you and the stairs. ${h} health.</p>`); }
      }),
    ]);
  },
});

Story.add("Ev_rivalDealer", {
  img: "gate", meets: ["brass"],
  render: (s) => evPage("The Brass Hand", `<p>Three young men with brass knuckles on chains round their necks are selling on your corners, under your
    prices. They work for the Brass Hand. One of them grins at you like he's been looking forward to this.</p>`, [
    s.cash >= 1500 ? evDo("Pay them to go elsewhere (£1,500)", s => { s.cash -= 1500; say(s, `<p>They take it and go, for now. Everyone saw you pay.</p>`); rep(s, -2); }) : null,
    evDo("Run them off <small>(Muscle, need 10)</small>", s => {
      const r = check(s, "muscle", 10, Math.min(2, s.crew.filter(c => c.job === "guard" || c.skill === "muscle").length));
      say(s, r.line);
      if (r.ok) { rep(s, 4); conscience(s, -1); standing(s, "tally", 3); say(s, `<p>One of them goes into the canal. The other two help him out and leave. Word gets round.</p>`); }
      else { const h = hurt(s, rnd(25, 45), "rival"); say(s, `<p>The Brass Hand earned its name. ${h} health.</p>`); }
    }),
    evDo("Offer them a partnership <small>(Charm, need 10)</small>", s => {
      const r = check(s, "charm", 10);
      say(s, r.line);
      if (r.ok) { s.flags.brassDeal = true; say(s, `<p>They'll sell your product on their corners for a cut. More reach, less war. For now.</p>`); give(s, "glint", 10); }
      else { const h = hurt(s, rnd(15, 30), "rival"); say(s, `<p>They laugh at you, then hit you. ${h} health.</p>`); }
    }),
    (s.fac.police.rank >= 1 || s.career === "police") ? evDo("Call your friends in the police", s => { standing(s, "police", 2); standing(s, "tally", -2); conscience(s, -1); say(s, `<p>Kipp arrests all three. He sells their stock back to Vell by morning.</p>`); }) : null,
  ]),
});

Story.add("Ev_assassin", {
  img: "office",
  render: () => evPage("A cleaner", `<p>There's a woman in your room when you get home, sitting very still in the dark. OkLin doesn't send letters.</p>`, [
    evDo("Get out the window <small>(Cunning, need 11)</small>", s => {
      const r = check(s, "cunning", 11);
      say(s, r.line);
      if (r.ok) { heat(s, 5); say(s, `<p>Three floors down a drainpipe in the rain. You don't go home for a week.</p>`); }
      else { const h = hurt(s, rnd(45, 70), "corp"); say(s, `<p>She was expecting the window. ${h} health.</p>`); }
    }),
    evDo("Fight <small>(Muscle, need 12)</small>", s => {
      const r = check(s, "muscle", 12);
      say(s, r.line);
      if (r.ok) { rep(s, 4); standing(s, "corp", -5); say(s, `<p>She's very good. You were lucky. OkLin will send someone better.</p>`); }
      else { const h = hurt(s, rnd(50, 80), "corp"); say(s, `<p>She's very good. ${h} health.</p>`); }
    }),
    evDo("Make her a better offer <small>(Charm, need 12)</small>", s => {
      const r = check(s, "charm", 12);
      say(s, r.line);
      if (r.ok) { say(s, `<p>She listens. She considers. She leaves, and the next morning OkLin's head of security has a nasty fall.</p>`); standing(s, "corp", 5); }
      else { const h = hurt(s, rnd(45, 70), "corp"); say(s, `<p>She's been offered more by better. ${h} health.</p>`); }
    }),
  ]),
});

Story.add("Ev_craving", {
  img: "alley",
  render: (s) => evPage("Need", `<p>It's three in the morning and you haven't had anything since yesterday. Your hands won't stop.
    You know exactly where to get some. You know exactly what it'll cost.</p>`, [
    s.cash >= 120 ? evDo("Buy a dose off a stranger (£120)", s => { s.cash -= 120; give(s, pick(["glint", "drift"]), 1); say(s, `<p>He wants triple the price and you pay it without blinking. It's in your bag now. You'll use it, you know you will.</p>`); }) : null,
    evDo("Ride it out", s => { const h = hurt(s, rnd(8, 15), "withdrawal"); s.addict = clamp(s.addict - 6, 0, 100); say(s, `<p>The longest night of your life. ${h} health. The habit loosens, a little.</p>`); }),
    s.crew.length ? evDo("Go through your crew's things", s => { conscience(s, -3); s.crew.forEach(c => c.loyalty = clamp(c.loyalty - 10, 0, 100)); give(s, "glint", 2); say(s, `<p>You find what you need. They'll notice. They already have.</p>`); }) : null,
  ]),
});

Story.add("Ev_party", {
  img: "club",
  render: () => evPage("After hours", `<p>A party in a flat above Lantern Street. Somebody hands you a vial of black liquid on a silver chain.
    "Blackwater," they say. "On the house. Everyone's doing it."</p>`, [
    evDo("Try it", s => { give(s, "blackwater", 1); s.addict = clamp(s.addict + 10, 0, 100); s.usedDay = s.day; heal(s, 10); say(s, `<p>The night goes sharp and gold and very long. When you get home there's another vial in your pocket. You don't remember taking it.</p>`); }),
    evDo("Pass", s => say(s, `<p>You hold it for the rest of the night, then leave it on a windowsill on the way out.</p>`)),
  ]),
});

Story.add("Ev_crewOffer", {
  img: "gate",
  render: (s) => {
    const c = pick(s.crew.filter(c => c.skill === "muscle").concat(s.crew));
    return evPage("A question", `<p>${esc(c.name)} finds you late. "That man on Fourth who talks about you. The one who laughed. You want him hurt?
      I don't mind. Just say."</p>`, [
      evDo("Yes", s => { conscience(s, -5); rep(s, 3); heat(s, 4); say(s, `<p>The next day the man on Fourth walks with a stick and doesn't laugh at anything. People heard why.</p>`); }),
      evDo("No. Leave him.", s => { conscience(s, 1); say(s, `<p>${esc(c.name)} shrugs. "Your call." They sound almost relieved.</p>`); }),
    ]);
  },
});

Story.add("Ev_thanks", {
  img: "food",
  render: () => evPage("A knock", `<p>Your neighbour's kid is at the door with a covered dish. "Mum says you look thin," she says, and runs.
    It's dumplings. They're still hot.</p>`, [evDo("Eat them", s => { heal(s, 10); rep(s, 1); say(s, `<p>The best thing you've eaten in a month.</p>`); })]),
});

Story.add("Ev_spit", {
  img: "street",
  render: () => evPage("Spit", `<p>An old woman spits at your feet as you pass the tram stop. Everybody waiting sees it. Everybody waits to see what you'll do.</p>`, [
    evDo("Keep walking", s => { conscience(s, 1); say(s, `<p>You keep walking. Behind you, someone laughs. Someone else tells him to shut up.</p>`); }),
    evDo("Make an example of her", s => { conscience(s, -5); rep(s, 2); heat(s, 5); say(s, `<p>Nobody at that tram stop will spit at anyone again. Nobody will look you in the eye again either.</p>`); }),
  ]),
});

Story.add("Ev_drown", {
  img: "sump",
  render: () => evPage("The water", `<p>The pumps fail at two in the morning and the lower Sump floods to the ceiling in eleven minutes. You wake up underwater.</p>`, [
    evDo("Swim for the stairs <small>(Muscle, need 9)</small>", s => {
      const r = check(s, "muscle", 9);
      say(s, r.line);
      if (r.ok) { const h = hurt(s, rnd(5, 12), "flood"); say(s, `<p>You come up gasping in the stairwell with the rats. ${h} health. You'll find somewhere higher to sleep.</p>`); }
      else { const h = hurt(s, rnd(30, 55), "flood"); say(s, `<p>The dark goes on longer than it should. ${h} health.</p>`); }
    }),
  ]),
});

EVENTS.push(
  { p: "Ev_beggar" },
  { p: "Ev_grief", cond: s => s.deaths >= 1 },
  { p: "Ev_revenge", cond: s => s.deaths >= 3 && Math.random() < 0.6 },
  { p: "Ev_rivalDealer", cond: s => s.sold >= 80 },
  { p: "Ev_assassin", cond: s => s.fac.corp.st <= -40 || (s.flags.haveReport && s.fac.corp.st < 10) },
  { p: "Ev_craving", cond: s => s.addict >= 40 && !DRUGS.some(d => have(s, d)) },
  { p: "Ev_party", cond: s => repN(s) >= 20 || s.loc === "lantern" },
  { p: "Ev_crewOffer", cond: s => s.crew.length > 0 && s.moral <= 10 },
  { p: "Ev_thanks", cond: s => s.moral >= 40 || isFriend(s, "tamsin") },
  { p: "Ev_spit", cond: s => s.moral <= -40 },
  { p: "Ev_drown", cond: s => s.home === "bunk" && !s.flags.pumpsFree && s.health < 50 },
);

/* ============================================================
 * Finales and endings
 * ============================================================ */
Story.add("Finale_agent", finale("Special Projects", "office",
  s => `<p>Vesper's office turns out to exist after all: a windowless room on the ninety-ninth floor. "I'm retiring," she says.
    "Somebody has to know where all the bodies are. Literally. Show me it should be you." ${s.ops} operations behind you.</p>`,
  [["cunning", "Tell her where the bodies are", 13], ["tech", "Show her you already have her files", 13], ["charm", "Convince her you'll keep her safe", 13]],
  "spymaster",
  s => { standing(s, "corp", -25); heat(s, 25); say(s, `<p>Vesper smiles. "Not yet." By morning half your access codes have stopped working.</p>`); }));

Story.add("Finale_kingpin", finale("One table", "gate",
  s => `<p>Every crew that sells in Varn sends someone: the Brass Hand, the Docks Boys, Auntie Vell's nephews, a Tallyman with a large abacus.
    You've sold ${s.sold.toLocaleString("en-GB")} units. Everyone at this table knows your product. Tonight decides who sells and who works for whoever does.</p>`,
  [["charm", "Offer them all a share of something bigger", 13], ["muscle", "Make it clear there's only one seller now", 12], ["cunning", "Have already bought their suppliers", 13]],
  "kingpin",
  s => { const h = hurt(s, rnd(25, 40), "rival"); s.holdings.forEach(x => { if (x.front) x.closed = 4; }); say(s, `<p>Somebody at the table was ready for you. You get out through the kitchen, ${h} health lighter, and your fronts burn for four days.</p>`); }));

Story.add("Finale_saint", {
  img: "crowd", tags: ["finale"], meets: ["joon"],
  render: () => `<h2>The meeting in the Sump</h2>
    <p>Mama Joon has called a meeting in the old church. Six hundred people come. The Choir's there, and the dockers, and half the Tallymen's
    collectors, off duty. They want somebody to speak for the Sump. Not to rule it. To speak for it. They're looking at you.</p>
    ${choices([link("Stand up", "Ending", s => { s.ending = "saint"; }, { cls: "gold" }), link("Not yet", "Street", null, { cls: "quiet" })])}`,
});

Story.add("Finale_butcher", finale("Kneel", "gate",
  s => `<p>${s.crew.length} people stand behind you. Nobody in Varn says your name above a whisper. One night is all it would take: every crew boss,
    every councillor, every captain who's ever crossed you, taught the same lesson at the same hour.</p>`,
  [["muscle", "Do it with your own hands", 12], ["cunning", "Do it so nobody can prove a thing", 13]],
  "butcher",
  s => { const h = hurt(s, rnd(30, 50), "crew"); s.crew = s.crew.filter((_, i) => i % 2); say(s, `<p>Half your crew decide they'd rather not. Some of them decide it with knives. ${h} health.</p>`); }));

Object.assign(ENDINGS, {
  spymaster: ["The Knife in the Sleeve", "office", s => `You take Vesper's windowless room. Nobody outside OkLin's board knows your name, and the board only knows it as a rumour.
    Chairmen come and go. Councillors rise and fall. A Choir organiser gets a job upriver. You decide all of it from a room with no window, and you sleep fine,
    ${s.moral >= 20 ? "most nights." : "every night."}`],
  kingpin: ["Kingpin", "gate", s => `When you leave the table, every crew in Varn sells your product or doesn't sell. ${s.cut ? "It's cut the way you like it, and the night reports keep coming." : "It's clean, which nobody expected, and fewer people die in the Sump than at any time anyone can remember."}
    Kipp buys from you now. So does OkLin's night shift. You came up from a bunk under a warm pipe. Now half the city's veins run through your hands.`],
  saint: ["The Saint of the Sump", "crowd", s => `You speak for the Sump. The pumps run on the Sump's schedule. Mama Joon's kitchen becomes four kitchens, then nine.
    OkLin hates you, the Tallymen respect you, and the Choir sings a song about you that you're too embarrassed to listen to. You never got rich, exactly.
    You gave away ${gbp(s.given)}. It turns out that was the top.`],
  butcher: ["The Butcher of Varn", "gate", s => `It takes one night. In the morning Varn wakes up and does what you say. Councillors, captains, Tallymen, even OkLin's board
    take your calls on the first ring. Nobody loves you. Nobody needs to. Parents use your name to make children come inside before dark, and the children come.`],
  cleansweep: ["Clean Sweep", "uptown", s => `You put Harrow's ledger on the evening news instead of on his desk. Forty officers are arrested in a week, including Kipp,
    who cries. Marlow keeps her job, barely. You become Commissioner of a force that nobody trusts yet, and you spend every day trying to make it one
    they could. The pavement tax is gone. The noodle woman on Kettle Row gives you a free bowl and still doesn't quite look at you.`],
  addicted: ["The Long Drift", "sump", s => `It doesn't happen all at once. You stop going to the market. Then the businesses. The crew drift off, then the money does.
    One day you sell your coat to Auntie Vell for three doses and she looks at you the way she looked at you the first day, through the ambulance window.
    The Sump folds you back into itself. Someone else sleeps in your bunk. You sleep wherever's warm.`],
});

/* How you died. Keyed by whatever hurt you last. */
const DEATHS = {
  street: ["Lights Out", "sump", "You don't get up. Somebody finds you eventually. Your bunk is rented again within the day and your things are sold within the week."],
  police: ["Resisting", "street", "The report says you were resisting. Kipp's partner, who never speaks, said so. The camera on that corner had been broken for a year. It was fixed the next morning."],
  tally: ["Collected", "gate", "The collector didn't mean to hit you that hard. Fennick moves a bead and writes your debt off as a loss. It's the only time the Tallymen have ever forgiven anybody anything."],
  pit: ["Last Round", "gate", "The crowd under the tram depot goes quiet, which it never does. Big Lamb writes a poem about you. It's terrible. He reads it at your funeral anyway."],
  overdose: ["Your Own Product", "sump", "They find you with the vial still in your hand. It was your own product, cut your own way. The Sump notices the irony. Nobody else does."],
  rival: ["The Brass Hand", "alley", "The Brass Hand leave you in the canal by the flyover, where everybody will see. Your corners are theirs by morning."],
  revenge: ["A Father", "alley", "He didn't want to be a killer. He just wanted you to say something. He turns himself in at dawn and gets eleven years. Nobody at the station thinks that's long enough, for either of you."],
  corp: ["A Quiet Correction", "office", "OkLin's statement calls it a tragic accident. There's no investigation. A week later your name is gone from every database in Varn, as if you'd never been born."],
  crew: ["Your Own People", "alley", "It's someone you hired. Someone you paid, or didn't. They split what's left between them and nobody in the Sump is surprised."],
  flood: ["Underwater", "sump", "The pumps stay off until morning, on schedule. They find you when the water goes down. OkLin sends your landlord a form apologising for the inconvenience."],
  withdrawal: ["Coming Down", "sump", "Your heart gives out on the third night without it. You were trying to stop. That doesn't go in any report."],
  surgery: ["On the Table", "clinic", "Doc Sorrel works on you for six hours. She smokes a whole packet. She's never lost a patient she liked, and she liked you, which is the only thing that makes her cry about it."],
  job: ["Work Accident", "docks", "The kind of accident that happens in Varn every week and makes nobody's news. Your shift is covered by the next morning."],
  cook: ["Lab Fire", "clinic", "The back room goes up at two in the morning. The fire crew lets it burn, because it's in the Sump."],
  sickness: ["Sump Lung", "sump", "Mould, damp, cheap filters. Everyone gets it eventually. You got it worst."],
};

const MORAL_CODA = {
  kind: "In the Sump, people still say your name kindly.",
  decent: "Most people who knew you would say you were all right, considering.",
  grey: "Varn doesn't remember you as good or bad. Varn doesn't remember much.",
  hard: "People still lower their voices when they say your name.",
  cruel: "Parents in the Sump still use your name to frighten children.",
};

/* ============================================================
 * Who's Who additions
 * ============================================================ */
Object.assign(WHO, {
  brass: { group: "Factions", name: "The Brass Hand", role: "Rival drug crew.",
    text: "Young, hungry, and badly behaved. They wear brass knuckles on chains round their necks and sell on anyone's corner they think they can take. They used to run the pachinko halls on Fourth until the Tallymen took them.",
    wants: "Everybody's corners.",
    secret: "Commissioner Harrow funds them. A drug war gives his officers something to confiscate.",
    when: s => s.fac.police.rank >= 3 || s.fac.tally.rank >= 3, hint: "Rise high in the police or the Tallymen." },
  joon: { group: "People", name: "Mama Joon", role: "Runs the soup kitchen in the Sump.",
    text: "Runs a kitchen in a church that lost its god. Ladle in one hand, ledger in the other. Feeds four hundred people a night and remembers every one of their names.",
    wants: "More bread, and fewer funerals.",
    secret: "She was Grandmother Sept's first collector, forty years ago. She quit the day she was told to take a family's cooker. Sept still sends her flour every month, anonymously.",
    when: s => s.given >= 5000 || s.fac.tally.rank >= 3, hint: "Give generously, or rise in the Tallymen." },
  rook: { group: "People", name: "Harbourmaster Rook", role: "The Tallymen's man at the docks.",
    text: "A huge, gentle man with a pipe and a clipboard who decides which containers exist. Ships come in, cargo goes out, and somewhere in between a tenth of everything disappears into his paperwork.",
    wants: "A boat of his own, and the sea.",
    secret: "He's saving to leave Varn by ship with his daughter. He's nearly got enough. He'd sell out the Tallymen in a heartbeat for the rest.",
    when: s => s.fac.tally.rank >= 2 || s.fac.police.rank >= 2, hint: "The Tallymen or the police know him well." },
  vesper: { group: "People", name: "Vesper", role: "OkLin Special Projects.",
    text: "No surname, no desk, no visible office. Gives orders by text and never repeats them. People who work for her are paid very well and never thanked.",
    wants: "To retire somewhere with no screens.",
    secret: "Vesper was the engineer who carried out the flood order after Grandmother Sept refused it. She's been fixing things for OkLin ever since, mostly so nobody looks back at that night.",
    when: s => s.ops >= 8 || !!s.flags.haveReport, hint: "Work for her a long while." },
  obi: { group: "People", name: "Constable Adaeze Obi", role: "Your partner on the beat.",
    text: "Twenty-four, reads the rule book on her breaks and believes most of it. The only constable at her station who has never taken the pavement tax. Everyone assumes she won't last.",
    wants: "A police force worth being in.",
    secret: "She's been keeping copies of every bribe she's seen taken, for Marlow. She thinks Marlow is the honest one.",
    when: s => s.fac.police.rank >= 2 && s.career === "police", hint: "Work the beat with her a while." },
});
Object.assign(AUTO_MEET, {
  rook: s => s.loc === "docks",
  vesper: s => s.career === "agent",
  obi: s => s.career === "police",
});
Object.assign(Story.passages.Finale_agent, { meets: ["vesper"] });
Object.assign(Story.passages.Finale_kingpin, { meets: ["brass", "sept"] });
