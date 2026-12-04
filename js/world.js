/* Sodium Lights: the wider world.
 * Perks at skill 5 and 10, a phone, standing in each district, seasons and
 * weather, the weekly Courier, an old friend who rises with you, and charts
 * of your life in the Ledger.
 * Loaded after home.js. It wraps a few older functions instead of editing them.
 */
"use strict";

Object.assign(INITIAL, {
  perks: {}, phone: [], offers: [], drep: {}, weather: "clear",
  newsSnap: null, news: null, newsRead: 0, issue: 0, paper: false,
  rival: null, hist: [],
});

/* Lists other files can add to. */
const STOP_MODS = [];   // (s) => multiplier on the chance of a police stop
const TAKE_MODS = [];   // (s, h) => multiplier on a business's daily take
const NIGHT_EVENTS = []; // (s) => passage name or null, checked before random events

/* ============ perks ============ */
const PERKS = {
  muscle: ["Thick skin: you take 20% less damage.", "Iron: you take 40% less damage."],
  cunning: ["Grey face: the police stop you 30% less often.", "Paper trail: your police file grows half as fast."],
  charm: ["Easy company: people warm to you 30% faster.", "Silver tongue: you can always talk your way out of a stop."],
  tech: ["Clean cook: drug cooks make 50% more.", "Ghost: your heat cools 3 faster every night."],
};
const perk = (s, k, lvl) => (s.skills[k] || 0) >= lvl * 10;   // lvl 5 and 10 = 50 and 100 points
function perkLevel(s, k) { return perk(s, k, 10) ? 2 : perk(s, k, 5) ? 1 : 0; }
function perkCheck(s) {
  const got = [];
  for (const k in PERKS) {
    const L = perkLevel(s, k);
    if (L > (s.perks[k] || 0)) {
      for (let i = (s.perks[k] || 0); i < L; i++) got.push(PERKS[k][i]);
      s.perks[k] = L;
    }
  }
  return got;
}

const _train = train;
train = function (s, k, n) {
  _train(s, k, n);
  for (const p of perkCheck(s)) say(s, `<p class="up">New perk. ${p}</p>`);
};

const _hurt = hurt;
hurt = function (s, n, by) {
  const f = perk(s, "muscle", 10) ? 0.6 : perk(s, "muscle", 5) ? 0.8 : 1;
  return _hurt(s, Math.round(n * f), by);
};

const _addCase = addCase;
addCase = function (s, n) {
  if (n > 0 && perk(s, "cunning", 10)) n *= 0.5;
  _addCase(s, n);
};

const _warm = warm;
warm = function (s, id, n) {
  if (n > 0 && perk(s, "charm", 5)) n *= 1.3;
  _warm(s, id, n);
};

const _cook = cook;
cook = function (s, R) {
  const before = have(s, R.out);
  _cook(s, R);
  const got = have(s, R.out) - before;
  if (got > 0 && perk(s, "tech", 5)) {
    const x = Math.round(got * 0.5);
    give(s, R.out, x);
    say(s, `<p class="meta">Clean cook: you get ${x} more out of the same drum.</p>`);
  }
};

/* The police roll, now with modifiers from perks, districts and weather. */
maybeStop = function (s, extra) {
  if (s.career === "police") return;
  let ch = protectedBy(s) ? 0.03 : 0.15 + s.heat / 400 + s.case / 500 + (extra || 0);
  ch *= REGIONS[s.loc] ? REGIONS[s.loc].police : 1;
  if (s.moral <= -60 && repN(s) >= 30) ch *= 0.6;
  for (const f of STOP_MODS) ch *= f(s);
  if (Math.random() < ch) s.stop = true;
};
STOP_MODS.push(s => perk(s, "cunning", 5) ? 0.7 : 1);
STOP_MODS.push(s => drep(s) >= 40 ? 0.5 : 1);
STOP_MODS.push(s => s.weather === "heat" ? 1.3 : s.weather === "fog" ? 0.8 : s.weather === "festival" ? 1.15 : 1);

const _stopScene = stopScene;
stopScene = function (s) {
  const html = _stopScene(s);
  if (!perk(s, "charm", 10)) return html;
  const extra = choices([link("Talk your way out, the way only you can <small>(Silver tongue)</small>", "StopResult", s => {
    s.out = [];
    say(s, `<p>${pick([
      "You remember Kipp's daughter's name, and the name of her school, and that she won a prize last spring. By the end he's showing you photos.",
      "You agree with everything Kipp says before he says it. He walks away feeling like the cleverest man in Varn, and you walk away.",
      "You tell Kipp a joke about his sergeant. He laughs so hard his partner has to hold him up. Nobody searches anybody.",
    ])}</p>`);
  }, { cls: "gold" })]);
  return html.replace(/<\/div>\s*$/, extra + "</div>");
};

/* ============ standing in each district ============ */
const DREP_AT = [
  [80, "the one they ask for"], [60, "a name"], [40, "one of ours"], [20, "a regular"], [8, "a face"], [0, "a stranger"],
];
function drep(s, k) { return Math.floor((s.drep || {})[k || s.loc] || 0); }
function drepLabel(s, k) { const v = drep(s, k); return DREP_AT.find(x => v >= x[0])[1]; }
function drepPerks(v) {
  return [v >= 20 && "shops 10% cheaper", v >= 40 && "half the police stops", v >= 60 && "street work pays 15% more"].filter(Boolean);
}

const _spend = spend;
spend = function (s) {
  if (s.drep && s.loc) s.drep[s.loc] = Math.min(100, (s.drep[s.loc] || 0) + 0.6);
  _spend(s);
};
const _shopMult = shopMult;
shopMult = function (s) { return _shopMult(s) * (drep(s) >= 20 ? 0.9 : 1); };
const _regionPay = regionPay;
regionPay = function (s) { return _regionPay(s) * (drep(s) >= 60 ? 1.15 : 1); };

