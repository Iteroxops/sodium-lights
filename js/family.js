/* Sodium Lights: the people who make it worth it.
 * Story chains for your friends, pets, children and what you leave them,
 * a moped or a car, and businesses with a name, a look and regulars.
 * Loaded after world.js.
 */
"use strict";

Object.assign(INITIAL, {
  quest: {}, questDay: {}, pets: [], petDay: -1, kids: [], kidDay: -1,
  gen: 1, lineage: [], vehicle: null, impounded: false,
});

/* ============ friends' stories ============ */
/* Each friend has three steps, unlocked as you get closer (50, 70, 90).
 * An option can cost money, need something, or test a skill. Fail and you
 * can try again tomorrow. */
const QUESTS = {
  wren: { title: "Wren's transmitter", steps: [
    { at: 50, name: "Valves", pic: "den",
      text: "Wren's transmitter is held together with tape and spite. It needs three glass valves that nobody has made in forty years. There's a scrapyard in the Old City that might have some, and a dealer in Kettle Row who certainly does.",
      opts: [
        { label: "Buy them from the dealer", cost: 150 },
        { label: "Dig through the scrapyard", check: ["tech", 8], fail: s => { const h = hurt(s, 6, "job"); return `You cut your hand on a rusted grille and find nothing but broken glass. ${h} health.`; } },
      ],
      win: "Three valves, wrapped in newspaper. Wren holds one up to the light like a jewel. \"You don't know what you've done,\" they say. Then they explain, for an hour.",
      reward: s => standing(s, "choir", 3) },
    { at: 70, name: "The mast", pic: "aerial",
      text: "The signal needs height. The tallest thing in the Old City is an OkLin water tower with a guard, a camera and a ladder with no bottom rungs.",
      opts: [
        { label: "Climb it at night", check: ["muscle", 9], fail: s => { const h = hurt(s, 10, "job"); return `The ladder is wet and the drop is long. You come down faster than you went up. ${h} health.`; } },
        { label: "Pay the guard to take a long tea break", cost: 300 },
        { label: "Loop the tower's camera", check: ["tech", 10], fail: s => { heat(s, 8); return "The camera sees you seeing it. Heat +8."; } },
      ],
      win: "The aerial goes up on top of the tower at four in the morning. From up there, the whole city looks like it's listening.",
      reward: s => standing(s, "choir", 5) },
    { at: 90, name: "On air", pic: "crowd",
      text: "First broadcast tonight. It'll reach every radio in Varn. Wren wants you to say something. \"You're from down there,\" they say. \"They'll listen to you.\"",
      opts: [
        { label: "Speak to the city", check: ["charm", 9], fail: s => "You freeze. Wren takes the microphone and talks for both of you. It still goes out. It still counts.", progressAnyway: true },
        { label: "Let Wren do the talking", ok: s => warm(s, "wren", 6) },
      ],
      win: "The broadcast goes out. In the Sump, people turn their radios up. The Choir's radio warns you about patrols now: the police stop you less often.",
      reward: s => { standing(s, "choir", 8); rep(s, 5); conscience(s, 4); s.flags.wrenRadio = true; } },
  ] },
  celeste: { title: "Celeste's mother", steps: [
    { at: 50, name: "Papers", pic: "office",
      text: "Celeste's mother still lives in the Sump, two floors above the waterline. Celeste wants her out, into Glassline. That takes residency papers, which take a reason, which nobody from the Sump has.",
      opts: [
        { label: "Forge the papers", check: ["cunning", 9], fail: s => { addCase(s, 4); return "The stamp smudges. You burn the papers in a sink. Police file +4."; } },
        { label: "Pay a clerk at the registry", cost: 500 },
      ],
      win: "Papers that say Mrs Achterberg is a retired OkLin engineer. Celeste reads them twice and laughs, and then cries a bit.",
      reward: s => standing(s, "corp", 2) },
    { at: 70, name: "The checkpoint", pic: "gate",
      text: "Papers are one thing. The Glassline checkpoint is another. The guards check faces against a list.",
      opts: [
        { label: "Drive her through in your own car", need: s => s.vehicle !== "car" || s.impounded ? "you need a car" : null },
        { label: "Talk to the guard", check: ["charm", 10], fail: s => "The guard isn't having it. You take her home and try again another day." },
        { label: "Use a fake ID for her", need: s => have(s, "fakeid") ? null : "you need a fake ID", ok: s => take(s, "fakeid", 1) },
      ],
      win: "Mrs Achterberg goes through the checkpoint holding a potted plant and looking straight ahead. On the other side she says, \"Is that it?\" and then, \"It's very clean.\"",
      reward: s => {} },
    { at: 90, name: "A home", pic: "towers",
      text: "She's in, but she's sleeping on Celeste's sofa and complaining about the view. She needs a flat of her own.",
      opts: [
        { label: "Pay the deposit", cost: 2000 },
        { label: "Call in a favour at OkLin housing", need: s => s.fac.corp.rank >= 2 ? null : "you need to be an OkLin manager" },
      ],
      win: "A small flat on the 40th floor with a balcony. Mrs Achterberg plants tomatoes on it. Celeste owes you, and she knows OkLin's numbers before anyone: every week she passes you something useful.",
      reward: s => { standing(s, "corp", 10); s.flags.celesteMum = true; } },
  ] },
  rook: { title: "Rook's boat", steps: [
    { at: 50, name: "The hull", pic: "docks",
      text: "At berth nine there's an old fishing boat called the Margarethe, rotting quietly. Rook bought it for his daughter twenty years ago and never had time. It needs new timber.",
      opts: [
        { label: "Buy the timber", cost: 400 },
        { label: "Strip it from a condemned warehouse", check: ["muscle", 8], fail: s => { const h = hurt(s, 8, "job"); return `A beam comes down the wrong way. ${h} health.`; } },
      ],
      win: "Two weekends of sawing and swearing. The Margarethe floats, which Rook says is the main thing for a boat.",
      reward: s => {} },
    { at: 70, name: "The engine", pic: "docks",
      text: "The engine is a solid lump of rust in the shape of an engine.",
      opts: [
        { label: "Rebuild it yourself", check: ["tech", 10], fail: s => "You get it to cough once. Then never again. Not today, anyway." },
        { label: "Pay a mechanic from the dry dock", cost: 1200 },
      ],
      win: "It starts on the third pull. Rook puts his hand on it the way you'd touch a horse.",
      reward: s => standing(s, "tally", 2) },
    { at: 90, name: "Launch", pic: "docks",
      text: "Rook's daughter breaks a bottle of cheap wine on the bow. Rook makes a speech that is mostly coughing. Then he takes you aside.",
      opts: [{ label: "Listen", ok: s => {} }],
      win: "\"If they ever come for you,\" Rook says, \"really come for you, the Margarethe will be at berth nine with fuel in her. Once.\" If the police ever come to make you vanish, you have one way out.",
      reward: s => { s.flags.rookBoat = true; } },
  ] },
  lamb: { title: "Big Lamb's poems", steps: [
    { at: 50, name: "The notebook", pic: "gate",
      text: "Big Lamb hands you a school notebook, very carefully, as if it might break. It's full of poems. \"Tell me the truth,\" he says.",
      opts: [
        { label: "Tell him the truth, kindly", check: ["charm", 7], fail: s => "You say the right things in the wrong order. He goes quiet for a while, then asks you to read the next one anyway.", progressAnyway: true },
        { label: "Tell him they're all brilliant", ok: s => conscience(s, -1) },
      ],
      win: "He reads you his favourite, about his mother's hands. It's good. Really good. He watches your face the whole time.",
      reward: s => {} },
    { at: 70, name: "A reading", pic: "club",
      text: "Lamb wants to read at the Drowned Lamp on Thursday. He's terrified nobody will come.",
      opts: [
        { label: "Buy drinks for whoever turns up", cost: 100 },
        { label: "Bring a crowd: your name means something", need: s => repN(s) >= 15 ? null : "street name 15" },
        { label: "Talk it up all week", check: ["charm", 9], fail: s => "Six people come. Lamb reads to them like it's six thousand. It goes fine.", progressAnyway: true },
      ],
      win: "The Lamp is full. A pit fighter reads poems about rain and his mother and everyone pretends there's something in their eye.",
      reward: s => rep(s, 2) },
    { at: 90, name: "The book", pic: "market",
      text: "A printer in Kettle Row will print two hundred copies with a proper cover. Lamb can't afford it. Lamb won't ask.",
      opts: [{ label: "Pay the printer", cost: 800 }],
      win: "\"Soft Hands\" by L. Oduya. It sells out in a week. The Courier reviews it and, for once, says something true. Lamb dedicates it to you.",
      reward: s => { rep(s, 6); cheer(s, 15); s.flags.lambBook = true; } },
  ] },
  tamsin: { title: "Tamsin's kid", steps: [
    { at: 50, name: "The cough", pic: "clinic",
      text: "Tamsin's kid has Sump lung. The cough is worse at night. There's an inhaler that works, and it costs a week of Tamsin's wages.",
      opts: [
        { label: "Buy it from Doc Sorrel", cost: 120 },
        { label: "Lift a box from the OkLin clinic", check: ["cunning", 9], ok: s => conscience(s, -1), fail: s => { heat(s, 6); return "An alarm, a chase, nothing in your hands. Heat +6."; } },
      ],
      win: "That night the kid sleeps right through. Tamsin rings you at six in the morning just to say so.",
      reward: s => conscience(s, 2) },
    { at: 70, name: "The exam", pic: "crowd",
      text: "There's a scholarship exam for the Old City school. The kid is bright and has never been taught anything properly.",
      opts: [
        { label: "Tutor them in maths", check: ["tech", 8], ok: s => train(s, "tech", 2), fail: s => "Fractions defeat you both. Try again tomorrow." },
        { label: "Tutor them for the interview", check: ["charm", 8], ok: s => train(s, "charm", 2), fail: s => "You both get the giggles. Try again tomorrow." },
      ],
      win: "The kid comes top in the district. Tamsin frames the letter. Then she frames a photo of the letter.",
      reward: s => {} },
    { at: 90, name: "The school", pic: "crowd",
      text: "The scholarship covers fees. It doesn't cover uniform, books, tram fare or the shoes, which are the part that stops Sump kids every year.",
      opts: [
        { label: "Pay for all of it", cost: 1500 },
        { label: "Ask the Choir to cover it", need: s => s.fac.choir.rank >= 1 ? null : "the Choir needs to know you" },
      ],
      win: "First day of school. The kid in new shoes, Tamsin in her laundry uniform, you holding the bag. Nobody from your block has ever gone there. Somebody has now.",
      reward: s => { conscience(s, 8); cheer(s, 20); s.flags.tamsinKid = true; } },
  ] },
  niko: { title: "Niko's line", steps: [
    { at: 50, name: "The petition", pic: "train",
      text: "Niko wants a new tram line through the Sump, the Number 12, so people can get to work without walking an hour. The Assembly needs a petition first.",
      opts: [
        { label: "Knock on doors with them", check: ["charm", 8], fail: s => "A long day of slammed doors. Try again tomorrow." },
        { label: "Pay canvassers", cost: 200 },
      ],
      win: "Four thousand signatures, half of them real. Niko carries the box like a baby.",
      reward: s => standing(s, "assembly", 2) },
    { at: 70, name: "The Assembly", pic: "uptown",
      text: "The petition sits in a drawer at the Assembly. Somebody needs to open the drawer.",
      opts: [
        { label: "Lean on your friends in the Assembly", need: s => s.fac.assembly.rank >= 1 ? null : "the Assembly needs to know you" },
        { label: "Make a donation to the transport committee", cost: 1000 },
        { label: "Find something the chairman would rather keep quiet", check: ["cunning", 10], fail: s => "The chairman's past is boringly clean. For now." },
      ],
      win: "The Number 12 is approved, with a budget, a route and a ribbon to cut.",
      reward: s => standing(s, "assembly", 4) },
    { at: 90, name: "Opening day", pic: "train",
      text: "Niko wants you on the first tram. \"You did this,\" they say. \"Sit up front.\"",
      opts: [{ label: "Ride up front", ok: s => {} }],
      win: "The Number 12 runs from the bottom of the Sump to the Old City, past every business you own. More customers, every day. Niko waves to every stop like they're the mayor.",
      reward: s => { rep(s, 4); conscience(s, 3); s.flags.nikoLine = true; } },
  ] },
};
const questStep = (s, id) => (s.quest && s.quest[id]) || 0;
function questReady(s, id) {
  const Q = QUESTS[id], n = questStep(s, id);
  return Q && n < Q.steps.length && s.rel[id] && s.rel[id].aff >= Q.steps[n].at ? Q.steps[n] : null;
}
function questLinks(s) {
  const out = [];
  for (const id in QUESTS) {
    if (FOLKS[id].where !== s.loc) continue;
    const st = questReady(s, id);
    if (!st) continue;
    if (s.questDay[id] === s.day) out.push(dead(`${QUESTS[id].title}: ${st.name}`, "you tried today"));
    else out.push(link(`${QUESTS[id].title}: ${st.name} <small>(step ${questStep(s, id) + 1} of 3)</small>`, "Quest", s => { s.sel = id; }, { cls: "gold" }));
  }
  return out;
}
function doQuest(s, id, i) {
  const Q = QUESTS[id], st = Q.steps[questStep(s, id)], o = st.opts[i];
  s.pic = st.pic; s.questDay[id] = s.day;
  if (o.cost) s.cash -= o.cost;
  let ok = true;
  if (o.check) { const r = check(s, o.check[0], o.check[1]); say(s, r.line); ok = r.ok; }
  if (ok && o.ok) o.ok(s);
  if (!ok) {
    const t = o.fail ? o.fail(s) : "It doesn't work out. Try again another day.";
    say(s, `<p>${t || ""}</p>`);
    if (!o.progressAnyway) { spend(s); return; }
  }
  s.quest[id] = questStep(s, id) + 1;
  st.reward(s);
  warm(s, id, 8); cheer(s, 6);
  say(s, `<p>${st.win}</p>`);
  if (s.quest[id] >= Q.steps.length) say(s, `<p class="up">${Q.title}: done. ${FOLKS[id].name} won't forget it.</p>`);
  spend(s);
}
Story.add("Quest", {
  img: s => { const st = QUESTS[s.sel] && QUESTS[s.sel].steps[questStep(s, s.sel)]; return st ? st.pic : "street"; },
  render: (s) => {
    const id = s.sel, Q = QUESTS[id], st = Q && Q.steps[questStep(s, id)];
    if (!st) return `<p>That's all done.</p>${choices([link("Back to the street", "Street")])}`;
    const opts = st.opts.map((o, i) => {
      const why = o.need && o.need(s);
      if (why) return dead(o.label, why);
      if (o.cost && s.cash < o.cost) return dead(`${o.label} (${gbp(o.cost)})`, "need " + gbp(o.cost));
      const tag = [o.cost && gbp(o.cost), o.check && `${SKILLS[o.check[0]].name}, need ${o.check[1]}`].filter(Boolean).join(", ");
      return dayOver(s) ? dead(o.label, "too late today") : doIt(`${o.label}${tag ? ` <small>(${tag})</small>` : ""}`, s => doQuest(s, id, i));
    });
    return `<h2>${Q.title}: ${st.name}</h2><p>${st.text}</p>${choices(opts)}${choices([link("Not now", s.back || "Street")])}`;
  },
});
const _peopleLinks = peopleLinks;
peopleLinks = function (s) {
  const q = questLinks(s);
  return _peopleLinks(s) + (q.length ? `<h3>Something they need</h3>${choices(q)}` : "");
};
STOP_MODS.push(s => s.flags.wrenRadio ? 0.85 : 1);
TAKE_MODS.push(s => s.flags.nikoLine ? 1.05 : 1);

