/* Sodium Lights: work, people, and running your own businesses.
 * Loaded after life.js. Adds honest jobs from the Labour Exchange,
 * friends and dating, and staff you hire for each business you own.
 */
"use strict";

Object.assign(INITIAL, { work: null, rel: {}, partner: null, askedDay: {} });
Object.assign(HOMES.bunk, { daily: -1 });
Object.assign(HOMES.capsule, { daily: 1 });
Object.assign(HOMES.flat, { daily: 3 });
Object.assign(HOMES.loft, { daily: 5 });
Object.assign(HOMES.penthouse, { daily: 8 });
ITEMS.pills = { name: "Painkillers and plasters", kind: "use", buy: 12, desc: "From the corner shop. Not a doctor, but better than nothing. (+12 health)" };

/* ============================================================
 * Real jobs
 * ============================================================ */
/* pay is per shift at the bottom rank. req returns null or the reason you can't. */
const WORK = {
  wu: { name: "Shop assistant at Mrs Wu's", where: "sump", pay: 30, skill: "charm", pic: "market",
    titles: ["Shelf stacker", "Shop assistant", "Mrs Wu's right hand"], req: () => null,
    text: ["You stack noodles, sell lottery tickets, and listen to Mrs Wu explain everybody's business.",
      "A kid tries to steal batteries. Mrs Wu sends you after him with a broom and a bag of sweets, in that order."] },
  noodle: { name: "Cook at the Golden Bowl noodle bar", where: "kettle", pay: 40, skill: "muscle", pic: "food",
    titles: ["Dishwasher", "Line cook", "Head cook"], req: () => null,
    text: ["Eight hours of steam, chilli oil and a chef who shouts in three languages. You go home smelling of broth.",
      "The lunch rush hits like a wave. You don't sit down once. The broth is perfect. Nobody notices."] },
  orderly: { name: "Orderly at Doc Sorrel's clinic", where: "sump", pay: 45, skill: "tech", pic: "clinic",
    titles: ["Orderly", "Nurse's aide", "Theatre assistant"], req: s => s.skills.tech >= 20 ? null : "Tech 20",
    text: ["Mopping blood, holding hands, fetching cigarettes for Sorrel between operations.",
      "A kid comes in with a fishhook through his thumb. You hold him still. He calls you brave, which is backwards."],
    perk: s => { heal(s, 5); return "Sorrel looks you over at the end of the shift. (+5 health)"; } },
  docker: { name: "Docker at the container port", where: "docks", pay: 70, skill: "muscle", pic: "docks",
    titles: ["Lumper", "Crane hand", "Gang boss"], req: s => s.skills.muscle >= 30 ? null : "Muscle 30",
    text: ["Twelve hours of crates. The foreman pays cash and doesn't learn names.",
      "A container from upriver is full of oranges. Everyone goes home with their pockets full."] },
  tram: { name: "Tram driver for the city lines", where: "kettle", pay: 75, skill: "cunning", pic: "train",
    titles: ["Conductor", "Driver", "Line supervisor"], req: s => s.skills.cunning < 30 ? "Cunning 30" : s.case > 40 ? "a police file of 40 or less" : null,
    text: ["The Number 9, Sump to Glassline and back, nine times. You watch the city go up and come down.",
      "A woman gives birth at the back of your tram. You don't stop. The passengers applaud at Uptown."],
    perk: () => "You ride the trams for free now." },
  bouncer: { name: "Doorman at the Paper Moon", where: "lantern", pay: 85, skill: "muscle", pic: "club", night: true,
    titles: ["Doorman", "Head of the door", "Security chief"], req: s => s.skills.muscle >= 40 ? null : "Muscle 40",
    text: ["You stand in the cold for six hours deciding who gets in. Most of Varn wants to. Most of Varn doesn't.",
      "A Glassline boy offers you a hundred to skip the queue. You take it and still make him queue."] },
  teacher: { name: "Teacher at the Old City school", where: "oldcity", pay: 55, skill: "charm", pic: "crowd",
    titles: ["Classroom assistant", "Teacher", "Head teacher"], req: s => s.skills.charm < 30 ? "Charm 30" : s.moral < 0 ? "the parents have to trust you (conscience above 50)" : null,
    text: ["Thirty kids, one map of a country that doesn't exist any more, and a lesson on fractions using noodles.",
      "A girl in the back row solves the problem before you finish writing it. You give her the chalk."],
    perk: s => { conscience(s, 0.5); standing(s, "choir", 0.5); return ""; } },
  croupier: { name: "Croupier at the Lucky Carp casino", where: "lantern", pay: 100, skill: "cunning", pic: "club", night: true,
    titles: ["Dealer", "Pit boss", "Floor manager"], req: s => s.skills.cunning >= 40 ? null : "Cunning 40",
    text: ["Cards, chips, and the faces of people losing money they don't have. The house always wins. You're the house.",
      "A councillor loses his car on a single hand. He tips you anyway."] },
  reporter: { name: "Stringer for the Varn Courier", where: "kettle", pay: 50, skill: "cunning", pic: "street",
    titles: ["Stringer", "Reporter", "Editor"], req: s => s.skills.cunning >= 30 ? null : "Cunning 30",
    text: ["A fire in a capsule block, a council meeting, a cat stuck on a crane. You file three stories and one gets printed.",
      "You follow an OkLin van all afternoon. Your editor spikes the story. He says it's not worth the lawsuit."],
    perk: s => { if (Math.random() < 0.15) { addCase(s, -4); return "You bury a story about the police in exchange for a favour. Your file gets thinner."; } return ""; } },
  clerk: { name: "Clerk at the City Assembly", where: "uptown", pay: 120, skill: "charm", pic: "uptown",
    titles: ["Junior clerk", "Clerk", "Chief clerk"], req: s => s.skills.charm < 40 ? "Charm 40" : s.case > 25 ? "a police file of 25 or less" : repN(s) < 15 ? "street name 15" : null,
    text: ["Minutes, motions, a vote on pump maintenance that gets postponed for the ninth time.",
      "You type up a law that will make somebody very rich. You know exactly who."],
    perk: s => { standing(s, "assembly", 0.5); return ""; } },
  engineer: { name: "Engineer at OkLin", where: "glassline", pay: 220, skill: "tech", pic: "servers",
    titles: ["Junior engineer", "Engineer", "Principal engineer"], req: s => s.skills.tech < 60 ? "Tech 60" : s.case > 20 ? "a police file of 20 or less" : null,
    text: ["You fix a bug in the pump scheduler that floods the Sump every Thursday. Your manager reverts it. 'Cost savings.'",
      "A meeting about a meeting. A free lunch. A view of the Sump from forty floors up."],
    perk: s => { standing(s, "corp", 0.5); return ""; } },
};
const PROMOTE_AT = [8, 20];
const workPay = s => s.work ? Math.round(WORK[s.work.id].pay * (1 + 0.45 * s.work.rank)) : 0;
const workTitle = s => s.work ? WORK[s.work.id].titles[s.work.rank] : "";

