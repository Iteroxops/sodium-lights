/* Sodium Lights: home, the people in it, and getting better at things.
 * Loaded after people.js. A home you can furnish and use, time with
 * your partner, crew and staff that you can actually talk to, friends
 * who teach you, skill books, memberships, and a journal of milestones.
 */
"use strict";

Object.assign(INITIAL, { furn: [], stash: 0, member: {}, miles: {}, visited: { sump: 1 }, readDay: -1, cookDay: -1,
  talkDay: -1, adviceDay: -1, giftDay: -1, married: false, partnerSince: -1, hosted: 0 });

/* ============================================================
 * Getting better: books, memberships, friends who teach
 * ============================================================ */
const MANUAL = { tech: "manual_tech", muscle: "manual_muscle", charm: "manual_charm", cunning: "manual_cunning" };
Object.assign(ITEMS, {
  manual_tech: { name: "Wiring and Code for the Desperate", kind: "use", buy: 60, teach: "tech", desc: "A fat, dog-eared manual. Five chapters, one a day. (+2 toward Tech)" },
  manual_muscle: { name: "The Docker's Body", kind: "use", buy: 60, teach: "muscle", desc: "Exercises, diagrams, a chapter on lifting with your legs. Five chapters, one a day. (+2 toward Muscle)" },
  manual_charm: { name: "How to Talk to Anyone in Varn", kind: "use", buy: 60, teach: "charm", desc: "Written by a con artist, from prison. Five chapters, one a day. (+2 toward Charm)" },
  manual_cunning: { name: "The Tallyman's Ledger", kind: "use", buy: 60, teach: "cunning", desc: "Puzzles, odds, and how to read a room. Five chapters, one a day. (+2 toward Cunning)" },
});

function readManual(id) {
  const s = State.v, I = ITEMS[id];
  let msg;
  if (s.readDay === s.day) msg = "You've already studied today. The words swim. Tomorrow.";
  else {
    s.readDay = s.day;
    s.pages = s.pages || {};
    s.pages[id] = (s.pages[id] || 0) + 1;
    const out = []; const saveOut = s.out; s.out = out;
    train(s, I.teach, 2); s.out = saveOut;
    cheer(s, 2);
    const before = s.skills[I.teach];
    msg = `You read chapter ${s.pages[id]} of ${I.name}.` + (out.length ? ` ${SKILLS[I.teach].name} now ${Math.round(s.skills[I.teach])}/100.` : "");
    if (s.pages[id] >= 5) { take(s, id, 1); s.pages[id] = 0; msg += " That's the last chapter. You pass the book on."; }
  }
  drawSidebar(); Save.auto(); bagDialog();
  document.getElementById("dlg-body").insertAdjacentHTML("afterbegin", `<p class="hand">${msg}</p>`);
}

/* Weekly memberships: a little practice every night, billed with the bills. */
const CLUBS = {
  gym: { name: "Membership at Ma Rossi's boxing gym", skill: "muscle", week: 40, heal: 1, where: "Kettle Row",
    text: "An hour on the bags every evening. Ma Rossi shouts your name when you slack." },
  library: { name: "A card for the drowned library", skill: "tech", week: 20, where: "the Old City",
    text: "The terminals are older than you, but the librarian lets you stay till midnight." },
  chess: { name: "The chess and dominoes club", skill: "cunning", week: 30, where: "the Old City",
    text: "Old men who play for money and never, ever lose to you twice." },
  drama: { name: "Evening drama classes", skill: "charm", week: 35, where: "Lantern Street",
    text: "A failed actor teaches you to project, to listen, and to lie convincingly." },
};

function practice(s, k, n, R) {
  const before = s.skills[k];
  const saveOut = s.out; s.out = [];
  train(s, k, n);
  s.out = saveOut;
  if (Math.round(s.skills[k]) > Math.round(before)) {
    const line = `${SKILLS[k].name} +${Math.round(s.skills[k]) - Math.round(before)} (now ${Math.round(s.skills[k])}/100).`;
    if (R) R.push(["line", line]); else say(s, `<p class="up">${line}</p>`);
  }
}

