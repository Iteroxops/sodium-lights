/* Sodium Lights: getting by. Food, drink, bills and some fun.
 * Loaded after city.js. You eat and drink automatically every night,
 * but only what you've bought. Bills come due once a week. Your mood
 * sinks a little every night unless you do something about it.
 */
"use strict";

/* ============================================================
 * Things to eat, drink and keep at home
 * ============================================================ */
Object.assign(ITEMS, {
  noodles: { name: "Instant noodles", kind: "food", buy: 3, q: 0,
    desc: "Salt, starch and a sachet of something orange. Keeps you alive." },
  rice:    { name: "Rice and veg", kind: "food", buy: 8, q: 1, heal: 3,
    desc: "Groceries from the Row. A proper meal, more or less. (+3 health)" },
  fresh:   { name: "Fresh food", kind: "food", buy: 28, q: 2, heal: 6, fun: 3,
    desc: "Fish off the morning boats, real fruit, eggs from somebody's roof. (+6 health, better mood)" },
  water:   { name: "Bottled water", kind: "drink", buy: 1, q: 0,
    desc: "OkLin Springs. Bottled at the same pumping station as the Sump tap, but filtered." },
  tea:     { name: "Tea and coffee", kind: "drink", buy: 3, q: 1, fun: 2,
    desc: "A tin of tea, a jar of instant. Small comforts. (better mood)" },
  beer:    { name: "Beer", kind: "drink", buy: 5, q: 1, fun: 4,
    desc: "Tsing Hong lager, brewed in a container on the docks. (better mood)" },
  book:    { name: "Paperback", kind: "use", buy: 6,
    desc: "A thriller from the drowned library's sale table. Read it when you need an escape. (+12 mood)" },
  radio:   { name: "Radio", kind: "home", buy: 30, nightly: 2,
    desc: "Wind-up, so it works without power. The Choir's station after midnight. (+2 mood a night)" },
  tv:      { name: "Television", kind: "home", buy: 220, nightly: 3, power: true,
    desc: "OkLin's forty channels, thirty-nine of which are OkLin. Needs the power on. (+3 mood a night)" },
  console: { name: "Games console", kind: "home", buy: 450, nightly: 3, power: true, needs: "tv",
    desc: "A grey-import console and a box of cracked games. Needs a TV and power. (+3 mood a night)" },
});
INITIAL.inv = { noodles: 3, water: 3 };
Object.assign(INITIAL, { fun: 55, hunger: 0, arrears: 0, cutOff: false, ateDay: -1 });

/* Weekly bills by home: power, water, the building's share of the pumps. */
const BILLS = { rough: 0, bunk: 5, capsule: 25, flat: 70, loft: 200, penthouse: 950 };
const BILL_TEXT = {
  bunk: "the Sump pump levy", capsule: "power and the capsule block's water", flat: "power, water and the net",
  loft: "power, water, the net and the market's security levy", penthouse: "power, water, the net, concierge and the building's private pumps",
};
const billDue = s => 7 - ((s.day - 1) % 7);   // nights until the next bill

function moodLabel(s) {
  const f = s.fun;
  return f <= 15 ? "Miserable" : f <= 35 ? "Low" : f < 65 ? "Getting by" : f < 85 ? "Good" : "Great";
}
function cheer(s, n) { s.fun = clamp(s.fun + n, 0, 100); }
const larder = (s, kind) => Object.keys(ITEMS).filter(id => ITEMS[id].kind === kind).reduce((n, id) => n + have(s, id), 0);
function shopMult(s) { return { glassline: 1.6, uptown: 1.3, lantern: 1.15 }[s.loc] || 1; }

/* ============================================================
 * The night: eat, drink, bills, mood
 * ============================================================ */
function bestOf(s, kind) {
  return Object.keys(ITEMS).filter(id => ITEMS[id].kind === kind && have(s, id)).sort((a, b) => ITEMS[b].q - ITEMS[a].q)[0];
}