/* ============ seasons and weather ============ */
const SEASONS = [
  { name: "Dry season", pool: ["clear", "clear", "clear", "rain", "heat"] },
  { name: "Monsoon", pool: ["rain", "rain", "storm", "storm", "clear"] },
  { name: "Heat season", pool: ["heat", "heat", "heat", "clear", "storm"] },
  { name: "Fog season", pool: ["fog", "fog", "fog", "rain", "clear"] },
];
const WEATHER = {
  clear: { name: "Clear", mood: 0, line: "Clear skies. The smog is almost blue." },
  rain: { name: "Rain", mood: -1, line: "Rain. It's always raining somewhere in Varn, and today it's here." },
  storm: { name: "Monsoon storm", mood: -2, line: "A monsoon storm. The gutters run like rivers and the lower Sump watches the waterline." },
  heat: { name: "Heatwave", mood: -3, line: "A heatwave. Tempers short, police shorter. Stops are more likely today." },
  fog: { name: "Fog", mood: -1, line: "Thick fog off the river. Cameras can't see much and neither can the police." },
  festival: { name: "Lantern Night", mood: 6, line: "Lantern Night. Paper lanterns on every wire. Fun costs the same and goes twice as far, and businesses take half as much again." },
};
const seasonOf = day => SEASONS[Math.floor((day - 1) / 28) % 4];
const seasonDay = day => ((day - 1) % 28) + 1;
function rollWeather(day) {
  if (day % 14 === 0) return "festival";
  return pick(seasonOf(day).pool);
}
const wxName = s => (WEATHER[s.weather] || WEATHER.clear).name;

TAKE_MODS.push(s => s.weather === "festival" ? 1.5 : 1);

const _holdingTake = holdingTake;
holdingTake = function (s, h) {
  let t = _holdingTake(s, h);
  if (!t) return 0;
  for (const f of TAKE_MODS) t *= f(s, h);
  return t;
};

const _unwind = unwind;
unwind = function (s, id) {
  _unwind(s, id);
  if (s.weather === "festival") { cheer(s, LEISURE[id].fun); say(s, `<p class="meta">It's Lantern Night: twice the fun.</p>`); }
};

/* ============ the phone ============ */
function phoneMsg(s, from, msg) {
  s.phone.unshift({ d: s.day, from, msg, read: false });
  s.phone = s.phone.slice(0, 30);
}
function offer(s, kind, id, label) {
  s.offers = (s.offers || []).filter(o => !(o.kind === kind && o.id === id));
  s.offers.push({ kind, id, label, until: s.day + 1, key: kind + ":" + id + ":" + s.day });
}
const liveOffers = s => (s.offers || []).filter(o => o.until >= s.day);
const dropOffer = (s, key) => { s.offers = (s.offers || []).filter(o => o.key !== key); };

const INVITES = {
  tamsin: "There's a thing at the soup kitchen tomorrow. Come and pretend to like the soup.",
  lamb: "Training tomorrow. Come and hold the pads. Bring snacks.",
  hollis: "Quiet night at the Lamp tomorrow. Your stool's free.",
  niko: "Ride the 9 with me tomorrow. Last loop. Best view in Varn.",
  ines: "Off shift tomorrow afternoon. Kettle Row, the noodle place. Don't be late, I'll eat yours.",
  rafe: "Tomorrow night. Paper Moon. I'm playing the good records.",
  wren: "Got the new aerial up. Come and see it tomorrow, Old City roof.",
  celeste: "I need to talk to someone who isn't OkLin. Tomorrow, Glassline, the bench by the fountain.",
  rook: "Tide's out tomorrow. Come down to the harbour office and I'll put the kettle on.",
};
const PARTNER_TEXTS = [
  "Thinking about you. Don't get shot.", "We're out of milk. Also I love you. Mostly the milk.",
  "Saw a dog that looked exactly like you. Very handsome dog.", "Come home safe.",
  "The neighbour's playing that song again. You'd hate it. Hurry back.",
];

function phonePhase(s, R) {
  // friends invite you
  for (const id of friends(s)) {
    if (id === s.partner || !INVITES[id] || Math.random() > 0.15) continue;
    phoneMsg(s, FOLKS[id].name, INVITES[id]);
    offer(s, "invite", id, `Meet ${FOLKS[id].name} like they asked`);
  }
  // the partner
  if (s.partner && FOLKS[s.partner]) {
    const P = FOLKS[s.partner].name;
    if (s.fun <= 30 && Math.random() < 0.6) {
      phoneMsg(s, P, "You've seemed down. Come home early tomorrow? I'll cook. Badly.");
      offer(s, "home", s.partner, `Go home early, like ${P} asked`);
    } else if (Math.random() < 0.35) phoneMsg(s, P, pick(PARTNER_TEXTS));
  }
  // the crew
  for (const c of s.crew) if (c.loyalty < 35 && Math.random() < 0.5) phoneMsg(s, c.name, pick([
    "We need to talk about money. Soon.", "People are asking if you're good for it. I'm asking too.",
    "Someone offered me a job. I said no. This time.",
  ]));
  // staff
  for (const h of s.holdings) for (const x of (h.staff || [])) if ((x.morale || 60) < 30 && Math.random() < 0.3)
    phoneMsg(s, x.name, `Things aren't great at ${bizName(h)}. Just so you know.`);
  // bills
  if (BILLS[s.home] && billDue(s) === 1) phoneMsg(s, "OkLin Utilities", `Your bill of ${gbp(BILLS[s.home])} is due tomorrow. Thank you for choosing OkLin.`);
  // Kipp, if you've paid him enough
  const tipDay = s.flags.kippTip || -99;
  if ((s.heat >= 45 || s.case >= 60) && (s.fac.police.st >= 10 || s.fac.police.rank >= 1) && s.day - tipDay >= 7 && Math.random() < 0.5) {
    s.flags.kippTip = s.day;
    heat(s, -15); addCase(s, -5);
    phoneMsg(s, "Unknown number", "They're coming for your place Thursday. Move what you need to move. K.");
    R.push(["line", `A text from Kipp warns you about a raid. You move things around in the night. Heat -15, file -5.`]);
  }
}

