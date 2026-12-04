/* Sodium Lights: the street as a map, not a menu.
 * The street shows places and people as tiles. Everything you can do with
 * someone, or in a building, lives on that person's or that building's page.
 * After an action you come back to the page you started from.
 */
"use strict";

/* ============ coming back to where you were ============ */
const HUBS = new Set(["Street", "Hustle", "Clock", "Unwind", "Person", "Home"]);
function isHub(name) {
  return HUBS.has(name) || Object.values(REGIONS).some(R => R.places.includes(name));
}
const _goL = Engine.go;
Engine.go = function (name, opts) {
  if (State.v && State.v.origin && isHub(name)) State.v.back = name;
  return _goL.call(this, name, opts);
};
carryOn = function (s, label) {
  if (dayOver(s)) return link(label || "The day's done. Go home.", "Nightfall", endOfDay, { cls: "big" });
  const b = s.back || "Street";
  return link(label || (b === "Street" ? "Back to the street" : `Back to ${hubName(s, b)}`), b, null, { cls: "big" });
};
function hubName(s, p) {
  if (p === "Person") return FOLKS[s.who] ? FOLKS[s.who].name : "them";
  if (p === "Hustle") return "the streets";
  if (p === "Clock") return "work";
  if (p === "Unwind") return "going out";
  if (p === "Home") return "your place";
  return placeName(p).name.replace(/^The /, "the ");
}

/* ============ place names: "Title (what it's for)" ============ */
const PLACE_SUB = {
  Bar: "a drink, the regulars", Clinic: "patched up, for money", Loans: "borrow, or pay back",
  SoupKitchen: "give, or help out", Realty: "businesses for sale", Flyover: "the black market",
  Train: "get better, for a fee", Housing: "move house", Shares: "buy and sell OkLin",
  ChoirHall: "the Choir", AssemblyHall: "the Assembly", PoliceHQ: "the police",
  OkLinHQ: "OkLin's offices", Shop: "food, drink, things for home",
};
const PLACE_TITLE = { Housing: "The lettings board", Train: "Lessons and training" };
function placeName(p) {
  if (PLACE_TITLE[p]) return { name: PLACE_TITLE[p], sub: PLACE_SUB[p] || "" };
  const raw = PLACE_LINK[p] || p;
  const m = raw.match(/^(.*?) \((.*)\)$/);
  return m ? { name: m[1], sub: PLACE_SUB[p] || m[2] } : { name: raw, sub: PLACE_SUB[p] || "" };
}
function tile(title, sub, target, setter, opts) {
  opts = opts || {};
  return link(`<b>${title}</b>${sub ? `<small>${sub}</small>` : ""}${opts.badge ? `<i class="badge">${opts.badge}</i>` : ""}`,
    target, setter, { cls: "tile" + (opts.cls ? " " + opts.cls : ""), title: opts.title });
}
function tiles(list) { return `<div class="tiles">${list.filter(Boolean).join("")}</div>`; }
function deadTile(title, why) { return `<span class="tile dead"><b>${title}</b><small>${why}</small></span>`; }

/* ============ jobs and leisure that belong to a building ============ */
const JOB_AT = { soup: "SoupKitchen", fight: "Pit" };
const FUN_AT = { pub: "Bar", watch: "Pit" };
function addBeforeBack(html, extra) {
  if (!extra) return html;
  return html.replace(/(<ul class="choices">)(?![\s\S]*<ul class="choices">)/, extra + "$1");
}
function funLink(s, id) {
  const L = LEISURE[id];
  if (L.night && s.slot !== 2) return dead(L.label, "nights only");
  if (s.cash < L.cost) return dead(L.label, "need " + gbp(L.cost));
  return doIt(`${L.label} <small>(${L.cost ? gbp(Math.round(L.cost)) : "free"})</small>`, s => unwind(s, id));
}
for (const p of new Set([...Object.values(JOB_AT), ...Object.values(FUN_AT)])) {
  wrapRender(p, (s, html) => {
    const R = REGIONS[s.loc] || REGIONS.sump;
    const jobs = Object.keys(JOB_AT).filter(id => JOB_AT[id] === p && R.jobs.includes(id)).map(id => jobLink(s, id));
    const fun = Object.keys(FUN_AT).filter(id => FUN_AT[id] === p && LEISURE[id].where.includes(s.loc)).map(id => funLink(s, id));
    const list = [...jobs, ...fun];
    return addBeforeBack(html, list.length ? choices(dayOver(s) ? list.map(() => null).concat([dead("Do something here", "too late today")]) : list) : "");
  });
}

