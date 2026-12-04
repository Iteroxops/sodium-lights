/* Sodium Lights: a harder start.
 * You wake up with no memory and nowhere to sleep. You have to find a landlord
 * before anyone will rent to you, a licence before you can buy a business, and
 * a fighter's card before the pit lets you in. Who you were comes back in dreams.
 * Loaded after family.js, before tuning.js.
 */
"use strict";

Object.assign(INITIAL, {
  past: null, pastKnown: false, memories: 0, memDay: -9,
  errand: {}, errandDay: {}, lic: {}, landlord: false,
});

/* ============ the amnesiac ============ */
Object.defineProperty(ORIGINS, "amnesiac", {
  enumerable: false,
  value: { name: "Nobody you remember", text: "You woke up under the tram bridge with no name, no past and a few pounds. Varn doesn't care who you were. For now, neither do you.",
    skills: { tech: 1, muscle: 1, charm: 1, cunning: 1 }, cash: 12, debt: 0, fac: {}, heat: 0, rep: 0 },
});
const PASTS = ["sump", "oklin", "tally", "idol", "choir"];
const PAST_REGION = { sump: "sump", oklin: "glassline", tally: "docks", idol: "lantern", choir: "oldcity" };
HOMES.rough.daily = -3;

function wakeAs(s, k, fn) {
  s.origin = "amnesiac"; s.past = pick(PASTS);
  s.cash = 12; s.home = "rough"; s.loc = "sump";
  for (const x in s.skills) s.skills[x] = 10;
  s.skills[k] = 16;
  refreshRecruits(s);
  if (fn) fn(s);
}
Story.add("Wake", {
  img: "sump", tags: ["opening"],
  render: () => `
    <h2>Rain</h2>
    <p>You wake up on wet concrete under the tram bridge with rain in your mouth.</p>
    <p>You don't know your name. You don't know how you got here. There's a hospital band on your wrist, cut through, and the name on it has run in the rain.
    In your pockets: twelve pounds, a key on a red string that fits nothing you can see, and a photograph of a green door.</p>
    <p>A tram goes over. The whole bridge shakes. The sodium lamps are still on, though it's morning, and everything is the colour of weak tea.</p>
    <p>What's the first thing you do?</p>
    ${choices([
      link("Go through the pockets of the man asleep next to you", "Name", s => wakeAs(s, "cunning", s => { s.cash += 6; s.moral -= 1; })) + ` <span class="aside">Your hands know how. That's interesting. (Cunning)</span>`,
      link("Help the old woman picking up her spilled oranges", "Name", s => wakeAs(s, "charm", s => { s.moral += 1; })) + ` <span class="aside">She calls you "love" and gives you one. (Charm)</span>`,
      link("Stand up, stretch, and find out what this body can do", "Name", s => wakeAs(s, "muscle")) + ` <span class="aside">More than you expected. (Muscle)</span>`,
      link("Read the soggy newspaper to find out what day it is", "Name", s => wakeAs(s, "tech")) + ` <span class="aside">You read the small print too, out of habit. Whose habit? (Tech)</span>`,
    ])}`,
});

/* Who you were comes back a piece at a time, in dreams, faster in the right part of town. */
const MEMORY = {
  sump: ["You dream of water coming up the stairs, and a woman holding you above it.",
    "You dream of the rat runs under the Sump, and know every turning.",
    "You remember. You were born in the Sump, below the waterline. The pumps decided when you slept. You got out once. Something brought you back."],
  oklin: ["You dream of a white corridor and a lanyard with your face on it.",
    "You dream of a meeting room on the ninetieth floor, and a number on a screen that you weren't supposed to see.",
    "You remember. You worked for OkLin, in Glassline, until you saw the wrong number. Then a hospital, and then the bridge."],
  tally: ["You dream of beads on a wire, clicking.",
    "You dream of a ledger in your own handwriting, full of other people's debts.",
    "You remember. You kept books for the Tallymen. Then you kept some of the money. Fennick remembers that too."],
  idol: ["You dream of a stage, and lights so bright you can't see the crowd.",
    "You dream of your own voice on the radio, singing something you've half forgotten.",
    "You remember. You had a hit, once, on Lantern Street. One song, everywhere for a summer. Then nothing. Then this."],
  choir: ["You dream of candles and people singing in a room above a laundry.",
    "You dream of a pirate radio, and your own voice reading out names.",
    "You remember. You were with the Drowned Choir. You were carrying something for them when OkLin's people caught up with you."],
};
NIGHT_EVENTS.push(s => s.past && !s.pastKnown && s.day - s.memDay >= 4
  && Math.random() < 0.1 + (s.loc === PAST_REGION[s.past] ? 0.3 : 0) ? "Ev_memory" : null);
function recall(s) {
  s.memDay = s.day; s.memories++;
  if (s.memories < 3) { say(s, `<p class="meta">Something about ${REGIONS[PAST_REGION[s.past]].name} pulls at you. You'd remember more there.</p>`); return; }
  s.pastKnown = true;
  const o = ORIGINS[s.past];
  for (const k in o.skills) s.skills[k] = Math.min(100, s.skills[k] + (o.skills[k] - 1) * 6);
  for (const f in o.fac) standing(s, f, o.fac[f]);
  if (o.rep) rep(s, o.rep);
  if (o.debt) {
    s.debt += o.debt;
    say(s, `<p class="bad">${s.past === "tally" ? `Two days later a man with beads on his wrist finds you. "Fennick says welcome back. You owe ${gbp(o.debt)}."`
      : `Two days later the Tallymen find you too. Somebody sold them your old debts while you were gone: ${gbp(o.debt)}, and the clock is running.`}</p>`);
  }
  say(s, `<p class="up">You know who you were: ${o.name.toLowerCase()}. Your hands remember things your head forgot.</p>`);
}
Story.add("Ev_memory", {
  img: s => REGIONS[PAST_REGION[s.past]].pics[2],
  render: (s) => evPage(s.memories >= 2 ? "Remembering" : "A dream", `<p>${MEMORY[s.past][Math.min(2, s.memories)]}</p>`, [
    evDo(s.memories >= 2 ? "Hold on to it" : "Try to hold on to it", s => recall(s)),
  ]),
});
const _canBuyFromVell = canBuyFromVell;
canBuyFromVell = function (s) { return _canBuyFromVell(s) || (s.pastKnown && ["sump", "tally"].includes(s.past)); };