function shift(s) {
  const W = WORK[s.work.id];
  s.pic = W.pic;
  const pay = workPay(s);
  money(s, pay);
  s.work.shifts++; s.work.last = s.day;
  train(s, W.skill, 1);
  cheer(s, -2);
  let extra = W.perk ? W.perk(s) : "";
  say(s, `<p>${pick(W.text)}</p><p>You're paid ${gbp(pay)} for the shift.${extra ? " " + extra : ""}</p>`);
  const next = PROMOTE_AT[s.work.rank];
  if (next && s.work.shifts >= next) {
    const r = check(s, W.skill, 8 + s.work.rank * 2);
    say(s, `<p class="meta">Your boss calls you in about a promotion.</p>${r.line}`);
    if (r.ok) { s.work.rank++; s.work.shifts = 0; say(s, `<p>You're made <b>${W.titles[s.work.rank]}</b>. The pay goes up to ${gbp(workPay(s))} a shift.</p>`); }
    else { s.work.shifts = next - 4; say(s, `<p>Not yet, they say. Keep turning up.</p>`); }
  }
  spend(s);
}

function workLinks(s) {
  if (!s.work) return [];
  const W = WORK[s.work.id];
  if (s.loc !== W.where) return [dead(`Work a shift as ${workTitle(s).toLowerCase()}`, `your job's in ${REGIONS[W.where].name}`)];
  if (W.night && s.slot !== 2) return [dead(`Work a shift as ${workTitle(s).toLowerCase()}`, "night shifts only")];
  return [doIt(`Work a shift as ${workTitle(s).toLowerCase()} <small>(${gbp(workPay(s))})</small>`, shift)];
}