/* Who teaches what, once you're friends. Partners teach better. */
const TEACH = { tamsin: "charm", lamb: "muscle", hollis: "cunning", niko: "cunning", ines: "tech", rafe: "charm", wren: "tech", celeste: "charm", rook: "muscle" };
const TEACH_TEXT = {
  tamsin: "Tamsin teaches you how to talk a landlord down, using her own landlord as the example. It works so well she phones him afterwards.",
  lamb: "Big Lamb takes you through his training routine. Halfway through you think you're dying. He says that's the warm-up.",
  hollis: "Hollis teaches you to read a bar: who's armed, who's lying, who's about to cry. You get four out of five.",
  niko: "Niko teaches you the city's shortcuts and the tells of a plain-clothes cop. You spot two on the way home.",
  ines: "Ines teaches you first aid, then how the infirmary's ancient machines actually work. You fix one. She kisses the machine.",
  rafe: "Rafe teaches you how to work a room: who to talk to first, when to leave, how to make people think it was their idea.",
  wren: "Wren teaches you to solder. Your first joint is a disaster. Your fifth one is beautiful. She frames it.",
  celeste: "Celeste teaches you how Glassline people talk: the pauses, the jargon, the way they never say no. You practise on a waiter.",
  rook: "Rook teaches you to lift a crate the docker's way. Then six knots. Then how to look like you're not carrying anything.",
};
function learnFrom(s, id) {
  const k = TEACH[id];
  s.pic = FOLKS[id].pic;
  const n = s.partner === id ? 5 : 4;
  warm(s, id, 2); cheer(s, 4);
  say(s, `<p>${TEACH_TEXT[id]}</p><p class="meta">About +${Math.max(1, Math.round(gainFor(s, k, n)))} ${SKILLS[k].name}.</p>`);
  practice(s, k, n);
  spend(s);
}

/* ============================================================
 * Home and furniture
 * ============================================================ */
const SPACE = { rough: 0, bunk: 1, capsule: 2, flat: 4, loft: 7, penthouse: 10 };
const FURN = {
  bed: { name: "A proper mattress", cost: 120, space: 1, desc: "Sleep heals 10 more." },
  kitchen: { name: "A two-ring stove", cost: 180, space: 1, desc: "Cook a proper meal once a day from rice or fresh food: more health and a better mood." },
  desk: { name: "A desk and a lamp", cost: 150, space: 1, desc: "Study at home for Tech or Cunning." },
  bench: { name: "A weight bench", cost: 200, space: 1, desc: "Work out at home for Muscle." },
  mirror: { name: "A long mirror", cost: 60, space: 1, desc: "Practise your patter for Charm." },
  sofa: { name: "A sofa", cost: 250, space: 1, desc: "Somewhere for guests. Lets you host dinners. (+1 mood a night)" },
  safe: { name: "A floor safe", cost: 600, space: 1, desc: "Keep cash at home where police raids and muggers can't get it." },
  plants: { name: "Plants on every surface", cost: 40, space: 0, desc: "Something alive that isn't mould. (+1 mood a night)" },
  art: { name: "A painting from the Old City", cost: 500, space: 0, desc: "The Sump as a seaside town, before the flood. (+1 mood a night, guests notice)" },
};
function furnActive(s) {
  let room = SPACE[s.home] || 1;
  return s.furn.filter(id => { const n = FURN[id].space; if (n > room) return false; room -= n; return true; });
}
const hasF = (s, id) => furnActive(s).includes(id);
function spaceLeft(s) { return (SPACE[s.home] || 1) - furnActive(s).reduce((n, id) => n + FURN[id].space, 0); }

function cookMeal(s) {
  const f = have(s, "fresh") ? "fresh" : "rice";
  take(s, f, 1); s.cookDay = s.day; s.ateDay = s.day;
  const fresh = f === "fresh";
  heal(s, fresh ? 14 : 8); cheer(s, fresh ? 10 : 6);
  if (s.partner) warm(s, s.partner, 2);
}

function homeStudy(s, k, how) {
  s.pic = "housing";
  cheer(s, -1);
  say(s, `<p>${how}</p><p class="meta">About +${Math.max(1, Math.round(gainFor(s, k, 2)))} ${SKILLS[k].name}.</p>`);
  practice(s, k, 2);
  spend(s);
}

/* ============================================================
 * Your partner
 * ============================================================ */