/* ============ errands: steps somebody makes you do ============ */
const ERRANDS = {
  landlord: { title: "A roof over your head", place: "Lodgings", steps: [
    { name: "Somebody who rents", pic: "sump",
      text: "Nobody rents to a stranger with no name and a wet coat. You need someone to point you to a landlord who doesn't ask too many questions. People in the Sump say Mrs Adeyemi has bunks, if you can find her and if she likes you.",
      opts: [
        { label: "Buy Hollis a drink at the Drowned Lamp and ask", cost: 5, check: ["charm", 7], fail: s => "Hollis listens, nods, and talks about the weather. Try again tomorrow." },
        { label: "Help at Mama Joon's soup kitchen and ask her", need: s => s.loc === "sump" ? null : "you need to be in the Sump", ok: s => { conscience(s, 1); standing(s, "choir", 1); } },
        { label: "Follow the rent collectors round the block", check: ["cunning", 7], fail: s => { const h = hurt(s, 4, "street"); return `One of them notices you following. ${h} health and a warning.`; } },
      ],
      win: "A narrow building behind the pump house. A sign in the window: BUNKS. NO DRINK. NO DOGS. NO NONSENSE. Mrs Adeyemi looks you up and down from the top step." },
    { name: "Mrs Adeyemi's questions", pic: "housing",
      text: "\"Name?\" You give the one you've picked. \"Work?\" You say you're looking. \"References?\" You show her your empty hands. She wants a week up front and a reason to trust you.",
      opts: [
        { label: "Tell her the truth: you woke up under the bridge", cost: 40, check: ["charm", 8], fail: s => "\"Everyone woke up somewhere,\" she says, and shuts the door. Come back tomorrow." },
        { label: "Pay double and let the money talk", cost: 80 },
        { label: "Bring a friend to vouch for you", cost: 40, need: s => Object.keys(s.rel).some(id => s.rel[id].aff >= 20) ? null : "you need someone who'd vouch for you" },
      ],
      win: "Mrs Adeyemi writes your name in a book. \"Bunk nine. Rent every night. Lights out at one.\" You have a key that fits something." },
  ], done: s => { s.landlord = true; s.home = "bunk"; } },

  pit: { title: "A fighter's card", place: "Pit", steps: [
    { name: "Get noticed", pic: "gate",
      text: "The pit under the tram depot runs on a card system. Sal Grue issues the cards, takes a cut of every purse, and has broken more noses than anyone in Varn, her own included. Nobody fights without her say-so.",
      opts: [
        { label: "Pay the entry fee and spar with Sal's doorman", cost: 40, check: ["muscle", 8], fail: s => { const h = hurt(s, 8, "job"); return `The doorman has done this before. ${h} health. Sal says come back when you can stand up.`; } },
        { label: "Get Big Lamb to vouch for you", need: s => isFriend(s, "lamb") ? null : "you need to be friends with Big Lamb" },
      ],
      win: "Sal watches you get up off the floor, which is the test. \"All right. Qualifier's Friday. Don't die before then.\"" },
    { name: "The qualifier", pic: "gate",
      text: "A ring of chalk, a crowd of dockers and a kid from the Docks who has been fighting since he could walk.",
      opts: [
        { label: "Fight him straight", check: ["muscle", 9], fail: s => { const h = hurt(s, 12, "job"); return `He's faster than he looks. ${h} health. Sal lets you try again tomorrow.`; } },
        { label: "Fight dirty", check: ["cunning", 9], ok: s => conscience(s, -2), fail: s => { const h = hurt(s, 10, "job"); rep(s, -1); return `The crowd sees what you tried. So does he. ${h} health.`; } },
      ],
      win: "You win. It isn't pretty. Sal punches a hole in a card with your street name on it and hands it over. \"Fights are at night. Don't lose too often. It's bad for business.\"" },
  ], done: s => { s.flags.pitCard = true; rep(s, 1); } },

  trader: { title: "Street trader's licence", place: "Licensing", steps: [
    { name: "The form", pic: "office",
      req: s => s.home === "rough" ? "Varga needs an address. Find a landlord first." : null,
      text: "Ambrose Varga slides a form across the counter. It's eleven pages long and asks for your mother's maiden name. \"Fee's sixty,\" he says. \"Non-refundable. Most things are.\"",
      opts: [
        { label: "Pay the fee and fill it in", cost: 60 },
        { label: "Ask Varga to waive the fee", check: ["charm", 9], fail: s => "\"Do I look like a charity?\" He does not." },
      ],
      win: "Varga stamps the form three times, for luck or for show." },
    { name: "The inspection", pic: "market",
      text: "An inspector has to see where you'll keep your stock and confirm you aren't, in his words, \"a menace to public health\".",
      opts: [
        { label: "Clean everything and pass it honestly", check: ["tech", 8], fail: s => "He finds a cockroach. It might have been his. You fail anyway." },
        { label: "Slip the inspector something", cost: 120, ok: s => conscience(s, -1) },
        { label: "Have a friend vouch for your character", need: s => friends(s).length ? null : "you need a friend (closeness 50)" },
      ],
      win: "A card in a plastic sleeve: LICENSED STREET TRADER. You can buy a noodle cart or a repair stall now." },
  ], done: s => { s.lic.trader = true; } },

  shop: { title: "Shopkeeper's licence", place: "Licensing", steps: [
    { name: "A trading record", pic: "office",
      req: s => s.lic.trader ? null : "you need a street trader's licence first",
      text: "\"Anyone can push a cart,\" says Varga. \"Show me you can keep one going.\"",
      opts: [
        { label: "Show him a cart or stall you've run for a week", need: s => s.holdings.some(h => ["cart", "stall"].includes(h.type) && s.day - (h.since || s.day) >= 7) ? null : "you need a cart or stall you've owned for 7 days" },
        { label: "Pay for the \"fast track\"", cost: 1500, ok: s => conscience(s, -1) },
      ],
      win: "Varga reads your accounts with a pencil behind his ear. \"Fine. Now, there's a small matter.\"" },
    { name: "Varga's nephew", pic: "street",
      text: "Varga's nephew owes the Tallymen eight hundred pounds, and a man in Varga's job can't be seen paying it. He doesn't ask you directly. He just tells you about it, twice.",
      opts: [
        { label: "Pay the nephew's debt", cost: 800 },
        { label: "Talk the collector down", check: ["charm", 10], fail: s => { standing(s, "tally", -2); return "The collector laughs at you. The Tallymen will remember the attempt."; } },
        { label: "Lean on the collector", check: ["muscle", 10], ok: s => { conscience(s, -2); standing(s, "tally", -3); }, fail: s => { const h = hurt(s, 12, "tally"); return `The collector has friends. ${h} health.`; } },
      ],
      win: "The nephew is in the clear. Varga doesn't thank you. He just picks up his pen." },
    { name: "The council stamp", pic: "uptown",
      text: "A shopkeeper's licence needs a stamp from a councillor. Councillors are busy people.",
      opts: [
        { label: "Ask the Assembly for the stamp", need: s => s.fac.assembly.st >= 12 ? null : "the Assembly needs to know you (standing 12)" },
        { label: "Make a donation to a councillor's campaign", cost: 2500 },
        { label: "Forge the stamp", check: ["cunning", 11], ok: s => addCase(s, 5), fail: s => { addCase(s, 8); return "The ink is the wrong red. Varga tears it up in front of you. Police file +8."; } },
      ],
      win: "A shopkeeper's licence, framed. You can buy a pawn counter, a data den or a clinic now." },
  ], done: s => { s.lic.shop = true; } },

  venue: { title: "Venue licence", place: "Licensing", steps: [
    { name: "Police sign-off", pic: "uptown",
      req: s => !s.lic.shop ? "you need a shopkeeper's licence first" : repN(s) < 25 ? "Varga won't consider it below street name 25" : null,
      text: "Clubs, blocks, factories and towers need the Civic Police to say you're a fit and proper person.",
      opts: [
        { label: "Ask your friends in the force", need: s => s.fac.police.st >= 12 ? null : "the police need to know you (standing 12)" },
        { label: "Pay Sergeant Kipp to sign it", cost: 3000, ok: s => standing(s, "police", 2) },
      ],
      win: "A signature that might be Kipp's, next to a stamp that definitely is." },
    { name: "The fire inspector", pic: "club",
      text: "The fire inspector carries a clipboard and a lighter, and you're not sure which one he uses more.",
      opts: [
        { label: "Rewire everything to code", check: ["tech", 10], fail: s => "A fuse blows while he's watching. Fail." },
        { label: "Pay him to lose the clipboard", cost: 2000 },
      ],
      win: "Passed. He puts the lighter away." },
    { name: "Varga's price", pic: "housing",
      text: "Varga closes the door. A family in one of his own buildings won't leave, and a developer wants it empty by the end of the month. He doesn't write anything down.",
      opts: [
        { label: "Get them out", check: ["muscle", 9], ok: s => conscience(s, -6), fail: s => { conscience(s, -2); return "The eldest son stands in the doorway. You don't get past him today."; } },
        { label: "Find them somewhere better and pay for the move", cost: 4000, ok: s => conscience(s, 3) },
        { label: "Tell Pip at the Choir what Varga is doing", need: s => s.fac.choir.rank >= 1 ? null : "the Choir needs to trust you",
          ok: s => { standing(s, "choir", 6); standing(s, "corp", -3); say(s, "<p>A Choir lawyer turns up at the licensing office with a camera. Varga is gone by Friday. His replacement signs your licence without reading it.</p>"); } },
      ],
      win: "A venue licence: clubs, tenement blocks, fab works, even a floor of a Glassline tower, if you can pay for one." },
  ], done: s => { s.lic.venue = true; } },
};
const errStep = (s, id) => (s.errand && s.errand[id]) || 0;
const errDone = (s, id) => errStep(s, id) >= ERRANDS[id].steps.length;
function errandLinks(s, ids) {
  const out = [];
  for (const id of ids) {
    const E = ERRANDS[id];
    if (errDone(s, id)) continue;
    const st = E.steps[errStep(s, id)];
    const label = `${E.title}: ${st.name} <small>(step ${errStep(s, id) + 1} of ${E.steps.length})</small>`;
    const why = st.req && st.req(s);
    if (why) out.push(dead(`${E.title}: ${st.name}`, why));
    else if (s.errandDay[id] === s.day) out.push(dead(`${E.title}: ${st.name}`, "you've tried today"));
    else out.push(link(label, "Errand", s => { s.sel = id; }, { cls: "gold" }));
  }
  return out;
}
function doErrand(s, id, i) {
  const E = ERRANDS[id], st = E.steps[errStep(s, id)], o = st.opts[i];
  s.pic = st.pic; s.errandDay[id] = s.day; s.back = E.place;
  if (o.cost) s.cash -= Math.round(o.cost * TUNING.price);
  let ok = true;
  if (o.check) { const r = check(s, o.check[0], o.check[1]); say(s, r.line); ok = r.ok; }
  if (!ok) { say(s, `<p>${(o.fail && o.fail(s)) || "It doesn't work out. Try again tomorrow."}</p>`); spend(s); return; }
  if (o.ok) o.ok(s);
  s.errand[id] = errStep(s, id) + 1;
  say(s, `<p>${st.win}</p>`);
  if (errDone(s, id)) { E.done(s); say(s, `<p class="up">${E.title}: done.</p>`); }
  spend(s);
}
Story.add("Errand", {
  img: s => { const E = ERRANDS[s.sel], st = E && E.steps[errStep(s, s.sel)]; return st ? st.pic : "street"; },
  render: (s) => {
    const id = s.sel, E = ERRANDS[id], st = E && E.steps[errStep(s, id)];
    if (!st) return `<p>That's all done.</p>${choices([link("Back", E ? E.place : "Street")])}`;
    const opts = st.opts.map((o, i) => {
      const why = o.need && o.need(s), cost = o.cost ? Math.round(o.cost * TUNING.price) : 0;
      if (why) return dead(o.label, why);
      if (cost && s.cash < cost) return dead(`${o.label} (${gbp(cost)})`, "need " + gbp(cost));
      if (dayOver(s)) return dead(o.label, "too late today");
      const tag = [cost && gbp(cost), o.check && `${SKILLS[o.check[0]].name}, need ${o.check[1]}`].filter(Boolean).join(", ");
      return doIt(`${o.label}${tag ? ` <small>(${tag})</small>` : ""}`, s => doErrand(s, id, i));
    });
    return `<h2>${E.title}: ${st.name}</h2><p>${st.text}</p>${choices(opts)}${choices([link("Not now", E.place)])}`;
  },
});