Story.add("JobCentre", {
  img: "office",
  render: (s) => {
    const rows = Object.keys(WORK).map(id => {
      const W = WORK[id];
      const why = W.req(s);
      const mine = s.work && s.work.id === id;
      const act = mine ? `<b>Your job</b> · ${link("Quit", "JobCentre", s => { s.work = null; }, { cls: "quiet" })}`
        : why ? dead("Apply", why)
        : link(s.work ? "Apply, and quit your job" : "Apply", "JobCentre", s => { s.work = { id, rank: 0, shifts: 0, last: s.day }; });
      return `<li><b>${W.name}</b> <small>${REGIONS[W.where].name}, ${gbp(W.pay)} a shift to start${W.night ? ", nights" : ""}</small> ${act}</li>`;
    }).join("");
    return `<h2>The Labour Exchange</h2>
      <p>A hall full of plastic chairs and a ticket machine that's been on number 44 since spring. The cards on the board are real jobs:
      honest money, paid by the shift. You work a shift from the street in the district where the job is.</p>
      <p class="meta">Turn up regularly and you'll be promoted. Miss three days running and you're out. One job at a time.
      ${s.work ? `You're a ${workTitle(s).toLowerCase()} (${WORK[s.work.id].name.toLowerCase()}).` : ""}</p>
      <ul class="choices">${rows}</ul>
      ${choices([link("Back to the street", "Street")])}`;
  },
});

/* ============================================================
 * Friends and dating
 * ============================================================ */
const FOLKS = {
  tamsin: { name: "Tamsin", where: "sump", pic: "food", date: true, likes: "kind",
    role: "An old friend from the block. Single mum, two jobs, no patience for nonsense.",
    hang: ["You help Tamsin carry a washing machine up nine flights. Her kid supervises. Afterwards you eat crisps on the stairs.",
      "Tamsin talks about her ex for an hour, then about the kid's school, then she makes you laugh so hard you choke on your tea.",
      "You sit on the roof with Tamsin and count the drones. She's named every one of them."],
    perk: "Looks out for you. Her kid brings you dumplings." },
  lamb: { name: "Big Lamb", where: "sump", pic: "gate", date: true, likes: "any",
    role: "Pit fighter, docker, poet. Terrifying in the ring, soft as butter outside it.",
    hang: ["Big Lamb reads you his new poem. It's about a heron. It's actually quite good, and you tell him so, and he goes red.",
      "You spar with Big Lamb at the depot. He pulls every punch. It still hurts.",
      "Lamb takes you to his mum's for Sunday dinner. She feeds you until you can't move."],
    perk: "Once you're friends, the police think twice about stopping you." },
  hollis: { name: "Hollis", where: "sump", pic: "club", date: false, likes: "any",
    role: "Runs the Drowned Lamp. Has heard every story in Varn twice.",
    hang: ["Hollis lets you stay after closing. The two of you play dominoes and he tells you about the flood, the real one, in '61.",
      "You help Hollis change a barrel. He pays you in pickled eggs and good advice, mostly the eggs."],
    perk: "Once you're friends, he pours you a free one most nights." },
  niko: { name: "Niko", where: "kettle", pic: "train", date: true, likes: "charm",
    role: "Drives the Number 9 tram. Knows every shortcut and every rumour in the city.",
    hang: ["You ride Niko's tram end to end. Between stops Niko tells you which councillor is sleeping with which.",
      "Niko takes you to the depot at midnight and lets you drive an empty tram round the loop. You hit the bell far too much."],
    perk: "Once you're friends, the trams are free." },
  ines: { name: "Ines", where: "kettle", pic: "clinic", date: true, likes: "kind",
    role: "A nurse at the Kettle Row infirmary. Tired, funny, holds your hand like she's checking your pulse.",
    hang: ["You meet Ines at the end of her night shift and walk her home. She falls asleep on your shoulder on the tram.",
      "Ines cleans up a cut on your hand you hadn't noticed and tells you off the whole time she does it."],
    perk: "Patches you up when you see her." },
  rafe: { name: "Rafe", where: "lantern", pic: "club", date: true, likes: "hard",
    role: "Plays records at the Paper Moon. Dangerous, charming, always knows someone.",
    hang: ["Rafe sneaks you into the booth at the Paper Moon. From up there the crowd moves like the sea.",
      "Rafe takes you on a tour of every bar on Lantern Street that doesn't officially exist."],
    perk: "Knows everyone. Your street name grows." },
  wren: { name: "Wren", where: "oldcity", pic: "den", date: true, likes: "kind",
    role: "Keeps the Choir's pirate radio running. Quiet, clever, has opinions about solder.",
    hang: ["You hold the ladder while Wren fixes an antenna on a rooftop in the rain. She hums the whole time.",
      "Wren shows you how to build a radio from a biscuit tin. Yours works. Wren is unreasonably proud of you."],
    perk: "The Choir trusts you more." },
  celeste: { name: "Celeste", where: "glassline", pic: "office", date: true, likes: "money",
    role: "An OkLin analyst who grew up in the Sump and never tells anyone.",
    hang: ["Celeste meets you for lunch at a place with no prices on the menu. She orders for you. She's right.",
      "You walk the Glassline skybridges with Celeste. She points out her childhood bunk, far below, from the forty-ninth floor."],
    perk: "OkLin likes you more." },
  rook: { name: "Harbourmaster Rook", where: "docks", pic: "docks", date: false, likes: "any",
    role: "Decides which containers exist. Has a pipe, a clipboard and a daughter he adores.",
    hang: ["You sit on the harbour wall with Rook while he smokes. He tells you about the sea, which he's never been on.",
      "Rook teaches you to tie six knots. He says you'll need them one day. He won't say why."],
    perk: "Once you're friends, smuggling pays better." },
};
for (const k of ["niko", "ines", "rafe", "wren", "celeste"]) {
  WHO[k] = { group: "People", name: FOLKS[k].name, role: FOLKS[k].role, text: FOLKS[k].role,
    wants: { niko: "Their own tram line, the Number 1, running along the sea wall.", ines: "Eight hours' sleep, once.", rafe: "To play a record nobody's heard before.", wren: "A transmitter strong enough to reach upriver.", celeste: "To get her mother out of the Sump before the next flood." }[k],
    secret: { niko: "Niko keeps a list of every OkLin executive's tram routine. For the Choir. Just in case.", ines: "She steals medicine from the infirmary for Doc Sorrel's free nights.", rafe: "Rafe sells to the Brass Hand's people on the side, and is very frightened of them.", wren: "Wren was the voice that warned the Sump about the last flood. OkLin never found out who it was.", celeste: "She's the one leaking OkLin's water prices to the Choir." }[k],
    when: s => (s.rel[k] && s.rel[k].aff >= 70), hint: "Get close to them." };
}

const relOf = (s, id) => s.rel[id] || { aff: 0, last: -9, dating: false };
function stage(s, id) {
  const r = relOf(s, id);
  if (s.partner === id) return "Partner";
  if (r.dating) return "Dating";
  return r.aff >= 80 ? "Close friend" : r.aff >= 50 ? "Friend" : r.aff >= 20 ? "Friendly" : "Acquaintance";
}
function likeBonus(s, id) {
  const L = FOLKS[id].likes;
  if (L === "kind") return s.moral >= 20 ? 3 : s.moral <= -20 ? -4 : 0;
  if (L === "hard") return s.moral <= -10 ? 3 : s.moral >= 40 ? -2 : 0;
  if (L === "money") return netWorth(s) >= 20000 ? 3 : netWorth(s) < 2000 ? -2 : 0;
  if (L === "charm") return Math.floor(skill(s, "charm") / 2) - 1;
  return 1;
}
function warm(s, id, n) {
  const r = s.rel[id] = s.rel[id] || { aff: 0, last: -9, dating: false };
  r.aff = clamp(r.aff + n, 0, 100); r.last = s.day;
  if (!s.met[id] && WHO[id]) meet(s, id);
}
const friends = s => Object.keys(s.rel).filter(id => s.rel[id].aff >= 50);
const isFriend = (s, id) => s.rel && s.rel[id] && s.rel[id].aff >= 50;

function hangOut(s, id) {
  const F = FOLKS[id];
  s.pic = F.pic;
  const first = !s.rel[id];
  const gain = 7 + likeBonus(s, id) + (s.fun >= 65 ? 1 : 0);
  warm(s, id, Math.max(1, gain));
  cheer(s, 9);
  let line = first ? `<p>You get talking to ${F.name}. ${F.role}</p>` : `<p>${pick(F.hang)}</p>`;
  if (id === "ines") { heal(s, 15); line += `<p class="meta">Ines checks you over. (+15 health)</p>`; }
  if (id === "hollis") cheer(s, 3);
  if (id === "rafe") rep(s, 1);
  if (id === "wren") standing(s, "choir", 1);
  if (id === "celeste") standing(s, "corp", 1);
  const b = likeBonus(s, id);
  if (b <= -2) line += `<p class="meta">${F.name} seems a bit wary of you. ${FOLKS[id].likes === "kind" ? "They've heard things about how you treat people." : FOLKS[id].likes === "money" ? "You're not quite their world." : "You're a bit too nice for their crowd."}</p>`;
  say(s, line + `<p class="meta">${F.name}: ${stage(s, id).toLowerCase()}.</p>`);
  spend(s);
}

function askOut(s, id) {
  const F = FOLKS[id], r = s.rel[id];
  s.pic = F.pic; s.askedDay[id] = s.day;
  const res = check(s, "charm", Math.max(5, 11 - Math.floor((r.aff - 45) / 10)));
  say(s, `<p>You ask ${F.name} out. Properly. Your mouth goes dry halfway through.</p>${res.line}`);
  if (res.ok) { r.dating = true; warm(s, id, 6); cheer(s, 15); say(s, `<p>${F.name} laughs, then realises you mean it, then says yes. You're seeing each other.</p>`); }
  else { warm(s, id, -3); say(s, `<p>${F.name} says something kind about staying friends. You'll survive. Maybe try again another time.</p>`); }
  spend(s);
}

const DATES = [
  { label: "A cheap night: street food and a walk", cost: 15, aff: 8, fun: 10,
    text: ["Skewers from a cart, a walk along the canal, a kiss under a broken streetlight that flickers like it's embarrassed."] },
  { label: "Dinner somewhere nice", cost: 70, aff: 12, fun: 14,
    text: ["Tablecloths, candles, a waiter who calls you both sir. You talk until they stack the chairs around you."] },
  { label: "Something unforgettable", cost: 450, aff: 18, fun: 22,
    text: ["A private tram, hired for the night, all the way round the city with the lights off and the windows open. The whole of Varn goes by."] },
];
function goOnDate(s, id, i) {
  const D = DATES[i], F = FOLKS[id];
  s.pic = F.pic; s.cash -= D.cost;
  warm(s, id, D.aff + Math.min(2, likeBonus(s, id)));
  cheer(s, D.fun);
  say(s, `<p>${pick(D.text)}</p><p class="meta">${F.name}: ${stage(s, id).toLowerCase()} (${Math.round(s.rel[id].aff)}).</p>`);
  spend(s);
}

function peopleLinks(s) {
  const here = Object.keys(FOLKS).filter(id => FOLKS[id].where === s.loc);
  if (!here.length) return "";
  const out = [];
  for (const id of here) {
    const F = FOLKS[id], r = s.rel[id];
    if (!r) { out.push(doIt(`Get talking to ${F.name} <small>(${F.role.charAt(0).toLowerCase() + F.role.split(".")[0].slice(1)})</small>`, s => hangOut(s, id))); continue; }
    out.push(doIt(`Spend time with ${F.name} <small>(${stage(s, id).toLowerCase()})</small>`, s => hangOut(s, id)));
    if (TEACH[id] && r.aff >= 50) out.push(doIt(`Ask ${F.name} to teach you ${SKILLS[TEACH[id]].name} <small>(+${s.partner === id ? 5 : 4})</small>`, s => learnFrom(s, id)));
    if (F.date && !r.dating && r.aff >= 45) {
      const other = Object.keys(s.rel).find(k => s.rel[k].dating);
      if (other) out.push(dead(`Ask ${F.name} out`, `you're seeing ${FOLKS[other].name}`));
      else if (s.askedDay[id] && s.day - s.askedDay[id] < 3) out.push(dead(`Ask ${F.name} out`, "give it a few days"));
      else out.push(doIt(`Ask ${F.name} out <small>(Charm)</small>`, s => askOut(s, id)));
    }
    if (r.dating) {
      DATES.forEach((D, i) => out.push(s.cash >= D.cost ? doIt(`Date: ${D.label.toLowerCase()} <small>(${gbp(D.cost)})</small>`, s => goOnDate(s, id, i)) : dead(`Date: ${D.label.toLowerCase()}`, "need " + gbp(D.cost))));
      if (s.partner !== id && r.aff >= 85) out.push(["rough", "bunk", "capsule"].includes(s.home)
        ? dead(`Ask ${F.name} to move in`, "you need a flat or better")
        : link(`Ask ${F.name} to move in with you`, "MovedIn", s => { s.partner = id; s.partnerSince = s.day; warm(s, id, 5); }, { cls: "gold" }));
      out.push(link(`End it with ${F.name}`, "Street", s => { const x = s.rel[id]; x.dating = false; x.aff = Math.min(x.aff, 30); if (s.partner === id) s.partner = null; cheer(s, -15); }, { cls: "quiet" }));
    }
  }
  return `<h3>People here</h3>${choices(out)}`;
}

Story.add("MovedIn", {
  img: "housing",
  render: (s) => `<h2>Two toothbrushes</h2>
    <p>${FOLKS[s.partner].name} arrives with three bags, a plant and opinions about where your furniture goes. The place feels smaller, and much better.</p>
    <p class="meta">You live together now. They chip in half the rent, and coming home to someone lifts your mood every night.
    Treat them well: they notice how you treat everyone else, too.</p>
    ${choices([link("Out you go", "Street", null, { cls: "big" })])}`,
});

function nightlyPeople(s, R) {
  // the job
  if (s.work && s.day - s.work.last >= 3) {
    R.push(["bad", `You haven't turned up to work at ${WORK[s.work.id].name.replace(/^.*? (at|for) /, "")} in three days. You're fired.`]);
    s.work = null;
  }
  // people drift if you ignore them
  for (const id in s.rel) {
    const r = s.rel[id];
    if (s.day - r.last > 3) r.aff = clamp(r.aff - (r.dating ? 2 : 1), 0, 100);
    if (s.partner === id) {
      const L = FOLKS[id].likes;
      if ((L === "kind" && s.moral <= -40) || (L === "hard" && s.moral >= 50)) r.aff = clamp(r.aff - 2, 0, 100);
      r.last = Math.max(r.last, s.day - 1);   // you see them at home
    }
    if (r.dating && r.aff < 30) {
      r.dating = false;
      if (s.partner === id) { s.partner = null; R.push(["bad", `${FOLKS[id].name} packs three bags and the plant. "You stopped seeing me," they say. They're right.`]); }
      else R.push(["bad", `${FOLKS[id].name} ends it. You'd stopped making time for them.`]);
      cheer(s, -15);
    }
  }
  // what they give you
  const fr = friends(s);
  let lift = Math.min(4, fr.length);
  if (Object.keys(s.rel).some(id => s.rel[id].dating)) lift += 2;
  if (s.partner) {
    lift += 3;
    const half = Math.round((HOMES[s.home].rent || 0) / 2);
    if (half) { money(s, half); R.push(["line", `${FOLKS[s.partner].name} pays their half of the rent: ${gbp(half)}.`]); }
  }
  if (isFriend(s, "hollis")) lift += 1;
  if (lift) cheer(s, lift);
}

function peopleDialog() {
  const s = State.v;
  const ids = Object.keys(s.rel);
  const rows = ids.map(id => {
    const F = FOLKS[id], r = s.rel[id];
    return `<li><b>${F.name}</b> <small>${stage(s, id)} · usually in ${REGIONS[F.where].name}</small><br>
      ${bar(r.aff, 100, "")}<small>${F.role} ${r.aff >= 50 || r.dating ? `<i>${F.perk}</i>` : ""}${s.day - r.last > 3 ? ` <span class="neg">You haven't seen them for a while.</span>` : ""}</small></li>`;
  }).join("");
  Dialog.open("Your people", `${rows ? `<ul class="bag">${rows}</ul>` : "<p>Nobody yet.</p>"}
    <p class="meta">Spend time with people in their district and they warm to you. Leave them alone too long and they drift. Friends lift your mood every night.
    Some people care how you treat others. ${Object.keys(FOLKS).length - ids.length} people you haven't met yet.</p>`);
}

/* ============================================================
 * Running your businesses: shifts and staff
 * ============================================================ */
const STAFF_ROLE = { cart: "cook", stall: "repair tech", pawn: "counter clerk", den: "rack tech", clinic: "nurse",
  club: "bartender", block: "caretaker", works: "fabricator", floor: "analyst" };
const STAFF_TRAIT = [
  ["Never late, never early.", 0, 1], ["Great with customers.", 0.04, 1.1], ["Steals a little from the till.", -0.05, 0.7],
  ["Slow but honest.", -0.02, 0.85], ["Used to run their own place.", 0.03, 1.2], ["Sings while they work. Customers love it.", 0.03, 1],
];
const staffSlots = h => 2 * h.level;
function staffSkill(h) { const H = HOLDINGS[h.type]; return H.need ? H.need[0] : "charm"; }
function makeApplicant(s, h) {
  const H = HOLDINGS[h.type];
  const lvl = clamp(rnd(1, 4) + (Math.random() < 0.2 ? 2 : 0) + Math.floor(repN(s) / 40), 1, 8);
  const t = pick(STAFF_TRAIT);
  return { id: s.nextId++, name: `${pick(CREW_FIRST)} ${pick(["Okoro", "Lindqvist", "Tan", "Bakshi", "Moreau", "Kaur", "Reyes", "Haddad", "Novak", "Achebe", "Sato", "Quinn"])}`,
    skill: staffSkill(h), lvl, trait: t[0], bonus: t[1], morale: 60,
    wage: Math.max(5, Math.round(H.base * (0.025 * lvl + 0.004 * lvl * lvl) * t[2] * (0.9 + Math.random() * 0.2))) };
}
function staffBoost(s, h) {
  const m = h.mgr;
  return (h.staff || []).filter(x => x.id !== m).reduce((n, x) => n + (0.06 * x.lvl + x.bonus) * (morale(x) < 30 ? 0.5 : morale(x) >= 80 ? 1.2 : 1), 0);
}
const staffWages = h => (h.staff || []).reduce((n, x) => n + x.wage, 0);
function freshApplicants(s, h) {
  h.apps = []; h.appsDay = s.day;
  for (let i = 0; i < 3 + (h.level > 1 ? 1 : 0); i++) h.apps.push(makeApplicant(s, h));
}

function workOwn(s, h) {
  const H = HOLDINGS[h.type];
  const x = s.holdings.find(y => y.id === h.id);
  x.worked = s.day;
  s.pic = H.pic;
  train(s, staffSkill(h), 1);
  cheer(s, -1);
  say(s, `<p>${pick([
    `You put on an apron and work the ${H.name.toLowerCase()} yourself. You fix three things, upset one regular and charm two new ones.`,
    `A day behind your own counter. You learn which of your staff work hard and which just look busy.`,
    `You run the ${H.name.toLowerCase()} all day. The takings tonight will be better for it, and you know where every penny went.`,
  ])}</p><p class="meta">With you running it today, tonight's take is up.</p>`);
  spend(s);
}

Story.add("Hiring", {
  img: s => { const h = s.holdings.find(x => x.id === s.sel); return h ? HOLDINGS[h.type].pic : "market"; },
  render: (s) => {
    const h = s.holdings.find(x => x.id === s.sel);
    if (!h) return `<p>That business isn't yours any more.</p>${choices([link("Back", "Holdings")])}`;
    const H = HOLDINGS[h.type], role = STAFF_ROLE[h.type], sk = SKILLS[staffSkill(h)].name;
    const staff = h.staff || [];
    const crewMgr = s.crew.find(c => c.job === "h" + h.id);
    const upd = fn => s => { const x = s.holdings.find(y => y.id === h.id); fn(x, s); };
    const staffRows = staff.map(x => `<li><b>${esc(x.name)}</b>${h.mgr === x.id ? ' <span class="stamp">manager</span>' : ""} <small>${role}, ${sk} ${x.lvl * 10}, ${gbp(x.wage)} a day. ${x.trait} ${cap(moraleWord(morale(x)))} (morale ${Math.round(morale(x))}/100).</small><br>
      ${choices([...staffExtras(s, h, x),
        h.mgr === x.id ? link("Stop them managing", "Hiring", upd(y => { y.mgr = null; }))
          : (!crewMgr ? link("Make them manager", "Hiring", upd(y => { y.mgr = x.id; })) : null),
        link("Let them go", "Hiring", upd(y => { y.staff = y.staff.filter(z => z.id !== x.id); if (y.mgr === x.id) y.mgr = null; }), { cls: "quiet" }),
      ])}</li>`).join("");
    const full = staff.length >= staffSlots(h);
    const appRows = (h.apps || []).map(a => `<li><b>${esc(a.name)}</b> <small>${sk} ${a.lvl * 10}, wants ${gbp(a.wage)} a day. ${a.trait}</small>
      ${full ? dead("Hire", "no room, expand first") : link("Hire", "Hiring", upd(y => { y.staff = (y.staff || []).concat([a]); y.apps = y.apps.filter(z => z.id !== a.id); }))}</li>`).join("");
    const est = Math.round(holdingTake(s, h));
    return `<h2>${H.name}: staff</h2>
      <p>${H.blurb}</p>
      <p class="meta">Staff raise the takings; better staff raise them more, and good managers more still. Room for ${staffSlots(h)} staff at this size.
      ${H.need ? `To run it at all, you or your manager need ${sk} ${H.need[1] * 10}.` : ""} Wages come out every night.
      Right now it clears about ${gbp(est - Math.round(H.base * 0.15 * h.level) - staffWages(h))} a day after costs.</p>
      <h3>Who works here</h3>
      <p>Manager: ${crewMgr ? `${esc(crewMgr.name)}, from your crew` : h.mgr ? esc(staff.find(x => x.id === h.mgr).name) : "nobody. Without a manager it runs at 60% unless you work it yourself."}</p>
      ${staffRows ? `<ul class="choices">${staffRows}</ul>` : "<p>No staff yet.</p>"}
      <h3>Applicants</h3>
      ${appRows ? `<ul class="choices">${appRows}</ul>` : "<p>Nobody's applied. Put an ad out.</p>"}
      ${choices([
        s.cash >= 20 ? link(`Put an ad in the Courier for new applicants <small>(${gbp(20)})</small>`, "Hiring", s => { s.cash -= 20; freshApplicants(s, s.holdings.find(y => y.id === h.id)); }) : dead("Put an ad in the Courier", "need £20"),
        canRunYourself(s, h) ? doIt("Run it yourself today", s => workOwn(s, h)) : dead("Run it yourself today", H.need ? `you need ${sk} ${H.need[1] * 10}` : "too late today"),
        link("Back to your businesses", "Holdings"),
      ])}`;
  },
});
function canRunYourself(s, h) {
  const H = HOLDINGS[h.type];
  return !dayOver(s) && h.worked !== s.day && (!H.need || skill(s, H.need[0]) >= H.need[1]);
}
function hiringLink(h) {
  return link(`Staff and hiring (${(h.staff || []).length}/${staffSlots(h)})`, "Hiring", s => {
    s.sel = h.id;
    const x = s.holdings.find(y => y.id === h.id);
    if (!x.apps || x.appsDay !== s.day) freshApplicants(s, x);
  });
}

/* ============================================================
 * Places
 * ============================================================ */
REGIONS.sump.places.push("JobCentre");
REGIONS.kettle.places.push("JobCentre");
REGIONS.uptown.places.push("JobCentre");
PLACE_LINK.JobCentre = "The Labour Exchange (real jobs)";