function nightlyLiving(s, R) {
  const said = [];
  // food
  if (s.ateDay === s.day) { s.hunger = 0; said.push("ate out"); }
  else {
    const f = bestOf(s, "food");
    if (f) {
      take(s, f, 1); s.hunger = 0;
      const F = ITEMS[f];
      if (F.heal) heal(s, F.heal);
      if (F.fun) cheer(s, F.fun);
      said.push(`ate ${F.name.toLowerCase()}`);
    } else {
      s.hunger++;
      const h = hurt(s, s.hunger >= 3 ? 12 : 5, "hunger");
      cheer(s, -6);
      R.push(["bad", s.hunger >= 3
        ? `${s.hunger} days without a proper meal. You're light-headed and your hands shake. ${h} health. Buy food.`
        : `Nothing to eat in the place. You go to bed hungry: ${h} health, and everything's harder tomorrow.`]);
    }
  }
  // drink
  const d = bestOf(s, "drink");
  const tapOk = ["flat", "loft", "penthouse"].includes(s.home) && !s.cutOff;
  if (d) {
    take(s, d, 1);
    if (ITEMS[d].fun) cheer(s, ITEMS[d].fun);
    said.push(`drank ${ITEMS[d].name.toLowerCase()}`);
  } else if (tapOk) said.push("drank from the tap");
  else {
    let line = `Nothing to drink, so you drink from the ${s.cutOff ? "standpipe on the corner, since your water's cut off" : "Sump tap"}. It tastes of pennies.`;
    if (Math.random() < 0.25) line += ` Your stomach disagrees with it all night: ${hurt(s, rnd(8, 14), "water")} health.`;
    else line += ` ${hurt(s, 3, "water")} health.`;
    R.push(["bad", line]);
  }
  if (said.length) R.push(["line", `You ${said.join(" and ")}.`]);

  // things at home
  let homeFun = 0;
  const off = [];
  for (const id in ITEMS) {
    const I = ITEMS[id];
    if (I.kind !== "home" || !have(s, id)) continue;
    if (I.needs && !have(s, I.needs)) continue;
    if (I.power && s.cutOff) { off.push(I.name.toLowerCase()); continue; }
    homeFun += I.nightly;
  }
  if (off.length) R.push(["bad", `The power's off, so the ${off.join(" and the ")} just sit there.`]);

  // mood drifts down: life is hard, and harder in a bunk
  const drift = -6 + homeFun + ({ rough: -5, bunk: -2, capsule: -1, loft: 1, penthouse: 3 }[s.home] || 0) - (s.withdrawal ? 4 : 0);
  cheer(s, drift);
  if (s.fun <= 15) R.push(["bad", "You can't remember the last time you laughed. Everything takes more effort when you feel like this. Do something for yourself."]);

  // bills, once a week
  if (s.day % 7 === 0) {
    const b = BILLS[s.home] || 0;
    if (b) {
      if (s.cash >= b) { s.cash -= b; R.push(["line", `Weekly bills (${BILL_TEXT[s.home]}): ${gbp(b)}.`]); }
      else {
        s.arrears += b; s.cutOff = true;
        R.push(["bad", `You couldn't pay the weekly bills (${gbp(b)}). The power and water are cut off until you pay ${gbp(s.arrears)}.`]);
      }
    }
  }
  if (s.arrears > 0 && s.arrears >= 3 * (BILLS[s.home] || 5) && s.day % 7 === 0) {
    s.debt += s.arrears;
    R.push(["bad", `OkLin Utilities sells your unpaid bills to the Tallymen. The power comes back on. Now you owe Fennick another ${gbp(s.arrears)}, with interest.`]);
    s.arrears = 0; s.cutOff = false;
  }
}

/* ============================================================
 * The corner shop
 * ============================================================ */