/* ============ the places ============ */
Story.add("Lodgings", {
  img: "housing",
  render: (s) => {
    const bunk = HOMES.bunk;
    const rent = s.landlord && s.home === "rough" ? (s.cash >= bunk.rent * 3
      ? link(`Take a bunk again <small>(${gbp(bunk.rent)} a night, three nights up front)</small>`, "Lodgings", s => { s.cash -= bunk.rent * 2; s.home = "bunk"; })
      : dead("Take a bunk again", "need " + gbp(bunk.rent * 3))) : null;
    return `<h2>Mrs Adeyemi's bunkhouse</h2>
      <p>${s.landlord ? `Mrs Adeyemi is on the step with her tea, watching the street like she owns it, which in this block she does. ${s.home === "rough" ? "\"Back again,\" she says. \"Rent first.\"" : "She nods at you. That's a lot, from her."}`
        : "A narrow building behind the pump house. You'll need to find the landlady first, and then convince her."}</p>
      <p class="meta">${s.home === "rough" ? "You're sleeping rough. It heals almost nothing, it wrecks your mood, and people rob you in the night." : `You live in ${HOMES[s.home].name}.`}
      ${s.landlord ? "Once you have a landlord and some references, Mother Ilse's office on Kettle Row will rent you better places." : ""}</p>
      ${choices([...errandLinks(s, ["landlord"]), rent, link("Back to the street", "Street")])}`;
  },
});
Story.add("Pit", {
  img: "gate",
  render: (s) => `<h2>The pit under the tram depot</h2>
    <p>Sal Grue sits on an upturned crate by the ring, counting money with a thumb that's been broken in three places. ${s.flags.pitCard ? "She nods at you. \"Card's good. Fights are at night.\"" : "\"No card, no fight,\" she says, without looking up."}</p>
    ${s.flags.pitCard ? `<p class="meta">You have a fighter's card. <b>Fight in the pit</b> is on the street's work list at night. Dog fights at the dock kennels need the card too.</p>` : ""}
    ${choices([...errandLinks(s, ["pit"]), link("Back to the street", "Street")])}`,
});
const LICENCE_FOR = { cart: "trader", stall: "trader", pawn: "shop", den: "shop", clinic: "shop", club: "venue", block: "venue", works: "venue", floor: "venue" };
const LICENCE_NAME = { trader: "a street trader's licence", shop: "a shopkeeper's licence", venue: "a venue licence" };
function licenceWhy(s, type) {
  const t = LICENCE_FOR[type];
  return t && !s.lic[t] ? "needs " + LICENCE_NAME[t] : null;
}
Story.add("Licensing", {
  img: "office",
  render: (s) => {
    const held = Object.keys(LICENCE_NAME).filter(t => s.lic[t]).map(t => LICENCE_NAME[t] + (s.lic[t] === "forged" ? " (forged)" : ""));
    return `<h2>The licensing office</h2>
      <p>A long room on the second floor of the Kettle Row exchange, with one window and forty people waiting. Ambrose Varga sits behind a grille, eating a sandwich very slowly, and decides who gets to sell things in Varn.</p>
      <p>${held.length ? `You hold ${held.join(", ")}.` : "You don't hold any licences."}</p>
      <p class="meta">A street trader's licence lets you buy carts and stalls. A shopkeeper's licence covers pawn counters, data dens and clinics. A venue licence covers everything bigger.
      There are other ways to get the paper, down at the docks, if you don't mind it being fake.</p>
      ${choices([...errandLinks(s, ["trader", "shop", "venue"]), link("Back to the street", "Street")])}`;
  },
});
const FORGED = { trader: 500, shop: 4000, venue: 15000 };
Story.add("Forger", {
  img: "docks",
  render: (s) => {
    const known = s.fac.tally.st >= 5 || repN(s) >= 15;
    const opts = Object.keys(FORGED).filter(t => !s.lic[t]).map(t => {
      const cost = Math.round(FORGED[t] * TUNING.price);
      if (!known) return dead(`Buy ${LICENCE_NAME[t]}`, "Quill doesn't know you (Tallymen standing 5 or street name 15)");
      if (t === "shop" && !s.lic.trader || t === "venue" && !s.lic.shop) return dead(`Buy ${LICENCE_NAME[t]}`, "even Quill won't skip a step: inspectors check the order");
      return s.cash >= cost ? link(`Buy ${LICENCE_NAME[t]} <small>(${gbp(cost)})</small>`, "Forger", s => { s.cash -= cost; s.lic[t] = "forged"; addCase(s, 3); }) : dead(`Buy ${LICENCE_NAME[t]}`, "need " + gbp(cost));
    });
    return `<h2>Quill's office</h2>
      <p>A shipping container at the end of pier six, fitted out with a desk, a lamp and every official stamp in Varn. Quill works for the Tallymen and makes paper that is almost real.</p>
      <p class="meta">Forged licences work, mostly. Now and then an inspector looks closely: the business gets shut for a few days and your police file grows.</p>
      ${choices([...opts, link("Back to the street", "Street")])}`;
  },
});
REGIONS.sump.places.push("Lodgings", "Pit");
REGIONS.kettle.places.push("Licensing");
REGIONS.docks.places.push("Forger");
Object.assign(PLACE_LINK, {
  Lodgings: "Mrs Adeyemi's bunkhouse (a landlord)",
  Pit: "The pit under the tram depot (fighting)",
  Licensing: "The licensing office (business licences)",
  Forger: "Quill's office on pier six (forged papers)",
});