function partnerTalk(s) {
  const id = s.partner, F = FOLKS[id];
  const kind = F.likes === "kind";
  if (s.cut && kind) return `${F.name} asks where the money comes from lately. You change the subject. They let you, this time.`;
  if (s.deaths >= 3 && kind) return `${F.name} reads the night reports in the Courier and doesn't say anything. They hold your hand a little too tight.`;
  if (s.fun <= 25) return `${F.name} can tell you're low. They don't try to fix it. They just sit with you, and it helps more than you'd say.`;
  if (s.work) return `You tell ${F.name} about your shift as a ${workTitle(s).toLowerCase()}. They laugh in all the right places.`;
  if (s.holdings.length) return `${F.name} wants to hear everything about the ${HOLDINGS[s.holdings[0].type].name.toLowerCase()}. They have ideas. Some of them are good.`;
  return pick([`${F.name} tells you about their day. You tell them a version of yours.`,
    `You and ${F.name} talk about nothing for an hour. It's the best hour of the day.`,
    `${F.name} asks what you'd do if you won the lottery. You both agree you'd buy a boat, and argue about the colour.`]);
}

function advice(s) {
  const F = FOLKS[s.partner], g = goals(s);
  const top = FINALE_LINKS.find(f => g[f[0]]);
  if (top) return `"You know you could do it now, don't you? ${top[1]}. I'll be here either way."`;
  if (!larder(s, "food")) return `"There's nothing in the cupboard. Go to the shop before you start fainting on me."`;
  if (s.arrears) return `"They cut the power again. Pay the bills, love. I'm not reading by candle a third night."`;
  if (s.health < 40) return `"You look terrible. Sleep, or go and see Sorrel. Please."`;
  if (s.fun <= 25) return `"You need a night off. Let's go out. Or stay in. Just not work."`;
  if (!s.work && !s.holdings.length) return `"You need something steady. The Labour Exchange is hiring, or buy a cart. Ilse sells them cheap."`;
  if (s.holdings.length && s.holdings.some(h => !manager(s, h))) return `"Your business needs a manager. Hire someone. You can't be everywhere."`;
  const weakest = Object.keys(SKILLS).sort((a, b) => s.skills[a] - s.skills[b])[0];
  const next = Object.keys(HOMES).find(k => HOMES[k].req > repN(s));
  if (next && Math.random() < 0.5) return `"If your street name got to ${HOMES[next].req}, we could get ${HOMES[next].name}. Imagine."`;
  return `"Your ${SKILLS[weakest].name.toLowerCase()} could use work. ${F.name === "Big Lamb" ? "I'll train you." : "Ask a friend to teach you, or try the gym. Or a book."}"`;
}

Story.add("Wedding", {
  img: "walled",
  render: (s) => `<h2>The wedding</h2>
    <p>In the drowned temple, with your feet in an inch of water and candles on every pew. ${FOLKS[s.partner].name} cries first. You cry second.
    ${friends(s).filter(id => id !== s.partner).map(id => FOLKS[id].name).join(", ") || "A few neighbours"} ${friends(s).length > 2 ? "are" : "is"} there.
    ${s.crew.length ? `Your crew stand at the back in borrowed suits and look embarrassed and proud.` : ""}
    Mama Joon makes the food. It rains, of course.</p>
    <p class="meta">You're married. Coming home lifts your mood more than ever, and Varn will remember you as one half of a pair.</p>
    ${choices([link("Back home", "Home", null, { cls: "big" })])}`,
});

/* ============================================================
 * Hosting
 * ============================================================ */
function host(s) {
  const fr = friends(s).filter(id => id !== s.partner);
  const guests = fr.length + s.crew.length + (s.partner ? 1 : 0);
  const cost = 25 * guests;
  s.cash -= cost; s.hosted++;
  s.pic = "food";
  fr.forEach(id => warm(s, id, 5));
  if (s.partner) warm(s, s.partner, 3);
  s.crew.forEach(c => { c.loyalty = clamp(c.loyalty + 8, 0, 100); });
  cheer(s, 15); rep(s, 1 + (hasF(s, "art") ? 1 : 0));
  const names = fr.map(id => FOLKS[id].name).concat(s.crew.slice(0, 3).map(c => c.name));
  say(s, `<p>You cook for ${guests} people in a room built for ${Math.max(2, SPACE[s.home])}. ${names.length ? names.slice(0, 4).join(", ") + (names.length > 4 ? " and the rest" : "") + " come." : ""}
    ${s.crew.length && fr.length ? "Your crew and your friends turn out to have a surprising amount in common, mostly complaints about OkLin." : ""}
    ${hasF(s, "art") ? "Everyone asks about the painting." : ""} Somebody sings. The neighbours bang on the wall, then come round with more chairs.</p>
    <p class="meta">${gbp(cost)} on food and drink. Friends, crew and your street name all up.</p>`);
  spend(s);
}