function phoneDialog() {
  const s = State.v;
  const rows = s.phone.length ? s.phone.map(m => `<li class="${m.read ? "" : "new"}"><small>Day ${m.d}</small> <b>${esc(m.from)}</b>: ${m.msg}</li>`).join("") : "<li>No messages.</li>";
  s.phone.forEach(m => { m.read = true; });
  Dialog.open("Phone", `<ul class="journal phone">${rows}</ul>
    <p class="meta">When someone asks you to meet them, it shows up on the street the next day under <b>Your phone</b>.</p>`);
  drawPhone();
}
function drawPhone() {
  const s = State.v, b = document.getElementById("nav-phone");
  if (!b) return;
  b.hidden = !s.origin || !s.phone || !s.phone.length;
  const n = (s.phone || []).filter(m => !m.read).length;
  b.textContent = "Phone" + (n ? ` (${n})` : "");
}
document.addEventListener("click", e => { if (e.target.id === "nav-phone") phoneDialog(); });

function offerLinks(s) {
  const out = [];
  for (const o of liveOffers(s)) {
    if (o.kind === "invite") {
      const F = FOLKS[o.id];
      if (s.loc !== F.where) out.push(dead(o.label, `they're in ${REGIONS[F.where].name}`));
      else if (dayOver(s)) out.push(dead(o.label, "too late now"));
      else out.push(doIt(o.label, s => { dropOffer(s, o.key); hangOut(s, o.id); warm(s, o.id, 4); cheer(s, 4); say(s, `<p class="meta">${F.name} is glad you came. It matters that you said yes.</p>`); }, { cls: "gold" }));
    } else if (o.kind === "home" && s.partner === o.id) {
      out.push(dayOver(s) ? dead(o.label, "too late now") : doIt(o.label, s => {
        dropOffer(s, o.key); s.loc = homeRegion(s); s.pic = "housing";
        warm(s, o.id, 6); cheer(s, 14); heal(s, 6);
        say(s, `<p>${FOLKS[o.id].name} has made something that is technically soup. You eat two bowls. The day gets smaller and quieter, and better.</p>`);
        spend(s);
      }, { cls: "gold" }));
    }
  }
  return out.length ? `<div class="finale"><h3>Your phone</h3>${choices(out)}</div>` : "";
}