/* ============ gates ============ */
const _jobLinkS = jobLink;
jobLink = function (s, id) {
  if (id === "fight" && !s.flags.pitCard) return dead("Fight in the pit", "you need a fighter's card from Sal Grue at the pit");
  return _jobLinkS(s, id);
};
const _buyHoldingS = buyHolding;
buyHolding = function (s, type) { const h = _buyHoldingS(s, type); h.since = s.day; return h; };
/* Who will rent you what. */
function homeWhy(s, k) {
  if (k === "rough") return "you don't move there on purpose";
  if (!s.landlord) return "nobody will rent to you yet: find Mrs Adeyemi in the Sump";
  if (["flat", "loft"].includes(k) && !s.work && !s.holdings.length && !s.career && repN(s) < 15)
    return "Mother Ilse wants references: a job, a business, or a street name of 15";
  return null;
}

/* ============ nights ============ */
function nightlyStart(s, R) {
  if (s.home === "rough") {
    if (s.cash > 10 && Math.random() < 0.18) {
      const lost = Math.max(1, Math.round(s.cash * rnd(20, 40) / 100));
      s.cash -= lost;
      R.push(["bad", `Someone goes through your pockets while you sleep in the doorway. ${gbp(lost)} gone.`]);
    }
    for (const id of ["noodles", "rice", "fresh", "water", "tea", "beer"]) if (have(s, id) > 3 && Math.random() < 0.3) { take(s, id, 1); R.push(["bad", "Something from your bag goes missing in the night."]); break; }
  }
  for (const h of s.holdings) {
    const t = LICENCE_FOR[h.type];
    if (t && s.lic[t] === "forged" && !h.closed && Math.random() < 0.025) {
      h.closed = 3; addCase(s, 5);
      R.push(["bad", `An inspector takes a long look at the licence on the wall of ${bizName(h)}. Shut for three days. Police file +5.`]);
    }
  }
}