Story.add("Home", {
  img: s => ["bunk", "rough"].includes(s.home) ? "sump" : "housing",
  render: (s) => {
    const act = furnActive(s);
    const stored = s.furn.filter(id => !act.includes(id));
    const can = !dayOver(s);
    const p = s.partner, F = p && FOLKS[p];
    const cookable = have(s, "rice") || have(s, "fresh");
    const things = [
      doIt(`Sleep <small>(+${HOMES[s.home].rest + (hasF(s, "bed") ? 10 : 0)} health)</small>`, s => { restAct(s); if (hasF(s, "bed")) heal(s, 10); }),
      hasF(s, "kitchen") ? (s.cookDay === s.day ? dead("Cook a proper meal", "already cooked today") : cookable
        ? link(`Cook a proper meal <small>(uses ${have(s, "fresh") ? "fresh food" : "rice and veg"}, counts as today's meal)</small>`, "Home", cookMeal)
        : dead("Cook a proper meal", "buy rice or fresh food")) : null,
      hasF(s, "desk") && can ? doIt("Study at your desk: Tech", s => homeStudy(s, "tech", "You take apart an old handset on the desk and put it back together. It works better than before.")) : null,
      hasF(s, "desk") && can ? doIt("Study at your desk: Cunning", s => homeStudy(s, "cunning", "Newspapers, a city map, a pot of tea. You work out who owns what in your ward. Some of the answers surprise you.")) : null,
      hasF(s, "bench") && can ? doIt("Work out on the bench", s => homeStudy(s, "muscle", "Sets of ten until your arms shake. The neighbours complain about the clanking.")) : null,
      hasF(s, "mirror") && can ? doIt("Practise in the mirror", s => homeStudy(s, "charm", "You practise asking for a raise, a loan and a date, in that order. By the end, the mirror would say yes to all three.")) : null,
      have(s, "tv") && !s.cutOff && can ? doIt("Watch TV", s => { s.pic = "housing"; cheer(s, 12); heal(s, 4); say(s, `<p>${pick(["A quiz show where nobody wins.", "A nature programme about the herons on the pylons.", "An OkLin drama where the police are heroes. You laugh until you cry."])}</p>`); spend(s); }) : null,
      (hasF(s, "sofa") || ["flat", "loft", "penthouse"].includes(s.home)) && (friends(s).length || s.crew.length) && can
        ? (() => { const n = friends(s).filter(id => id !== p).length + s.crew.length + (p ? 1 : 0); return s.cash >= 25 * n ? doIt(`Throw a dinner for your friends and crew <small>(${n} guests, ${gbp(25 * n)})</small>`, host) : dead("Throw a dinner", "need " + gbp(25 * n)); })() : null,
    ];
    const safe = hasF(s, "safe") ? `<h3>The safe</h3><p>${gbp(s.stash)} inside. Raids and muggers only find what's in your pocket.</p>
      ${choices([s.cash > 0 ? link(`Put ${gbp(s.cash)} in the safe`, "Home", s => { s.stash += s.cash; s.cash = 0; }) : null,
        s.stash > 0 ? link(`Take ${gbp(s.stash)} out`, "Home", s => { s.cash += s.stash; s.stash = 0; }) : null])}` : "";
    const partner = p ? `<h3>${F.name}</h3>
      <p>${s.married ? "Your husband, wife, spouse; they say the word changes every time." : "You live together."} ${stage(s, p) === "Partner" ? `(${Math.round(s.rel[p].aff)}/100)` : ""}</p>
      ${choices([
        s.talkDay === s.day ? dead("Talk about your day", "you already have") : link("Talk about your day", "PartnerTalk", s => { s.talkDay = s.day; warm(s, p, 2); cheer(s, 4); s.sel = partnerTalk(s); }),
        s.adviceDay === s.day ? dead("Ask what they think you should do", "once a day") : link("Ask what they think you should do", "PartnerTalk", s => { s.adviceDay = s.day; warm(s, p, 1); s.sel = advice(s); }),
        can ? doIt("Spend the evening together", s => { s.pic = "housing"; warm(s, p, 6); cheer(s, 12); heal(s, 5);
          say(s, `<p>${pick([`You and ${F.name} cook badly, eat well and fall asleep on each other in front of the TV.`,
            `${F.name} teaches you a card game from their childhood. They cheat. You let them.`,
            `You stay in bed until the afternoon with the radio on and the rain coming down.`])}</p>`); spend(s); }) : null,
        can && TEACH[p] ? doIt(`Ask ${F.name} to teach you ${SKILLS[TEACH[p]].name}`, s => learnFrom(s, p)) : null,
        s.giftDay === s.day ? null : s.cash >= 80 ? link(`Bring home a present <small>(${gbp(80)})</small>`, "Home", s => { s.cash -= 80; s.giftDay = s.day; warm(s, p, 5); cheer(s, 2); }) : null,
        !s.married && s.rel[p].aff >= 95 && s.day - s.partnerSince >= 7 ? (s.cash >= 1500 ? link(`Ask ${F.name} to marry you <small>(the ring and the party, ${gbp(1500)})</small>`, "Wedding", s => { s.cash -= 1500; s.married = true; warm(s, p, 5); cheer(s, 30); }, { cls: "gold" }) : dead("Propose", "need " + gbp(1500) + " for a ring and a party")) : null,
      ])}` : "";
    const shop = Object.keys(FURN).filter(id => !s.furn.includes(id)).map(id => {
      const X = FURN[id];
      if (s.cash < X.cost) return dead(`${X.name} (${gbp(X.cost)})`, "need " + gbp(X.cost));
      if (X.space > spaceLeft(s)) return dead(`${X.name} (${gbp(X.cost)})`, "no room in here");
      return link(`${X.name} <small>(${gbp(X.cost)})</small>`, "Home", s => { s.cash -= X.cost; s.furn.push(id); }) + ` <span class="aside">${X.desc}</span>`;
    });
    return `<h2>Home: ${HOMES[s.home].name}</h2>
      <p>${{ rough: "A doorway behind the noodle bar. Cardboard, a blanket that used to be a curtain, and a view of everyone's feet.", bunk: "A shelf in a room of shelves. Your things fit in one bag under the pillow.", capsule: "A plastic pod with a door that locks. You can almost sit up.",
        flat: "One room, a window, a sink. Yours.", loft: "Brick walls, big windows, the smell of the market drifting up.",
        penthouse: "Glass on three sides. Varn spread out below you like something you own. Some of it, you do." }[s.home]}
      ${act.length ? `In here: ${act.map(id => FURN[id].name.toLowerCase()).join(", ")}.` : ""}
      ${stored.length ? `<span class="meta">No room for: ${stored.map(id => FURN[id].name.toLowerCase()).join(", ")}. Move somewhere bigger.</span>` : ""}</p>
      <h3>Do something</h3>${choices(things)}
      ${partner}${safe}
      <h3>Make it nicer</h3><p class="meta">Room for ${spaceLeft(s)} more big thing${spaceLeft(s) === 1 ? "" : "s"} in here.</p>${choices(shop.length ? shop : [dead("Buy furniture", "you have everything")])}
      ${choices([link("Head out", "Street", s => { s.loc = homeRegion(s); })])}`;
  },
});