/* ============ the Courier ============ */
const COURIER_OWNER = "Augustin Pell";
function snapOf(s) {
  return { worth: Math.round(netWorth(s)), rep: repN(s), moral: Math.round(s.moral), deaths: s.deaths, given: s.given, busts: s.busts,
    holdings: s.holdings.length, married: !!s.married, crew: s.crew.length, corp: s.fac.corp.rank, choir: s.fac.choir.rank,
    tally: s.fac.tally.rank, kids: (s.kids || []).length };
}
/* How the paper leans towards you: 2 you own it, 1 friendly, 0 neutral, -1 hostile. */
function slant(s) {
  if (s.paper) return 2;
  if (s.fac.corp.rank >= 2 || s.fac.police.rank >= 2) return 1;
  if (s.fac.choir.rank >= 2) return -1;
  return 0;
}
const FILLER = [
  ["OKLIN PROFITS UP AGAIN", "Shareholders thank the people of Varn for their continued patience with the water rationing."],
  ["NEW STREETLAMPS NEXT YEAR, PROMISES OKLIN", "The sodium lamps will be replaced with clean white light \"very soon\", a spokesperson said, for the twentieth year running."],
  ["HERONS RETURN TO THE PYLONS", "Experts say the birds are attracted by the warmth of the cables. Experts advise not eating the herons."],
  ["TRAM 9 ON TIME FOR 400TH DAY", "Driver credits a lucky coat and a total disregard for the speed limit."],
  ["CHOIR RADIO 'A MENACE', SAYS ASSEMBLY", "The pirate broadcasts are illegal, harmful and, according to our survey, the most popular station in the Sump."],
  ["SUMP LUNG CASES UP 12%", "OkLin's health board says the rise is due to better counting."],
  ["GLASSLINE GARDEN WINS PRIZE", "The garden is on the 80th floor and contains the city's last oak tree, which has its own security guard."],
  ["POLICE FOUND HONEST", "An internal inquiry into the Civic Police, run by the Civic Police, has found no problems with the Civic Police."],
];
function courierIssue(s) {
  const a = s.newsSnap || { worth: 0, rep: 0, moral: 0, deaths: 0, given: 0, busts: 0, holdings: 0, married: false, crew: 0, corp: 0, choir: 0, tally: 0, kids: 0 };
  const b = snapOf(s), sl = slant(s), N = esc(s.name).toUpperCase(), where = (REGIONS[homeRegion(s)] || REGIONS.sump).name;
  const items = [];
  if (b.worth - a.worth >= Math.max(1500, a.worth * 0.3)) items.push(sl >= 1
    ? [`${N}: VARN'S SUCCESS STORY`, `From the gutter to ${gbp(b.worth)}. "Hard work," says ${esc(s.name)}, "and a city that rewards it." The Courier agrees.`]
    : sl < 0 ? [`WHERE IS ${N}'S MONEY COMING FROM?`, `Sources in ${where} ask how a nobody is suddenly worth ${gbp(b.worth)}. So does the Courier.`]
    : [`WHO IS ${N}?`, `A new name in ${where}, worth around ${gbp(b.worth)} by our sums. Nobody we asked would say much, which says a lot.`]);
  if (b.deaths > a.deaths) items.push(s.paper
    ? ["PIGEONS: FRIEND OR FOE?", `A long piece about pigeons runs where the drug deaths story should have gone. You told the editor to bury it. ${b.deaths - a.deaths} families notice the silence.`]
    : [`${b.deaths - a.deaths} DEAD FROM BAD DRUGS`, `Police say they are "following leads". ${s.flags.cooked ? "Witnesses mention bags marked with a little sun with teeth." : "The batch was cut with something cheap."}`]);
  if (b.given - a.given >= 100) items.push(sl < 0
    ? ["CHOIR AGITATOR BUYS FRIENDS WITH SOUP", `${esc(s.name)} gave ${gbp(b.given - a.given)} to the Sump this week. The Courier wonders what they want in return.`]
    : ["MYSTERY DONOR KEEPS THE SOUP KITCHEN OPEN", `${gbp(b.given - a.given)} in a week. Joon at the kitchen says only, "They know who they are."`]);
  if (b.busts > a.busts) items.push([`ARREST IN ${where.toUpperCase()}`, sl >= 1 ? "A misunderstanding, according to friends. Charges are expected to be dropped." : `The Civic Police have detained ${esc(s.name)}. Sergeant Kipp described the arrest as "a team effort".`]);
  if (a.moral - b.moral >= 15 && b.rep >= 20) items.push(["VIOLENCE ON THE RISE, SAYS POLICE CHIEF", `Commissioner Harrow names ${esc(s.name)} as "a person of interest". Locals are less polite.`]);
  if (b.moral - a.moral >= 15) items.push(["A GOOD WEEK IN THE SUMP", `Neighbours credit ${esc(s.name)}. "They didn't have to," says one. "Nobody ever has to."`]);
  if (b.holdings > a.holdings) items.push(["NEW BUSINESS IN TOWN", `${esc(s.name)} has bought another business. ${sl >= 1 ? "Jobs for the ward!" : "The neighbours are watching what goes in and out."}`]);
  if (b.married && !a.married && s.partner) items.push(["WEDDING BELLS", `${esc(s.name)} and ${FOLKS[s.partner].name} married this week. The party went on until the police came, and then the police joined in.`]);
  if (b.kids > a.kids) items.push(["A NEW ARRIVAL", `A baby for ${esc(s.name)}. The Courier sends its congratulations and, separately, a bill for the announcement.`]);
  if (b.corp > a.corp) items.push(["OKLIN WELCOMES NEW TALENT", `${esc(s.name)} rises at OkLin. "One of us," says a spokesperson, meaning it as a compliment.`]);
  if (b.choir > a.choir) items.push([sl === 1 ? "CHOIR RECRUITING IN THE SUMP, WARN POLICE" : "THE CHOIR GROWS", `${esc(s.name)} is said to be close to the Choir's leadership.`]);
  const rv = rivalNews(s); if (rv) items.push(rv);
  if (typeof bizReview === "function") { const r = bizReview(s); if (r) items.push(r); }
  const nd = s.day + 1, ns = seasonOf(nd);
  if (seasonDay(nd) <= 7) items.push([`${ns.name.toUpperCase()} IS HERE`, { "Dry season": "Clear skies and dust. The best weeks of the year for business.", Monsoon: "OkLin reminds residents of the lower Sump that the pumps run on a night schedule.", "Heat season": "Stay hydrated. Water rationing continues.", "Fog season": "Cameras blind, police nervous, sales of dark coats up." }[ns.name]]);
  const fill = FILLER.slice().sort(() => Math.random() - 0.5);
  while (items.length < 3) items.push(fill.pop());
  return { day: nd, n: ++s.issue, items: items.slice(0, 6) };
}
function courierPhase(s, R) {
  if (s.paper) {
    rep(s, 2); heat(s, -5); money(s, 250);
    R.push(["line", "Your newspaper: sales cover the presses, with £250 over. This week's front page is kind to you. Street name +2, heat -5."]);
  }
  s.news = courierIssue(s);
  s.newsSnap = snapOf(s);
  R.push(["line", `The Courier comes out in the morning: issue ${s.news.n}.`]);
}
function courierHTML(s) {
  if (!s.news) return `<p>Nothing printed yet. The Courier comes out once a week.</p>`;
  const owner = s.paper ? "you" : COURIER_OWNER;
  return `<div class="courier"><p class="masthead">THE VARN COURIER</p>
    <p class="meta">Issue ${s.news.n} · Day ${s.news.day} · owned by ${owner}</p>
    ${s.news.items.map(([h, b]) => `<h4>${h}</h4><p>${b}</p>`).join("")}</div>`;
}
const canBuyPaper = s => !s.paper && repN(s) >= 30;
const PAPER_COST = 40000;
function paperLinks(s) {
  if (s.paper) return [dead("Buy the Courier", "it's yours")];
  if (repN(s) < 30) return [dead(`Buy the Courier from ${COURIER_OWNER}`, "he won't sell to a nobody (street name 30)")];
  if (s.cash < PAPER_COST) return [dead(`Buy the Courier from ${COURIER_OWNER}`, "need " + gbp(PAPER_COST))];
  return [link(`Buy the Courier from ${COURIER_OWNER} <small>(${gbp(PAPER_COST)})</small>`, "CourierOffice", s => { s.cash -= PAPER_COST; s.paper = true; rep(s, 3); }, { cls: "gold" })];
}

Story.add("Courier", {
  img: "street",
  render: (s) => `${courierHTML(s)}${choices([link("Put it down", "Morning", null, { cls: "big" })])}`,
});
Story.add("CourierOffice", {
  img: "street",
  render: (s) => `<h2>The Courier building</h2>
    <p>Six floors of presses and cigarette smoke on Kettle Row. ${s.paper ? "Your name is on the door now. The editor calls you \"the boss\" and means \"the problem\"." : `${COURIER_OWNER} owns it, and a good piece of OkLin with it. The paper says what he wants it to, and he wants what OkLin wants.`}</p>
    ${courierHTML(s)}
    <p class="meta">Owning the paper means a kind front page every week: street name up, heat down, and bad news about you buried.</p>
    ${choices([...paperLinks(s), link("Back to the street", "Street")])}`,
});
REGIONS.kettle.places.push("CourierOffice");
PLACE_LINK.CourierOffice = "The Courier building (the newspaper)";