/* ============ the street ============ */
function streetTiles(s) {
  const R = REGIONS[s.loc] || REGIONS.sump;
  const jobsHere = R.jobs.filter(id => !JOB_AT[id]);
  const funHere = Object.keys(LEISURE).filter(id => LEISURE[id].where.includes(s.loc) && !FUN_AT[id]);
  const workHere = s.work && WORK[s.work.id].where === s.loc;
  const out = [
    jobsHere.length ? tile("Work the streets", `${jobsHere.length} ways to earn`, "Hustle") : null,
    s.career || workHere ? tile("Your job", s.career ? CAREERS[s.career].name : workTitle(s), "Clock", null, { cls: "own" }) : null,
    funHere.length || have(s, "tv") ? tile("Go out", "take your mind off it", "Unwind") : null,
    ...R.places.map(p => { const n = placeName(p); return tile(n.name, n.sub, p, null, { badge: placeBadge(s, p) }); }),
  ];
  return tiles(out);
}
/* A gold mark on a building where an errand is waiting. */
function placeBadge(s, p) {
  if (typeof ERRANDS === "undefined") return "";
  return Object.keys(ERRANDS).some(id => ERRANDS[id].place === p && errandOpen(s, id)) ? "!" : "";
}
function errandOpen(s, id) {
  try { return errandLinks(s, [id]).some(h => /class="link gold"/.test(h)); } catch (e) { return false; }
}
function personSub(s, id) {
  const F = FOLKS[id], r = s.rel[id];
  if (!r) return F.role.split(".")[0].replace(/^An? /, "").replace(/^\w/, c => c.toLowerCase());
  if (s.partner === id) return "lives with you";
  return stage(s, id).toLowerCase();
}
function questWaiting(s, id) {
  return typeof QUESTS !== "undefined" && QUESTS[id] && questReady(s, id) && s.questDay[id] !== s.day;
}
function peopleTiles(s) {
  const here = Object.keys(FOLKS).filter(id => FOLKS[id].where === s.loc);
  if (!here.length) return "";
  return `<h3>People here</h3>` + tiles(here.map(id => tile(
    s.rel[id] ? FOLKS[id].name : `${FOLKS[id].name} <small class="new">new</small>`,
    personSub(s, id), "Person", s => { s.who = id; },
    { badge: questWaiting(s, id) ? "!" : "", cls: s.rel[id] && s.rel[id].dating ? "own" : "" })));
}
function yoursTiles(s) {
  const t = [
    s.holdings.length ? tile("Your businesses", `${s.holdings.length} on the books`, "Holdings", null, { cls: "own" }) : null,
    s.crew.length ? tile("Your crew", `${s.crew.length} ${s.crew.length === 1 ? "person" : "people"}`, "Crew", null, { cls: "own" }) : null,
  ].filter(Boolean);
  return t.length ? `<h3>Yours</h3>${tiles(t)}` : "";
}
function streetBar(s) {
  const away = homeRegion(s) !== s.loc;
  return `<ul class="choices row">${[
    link(`Go home${away ? ` <small>(${REGIONS[homeRegion(s)].name})</small>` : ""}`, "Home", s => { s.loc = homeRegion(s); }),
    link("Take the tram", "Tram"),
    doIt(`Sleep it off <small>(+${HOMES[s.home].rest} health)</small>`, restAct),
    s.heat >= 20 ? doIt("Lie low", lieLow, { title: "Heat down, nothing earned" }) : null,
    link("Call it a day", "Nightfall", endOfDay, { cls: "quiet" }),
    netWorth(s) >= 50000 ? link("Walk away from all of it", "Retire", null, { cls: "quiet" }) : null,
  ].filter(Boolean).map(x => `<li>${x}</li>`).join("")}</ul>`;
}