const SHOP_NAME = {
  sump: "Mrs Wu's, under the stairs", kettle: "The Row's grocers", docks: "The harbour kiosk",
  lantern: "The all-night 7-Star", oldcity: "The herbalist and general store", uptown: "Delacroix & Daughters, provisioners",
  glassline: "The Glassline food hall",
};
const SHOP_TEXT = {
  sump: "Mrs Wu sells everything from a room under the stairs: noodles, candles, batteries, rat poison, lottery tickets. She knows what everyone in the building eats.",
  kettle: "Crates of greens on the pavement, fish on ice, a radio playing the cricket. The grocer weighs everything twice and rounds up.",
  docks: "A kiosk made from half a container. Coffee, cigarettes, whatever fell off the last boat.",
  lantern: "Bright lights, sticky floors, a security guard asleep on a stool. Open twenty-four hours, prices to match.",
  oldcity: "Jars of dried things you can't name, sacks of rice, a cat asleep on the scales.",
  uptown: "Wooden shelves, brass fittings, a man in an apron who calls everybody madam.",
  glassline: "Marble counters, oranges arranged in pyramids, water from a glacier that doesn't exist any more.",
};

Story.add("Shop", {
  img: s => ({ glassline: "office", uptown: "uptown", lantern: "street", docks: "docks" })[s.loc] || "market",
  render: (s) => {
    const m = shopMult(s);
    const price = id => Math.max(1, Math.round(ITEMS[id].buy * m));
    const buy = (id, n, label) => {
      const cost = price(id) * n;
      return s.cash >= cost ? link(`${label} <small>(${gbp(cost)})</small>`, "Shop", s => { s.cash -= cost; give(s, id, n); })
                            : dead(label, "need " + gbp(cost));
    };
    const row = id => `<li><b>${ITEMS[id].name}</b> <small>${gbp(price(id))} each, you have ${have(s, id)}</small> ${buy(id, 1, "Buy 1")} · ${buy(id, 7, "Buy a week's worth")}<br><span class="aside">${ITEMS[id].desc}</span></li>`;
    const gear = id => {
      const I = ITEMS[id];
      if (have(s, id)) return `<li><b>${I.name}</b> <small>(you have one)</small> <span class="aside">${I.desc}</span></li>`;
      if (I.needs && !have(s, I.needs)) return `<li>${dead(I.name, `needs a ${ITEMS[I.needs].name.toLowerCase()} first`)} <span class="aside">${I.desc}</span></li>`;
      return `<li>${buy(id, 1, I.name)} <span class="aside">${I.desc}</span></li>`;
    };
    const hot = Math.round(6 * m);
    return `<h2>${SHOP_NAME[s.loc] || "The corner shop"}</h2>
      <p>${SHOP_TEXT[s.loc] || SHOP_TEXT.kettle}${m > 1 ? ` Everything costs more round here.` : ""}</p>
      <p class="meta">You eat one meal and have one drink every night, automatically, from what you've bought. Best first.
      ${["flat", "loft", "penthouse"].includes(s.home) ? "Your tap water's safe to drink while the bills are paid." : "Sump tap water will make you ill. Buy something to drink."}
      Your larder: ${larder(s, "food")} meals, ${larder(s, "drink")} drinks.</p>
      <h3>Food</h3><ul class="choices">${["noodles", "rice", "fresh"].map(row).join("")}</ul>
      <h3>Drink</h3><ul class="choices">${["water", "tea", "beer"].map(row).join("")}</ul>
      <h3>First aid</h3><ul class="choices"><li>${buy("pills", 1, "Painkillers and plasters")} <small>you have ${have(s, "pills")}</small> <span class="aside">${ITEMS.pills.desc}</span></li></ul>
      <h3>To pass the time</h3><ul class="choices">
        <li>${buy("book", 1, "A paperback")} <small>you have ${have(s, "book")}</small> <span class="aside">${ITEMS.book.desc}</span></li>
        ${Object.values(MANUAL).map(id => `<li>${buy(id, 1, ITEMS[id].name)} <small>${have(s, id) ? `you have ${have(s, id)}` : ""}</small> <span class="aside">${ITEMS[id].desc}</span></li>`).join("")}
        ${["radio", "tv", "console"].map(gear).join("")}</ul>
      ${choices([
        s.ateDay === s.day ? dead("Get something hot to eat", "you've eaten today") : s.cash >= hot
          ? link(`Get something hot to eat, right now <small>(${gbp(hot)}, counts as today's meal)</small>`, "Shop", s => { s.cash -= hot; s.ateDay = s.day; heal(s, 2); cheer(s, 4); })
          : dead("Get something hot to eat", "need " + gbp(hot)),
        link("Back to the street", "Street"),
      ])}`;
  },
});

/* ============================================================
 * Ways to unwind. Each takes up part of the day.
 * ============================================================ */
const LEISURE = {
  walk: { where: ["sump", "kettle", "oldcity"], label: "Walk along the canal", cost: 0, fun: 10, pic: "aerial",
    text: ["You walk the canal to where it meets the river. Herons on the pylons. A man fishing with a magnet pulls up a bicycle and seems pleased.",
      "The canal path in the rain. Nobody else is out. For an hour, nobody wants anything from you."] },
  fish: { where: ["docks"], label: "Fish off the harbour wall", cost: 0, fun: 12, pic: "docks",
    text: ["Borrowed line, a hook baited with noodle. The old men on the wall pretend not to watch. You catch something with too many fins and keep it anyway."],
    after: s => { if (Math.random() < 0.5) { give(s, "fresh", 1); return "You take it home. It counts as fresh food."; } return ""; } },
  pub: { where: ["sump", "lantern"], label: "Drinks at the Drowned Lamp", cost: 15, fun: 14, pic: "club",
    text: ["Hollis pours you something brown and leaves you alone with it, which is the kindest thing anyone's done all week.",
      "A darts match, a sing-song, an argument about whether the moon landings were filmed in Glassline. You win the argument."],
    after: s => { rep(s, 0.5); return ""; } },
  arcade: { where: ["kettle", "lantern"], label: "Pachinko on Fourth Street", cost: 10, fun: 12, pic: "gate",
    text: ["A thousand silver balls, a noise like rain on a tin roof, lights in your eyes until you forget your own name."],
    after: s => { const r = Math.random(); if (r < 0.15) { money(s, 80); return `The machine pays out. ${gbp(80)} in tokens, which you change before you can lose them.`; } return "You lose the rest of your tokens. Everyone does."; } },
  cinema: { where: ["kettle"], label: "The Rialto picture house", cost: 12, fun: 16, pic: "crowd",
    text: ["A double bill: a romance set upriver and a film about giant robots. The robots are better at love.",
      "An old black-and-white film with a reel missing. The audience fills in the gap by shouting."] },
  watch: { where: ["sump"], label: "Watch the fights at the tram depot", cost: 20, fun: 18, pic: "gate", night: true,
    text: ["You bet on a woman with chrome forearms against Big Lamb."],
    after: s => { if (Math.random() < 0.45) { money(s, 40); return `She wins. You collect ${gbp(40)}.`; } return "Big Lamb wins. He always wins. You knew that."; } },
  karaoke: { where: ["lantern"], label: "Karaoke on Lantern Street", cost: 25, fun: 20, pic: "club",
    text: ["You murder a ballad. The room cheers anyway. A stranger buys you a drink for your courage."],
    after: s => { train(s, "charm", 1); return ""; } },
  club: { where: ["lantern"], label: "A night at the Paper Moon", cost: 70, fun: 30, pic: "club", night: true,
    text: ["Bass you feel in your teeth, a light show bought second-hand from a Glassline wedding, and four hours where you don't think about money once."],
    after: s => { rep(s, 1); if (Math.random() < 0.2) { give(s, "glint", 1); return "Someone presses a little tab of Glint into your hand on the way out. It's in your bag."; } return ""; } },
  bath: { where: ["oldcity"], label: "The old bathhouse", cost: 20, fun: 16, heal: 12, pic: "walled",
    text: ["Hot water from a spring that was here before the city. Old men playing cards on the steps. You come out pink and new."] },
  temple: { where: ["oldcity"], label: "Sit in the drowned temple", cost: 0, fun: 8, pic: "walled",
    text: ["The floor's under a foot of water, so people sit on the pews with their feet up. Nobody prays. Everybody's quiet. It helps."],
    after: s => { conscience(s, 1); return ""; } },
  gallery: { where: ["uptown"], label: "The Civic Gallery", cost: 30, fun: 15, pic: "uptown",
    text: ["Paintings of Varn from before the flood, when the Sump was a seaside town. There's a picture of a beach where your bunk is."] },
  opera: { where: ["uptown"], label: "A night at the Civic Opera", cost: 140, fun: 28, pic: "uptown", night: true,
    text: ["You don't understand a word. The soprano sings something that sounds like grief, and the whole room stops breathing. So do you."],
    after: s => { rep(s, 1); standing(s, "assembly", 1); return "Half the Assembly is in the boxes. A few of them notice you."; } },
  lounge: { where: ["glassline"], label: "Cocktails at the Sky Lounge", cost: 400, fun: 35, pic: "towers",
    text: ["Ninety-ninth floor. A drink that costs a Sump month, served in a glass shaped like a raindrop. Down there, somewhere, is where you started."],
    after: s => { rep(s, 2); standing(s, "corp", 1); return ""; } },
  spa: { where: ["glassline"], label: "OkLin Wellness Floor", cost: 250, fun: 24, heal: 25, pic: "office",
    text: ["Mud, massage, a tank of salt water in the dark. A woman in white tells you your aura is stressed."] },
};

function unwind(s, id) {
  const L = LEISURE[id];
  s.pic = L.pic; s.cash -= L.cost;
  cheer(s, L.fun);
  if (L.heal) heal(s, L.heal);
  let extra = L.after ? L.after(s) : "";
  say(s, `<p>${pick(L.text)}${extra ? " " + extra : ""}</p><p class="meta">Mood: ${moodLabel(s).toLowerCase()}.${L.heal ? ` +${L.heal} health.` : ""}</p>`);
  spend(s);
}

function lifeLinks(s) {
  const fun = Object.keys(LEISURE).filter(id => LEISURE[id].where.includes(s.loc)).map(id => {
    const L = LEISURE[id];
    const label = `${L.label} <small>(${L.cost ? gbp(Math.round(L.cost)) : "free"})</small>`;
    if (L.night && s.slot !== 2) return dead(L.label, "nights only");
    if (s.cash < L.cost) return dead(L.label, "need " + gbp(L.cost));
    return doIt(label, s => unwind(s, id));
  });
  const tvOn = have(s, "tv") && !s.cutOff;
  if (tvOn) fun.push(doIt("Stay in and watch TV", s => {
    s.pic = s.home === "bunk" ? "sump" : "housing"; cheer(s, 12); heal(s, 4);
    say(s, `<p>${pick(["A cookery show, a quiz show, a police drama where the police are the good guys. You laugh out loud at that.",
      "Three episodes of a soap about a Glassline family whose problems are all very expensive.",
      "The news says OkLin profits are up. Then a cartoon. You prefer the cartoon."])}</p><p class="meta">Mood: ${moodLabel(s).toLowerCase()}.</p>`);
    spend(s);
  }));
  const bills = s.arrears > 0
    ? (s.cash >= s.arrears ? link(`Pay your overdue bills <small>(${gbp(s.arrears)}, power and water back on)</small>`, "Street", s => { s.cash -= s.arrears; s.arrears = 0; s.cutOff = false; }, { cls: "gold" })
                           : dead("Pay your overdue bills", "need " + gbp(s.arrears)))
    : null;
  return `<h3>Unwind</h3>${choices(fun.length ? fun : [dead("Nothing to do round here", "try another district")])}${bills ? choices([bills]) : ""}`;
}

for (const k in REGIONS) REGIONS[k].places.unshift("Shop");
PLACE_LINK.Shop = "The corner shop (food, drink, home)";

/* ============================================================
 * Reading, and the hunger death
 * ============================================================ */
DEATHS.water = ["Bad Water", "sump", "It was the water. Everyone in the Sump knows not to drink it, and everyone in the Sump does, when there's nothing else. OkLin's quarterly report lists the water as compliant."];
DEATHS.hunger = ["Empty", "sump", "They find you in your room with an empty cupboard. In a city that sells everything, you never got round to buying dinner."];