/* Rook's boat: one way out when the van comes. */
const _guard = Engine.guard;
Engine.guard = function (s, dest) {
  const r = _guard(s, dest);
  if (r === "Ending" && s.ending === "vanished" && s.flags.rookBoat === true) {
    s.flags.rookBoat = "used"; s.ending = null; s.heat = 45; s.case = Math.max(0, s.case - 30);
    return "RookEscape";
  }
  return r;
};
Story.add("RookEscape", {
  img: "docks",
  render: () => `<h2>Berth nine</h2>
    <p>The van comes at four in the morning. You're already gone: out of the back window, down the fire stairs, along the canal to the docks.
    The Margarethe is at berth nine with her engine warm. Rook doesn't say anything. He just casts off.</p>
    <p>Three days out on the grey water, then a quiet landing on the far side of the bay. By the time you come back, somebody at the station has lost your file, or sold it.</p>
    <p class="meta">Rook's boat has saved you once. It won't be there again. Heat is down to 45 and your police file is thinner.</p>
    ${choices([link("Come back to Varn", "Morning", null, { cls: "big" })])}`,
});

/* ============ pets ============ */
const PETS = {
  cat: { kind: "cat", food: 2, fun: 2, names: ["Soup", "Mrs Biscuit", "Ratbag", "Lamp", "Duchess", "Pilot"] },
  dog: { kind: "dog", food: 4, fun: 2, names: ["Brick", "Tooth", "Lady", "Duke", "Moss", "Pickle"] },
};
const hasPet = (s, k) => (s.pets || []).some(p => p.kind === k);
const petNames = s => s.pets.map(p => esc(p.name)).join(" and ");
function adoptPet(s, kind) {
  const v = ((document.getElementById("petnm") || {}).value || "").trim();
  s.pets.push({ kind, name: v || pick(PETS[kind].names), day: s.day, hungry: 0, hp: 100, wins: 0 });
  cheer(s, 10);
}
const _hurtF = hurt;
hurt = function (s, n, by) {
  if (hasPet(s, "dog") && by !== "flood" && by !== "water" && by !== "hunger") n = Math.round(n * 0.85);
  return _hurtF(s, n, by);
};
wrapRender("SoupKitchen", (s, html) => {
  if (hasPet(s, "cat")) return html;
  const add = `<h3>The kitchen cat</h3><p>A thin grey cat follows Joon around the kitchen, hoping. "Take her," says Joon. "She likes you. She has terrible taste."</p>
    <p><input id="petnm" maxlength="20" autocomplete="off" placeholder="name her (or leave it)" value=""></p>
    ${choices([["bunk", "rough"].includes(s.home) ? dead("Take the cat home", "no pets in a bunkhouse") : link("Take the cat home <small>(free, food £2 a day)</small>", "PetHome", s => { adoptPet(s, "cat"); s.sel = "cat"; })])}`;
  return html.replace(/(<ul class="choices"><li><a[^>]*>Back to the street)/, add + "$1");
});
Story.add("Kennels", {
  img: "docks",
  render: (s) => {
    const dog = s.pets.find(p => p.kind === "dog");
    const night = s.slot === 2;
    return `<h2>The dock kennels</h2>
      <p>Behind the fish market, a yard of cages and a man called Ossie who smells of both. Most of his dogs are guard dogs. Some of them fight in the pit under the fish market on Friday nights.</p>
      ${dog ? `<p>${esc(dog.name)} is with you. ${dog.hp < 60 ? `<span class="bad">Still limping from the last fight (${dog.hp}/100).</span>` : "Fit and keen."} ${dog.wins ? `${dog.wins} wins in the pit.` : ""}</p>` : `
      <p>There's one he won't let anyone else near: big, scarred, gentle with you for no reason. "Three hundred," says Ossie. "Guards you, eats everything."</p>
      <p><input id="petnm" maxlength="20" autocomplete="off" placeholder="name the dog (or leave it)" value=""></p>`}
      ${choices([
        dog ? null : ["bunk", "rough"].includes(s.home) ? dead("Buy the dog", "no pets in a bunkhouse")
          : s.cash >= 300 ? link(`Buy the dog <small>(${gbp(300)}, food £4 a day; takes some of the hurt meant for you)</small>`, "PetHome", s => { s.cash -= 300; adoptPet(s, "dog"); s.sel = "dog"; }) : dead("Buy the dog", "need " + gbp(300)),
        dog ? (!s.flags.pitCard ? dead(`Put ${esc(dog.name)} in the pit`, "you need a fighter's card from Sal Grue") : !night ? dead(`Put ${esc(dog.name)} in the pit`, "nights only") : dog.hp < 60 ? dead(`Put ${esc(dog.name)} in the pit`, "they need to heal")
          : doIt(`Put ${esc(dog.name)} in the pit <small>(win £80 to £250; it's cruel, and people know)</small>`, s => dogFight(s))) : null,
        link("Back to the street", "Street"),
      ])}`;
  },
});
function dogFight(s) {
  const d = s.pets.find(p => p.kind === "dog");
  s.pic = "docks";
  conscience(s, -3);
  if (Math.random() < 0.55 + d.wins * 0.03) {
    const w = rnd(80, 250); money(s, w); d.wins++; d.hp = clamp(d.hp - rnd(10, 25), 0, 100); rep(s, 1);
    say(s, `<p>${esc(d.name)} wins. The crowd roars. You collect ${gbp(w)} and carry your dog home bleeding.</p>`);
  } else {
    d.hp = clamp(d.hp - rnd(30, 50), 0, 100);
    if (d.hp <= 0) { s.pets = s.pets.filter(p => p !== d); cheer(s, -30); conscience(s, -2); say(s, `<p>${esc(d.name)} doesn't get up. You carry them out of the pit yourself. Nobody in the crowd looks at you.</p>`); }
    else { cheer(s, -8); say(s, `<p>${esc(d.name)} loses badly. You carry them home. They lick your hand the whole way.</p>`); }
  }
  spend(s);
}
Story.add("PetHome", {
  img: s => s.sel === "dog" ? "docks" : "food",
  render: (s) => { const p = s.pets[s.pets.length - 1]; return `<h2>${esc(p.name)}</h2>
    <p>${p.kind === "cat" ? `${esc(p.name)} inspects your home, sits on the one clean shirt you own, and goes to sleep on it. That's settled, then.`
      : `${esc(p.name)} walks round your home twice, lies down across the door and looks at you as if to say: nobody's getting past this.`}</p>
    <p class="meta">Pets lift your mood every night and cost a little food (taken from your cash at night). ${p.kind === "dog" ? "Dogs also take some of the hurt meant for you." : ""} If you can't feed them, they'll leave.</p>
    ${choices([link("Carry on", "Street", null, { cls: "big" })])}`; },
});
REGIONS.docks.places.push("Kennels");
PLACE_LINK.Kennels = "The dock kennels (a dog)";

/* ============ children and what you leave them ============ */
const KID_NAMES = ["Ada", "Nico", "June", "Teo", "Mira", "Sol", "Robin", "Kai", "Esme", "Remy"];
function canHaveKid(s) {
  const p = s.partner;
  if (!p || ["rough", "bunk", "capsule"].includes(s.home)) return false;
  if ((s.kids || []).length >= 3) return false;
  if (s.kids.length && s.day - s.kids[s.kids.length - 1].born < 21) return false;
  return s.married || (s.day - (s.partnerSince || s.day) >= 14 && s.rel[p] && s.rel[p].aff >= 90);
}
const kidAge = (s, k) => { const d = s.day - k.born; return d < 7 ? "a newborn" : d < 28 ? "a baby" : d < 84 ? "a toddler" : "growing fast"; };
function familyLinks(s) {
  const out = [];
  if (s.partner && canHaveKid(s) && !dayOver(s)) out.push(link(`Talk to ${FOLKS[s.partner].name} about starting a family`, "Baby", null, { cls: "gold" }));
  for (const k of s.kids) out.push(s.kidDay === s.day ? dead(`Spend time with ${esc(k.name)}`, "you already have today")
    : link(`Spend time with ${esc(k.name)} <small>(${kidAge(s, k)})</small>`, "Home", s => { s.kidDay = s.day; cheer(s, 10); if (s.partner) warm(s, s.partner, 2); }));
  for (const p of s.pets) out.push(s.petDay === s.day ? dead(`Play with ${esc(p.name)}`, "they're asleep")
    : link(`Play with ${esc(p.name)}`, "Home", s => { s.petDay = s.day; cheer(s, 6); }));
  return out;
}
Story.add("Baby", {
  img: "housing",
  render: (s) => `<h2>A family</h2>
    <p>You and ${FOLKS[s.partner].name} talk about it for a long time, in bed, with the lights off and the sodium glow coming through the curtains. Varn is no place for a child.
    Then again, nowhere is, and people keep doing it.</p>
    <p>Months pass the way they do in Varn: paperwork, waiting rooms, a lot of advice from neighbours. Then there's a baby, small and furious and yours.</p>
    <p><input id="nm" maxlength="20" autocomplete="off" placeholder="the baby's name" value=""></p>
    ${choices([link("That's their name", "Home", s => {
      const v = ((document.getElementById("nm") || {}).value || "").trim();
      s.kids.push({ name: v || pick(KID_NAMES), born: s.day });
      warm(s, s.partner, 10); cheer(s, 25); conscience(s, 2);
    }, { cls: "big" }), link("Not yet", "Home")])}
    <p class="meta">A child costs £10 a day and lifts your mood every night. If the story ends, you can carry on as them, with part of what you leave.</p>`,
});
wrapRender("Home", (s, html) => {
  const f = familyLinks(s);
  if (!f.length && !s.kids.length && !s.pets.length) return html;
  const who = [s.kids.length ? `${s.kids.map(k => esc(k.name)).join(" and ")} (${s.kids.map(k => kidAge(s, k)).join(", ")})` : "", s.pets.length ? petNames(s) : ""].filter(Boolean).join(", and ");
  return html.replace("<h3>Make it nicer</h3>", `<h3>Family</h3>${who ? `<p>At home: ${who}.</p>` : ""}${choices(f)}<h3>Make it nicer</h3>`);
});

Object.defineProperty(ORIGINS, "heir", {
  enumerable: false,
  value: { name: "Somebody's child", text: "You grew up on stories about your parent, some of them true. You have their name, some of their money and most of their enemies.",
    skills: { tech: 2, muscle: 2, charm: 2, cunning: 2 }, cash: 0, debt: 0, fac: {}, heat: 0, rep: 0 },
});
function legacyShare(s) {
  const seized = ["inside", "vanished", "tallied"].includes(s.ending);
  return Math.max(0, Math.round(netWorth(s) * (seized ? 0.1 : 0.25)));
}
function becomeHeir(s, i) {
  const old = clone(s), kid = old.kids[i];
  const [title] = ENDINGS[old.ending] || ENDINGS.dead;
  const endTitle = old.ending === "dead" && DEATHS[old.deathBy] && old.deathBy !== "street" ? DEATHS[old.deathBy][0] : title;
  Object.assign(s, clone(INITIAL));
  s.origin = "heir"; s.name = kid.name;
  for (const k in ORIGINS.heir.skills) s.skills[k] = ORIGINS.heir.skills[k] * 10;
  for (const k in old.skills) s.skills[k] = Math.max(s.skills[k], Math.round(old.skills[k] / 3));
  s.cash = legacyShare(old);
  s.rep = Math.floor(old.rep / 2); s.moral = Math.round(old.moral / 2);
  for (const f in old.fac) s.fac[f].st = Math.round(old.fac[f].st / 3);
  s.gen = (old.gen || 1) + 1;
  s.lineage = (old.lineage || []).concat([{ name: old.name, days: old.day, end: endTitle, worth: Math.round(netWorth(old)) }]);
  s.parent = old.name;
  s.met = {};
  refreshRecruits(s);
}
Story.add("Heir", {
  img: "aerial",
  render: (s) => `<h2>${esc(s.name)}</h2>
    <p>Years go by. You grow up in the shadow of ${esc(s.parent)}, hearing the stories: some from people who loved them, some from people who didn't.
    Now you're old enough to walk into the Sump on your own and find out which stories were true.</p>
    <p>You inherit ${gbp(s.cash)}${s.rep ? `, a street name worth ${repN(s)}` : ""} and whatever people thought of your parent. ${s.moral >= 20 ? "Doors open. People remember a kindness." : s.moral <= -20 ? "Some people cross the street when they hear your name." : "Most people just nod."}</p>
    <p class="meta">Generation ${s.gen}. Your family history is in the Ledger.</p>
    ${choices([link("Walk into the Sump", "Morning", s => { s.loc = "sump"; }, { cls: "big" })])}`,
});
wrapRender("Ending", (s, html) => {
  if (!s.kids || !s.kids.length) return html;
  const share = legacyShare(s);
  const opts = s.kids.map((k, i) => link(`Carry on as ${esc(k.name)} <small>(inherits ${gbp(share)} and half your name)</small>`, "Heir", s => becomeHeir(s, i), { cls: "gold" }));
  return html.replace('<p class="meta">There are', `<h3>What you leave behind</h3>${choices(opts)}<p class="meta">There are`);
});

/* ============ vehicles ============ */
const VEHICLES = {
  moped: { name: "a moped", cost: 800, fuel: 20, pay: 1.5, text: "Second-hand, sky blue, a horn like a goose. Free travel anywhere the tram goes, and courier jobs pay half again." },
  car: { name: "a car", cost: 6000, fuel: 60, pay: 1.8, text: "A black saloon with one previous owner, who is not available for comment. Free travel, courier jobs pay nearly double, and you can take driving work." },
};
const canDrive = s => s.vehicle && !s.impounded;
Story.add("Garage", {
  img: "street",
  render: (s) => {
    const V = s.vehicle && VEHICLES[s.vehicle];
    const buy = Object.keys(VEHICLES).filter(k => k !== s.vehicle && !(s.vehicle === "car" && k === "moped")).map(k => {
      const X = VEHICLES[k], trade = V ? Math.round(V.cost / 2) : 0, cost = X.cost - trade;
      return s.cash >= cost ? link(`Buy ${X.name} <small>(${gbp(cost)}${trade ? `, after ${gbp(trade)} for yours` : ""})</small>`, "Garage", s => { s.cash -= cost; s.vehicle = k; s.impounded = false; rep(s, k === "car" ? 2 : 0); cheer(s, 12); }) + ` <span class="aside">${X.text}</span>`
        : dead(`Buy ${X.name}`, "need " + gbp(cost));
    });
    return `<h2>Marta's garage</h2>
      <p>A railway arch full of engines in pieces and a radio playing the same song on a loop. Marta sells things with wheels and asks no questions about where you'll drive them.</p>
      ${V ? `<p>You've got ${V.name}. Fuel costs ${gbp(V.fuel)} a week. ${s.impounded ? `<span class="bad">The police have it in the pound.</span>` : ""}</p>` : ""}
      ${choices([
        ...buy,
        s.impounded ? (s.cash >= 200 ? link(`Get it out of the police pound <small>(${gbp(200)})</small>`, "Garage", s => { s.cash -= 200; s.impounded = false; }) : dead("Get it out of the pound", "need " + gbp(200))) : null,
        V && !s.impounded ? link(`Sell ${V.name} <small>(${gbp(V.cost / 2)})</small>`, "Garage", s => { money(s, VEHICLES[s.vehicle].cost / 2); s.vehicle = null; }, { cls: "quiet" }) : null,
        link("Back to the street", "Street"),
      ])}`;
  },
});
REGIONS.kettle.places.push("Garage");
REGIONS.docks.places.push("Garage");
PLACE_LINK.Garage = "Marta's garage (wheels)";

Object.assign(JOBS, {
  drive: { label: "Drive a Glassline executive around", skill: "charm", dc: 7, pay: [150, 260], pic: "towers",
    win: "Eight hours of waiting outside meetings. The executive talks on the phone the whole time and tips like someone who has never been poor. You hear some things worth knowing.",
    lose: "You take a wrong turn into the Sump. The executive files a complaint and pays you half." },
  getaway: { label: "Drive a getaway for the Tallymen", skill: "cunning", dc: 9, pay: [300, 520], heat: 8, case: 3, moral: -2, fac: { tally: 2 }, pic: "docks",
    win: "Engine running, lights off, a bag thrown in the back. Forty minutes of side streets. Nobody follows.",
    lose: "Sirens before you're out of the street. You dump the car in the canal, and you're lucky it wasn't yours." },
});
REGIONS.uptown.jobs.push("drive");
REGIONS.docks.jobs.push("getaway");
const _jobLink = jobLink;
jobLink = function (s, id) {
  if ((id === "drive" || id === "getaway") && (s.vehicle !== "car" || s.impounded)) return dead(JOBS[id].label, s.impounded ? "your car is impounded" : "you need a car");
  return _jobLink(s, id);
};
if (JOB_FN.courier) {
  const _c = JOB_FN.courier;
  JOB_FN.courier = s => {
    const before = s.cash;
    _c(s);
    if (canDrive(s) && s.cash > before) { const x = Math.round((s.cash - before) * (VEHICLES[s.vehicle].pay - 1)); money(s, x); say(s, `<p class="meta">On wheels you do twice the drops: ${gbp(x)} extra.</p>`); }
  };
}
wrapRender("Tram", (s, html) => {
  if (!canDrive(s)) return html;
  const list = Object.keys(REGIONS).filter(k => k !== s.loc).map(k => {
    const R = REGIONS[k], why = R.access(s);
    if (why) return dead(R.name, why);
    return link(`${R.name} <small>(free)</small>`, "Street", s => { s.loc = k; s.visited[k] = 1; });
  });
  return `<h2>On the road</h2><p>You take ${VEHICLES[s.vehicle].name} across Varn, past the queue at the tram stop.</p>
    ${choices(list)}${choices([link("Stay where you are", "Street")])}`;
});
const _stopGoesBad = stopGoesBad;
stopGoesBad = function (s, why, extraHurt) {
  _stopGoesBad(s, why, extraHurt);
  if (canDrive(s) && Math.random() < 0.4) { s.impounded = true; say(s, `<p class="bad">They tow ${VEHICLES[s.vehicle].name} while they're at it. Marta's garage can get it out of the pound for ${gbp(200)}.</p>`); }
};

/* ============ businesses with a name and a face ============ */
const DECOR = {
  sign: { name: "A proper sign", mult: 2, text: "Painted letters, a lamp over the door. People can find you." },
  room: { name: "Do the place up", mult: 4, text: "New paint, good chairs, a floor that doesn't stick. People stay longer." },
  menu: { name: "Better stock", mult: 3, text: "Better goods, a proper menu, prices on a board. People come back." },
};
function bizName(h) { return h.name ? esc(h.name) : HOLDINGS[h.type].name; }
const decorCount = h => Object.keys(h.decor || {}).filter(k => h.decor[k]).length;
const regularsCap = h => 10 + 10 * decorCount(h);
TAKE_MODS.push((s, h) => (1 + 0.08 * decorCount(h) + (h.name ? 0.02 : 0)) * (1 + (h.regulars || 0) / 100));
function stars(h) { return clamp(1 + decorCount(h) + Math.floor((h.regulars || 0) / 12) + (h.level >= 3 ? 1 : 0), 1, 5); }
function bizReview(s) {
  if (!s.holdings.length) return null;
  const h = pick(s.holdings), n = Math.min(5, stars(h) + (s.paper ? 1 : 0));
  h.regulars = clamp((h.regulars || 0) + (n >= 4 ? 3 : n <= 2 ? -3 : 0), 0, regularsCap(h));
  const words = { 1: "Avoid. We found something in the corner that was either a rat or a very small dog.", 2: "Cheap, and you can tell.",
    3: "Perfectly fine. Nobody died.", 4: "A real find. Go before everyone else does.", 5: "The best in Varn. We'd go every night if we could afford it." }[n];
  return [`OUR CRITIC VISITS: ${bizName(h).toUpperCase()}`, `Rated ${n * 20} out of 100. ${words}${s.paper && n >= 4 ? " (The critic's editor works for the owner. Make of that what you will.)" : ""}`];
}
Story.add("BizStyle", {
  img: "market",
  render: (s) => {
    const h = s.holdings.find(x => x.id === s.sel);
    if (!h) return choices([link("Back", "Holdings")]);
    const H = HOLDINGS[h.type];
    const dec = Object.keys(DECOR).map(k => {
      const D = DECOR[k], cost = Math.round(H.base * D.mult * 5);
      if ((h.decor || {})[k]) return dead(D.name, "done");
      return s.cash >= cost ? link(`${D.name} <small>(${gbp(cost)}: +8% takings, room for 10 more regulars)</small>`, "BizStyle", s => { const x = s.holdings.find(x => x.id === h.id); s.cash -= cost; x.decor = x.decor || {}; x.decor[k] = 1; rep(s, 1); }) + ` <span class="aside">${D.text}</span>`
        : dead(D.name, "need " + gbp(cost));
    });
    return `<h2>${bizName(h)}</h2>
      <p>${h.name ? `Your ${H.name.toLowerCase()}.` : `Right now it's just "the ${H.name.toLowerCase()}". Give it a name people can remember.`}
      Rated ${stars(h) * 20}/100 by the Courier's reckoning. ${h.regulars || 0} regulars, room for ${regularsCap(h)}. Each regular adds 1% to takings.</p>
      <p><input id="biznm" maxlength="28" autocomplete="off" placeholder="a name for the sign" value="${h.name ? esc(h.name) : ""}"></p>
      ${choices([link("Call it that", "BizStyle", s => { const v = (document.getElementById("biznm").value || "").trim(); const x = s.holdings.find(x => x.id === h.id); if (v) x.name = v; })])}
      <h3>Make it a place people want to be</h3>${choices(dec)}
      <p class="meta">Regulars come back on their own, one or two a night, if the place is open and run well. A weekly review in the Courier can bring more, or scare them off.</p>
      ${choices([link("Back to your businesses", "Holdings")])}`;
  },
});

/* ============ night ============ */
function nightlyFamily(s, R) {
  // pets eat
  for (const p of s.pets.slice()) {
    const F = PETS[p.kind];
    if (s.cash >= F.food) { s.cash -= F.food; p.hungry = 0; cheer(s, F.fun); }
    else if (++p.hungry >= 3) { s.pets = s.pets.filter(x => x !== p); cheer(s, -15); R.push(["bad", `${esc(p.name)} has gone. You couldn't feed them. The door was open.`]); }
    else R.push(["bad", `Nothing to feed ${esc(p.name)} tonight.`]);
    if (p.kind === "dog" && p.hp < 100) p.hp = Math.min(100, p.hp + 8);
  }
  // children
  for (const k of s.kids) {
    if (s.cash >= 10) { s.cash -= 10; cheer(s, 3); } else { cheer(s, -5); R.push(["bad", `You can't cover ${esc(k.name)}'s things today. You see ${s.partner ? FOLKS[s.partner].name + "'s" : "the neighbours'"} face.`]); }
  }
  if (s.kids.length && !s.partner) cheer(s, -1);
  // wheels
  if (s.vehicle && s.day % 7 === 3) {
    const f = VEHICLES[s.vehicle].fuel; s.cash -= f;
    R.push(["line", `Fuel for ${VEHICLES[s.vehicle].name}: ${gbp(f)}.`]);
  }
  // regulars
  for (const h of s.holdings) {
    if (h.closed > 0 || !canRun(s, h)) { h.regulars = Math.max(0, (h.regulars || 0) - 1); continue; }
    if ((h.regulars || 0) < regularsCap(h) && Math.random() < 0.6) h.regulars = (h.regulars || 0) + (h.worked === s.day ? 2 : 1);
    if (rivalLive(s) && s.rival.war > 0) h.regulars = Math.max(0, h.regulars - 1);
  }
  // Celeste's tips
  if (s.flags.celesteMum && s.day % 7 === 5) { const t = 300 + Math.round((s.shares || 0) * s.price * 0.01); money(s, t); standing(s, "corp", 1); R.push(["line", `Celeste passes you an OkLin number before the market hears it. You make ${gbp(t)}.`]); }
}