Story.passages.Street.render = (s) => {
  const R = REGIONS[s.loc] || REGIONS.sump;
  const g = goals(s);
  const finales = FINALE_LINKS.filter(f => g[f[0]]).map(f => link(f[1], f[2], null, { cls: "gold" }));
  const v = drep(s);
  const offers = offerLinks(s);
  const bills = s.arrears > 0
    ? (s.cash >= s.arrears ? link(`Pay your overdue bills <small>(${gbp(s.arrears)}, power and water back on)</small>`, "Street", s => { s.cash -= s.arrears; s.arrears = 0; s.cutOff = false; }, { cls: "gold" })
      : dead("Pay your overdue bills", "need " + gbp(s.arrears)))
    : null;
  return `
    <h2>${R.name}</h2>
    <p class="meta wx">${wxName(s)} · ${seasonOf(s.day).name} · Here you're ${drepLabel(s)}${v >= 20 ? ` (${drepPerks(v).join(", ")})` : ""}.</p>
    <p>${R.text[Math.min(s.slot, 2)]} <span class="react">${REACTIONS[moralKey(s)][s.day % 2]}</span></p>
    ${finales.length ? `<div class="finale"><h3>The top is right there</h3>${choices(finales)}</div>` : ""}
    ${offers}${bills ? choices([bills]) : ""}
    ${s.health < 45 ? `<p class="meta">You're hurt. Sleep, Doc Sorrel's clinic in the Sump, or painkillers and med kits from your Bag.</p>` : ""}
    <h3>Places</h3>${streetTiles(s)}
    ${peopleTiles(s)}${yoursTiles(s)}
    ${streetBar(s)}`;
};

/* ============ the pages the street points to ============ */
Story.add("Hustle", {
  img: s => (REGIONS[s.loc] || REGIONS.sump).pics[Math.min(s.slot, 2)],
  render: (s) => {
    const R = REGIONS[s.loc] || REGIONS.sump;
    const jobs = R.jobs.filter(id => !JOB_AT[id]).map(id => jobLink(s, id));
    return `<h2>Work the streets</h2>
      <p>Cash in hand, no questions, no contract. ${R.name} pays what ${R.name} pays.</p>
      ${choices(dayOver(s) ? [dead("Find some work", "too late today")] : jobs)}
      ${choices([link("Back to the street", "Street")])}`;
  },
});

Story.add("Clock", {
  img: s => s.career === "police" ? "uptown" : s.career === "agent" ? "office" : "street",
  render: (s) => {
    const list = careerLinks(s).concat(workLinks(s));
    const who = [s.career && CAREERS[s.career].name, s.work && `${workTitle(s)}, ${WORK[s.work.id].name.toLowerCase()}`].filter(Boolean).join(". ");
    return `<h2>Your job</h2>
      <p>${who}.</p>
      ${choices(dayOver(s) ? [dead("Clock in", "too late today")] : list)}
      ${choices([link("Back to the street", "Street")])}`;
  },
});

Story.add("Unwind", {
  img: s => (REGIONS[s.loc] || REGIONS.sump).pics[2],
  render: (s) => {
    const fun = Object.keys(LEISURE).filter(id => LEISURE[id].where.includes(s.loc) && !FUN_AT[id]).map(id => funLink(s, id));
    if (have(s, "tv") && !s.cutOff) fun.push(doIt("Stay in and watch TV", s => {
      s.pic = s.home === "bunk" ? "sump" : "housing"; cheer(s, 12); heal(s, 4);
      say(s, `<p>${pick(["A cookery show, a quiz show, a police drama where the police are the good guys. You laugh out loud at that.",
        "Three episodes of a soap about a Glassline family whose problems are all very expensive.",
        "The news says OkLin profits are up. Then a cartoon. You prefer the cartoon."])}</p><p class="meta">Mood: ${moodLabel(s).toLowerCase()}.</p>`);
      spend(s);
    }));
    return `<h2>Go out</h2>
      <p>Mood: ${moodLabel(s).toLowerCase()} (${Math.round(s.fun)}/100). A bad mood makes everything harder.</p>
      ${choices(fun.length ? fun : [dead("Nothing to do round here", "try another district")])}
      ${choices([link("Back to the street", "Street")])}`;
  },
});