Story.add("PartnerTalk", {
  img: "housing",
  render: (s) => `<h2>${FOLKS[s.partner].name}</h2><p>${s.sel}</p>${choices([link("Back", "Home")])}`,
});

/* ============================================================
 * Crew and staff: talking, training, bonuses
 * ============================================================ */
const CREW_STORY = [
  c => `${c.name} tells you about growing up on a houseboat that sank. They still can't swim. They still miss it.`,
  c => `You share a bottle with ${c.name} on the roof. They tell you why they ${c.quirk}. You promise not to tell anyone. It's a good reason.`,
  c => `${c.name} shows you a photo of their kid, who lives upriver with their gran. They send money every week. That's what the job is for.`,
  c => `${c.name} asks what you're actually building. You tell them the truth. They nod slowly and say they're in.`,
  c => `${c.name} admits they nearly quit last month. "Then you remembered my birthday," they say. You hadn't, but you let it stand.`,
];

function crewTalk(s, id) {
  const c = s.crew.find(x => x.id === id);
  c.talked = s.day; c.loyalty = clamp(c.loyalty + 6, 0, 100); cheer(s, 2);
  s.sel = pick(CREW_STORY)(c);
}

Story.add("CrewTalk", {
  img: "food",
  render: (s) => `<h2>A word</h2><p>${s.sel}</p><p class="meta">Loyalty up.</p>${choices([link("Back to your crew", "Crew")])}`,
});