/* ============ the rival: someone from before ============ */
const RIVAL_NAMES = ["Dez Okafor", "Mags Trent", "Sully Vance", "Kit Marrow", "Jojo Abel", "Priya Lusk", "Benny Szabo", "Ash Kerrigan"];
const RIVAL_PAST = {
  sump: "ran the rat runs with you when you were both nine",
  oklin: "started at OkLin the same week you did, and stayed when you didn't",
  tally: "worked the same Tallymen debt book as you, and kept better count",
  idol: "sang backing vocals on your one hit and never got paid either",
  choir: "sat next to you in the Choir's schoolroom and copied your sums",
  heir: "is the child of your parent's oldest rival",
  amnesiac: "says they knew you before, and won't tell you how. You don't remember them. They seem to enjoy that",
};
const rivalPast = s => RIVAL_PAST[s.origin === "amnesiac" && s.pastKnown ? s.past : s.origin] || RIVAL_PAST.sump;
function makeRival(s) {
  s.rival = { name: pick(RIVAL_NAMES), worth: 100, stage: 0, next: 4, warm: false, undercut: false, war: 0, done: null };
}
const rivalLive = s => s.rival && !s.rival.done;
function rivalPhase(s, R) {
  if (!s.rival && s.day >= 2) makeRival(s);
  const r = s.rival;
  if (!r || r.done === "gone" || r.done === "ruined") return;
  r.worth = Math.round(Math.max(r.worth * 1.03 + 20, netWorth(s) * (0.75 + Math.random() * 0.45)));
  if (r.war > 0) { r.war--; if (!r.war) { r.undercut = false; rep(s, 3); R.push(["line", `The price war with ${r.name} is over. You held out longer. Street name +3.`]); } }
}
NIGHT_EVENTS.push(s => {
  const r = s.rival;
  if (!rivalLive(s) || s.day < r.next || Math.random() > 0.6) return null;
  const w = netWorth(s);
  if (r.stage === 0) return "Ev_nemesis1";
  if (r.stage === 1 && w >= 2000) return "Ev_nemesis2";
  if (r.stage === 2 && w >= 20000) return "Ev_nemesis3";
  if (r.stage === 3 && w >= 100000) return "Ev_nemesis4";
  return null;
});
TAKE_MODS.push(s => !rivalLive(s) ? (s.rival && s.rival.done === "friends" ? 1.1 : 1) : s.rival.war > 0 ? 0.8 : s.rival.undercut ? 0.9 : 1);
function rivalStep(s) { s.rival.stage++; s.rival.next = s.day + 6; }
function rivalNews(s) {
  const r = s.rival;
  if (!r || !r.stage) return null;
  const n = esc(r.name).toUpperCase();
  if (r.done === "gone") return null;
  if (r.done === "ruined") return [`${n} DECLARED BANKRUPT`, `Creditors queue round the block. ${esc(r.name)} could not be reached for comment.`];
  if (r.done === "friends") return [`${n} AND ${esc(s.name).toUpperCase()} IN BUSINESS TOGETHER`, "Old friends, new money. The Courier wishes them well and is watching closely."];
  return [`${n} ON THE RISE`, `${esc(r.name)} is worth about ${gbp(r.worth)} by our sums. ${r.worth > netWorth(s) ? "More than some rivals we could mention." : "Not quite as much as some rivals we could mention."}`];
}

Story.add("Ev_nemesis1", {
  img: "street",
  render: (s) => { const r = s.rival; return evPage("An old face", `<p>Somebody calls your name across the street, your old name, the one from before. It's ${esc(r.name)}, who ${rivalPast(s)}.
    They look well. Better than well. They're working the same streets as you, it turns out, and doing all right.</p>
    <p>"Funny," says ${esc(r.name)}. "We always said one of us would make it. I didn't think we'd both try at once."</p>`, [
    evDo(`Buy ${esc(r.name)} a drink for old times' sake <small>(${gbp(10)})</small>`, s => { s.cash -= 10; s.rival.warm = true; cheer(s, 6); rivalStep(s); meet(s, "rival");
      say(s, `<p>Two drinks, then four. You laugh about the old days until the bar shuts. You part as friends. You both know that won't last.</p>`); }),
    evDo("Tell them to stay off your corner", s => { rep(s, 1); rivalStep(s); meet(s, "rival");
      say(s, `<p>${esc(s.rival.name)} smiles like you've told a joke. "Your corner," they say. "Sure." They walk off whistling.</p>`); }),
  ]); },
});