/* Everything you can do with one person. */
function personLinks(s, id) {
  const F = FOLKS[id], r = s.rel[id], out = [];
  if (dayOver(s)) return [dead(`Spend time with ${F.name}`, "too late today")];
  if (!r) return [doIt(`Get talking to ${F.name}`, s => hangOut(s, id))];
  if (typeof QUESTS !== "undefined" && QUESTS[id]) {
    const st = questReady(s, id);
    if (st) out.push(s.questDay[id] === s.day ? dead(`${QUESTS[id].title}: ${st.name}`, "you tried today")
      : link(`${QUESTS[id].title}: ${st.name} <small>(step ${questStep(s, id) + 1} of 3)</small>`, "Quest", s => { s.sel = id; }, { cls: "gold" }));
  }
  out.push(doIt(`Spend time with ${F.name}`, s => hangOut(s, id)));
  if (TEACH[id]) out.push(r.aff >= 50 ? doIt(`Ask ${F.name} to teach you ${SKILLS[TEACH[id]].name} <small>(+${s.partner === id ? 5 : 4})</small>`, s => learnFrom(s, id))
    : dead(`Ask ${F.name} to teach you ${SKILLS[TEACH[id]].name}`, "get closer first (50)"));
  if (F.date && !r.dating) {
    const other = Object.keys(s.rel).find(k => s.rel[k].dating);
    if (r.aff < 45) out.push(dead(`Ask ${F.name} out`, "not yet (45)"));
    else if (other) out.push(dead(`Ask ${F.name} out`, `you're seeing ${FOLKS[other].name}`));
    else if (s.askedDay[id] && s.day - s.askedDay[id] < 3) out.push(dead(`Ask ${F.name} out`, "give it a few days"));
    else out.push(doIt(`Ask ${F.name} out <small>(Charm)</small>`, s => askOut(s, id)));
  }
  if (r.dating) {
    DATES.forEach((D, i) => out.push(s.cash >= D.cost ? doIt(`Date: ${D.label.toLowerCase()} <small>(${gbp(D.cost)})</small>`, s => goOnDate(s, id, i)) : dead(`Date: ${D.label.toLowerCase()}`, "need " + gbp(D.cost))));
    if (s.partner !== id) out.push(r.aff < 85 ? dead(`Ask ${F.name} to move in`, "not yet (85)")
      : ["rough", "bunk", "capsule"].includes(s.home) ? dead(`Ask ${F.name} to move in`, "you need a flat or better")
      : link(`Ask ${F.name} to move in with you`, "MovedIn", s => { s.partner = id; s.partnerSince = s.day; warm(s, id, 5); }, { cls: "gold" }));
  }
  return out;
}
const LIKES_TXT = { kind: "Warms to kindness.", charm: "Likes a smooth talker.", hard: "Respects someone who can handle themselves.", money: "Notices money." };
Story.add("Person", {
  img: s => FOLKS[s.who] ? FOLKS[s.who].pic : "street",
  render: (s) => {
    const id = s.who, F = FOLKS[id];
    if (!F) return `<p>They've gone.</p>${choices([link("Back to the street", "Street")])}`;
    const r = s.rel[id];
    const aff = r ? Math.round(r.aff) : 0;
    const extra = [
      TEACH[id] ? `Can teach you ${SKILLS[TEACH[id]].name}.` : "",
      LIKES_TXT[F.likes] || "",
    ].filter(Boolean).join(" ");
    const end = r && r.dating ? choices([link(`End it with ${F.name}`, "Street", s => { const x = s.rel[id]; x.dating = false; x.aff = Math.min(x.aff, 30); if (s.partner === id) s.partner = null; cheer(s, -15); }, { cls: "quiet" })]) : "";
    return `<h2>${F.name}</h2>
      <p>${F.role}</p>
      ${r ? `<p class="meta">${s.partner === id ? "Lives with you" : stage(s, id)} · ${aff}/100</p>${bar(aff, 100, "rep")}` : `<p class="meta">You haven't met.</p>`}
      ${extra ? `<p class="meta">${extra}</p>` : ""}
      ${choices(personLinks(s, id))}
      ${end}${choices([link("Back to the street", "Street")])}`;
  },
});