function crewExtras(s, c) {
  const trainCost = 60 * c.lvl;
  return [
    c.talked === s.day ? dead("Have a word", "you already did today") : link("Have a word", "CrewTalk", s => crewTalk(s, c.id)),
    c.lvl >= 9 ? null : s.cash >= trainCost ? link(`Pay for training <small>(${gbp(trainCost)}, ${SKILLS[c.skill].name} ${(c.lvl + 1) * 10}, wage rises)</small>`, "Crew", s => {
      const x = s.crew.find(y => y.id === c.id); s.cash -= trainCost; x.lvl++; x.wage = Math.max(x.wage, 12 + x.lvl * x.lvl * 3); x.loyalty = clamp(x.loyalty + 5, 0, 100); }) : dead("Pay for training", "need " + gbp(trainCost)),
    s.cash >= c.wage * 3 ? link(`Give them a bonus <small>(${gbp(c.wage * 3)})</small>`, "Crew", s => { const x = s.crew.find(y => y.id === c.id); s.cash -= c.wage * 3; x.loyalty = clamp(x.loyalty + 15, 0, 100); }) : null,
  ];
}

const morale = x => x.morale === undefined ? 60 : x.morale;
function staffExtras(s, h, x) {
  const course = 80 * x.lvl;
  const upd = fn => s => { const hh = s.holdings.find(y => y.id === h.id); const xx = hh.staff.find(z => z.id === x.id); fn(xx, s); };
  return [
    x.talked === s.day ? null : link("Check in with them", "Hiring", upd((xx, s) => { xx.talked = s.day; xx.morale = clamp(morale(xx) + 6, 0, 100); })),
    link(`Give a raise <small>(+${gbp(Math.ceil(x.wage * 0.15))}/day)</small>`, "Hiring", upd(xx => { xx.wage = Math.ceil(xx.wage * 1.15); xx.morale = clamp(morale(xx) + 20, 0, 100); })),
    x.lvl >= 8 ? null : s.cash >= course ? link(`Send on a course <small>(${gbp(course)}, skill ${(x.lvl + 1) * 10})</small>`, "Hiring", upd((xx, s) => { s.cash -= course; xx.lvl++; xx.wage = Math.ceil(xx.wage * 1.1); xx.morale = clamp(morale(xx) + 5, 0, 100); })) : null,
  ];
}
const moraleWord = m => m >= 80 ? "loves working here" : m >= 50 ? "content" : m >= 25 ? "fed up" : "about to quit";

/* ============================================================
 * Milestones
 * ============================================================ */