/* ============ in the ledger and sidebar ============ */
const _journalHTML2 = journalHTML;
journalHTML = function (s) {
  const qs = Object.keys(QUESTS).filter(id => s.rel[id]).map(id => `<li class="${questStep(s, id) >= 3 ? "ready" : ""}">${QUESTS[id].title}: ${questStep(s, id)} of 3${questReady(s, id) ? " (ready now)" : questStep(s, id) < 3 ? ` (get closer to ${FOLKS[id].name}: ${QUESTS[id].steps[questStep(s, id)].at})` : ""}</li>`).join("");
  const fam = [s.kids.length && `Children: ${s.kids.map(k => esc(k.name)).join(", ")}.`, s.pets.length && `Pets: ${petNames(s)}.`, s.vehicle && `You drive ${VEHICLES[s.vehicle].name}${s.impounded ? " (impounded)" : ""}.`].filter(Boolean).join(" ");
  const line = s.lineage.length ? `<h4>Family history</h4><ul class="journal">${s.lineage.map((l, i) => `<li><small>Gen ${i + 1}</small> ${esc(l.name)}: ${l.days} days, worth ${gbp(l.worth)}. ${l.end}.</li>`).join("")}<li><small>Gen ${s.gen}</small> ${esc(s.name)}: still going.</li></ul>` : "";
  return `${qs ? `<h4>Your friends' stories</h4><ul class="goals">${qs}</ul>` : ""}${fam ? `<h4>Home life</h4><p>${fam}</p>` : ""}${line}${_journalHTML2(s)}`;
};
Engine.hooks.afterRender.push(() => {
  const s = State.v;
  if (!s.origin) return;
  const t = document.querySelector("#stats table.nums");
  if (!t) return;
  const rows = [];
  if (s.vehicle) rows.push(`<tr><td>Wheels</td><td class="${s.impounded ? "neg" : ""}">${cap(s.vehicle)}${s.impounded ? " · pound" : ""}</td></tr>`);
  if (s.kids.length || s.pets.length) rows.push(`<tr><td>Family</td><td>${s.kids.length ? s.kids.length + " kid" + (s.kids.length > 1 ? "s" : "") : ""}${s.kids.length && s.pets.length ? ", " : ""}${s.pets.length ? s.pets.length + " pet" + (s.pets.length > 1 ? "s" : "") : ""}</td></tr>`);
  if (s.gen > 1) rows.push(`<tr><td>Generation</td><td>${s.gen}</td></tr>`);
  t.insertAdjacentHTML("beforeend", rows.join(""));
});