Story.add("Ev_nemesis2", {
  img: "market",
  render: (s) => {
    const r = s.rival, nm = esc(r.name);
    const pay = Math.min(3000, 300 + Math.round(netWorth(s) * 0.1));
    if (s.holdings.length) return evPage("Next door", `<p>${nm} has opened up right across from your ${bizName(s.holdings[0]).toLowerCase()}. Same trade, lower prices, a sign twice the size of yours.
      Your regulars are walking past your door to get to theirs.</p>`, [
      evDo("Start a price war <small>(a week of thin takings, then they fold)</small>", s => { s.rival.war = 7; s.rival.undercut = false; rep(s, 2); rivalStep(s);
        say(s, `<p>You cut your prices to the bone. So do they. It's going to be a long week.</p>`); }),
      s.cash >= pay ? evDo(`Pay them to move on <small>(${gbp(pay)})</small>`, s => { s.cash -= pay; s.rival.undercut = false; s.rival.worth += pay; rivalStep(s);
        say(s, `<p>${nm} counts the money twice. "Pleasure doing business." They move across town. They'll remember this was a thing you could be made to do.</p>`); }) : dead("Pay them to move on", "need " + gbp(pay)),
      evDo("Burn them out <small>(Cunning, need 10)</small>", s => { conscience(s, -6); rivalStep(s);
        const c = check(s, "cunning", 10); say(s, c.line);
        if (c.ok) { s.rival.worth = Math.round(s.rival.worth * 0.4); s.rival.undercut = false; heat(s, 10); s.rival.warm = false;
          say(s, `<p>A fault in the wiring, says the fire report. ${nm} stands in the street in a coat over pyjamas and looks right at you.</p>`); }
        else { heat(s, 20); addCase(s, 10); const h = hurt(s, 10, "street"); s.rival.undercut = true;
          say(s, `<p>The petrol can is still in your hand when their door opens. Their friends are bigger than yours. ${h} health, and the police have a witness.</p>`); } }),
      evDo("Let it be", s => { s.rival.undercut = true; rivalStep(s); say(s, `<p>Let them have their sign. Your takings drop a little. Every time you walk past, ${nm} waves.</p>`); }),
    ]);
    return evPage("Bad mouth", `<p>Word gets back to you: ${nm} is telling people you're soft, that you owe money all over town, that you cried at your mother's funeral. One of those things is true.</p>`, [
      evDo("Have it out in the street <small>(Muscle, need 9)</small>", s => { rivalStep(s); const c = check(s, "muscle", 9); say(s, c.line);
        if (c.ok) { rep(s, 4); say(s, `<p>A short conversation, a shorter fight. Half the street saw it. Nobody calls you soft now.</p>`); }
        else { rep(s, -3); const h = hurt(s, 12, "street"); say(s, `<p>${nm} has been training. ${h} health and a story everyone tells for a month.</p>`); } }),
      evDo("Spread something worse about them <small>(Cunning, need 8)</small>", s => { rivalStep(s); conscience(s, -2); const c = check(s, "cunning", 8); say(s, c.line);
        if (c.ok) { rep(s, 3); s.rival.worth = Math.round(s.rival.worth * 0.8); say(s, `<p>By the weekend, the whole Sump thinks ${nm} grasses to Kipp. Business dries up for them.</p>`); }
        else { rep(s, -2); say(s, `<p>The rumour comes back round with your name on it.</p>`); } }),
      evDo("Laugh it off", s => { rivalStep(s); rep(s, -2); cheer(s, 2); say(s, `<p>You laugh it off. Some people laugh with you. Some don't.</p>`); }),
    ]);
  },
});

Story.add("Ev_nemesis3", {
  img: "club",
  render: (s) => {
    const r = s.rival, nm = esc(r.name);
    const c = s.crew.slice().sort((a, b) => a.loyalty - b.loyalty)[0];
    if (c) return evPage("Poached", `<p>${esc(c.name)} comes to you looking at the floor. ${nm} has offered them double to come and work for the other side. They haven't said yes. They haven't said no.</p>`, [
      s.cash >= c.wage * 5 ? evDo(`Match the offer <small>(${gbp(c.wage * 5)} now)</small>`, s => { const x = s.crew.find(x => x.id === c.id); s.cash -= c.wage * 5; if (x) x.loyalty = clamp(x.loyalty + 25, 0, 100); rivalStep(s);
        say(s, `<p>${esc(c.name)} takes the money and shakes your hand for a long time. ${nm} will have to try harder.</p>`); }) : dead("Match the offer", "need " + gbp(c.wage * 5)),
      evDo("Remind them who picked them up off the street <small>(Charm, need 10)</small>", s => { rivalStep(s); const r2 = check(s, "charm", 10); say(s, r2.line); const x = s.crew.find(x => x.id === c.id);
        if (r2.ok) { if (x) x.loyalty = clamp(x.loyalty + 15, 0, 100); say(s, `<p>${esc(c.name)} remembers. They stay.</p>`); }
        else { s.crew = s.crew.filter(x => x.id !== c.id); s.rival.worth += 2000; say(s, `<p>${esc(c.name)} clears their locker that night. You see them in ${nm}'s car the next morning.</p>`); } }),
      evDo("Let them go", s => { s.crew = s.crew.filter(x => x.id !== c.id); rivalStep(s); s.rival.worth += 2000; say(s, `<p>You shake hands. ${esc(c.name)} won't look at you. ${nm} has another good pair of hands.</p>`); }),
    ]);
    return evPage("Outbid", `<p>You had your eye on a building on the canal. ${nm} bought it this morning for cash, then sent you a postcard of it.</p>`, [
      evDo("Frame the postcard", s => { rivalStep(s); cheer(s, 3); say(s, `<p>It goes on the wall. Motivation.</p>`); }),
      evDo("Find out who sold it to them, and why <small>(Cunning, need 9)</small>", s => { rivalStep(s); const c2 = check(s, "cunning", 9); say(s, c2.line);
        if (c2.ok) { money(s, 600); say(s, `<p>The seller was skimming from OkLin. A quiet word, and they give you ${gbp(600)} to keep it quiet.</p>`); }
        else say(s, `<p>Nobody talks. ${nm} pays better than you.</p>`); }),
    ]);
  },
});