const MILES = [
  ["cash100", "First £100 in your pocket", s => s.cash >= 100],
  ["cash1k", "A thousand pounds, all yours", s => s.cash + s.stash >= 1000],
  ["worth10k", "Worth £10,000", s => netWorth(s) >= 10000],
  ["worth100k", "Worth £100,000", s => netWorth(s) >= 100000],
  ["worth1m", "A millionaire, in Varn of all places", s => netWorth(s) >= 1000000],
  ["out", "A door that locks: out of the bunk", s => s.home !== "bunk"],
  ["flat", "A place of your own", s => ["flat", "loft", "penthouse"].includes(s.home)],
  ["loft", "Moved up: a loft above the market", s => ["loft", "penthouse"].includes(s.home)],
  ["pent", "Glassline penthouse", s => s.home === "penthouse"],
  ["furnished", "Made it a home: five pieces of furniture", s => s.furn.length >= 5],
  ["job", "Steady work", s => !!s.work],
  ["promo", "Promoted", s => s.work && s.work.rank >= 1],
  ["biz", "Owner of a business", s => s.holdings.length >= 1],
  ["biz3", "Three businesses", s => s.holdings.length >= 3],
  ["hire", "Hired your first employee", s => s.holdings.some(h => (h.staff || []).length)],
  ["crew3", "A crew of three", s => s.crew.length >= 3],
  ["skill5", "Good at something: a skill at 5", s => Object.values(s.skills).some(v => v >= 5)],
  ["skill8", "Among the best in Varn: a skill at 8", s => Object.values(s.skills).some(v => v >= 8)],
  ["allround", "All-rounder: every skill at 4", s => Object.values(s.skills).every(v => v >= 4)],
  ["friend", "A real friend", s => friends(s).length >= 1],
  ["friends3", "Three real friends", s => friends(s).length >= 3],
  ["love", "Fell for someone", s => Object.keys(s.rel).some(id => s.rel[id].dating)],
  ["movedin", "Two toothbrushes", s => !!s.partner],
  ["married", "Married", s => s.married],
  ["host", "Threw a dinner party", s => s.hosted >= 1],
  ["rep25", "People know your name", s => repN(s) >= 25],
  ["rep60", "Everyone knows your name", s => repN(s) >= 60],
  ["travel", "Seen every district in Varn", s => Object.keys(REGIONS).every(k => s.visited[k])],
  ["faction", "Somebody's trusted lieutenant: rank 3 in any faction", s => Object.values(s.fac).some(f => f.rank >= 3)],
  ["kind", "Known for your kindness", s => s.moral >= 60],
  ["feared", "Feared", s => s.moral <= -60],
  ["debtfree", "Owe the Tallymen nothing", s => s.debt <= 0 && s.day >= 8],
];

function nightlyHome(s, R) {
  // memberships: nightly practice, weekly fee
  for (const k in s.member) {
    if (!s.member[k]) continue;
    const C = CLUBS[k];
    practice(s, C.skill, 1, R);
    if (C.heal) heal(s, C.heal);
    cheer(s, 1);
    if (s.day % 7 === 0) {
      if (s.cash >= C.week) { s.cash -= C.week; R.push(["line", `${C.name}: ${gbp(C.week)} for the week.`]); }
      else { s.member[k] = false; R.push(["bad", `You couldn't pay for your ${C.name.toLowerCase()}. They've cancelled it.`]); }
    }
  }
  // furniture that lifts the mood
  for (const id of furnActive(s)) if (["sofa", "plants", "art"].includes(id)) cheer(s, 1);
  if (s.married) cheer(s, 2);
  // staff morale
  for (const h of s.holdings) {
    for (const x of (h.staff || [])) {
      let m = morale(x);
      m += m > 55 ? -1 : m < 45 ? 1 : 0;
      if (s.cash < 0) m -= 10;
      if (h.mgr === x.id) m += 1;
      x.morale = clamp(m, 0, 100);
    }
    const quit = (h.staff || []).filter(x => x.morale < 20);
    for (const x of quit) R.push(["bad", `${x.name} quits the ${HOLDINGS[h.type].name.toLowerCase()}. "Nobody here even knows my name," they say, which isn't quite true.`]);
    if (quit.length) { h.staff = h.staff.filter(x => x.morale >= 20); if (quit.some(x => x.id === h.mgr)) h.mgr = null; }
  }
  // milestones
  for (const [id, text, test] of MILES) {
    if (s.miles[id]) continue;
    let ok = false;
    try { ok = test(s); } catch (e) { ok = false; }
    if (ok) { s.miles[id] = s.day; cheer(s, 4); R.push(["line", `<b class="mile">Milestone:</b> ${text}.`]); }
  }
}

function journalHTML(s) {
  const got = MILES.filter(m => s.miles[m[0]]).sort((a, b) => s.miles[a[0]] - s.miles[b[0]]);
  return `<h4>Your story so far (${got.length} of ${MILES.length})</h4>
    ${got.length ? `<ul class="journal">${got.map(m => `<li><small>Day ${s.miles[m[0]]}</small> ${m[1]}</li>`).join("")}</ul>` : "<p>Nothing yet. Everyone starts somewhere.</p>"}
    ${got.length < MILES.length ? `<p class="meta">Still ahead: ${MILES.filter(m => !s.miles[m[0]]).slice(0, 4).map(m => m[1].toLowerCase()).join("; ")}, and more.</p>` : ""}`;
}

/* ============================================================
 * Partner events
 * ============================================================ */
Story.add("Ev_partnerAsk", {
  img: "housing",
  render: (s) => {
    const F = FOLKS[s.partner];
    return evPage("A conversation", `<p>${F.name} is waiting up when you get home, with two cups of tea gone cold. "I know what you sell," they say.
      "I know what's in it. I read the names in the Courier. I need you to stop. Or at least stop cutting it."</p>`, [
      evDo("Sell it clean from now on", s => { s.flags.partnerAsked = true; s.cut = 0; warm(s, s.partner, 10); conscience(s, 3); say(s, `<p>${F.name} holds you for a long time. Your product is clean from now on.</p>`); }),
      evDo("Get out of drugs altogether", s => { s.flags.partnerAsked = true; for (const d of DRUGS) take(s, d, have(s, d)); s.holdings.forEach(h => h.front = false); s.cut = 0; warm(s, s.partner, 18); conscience(s, 5); cheer(s, 5); say(s, `<p>You flush the stock together, laughing like idiots. Your fronts go back to being businesses. ${F.name} sleeps properly for the first time in weeks.</p>`); }),
      evDo("Tell them it's not their business", s => { s.flags.partnerAsked = true; warm(s, s.partner, -20); conscience(s, -2); say(s, `<p>${F.name} doesn't argue. That's how you know it's bad.</p>`); }),
    ]);
  },
});
Story.add("Ev_partnerSurprise", {
  img: "food",
  render: (s) => evPage("Surprise", `<p>You get home to find ${FOLKS[s.partner].name} has cooked, badly, and invited ${friends(s).length > 1 ? "your friends" : "the neighbours"}.
    There's a cake with your name spelled wrong. "It's been a year," they say. "Of something. I lost count. I just wanted to."</p>`, [
    evDo("Enjoy it", s => { cheer(s, 20); heal(s, 10); warm(s, s.partner, 3); say(s, `<p>The best night you've had in Varn.</p>`); }),
  ]),
});
Story.add("Ev_crewAsk", {
  img: "gate",
  render: (s) => {
    const c = s.crew.reduce((a, b) => (a.loyalty < b.loyalty ? a : b));
    return evPage("A favour", `<p>${esc(c.name)} catches you at the door. Their sister's getting married upriver. They need three days off, and ${gbp(c.wage * 5)} for the train and a present.</p>`, [
      s.cash >= c.wage * 5 ? evDo(`Give them the time and the money (${gbp(c.wage * 5)})`, s => { const x = s.crew.find(y => y.id === c.id); s.cash -= c.wage * 5; x.loyalty = clamp(x.loyalty + 30, 0, 100); say(s, `<p>${esc(c.name)} sends you a photo from the wedding. You're in it, sort of: they've stuck your face on a groomsman.</p>`); }) : null,
      evDo("Give them the time, not the money", s => { const x = s.crew.find(y => y.id === c.id); x.loyalty = clamp(x.loyalty + 8, 0, 100); say(s, `<p>They go. They borrow the money from someone else.</p>`); }),
      evDo("Say no", s => { const x = s.crew.find(y => y.id === c.id); x.loyalty = clamp(x.loyalty - 20, 0, 100); say(s, `<p>${esc(c.name)} says "fine" in the voice people use when it isn't.</p>`); }),
    ]);
  },
});
EVENTS.push(
  { p: "Ev_partnerAsk", cond: s => s.partner && FOLKS[s.partner].likes === "kind" && (s.cut > 0 || s.deaths > 0) && !s.flags.partnerAsked },
  { p: "Ev_partnerSurprise", cond: s => s.partner && s.rel[s.partner].aff >= 85 },
  { p: "Ev_crewAsk", cond: s => s.crew.length > 0 },
);

/* ============================================================
 * Hooks into existing screens
 * ============================================================ */
PLACE_LINK.Home = "Go home";