Story.add("Ev_nemesis4", {
  img: "towers",
  render: (s) => {
    const r = s.rival, nm = esc(r.name);
    const price = Math.min(60000, Math.round(r.worth * 0.4));
    const hard = s.moral <= -20 || s.fac.tally.rank >= 2;
    return evPage("The two of you", `<p>${nm} asks to meet on the roof of the tallest building in the Sump, where you used to throw stones at the pumps. They're worth about ${gbp(r.worth)}. You're worth ${gbp(netWorth(s))}.</p>
      <p>"Varn isn't big enough," they say. "It never was. So. What are we doing?"</p>`, [
      evDo(`Make peace <small>(Charm, need ${r.warm ? 9 : 12})</small>`, s => { const c = check(s, "charm", r.warm ? 9 : 12); say(s, c.line); s.rival.stage = 4;
        if (c.ok) { s.rival.done = "friends"; s.rival.undercut = false; cheer(s, 12); conscience(s, 2);
          say(s, `<p>You talk until the sun comes up. By the end you're partners: their routes, your names, both of you richer. Your businesses take 10% more from now on.</p>`); }
        else { s.rival.next = s.day + 6; s.rival.stage = 3; say(s, `<p>It almost works. Then one of you says the wrong thing about the old days. Another time.</p>`); } }),
      s.cash >= price ? evDo(`Buy them out <small>(${gbp(price)}, you get a pawnshop and their customers)</small>`, s => { s.cash -= price; s.cash += HOLDINGS.pawn.cost; buyHolding(s, "pawn"); s.rival.done = "bought"; s.rival.stage = 4; s.rival.undercut = false; rep(s, 4);
        say(s, `<p>${nm} signs, pockets the cheque and gets on a boat. Their pawnshop is yours now, sign and all.</p>`); }) : dead("Buy them out", "need " + gbp(price)),
      evDo("Ruin them <small>(Cunning, need 10)</small>", s => { const c = check(s, "cunning", 10); say(s, c.line); conscience(s, -5); s.rival.stage = 4;
        if (c.ok) { s.rival.done = "ruined"; s.rival.undercut = false; rep(s, 6); say(s, `<p>Their bank calls in the loan, their landlord changes the locks, and their best customer turns out to be your cousin. Within a week, ${nm} is selling noodles from a cart.</p>`); }
        else { const lost = Math.round(Math.max(0, s.cash) * 0.1); s.cash -= lost; s.rival.stage = 3; s.rival.next = s.day + 6; say(s, `<p>They saw it coming. You lose ${gbp(lost)} getting out of the trap you set.</p>`); } }),
      hard ? evDo("Make them disappear", s => { s.rival.done = "gone"; s.rival.stage = 4; s.rival.undercut = false; conscience(s, -15); heat(s, 25); rep(s, 8); standing(s, "tally", 5);
        say(s, `<p>Nobody sees ${nm} again. Their car turns up in the canal, empty. At the funeral, their mother holds your hand and thanks you for coming.</p>`); }) : null,
    ]);
  },
});

WHO.rival = {
  group: "People",
  get name() { return State.v && State.v.rival ? State.v.rival.name : "An old friend"; },
  role: "Someone from before. Rising as fast as you are.",
  get text() { const s = State.v; return s && s.rival ? `${s.rival.name} ${rivalPast(s)}. Worth about ${gbp(s.rival.worth)} last you heard.` : ""; },
  wants: "Whatever you want, but first.",
  secret: "They kept every letter you ever sent them.",
  when: s => s.rival && s.rival.stage >= 2, hint: "Keep rising. They will too.",
};

/* ============ charts for the Ledger ============ */
function spark(pts, label, fmt) {
  if (pts.length < 2) return `<p class="meta">${label}: not enough days yet.</p>`;
  const W = 300, H = 56, P = 4;
  const ys = pts.map(p => p.v), lo = Math.min(...ys, 0), hi = Math.max(...ys, lo + 1);
  const x = i => P + i * (W - 2 * P) / (pts.length - 1), y = v => H - P - (v - lo) * (H - 2 * P) / (hi - lo);
  const line = pts.map((p, i) => `${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join(" ");
  const step = (W - 2 * P) / (pts.length - 1);
  const hits = pts.map((p, i) => `<rect x="${(x(i) - step / 2).toFixed(1)}" y="0" width="${Math.max(step, 6).toFixed(1)}" height="${H}"><title>Day ${p.d}: ${fmt(p.v)}</title></rect>`).join("");
  const last = pts[pts.length - 1];
  return `<div class="chart"><p><b>${label}</b> <small>now ${fmt(last.v)} · low ${fmt(Math.min(...ys))} · high ${fmt(Math.max(...ys))}</small></p>
    <svg viewBox="0 0 ${W} ${H}" width="${W * 1.6}" height="${H}" preserveAspectRatio="none" role="img" aria-label="${label} over the last ${pts.length} days">
      <line class="base" x1="${P}" x2="${W - P}" y1="${y(lo)}" y2="${y(lo)}"></line>
      ${lo < 0 ? `<line class="zero" x1="${P}" x2="${W - P}" y1="${y(0)}" y2="${y(0)}"></line>` : ""}
      <polyline points="${line}"></polyline>
      <ellipse cx="${x(pts.length - 1)}" cy="${y(last.v)}" rx="2.5" ry="4"></ellipse>
      <g class="hit">${hits}</g></svg></div>`;
}
function chartsHTML(s) {
  const h = (s.hist || []).slice(-60);
  return `<h4>Your life, day by day</h4>
    ${spark(h.map(p => ({ d: p.d, v: p.w })), "Worth", gbp)}
    ${spark(h.map(p => ({ d: p.d, v: p.m })), "Mood", v => Math.round(v) + "/100")}
    ${spark(h.map(p => ({ d: p.d, v: p.h })), "Health", v => Math.round(v))}
    <p class="meta">Hover a chart to see a day. The last ${h.length} nights.</p>`;
}
function perksHTML(s) {
  const got = Object.keys(PERKS).flatMap(k => PERKS[k].slice(0, perkLevel(s, k)));
  const nextUp = Object.keys(PERKS).filter(k => perkLevel(s, k) < 2).map(k => `${SKILLS[k].name} ${perkLevel(s, k) ? 100 : 50}`);
  return `<h4>Perks</h4><ul class="goals">${got.length ? got.map(p => `<li class="ready">${p}</li>`).join("") : "<li>None yet. Perks unlock when a skill reaches 50 and 100.</li>"}</ul>
    ${nextUp.length ? `<p class="meta">Next: ${nextUp.join(", ")}. Perks count your own skill, not gear or chrome.</p>` : ""}`;
}
function districtHTML(s) {
  const rows = Object.keys(REGIONS).filter(k => drep(s, k) > 0).map(k => {
    const v = drep(s, k), p = drepPerks(v);
    return `<tr><td>${REGIONS[k].name}</td><td>${cap(drepLabel(s, k))} (${v})</td><td>${p.join(", ") || "&nbsp;"}</td></tr>`;
  }).join("");
  return `<h4>Where they know you</h4>${rows ? `<table class="nums wide">${rows}</table>` : "<p>Nowhere yet.</p>"}
    <p class="meta">Everything you do in a district makes you better known there. At 20: cheaper shops. At 40: the police leave you alone. At 60: better pay.</p>`;
}
const _journalHTML = journalHTML;
journalHTML = function (s) {
  return `${chartsHTML(s)}${perksHTML(s)}${districtHTML(s)}
    <h4>Season</h4><p>${seasonOf(s.day).name}, day ${seasonDay(s.day)} of 28. Today: ${wxName(s).toLowerCase()}.</p>
    ${s.rival && s.rival.stage ? `<h4>${esc(s.rival.name)}</h4><p>${s.rival.done ? { friends: "Your partner in business now.", bought: "Bought out and gone across the water.", ruined: "Ruined. Selling noodles from a cart.", gone: "Gone. Nobody asks where." }[s.rival.done] : `Worth about ${gbp(s.rival.worth)}. ${s.rival.war ? `Price war: ${s.rival.war} more days.` : s.rival.undercut ? "Undercutting your businesses." : ""}`}</p>` : ""}
    ${_journalHTML(s)}`;
};

/* ============ night ============ */
function nightlyWorld(s, R) {
  for (const p of perkCheck(s)) R.push(["line", `<b>New perk.</b> ${p}`]);
  rivalPhase(s, R);
  phonePhase(s, R);
  // today's weather on your mood
  const W = WEATHER[s.weather] || WEATHER.clear;
  if (W.mood) cheer(s, W.mood - (s.weather === "heat" && ["bunk", "capsule"].includes(s.home) ? 2 : 0));
  if (perk(s, "tech", 10)) heat(s, -3);
  if (homeRegion(s) && s.drep) s.drep[homeRegion(s)] = Math.min(100, (s.drep[homeRegion(s)] || 0) + 0.2);
  // the weekly paper
  if (s.day % 7 === 0) courierPhase(s, R);
  // the record
  s.hist.push({ d: s.day, w: Math.round(netWorth(s)), m: Math.round(s.fun), h: s.health });
  s.hist = s.hist.slice(-120);
  // tomorrow
  const was = s.weather;
  s.weather = rollWeather(s.day + 1);
  if (seasonDay(s.day + 1) === 1) R.push(["line", `<b>${seasonOf(s.day + 1).name} starts tomorrow.</b>`]);
  if (s.weather !== was || s.weather === "festival") R.push([s.weather === "storm" || s.weather === "heat" ? "bad" : "line", `Tomorrow: ${WEATHER[s.weather].line}`]);
  if (s.weather === "festival") phoneMsg(s, "Varn Assembly", "Lantern Night tomorrow! Enjoy responsibly. Curfew suspended until 4am.");
  if (s.weather === "storm" && homeRegion(s) === "sump" && !s.flags.pumpsFree) phoneMsg(s, "Choir Radio", "Storm warning for the lower Sump. Move your things up a floor.");
}

/* Storms flood the Sump; rivals and family get first call on the night. */
const _pickEvent = pickEvent;
pickEvent = function (s) {
  const p = _pickEvent(s);
  if (p !== "Morning" && !EVENTS.some(e => e.p === p)) return p;   // the story's own forced events win
  if (s.weather === "storm" && homeRegion(s) === "sump" && !s.flags.pumpsFree && Math.random() < 0.35) return "Ev_flood";
  for (const f of NIGHT_EVENTS) { const e = f(s); if (e) return e; }
  return p;
};

/* ============ screens ============ */
function wrapRender(name, fn) {
  const P = Story.passages[name], r = P.render;
  P.render = s => fn(s, r(s));
}
wrapRender("Street", (s, html) => {
  const v = drep(s);
  const strip = `<p class="meta wx">${wxName(s)} · ${seasonOf(s.day).name} · Here you're ${drepLabel(s)}${v >= 20 ? ` (${drepPerks(v).join(", ")})` : ""}.</p>${offerLinks(s)}`;
  return html.replace("</h2>", "</h2>" + strip);
});
wrapRender("Morning", (s, html) => {
  const W = WEATHER[s.weather] || WEATHER.clear;
  const news = s.news && s.newsRead < s.news.n
    ? choices([link(`Read this week's Courier <small>(issue ${s.news.n})</small>`, "Courier", s => { s.newsRead = s.news.n; })]) : "";
  const unread = (s.phone || []).filter(m => !m.read).length;
  return html.replace("</h2>", `</h2><p class="meta">${W.line}${unread ? ` Your phone has ${unread} new message${unread > 1 ? "s" : ""}.` : ""}</p>`)
    .replace(/(<ul class="choices">)(?![\s\S]*<ul class="choices">)/, news + "$1");
});

Engine.hooks.afterRender.push(() => {
  const s = State.v;
  drawPhone();
  if (!s.origin) return;
  const t = document.querySelector("#stats table.nums");
  if (t) t.insertAdjacentHTML("beforeend", `<tr><td>Weather</td><td class="${s.weather === "storm" || s.weather === "heat" ? "neg" : ""}">${wxName(s)}</td></tr>`);
});
