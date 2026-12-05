/* Sodium Lights: rules.
 * Everything that changes state lives here and runs inside link setters,
 * never during rendering, so back/forward and saves stay honest.
 */
"use strict";

const INITIAL = {
  name: "Nobody", origin: null,
  day: 1, slot: 0,
  cash: 0, debt: 0, strikes: 0, earned: 0,
  heat: 0, rep: 0, health: 80, maxHealth: 100,
  skills: { tech: 10, muscle: 10, charm: 10, cunning: 10 },   // 0-100 points
  xp: { tech: 0, muscle: 0, charm: 0, cunning: 0 },
  home: "rough",
  holdings: [], crew: [], recruits: [], chrome: [],
  fac: { corp: { st: 0, rank: 0 }, tally: { st: 0, rank: 0 }, choir: { st: 0, rank: 0 }, assembly: { st: 0, rank: 0 }, police: { st: 0, rank: 0 } },
  inv: {}, case: 0, busts: 0, stop: false, dealing: false,
  met: {}, whoNew: 0,
  loc: "sump", moral: 0, cut: 0, deaths: 0, sold: 0, given: 0,
  addict: 0, usedDay: 0, highDay: -1, glintDay: -1, withdrawal: false,
  career: null, ops: 0, lastHurt: null, deathBy: null,
  shares: 0, price: 240, priceWas: 240,
  flags: {}, done: {}, cooldown: {}, jobDay: {},
  out: [], report: [], back: "Street", sel: null,
  ending: null, nextId: 1, ledger: [],
};

/* ---------- small helpers ---------- */
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const gbp = (n) => (n < 0 ? "-£" : "£") + Math.abs(Math.round(n)).toLocaleString("en-GB");
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const d6 = () => rnd(1, 6);

/* Seeded pick, so the contract board doesn't reshuffle when you reload. */
function seeded(seed) {
  let x = 0;
  for (const c of String(seed)) x = (x * 31 + c.charCodeAt(0)) >>> 0;
  return () => { x = (x * 1103515245 + 12345) >>> 0; return (x >>> 8) / 16777216; };
}

function say(s, line) { s.out.push(line); }

/* ---------- skills ---------- */
function chromeBonus(s, k) {
  return s.chrome.reduce((t, id) => t + (CHROME[id].skill === k ? CHROME[id].amt : 0), 0);
}
function gearBonus(s, k) {
  // only your best piece of gear per skill counts
  let best = 0;
  for (const id in s.inv) {
    const I = ITEMS[id];
    if (s.inv[id] > 0 && I.kind === "gear" && I.bonus[0] === k) best = Math.max(best, I.bonus[1]);
  }
  return best;
}
function skill(s, k) {
  const high = s.highDay === s.day ? 2 : 0;       // Blackwater
  const sick = s.withdrawal ? 1 : 0;              // coming down
  const life = (s.hunger ? 1 : 0) + (s.fun <= 15 ? 1 : 0) - (k === "charm" && s.fun >= 85 ? 1 : 0); // hungry, miserable, or on top of the world
  // s.skills is 0-100 points; rules work in tenths (a "level"), so 54 points = 5.4
  return Math.max(0, s.skills[k] / 10 + chromeBonus(s, k) + gearBonus(s, k) + high - sick - life);
}
/* What the player sees: any skill value on the 0-100 scale. */
const P100 = v => Math.round(v * 10);
/* Chance (0-100) of passing a check: skill + 2d6 + bonus against dc, with the tuning applied. */
function odds(s, k, dc, bonus) {
  const need = dc + (typeof TUNING !== "undefined" ? TUNING.dc : 0) - skill(s, k) - (bonus || 0);
  let hits = 0;
  for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (a + b >= need) hits++;
  return Math.round(hits / 36 * 100);
}

/* ---------- inventory ---------- */
const have = (s, id) => s.inv[id] || 0;
function give(s, id, n) { s.inv[id] = have(s, id) + n; }
function take(s, id, n) { s.inv[id] = Math.max(0, have(s, id) - n); if (!s.inv[id]) delete s.inv[id]; }
function drugUnits(s) { return DRUGS.reduce((t, d) => t + have(s, d), 0); }
function stockValue(s) { return DRUGS.reduce((t, d) => t + have(s, d) * ITEMS[d].buy, 0); }
function canBuyFromVell(s) { return repN(s) >= 5 || s.fac.tally.rank >= 1 || s.fac.police.rank >= 1 || s.origin === "sump" || s.origin === "tally"; }
function canBuyBlackwater(s) { return repN(s) >= 30 || s.fac.tally.rank >= 2 || s.fac.police.rank >= 2; }

/* ---------- the police ----------
 * case = how thick your file is (0-100). Drug money grows it. Friends in
 * the force shrink it. At 100 they come for you. */
function addCase(s, n) {
  if (n > 0) {
    if (s.fac.police.rank >= 2) n *= 0.5;
    if (s.flags.marlowGone) n *= 0.7;
  }
  s.case = clamp(s.case + n, 0, 100);
}
/* Who's got your back on the street, if anyone. */
function protectedBy(s) {
  if (s.fac.police.rank >= 1) return "the police";
  if (s.fac.tally.rank >= 1) return "the Tallymen";
  if (s.crew.some(c => c.job === "guard")) return "your crew";
  if (isFriend(s, "lamb")) return "Big Lamb and his friends from the pit";
  if (repN(s) >= 50) return "your name";
  return null;
}
/* After street work: maybe the Civic Police want a word. */
function maybeStop(s, extra) {
  if (s.career === "police") return;          // they don't stop their own
  let ch = protectedBy(s) ? 0.03 : 0.15 + s.heat / 400 + s.case / 500 + (extra || 0);
  ch *= REGIONS[s.loc] ? REGIONS[s.loc].police : 1;
  if (s.moral <= -60 && repN(s) >= 30) ch *= 0.6;   // even Kipp is careful with you
  if (Math.random() < ch) s.stop = true;
}
/* Are you holding? Drugs live at your businesses if you own one,
 * unless you're out dealing. A pistol is always on you. */
function carrying(s) {
  return have(s, "pistol") > 0 || (drugUnits(s) > 0 && (s.dealing || !s.holdings.length));
}
function confiscate(s) {
  const lost = [];
  // with no business to stash it in, it's all on you; out dealing, you carry a coat's worth
  for (const d of DRUGS) {
    if (!have(s, d) || !(s.dealing || !s.holdings.length)) continue;
    const n = s.holdings.length ? Math.min(10, have(s, d)) : have(s, d);
    lost.push(n + " " + ITEMS[d].name); take(s, d, n);
  }
  if (have(s, "pistol")) { lost.push("your pistol"); take(s, "pistol", 1); }
  return lost;
}

/* Sell from your stock through a front. Returns [money, line]. */
function frontSales(s, h) {
  let cap = frontCap(s, h); // passages.js
  let take_ = 0, sold = [], caseUp = 0;
  for (const d of DRUGS) {
    const n = Math.min(cap, have(s, d));
    if (!n) continue;
    take(s, d, n); cap -= n;
    take_ += n * ITEMS[d].street * CUTS[s.cut].mult * (0.85 + Math.random() * 0.3);
    caseUp += n * ITEMS[d].case;
    sold.push(n + " " + ITEMS[d].name);
    s.sold += n;
    overdoses(s, d, n);
  }
  if (!sold.length) return [0, `  Front: nothing to sell. Your stock is empty.`];
  addCase(s, caseUp);
  heat(s, caseUp * 0.3);
  return [Math.round(take_), `  Front: moved ${sold.join(", ")}${s.cut ? " (" + CUTS[s.cut].short + ")" : ""} for ${gbp(take_)}.`];
}

/* Skill + 2d6 vs a number. Shown to the player like a tabletop roll,
 * because hiding the dice makes it feel like the game is cheating. */
function check(s, k, dc, bonus) {
  bonus = bonus || 0;
  const a = d6(), b = d6();
  const chance = odds(s, k, dc, bonus);
  dc += typeof TUNING !== "undefined" ? TUNING.dc : 0;
  const total = skill(s, k) + a + b + bonus;
  const ok = total >= dc;
  const line = `<span class="roll ${ok ? "ok" : "bad"}">${SKILLS[k].name} ${P100(skill(s, k))}${bonus ? " +" + P100(bonus) : ""}, dice [${a}][${b}], ${chance}% chance: ${ok ? "made it" : "missed"}</span>`;
  return { ok, total, margin: total - dc, line };
}

/* Practice adds points. The better you are, the slower it comes. */
function gainFor(s, k, n) {
  const lvl = Math.max(1, s.skills[k] / 10);
  return n * 10 / (3 * lvl) * (typeof TUNING !== "undefined" ? TUNING.learn : 1);
}
function train(s, k, n) {
  if (s.skills[k] >= 100) return 0;
  const before = s.skills[k];
  s.skills[k] = Math.min(100, Math.round((before + gainFor(s, k, n)) * 10) / 10);
  const shown = Math.round(s.skills[k]) - Math.round(before);
  if (shown > 0) say(s, `<p class="up">${SKILLS[k].name} +${shown} (now ${Math.round(s.skills[k])}/100).</p>`);
  return s.skills[k] - before;
}

/* ---------- stats ---------- */
function money(s, n) {
  s.cash += n;
  if (n > 0) s.earned += n;
}
function hurt(s, n, by) {
  if (s.health > 0) s.lastHurt = by || "street";   // blame whatever actually put you down
  // guards soak some of it
  const guards = s.crew.filter(c => c.job === "guard").length;
  n = Math.round(n * (1 - 0.25 * Math.min(guards, 2)));
  s.health = clamp(s.health - n, 0, s.maxHealth);
  return n;
}
function heal(s, n) { s.health = clamp(s.health + n, 0, s.maxHealth); }
function heat(s, n) { s.heat = clamp(s.heat + n, 0, 100); }
function rep(s, n) { s.rep = clamp(s.rep + n, 0, 100); }
function repN(s) { return Math.floor(s.rep); }

function standing(s, f, n) {
  const F = s.fac[f];
  if (n > 0 && f === "choir") n *= s.moral >= 30 ? 1.25 : s.moral <= -30 ? 0.5 : 1;
  if (n > 0 && f === "tally") n *= s.moral <= -30 ? 1.25 : 1;
  if (n > 0) n *= 0.85;
  F.st = clamp(F.st + n, -100, 100);
  let r = 0;
  for (let i = 0; i < RANK_AT.length; i++) if (F.st >= RANK_AT[i]) r = i;
  if (r > F.rank) {
    F.rank = r;
    say(s, `<p class="up">${cap(FACTIONS[f].name)} now count you as a <b>${FACTIONS[f].ranks[r]}</b>.</p>`);
  } else if (r < F.rank && F.st < RANK_AT[F.rank] - 10) {
    // you only drop a rank if you fall well below it
    F.rank = r;
    say(s, `<p class="down">${cap(FACTIONS[f].name)} stop returning your calls. You're a ${FACTIONS[f].ranks[r]} again.</p>`);
  }
}

function netWorth(s) {
  const h = s.holdings.reduce((t, x) => t + HOLDINGS[x.type].cost * (0.6 + 0.4 * x.level), 0);
  return s.cash + (s.stash || 0) - s.debt + h + s.shares * s.price;
}

function tier(s) {
  const n = netWorth(s);
  if (n >= 1000000) return "Crown";
  if (n >= 150000) return "Magnate";
  if (n >= 20000) return "Operator";
  if (n >= 2000) return "Hustler";
  return "Gutter";
}

/* ---------- time ---------- */
function spend(s) { s.slot++; }
function dayOver(s) { return s.slot >= 3; }
/* Where "carry on" goes after an action. */
function next(s) { return dayOver(s) ? "Nightfall" : s.back || "Street"; }

/* ---------- holdings ---------- */
function holdingNeed(h) { return HOLDINGS[h.type].need; }
function manager(s, h) { return s.crew.find(c => c.job === "h" + h.id) || (h.mgr && (h.staff || []).find(x => x.id === h.mgr)) || null; }

function canRun(s, h) {
  const need = holdingNeed(h);
  if (!need) return true;
  const [k, lvl] = need;
  const m = manager(s, h);
  return skill(s, k) >= lvl || (m && m.skill === k && m.lvl >= lvl);
}

function holdingTake(s, h) {
  const H = HOLDINGS[h.type];
  if (h.closed > 0 || !canRun(s, h)) return 0;
  const m = manager(s, h);
  let mult = 0.6;
  if (m) mult = 1 + (m.skill === (H.need ? H.need[0] : "cunning") ? 0.08 : 0.04) * m.lvl;
  if (h.worked === s.day) mult = Math.max(mult, 1) + 0.3;          // you ran it yourself today
  mult += staffBoost(s, h);                                        // people.js
  return H.base * (1 + 0.5 * (h.level - 1)) * Math.max(0.3, mult) * (h.dirty ? 1.7 : 1);
}

function buyHolding(s, type) {
  const H = HOLDINGS[type];
  s.cash -= H.cost;
  const h = { id: s.nextId++, type, level: 1, dirty: false, closed: 0 };
  s.holdings.push(h);
  rep(s, 2);
  return h;
}

/* ---------- crew ---------- */
function makeRecruit(s) {
  const k = pick(Object.keys(SKILLS));
  const lvl = clamp(rnd(2, 4) + Math.floor(repN(s) / 25), 2, 9);
  return {
    id: s.nextId++, name: `${pick(CREW_FIRST)} ${pick(CREW_HANDLE)}`, skill: k, lvl,
    wage: 12 + lvl * lvl * 3, loyalty: clamp(55 + Math.round(s.moral / 5), 20, 80), quirk: pick(CREW_QUIRK), job: "idle",
  };
}
function refreshRecruits(s) {
  s.recruits = [];
  const n = 2 + (repN(s) >= 30 ? 1 : 0);
  for (let i = 0; i < n; i++) s.recruits.push(makeRecruit(s));
}
function crewHelp(s, k) {
  // idle or hustling crew with the right skill can lend a hand
  return Math.min(2, s.crew.filter(c => c.skill === k && (c.job === "idle" || c.job === "hustle")).length);
}
function jobName(s, c) {
  if (c.job === "idle") return "waiting for work";
  if (c.job === "guard") return "watching your back";
  if (c.job === "hustle") return "running small jobs";
  const h = s.holdings.find(x => "h" + x.id === c.job);
  return h ? "running the " + HOLDINGS[h.type].name.toLowerCase() : "waiting for work";
}

/* ---------- contracts ---------- */
function offers(s, f) {
  const r = s.fac[f].rank;
  const pool = CONTRACTS.filter(c => c.fac === f && c.tier <= r && !s.done[c.title] &&
    !(s.cooldown[c.title] > s.day) && c.tier >= r - 2);
  const rng = seeded(s.day + f);
  return pool.map(c => [rng(), c]).sort((a, b) => a[0] - b[0]).slice(0, 3).map(x => x[1]);
}

function runContract(s, c, way) {
  const [k, label, dc] = way;
  const help = crewHelp(s, k);
  const r = check(s, k, dc, help);
  s.out = [];
  s.jobDay[c.fac] = s.day;
  say(s, `<p class="meta">${c.title}. You ${label.toLowerCase()}.${help ? ` ${help === 1 ? "One of your crew comes" : "Two of your crew come"} along.` : ""}</p>`);
  say(s, r.line);
  if (r.ok) {
    let pay = c.pay;
    if (r.margin >= 3) pay = Math.round(pay * 1.25);
    money(s, pay);
    heat(s, c.heat);
    rep(s, 1 + c.tier);
    say(s, `<p>${pick(WIN_LINES)} ${gbp(pay)} lands in your account.${r.margin >= 3 ? " A little extra, for doing it clean." : ""}</p>`);
    standing(s, c.fac, c.st);
    for (const f in c.hurts || {}) standing(s, f, -c.hurts[f]);
    for (const f in c.also || {}) standing(s, f, c.also[f]);
    if (c.moral) conscience(s, c.moral);
    if (c.caseCut) { addCase(s, -c.caseCut); say(s, `<p class="meta">Somebody at the station loses a few pages of your file.</p>`); }
    if (c.flag) { s.flags[c.flag] = true; s.done[c.title] = true; }
    else s.cooldown[c.title] = s.day + 3;
    train(s, k, 2);
  } else {
    heat(s, Math.ceil(c.heat * 1.5) + 2);
    standing(s, c.fac, -2);
    let line = pick(LOSE_LINES);
    if (k === "muscle") line += ` It costs you ${hurt(s, rnd(8, 18), ({ police: "police", tally: "tally", corp: "corp" })[c.fac] || "job")} health.`;
    say(s, `<p>${line}</p>`);
    s.cooldown[c.title] = s.day + 2;
    train(s, k, 1);
  }
  spend(s);
}

const WIN_LINES = [
  "It goes the way it's meant to, which in Varn counts as a miracle.",
  "Nobody gets hurt who wasn't supposed to.",
  "Done. You don't stay to watch the aftermath.",
  "Your contact reads the result twice, then nods once.",
  "Clean enough. You wash your hands anyway.",
];
const LOSE_LINES = [
  "It falls apart in slow motion, then very fast.",
  "Someone saw your face. Maybe two someones.",
  "You walk away with nothing but a story you won't tell.",
  "Wrong door, wrong night, wrong you.",
];

/* ---------- loans ---------- */
function loanLimit(s) {
  return Math.max(0, 400 + repN(s) * 40 + Math.max(0, s.fac.tally.st) * 25 - s.debt);
}

/* ---------- endings ---------- */
function goals(s) {
  return {
    corp: s.fac.corp.rank >= 4 && s.shares >= 600,
    tally: s.fac.tally.rank >= 4 && s.holdings.length >= 3 && (s.flags.fennickGone || s.crew.filter(c => c.skill === "muscle").length >= 3),
    choir: s.fac.choir.rank >= 4 && repN(s) >= 40 && s.flags.haveReport && (s.flags.pumpsFree || s.flags.whistle),
    assembly: s.fac.assembly.rank >= 4 && s.cash >= 150000 && repN(s) >= 60,
    root: skill(s, "tech") >= 12 && s.flags.ghost && s.holdings.some(h => h.type === "den"),
    owner: netWorth(s) >= 1500000,
    police: s.fac.police.rank >= 4 && (s.flags.harrowFile || s.cash >= 100000),
    agent: s.career === "agent" && s.fac.corp.rank >= 3 && s.ops >= 12,
    kingpin: s.sold >= 1200 && s.holdings.filter(h => h.front).length >= 3 && !!s.flags.cooked && (s.fac.tally.rank >= 2 || s.crew.filter(c => c.skill === "muscle").length >= 3),
    saint: s.moral >= 75 && repN(s) >= 60 && s.given >= 30000,
    butcher: s.moral <= -75 && repN(s) >= 60 && s.crew.length >= 4,
  };
}

Engine.guard = (s, dest) => {
  if (s.ending) return "Ending";
  if (s.health <= 0) { s.ending = "dead"; s.deathBy = s.lastHurt || "street"; return "Ending"; }
  if (s.addict >= 100) { s.ending = "addicted"; return "Ending"; }
  if (s.heat >= 100) {
    if (!s.flags.bailedOut && (s.fac.corp.rank >= 3 || s.fac.tally.rank >= 3 || s.fac.assembly.rank >= 3 || s.fac.police.rank >= 3)) {
      s.flags.bailedOut = true; s.heat = 60;
      return "Bailout";
    }
    s.ending = "vanished"; return "Ending";
  }
  if (s.strikes >= 3) { s.ending = "tallied"; return "Ending"; }
  return null;
};

/* ---------- the night: income, bills, consequences ---------- */
function endOfDay(s) {
  const R = [];
  const H = HOMES[s.home];

  // holdings
  let gross = 0;
  for (const h of s.holdings) {
    const name = bizName(h);
    if (h.closed > 0) { h.closed--; R.push(["line", `${name}: shut by the inspectors. ${h.closed ? h.closed + " more day(s)." : "Opens tomorrow."}`]); continue; }
    if (!canRun(s, h)) { R.push(["bad", `${name}: nobody who knows how to run it. Made nothing.`]); continue; }
    const take = Math.round(holdingTake(s, h) * (0.8 + Math.random() * 0.4));
    const upkeep = Math.round(HOLDINGS[h.type].base * 0.15 * h.level), wages = staffWages(h);
    gross += take - upkeep - wages;
    R.push(["line", `${name}${h.level > 1 ? " (level " + h.level + ")" : ""}: took ${gbp(take)}, cost ${gbp(upkeep)} to keep running${wages ? ` and ${gbp(wages)} in staff wages` : ""}.${h.worked === s.day ? " You ran it yourself today." : ""}`]);
    if (h.front) {
      const [m, line] = frontSales(s, h);
      if (m && s.fac.tally.rank < 3) {
        const cut = Math.round(m * 0.15);
        gross -= cut;
        R.push(["line", line + ` The Tallymen take ${gbp(cut)}.`]);
      } else R.push([m ? "line" : "bad", line]);
      gross += m;
    }
    if (h.dirty) {
      heat(s, 3);
      if (s.fac.tally.rank < 3) {
        const cut = Math.round(take * 0.15);
        gross -= cut;
        R.push(["line", `  The Tallymen take their ${gbp(cut)} cut of the dirty side.`]);
      }
      standing(s, "tally", 0.5);
    }
    rep(s, 0.15 * h.level);
  }
  money(s, gross);

  // crew
  let wages = 0;
  for (const c of s.crew) {
    wages += c.wage;
    if (c.job === "hustle") {
      const t = rnd(c.lvl * 12, c.lvl * 28);
      money(s, t); heat(s, 1);
      R.push(["line", `${c.name} hustled up ${gbp(t)}.`]);
    }
  }
  if (wages) {
    s.cash -= wages;
    R.push(["line", `Crew wages: ${gbp(wages)}.`]);
    for (const c of s.crew) c.loyalty = clamp(c.loyalty + (s.cash >= 0 ? 1 : -15), 0, 100);
  }

  // rent
  if (H.rent) {
    if (s.cash >= H.rent) { s.cash -= H.rent; R.push(["line", `Rent on ${H.name}: ${gbp(H.rent)}.`]); }
    else { s.home = "rough"; R.push(["bad", `You couldn't make rent. Your things are on the pavement, and so are you. You'll need to find somewhere again.`]); }
  }
  heal(s, HOMES[s.home].daily);
  rep(s, HOMES[s.home].rep * 0.2);

  // debt
  if (s.debt > 0) {
    const i = Math.ceil(s.debt * 0.05);
    s.debt += i;
    R.push(["bad", `Interest on your Tallymen debt: ${gbp(i)}. You owe ${gbp(s.debt)}.`]);
  }

  // shares
  s.priceWas = s.price;
  const drift = (s.flags.charter ? -0.01 : 0.004) - (s.fac.choir.rank >= 3 ? 0.006 : 0);
  s.price = Math.max(20, Math.round(s.price * (1 + drift + (Math.random() - 0.5) * 0.12)));
  if (s.shares) {
    const div = Math.round(s.shares * s.price * 0.002);
    money(s, div);
    R.push(["line", `OkLin dividend: ${gbp(div)}. Share price ${gbp(s.price)} (${s.price >= s.priceWas ? "up" : "down"}).`]);
  }

  // careers, habits, consequences (city.js)
  nightlyCity(s, R);
  nightlyLiving(s, R);
  nightlyPeople(s, R);
  nightlyHome(s, R);
  nightlyWorld(s, R);    // world.js
  nightlyFamily(s, R);   // family.js
  nightlyStart(s, R);    // start.js

  // heat cools, the file gathers dust
  const cool = 5 + (s.fac.assembly.rank >= 2 ? 2 : 0) + (s.fac.corp.rank >= 2 ? 1 : 0) + (s.fac.police.rank >= 2 ? 2 : 0);
  heat(s, -cool);
  addCase(s, -(s.fac.police.rank >= 2 ? 4 : 2));
  if (s.case >= 60) R.push(["bad", `Your police file is getting thick (${Math.round(s.case)}). Someone at the station is reading it.`]);

  // new faces at the bar every few days
  if (s.day % 3 === 0 || !s.recruits.length) refreshRecruits(s);

  if (s.cash < 0) R.push(["bad", `You're ${gbp(-s.cash)} in the red. The crew notices.`]);

  s.ledger.unshift({ day: s.day, cash: s.cash, worth: Math.round(netWorth(s)) });
  s.ledger = s.ledger.slice(0, 30);
  s.report = R;
  s.day++;
  s.slot = 0;
}

/* Which event, if any, happens tonight. Returns a passage name. */
function pickEvent(s) {
  if (s.debt > 0 && s.day % 7 === 0) return "Ev_collector";
  const betrayer = s.crew.find(c => c.loyalty < 20);
  if (betrayer) { s.sel = betrayer.id; return "Ev_betrayal"; }
  if (s.case >= 100) return "Ev_busted";
  if (s.heat >= 50 && Math.random() * 100 < (s.heat - 35) * (s.fac.police.rank >= 3 ? 0.5 : 1)) return "Ev_raid";
  if (s.case >= 40 && Math.random() < 0.35) return "Ev_marlow";
  if (s.day % 30 === 0) return "Ev_election";
  if (Math.random() > 0.55) return "Morning";
  const pool = EVENTS.filter(e => !e.cond || e.cond(s));
  const e = pick(pool);
  return e ? e.p : "Morning";
}

/* Random night events: condition + passage. Passages are in passages.js. */
const EVENTS = [
  { p: "Ev_kid" },
  { p: "Ev_flood", cond: s => !s.flags.pumpsFree },
  { p: "Ev_pumps", cond: s => s.flags.pumpsFree },
  { p: "Ev_inspector", cond: s => s.holdings.length > 0 },
  { p: "Ev_friend", cond: s => s.cash >= 200 && !s.flags.friend },
  { p: "Ev_friendBack", cond: s => s.flags.friend === "lent" && s.day > 10 },
  { p: "Ev_raise", cond: s => s.crew.length > 0 },
  { p: "Ev_protection", cond: s => s.holdings.length > 0 && s.fac.tally.rank < 2 },
  { p: "Ev_blackout" },
  { p: "Ev_festival" },
  { p: "Ev_sick", cond: s => s.home === "bunk" || s.home === "rough" || s.health < 50 },
  { p: "Ev_reporter", cond: s => repN(s) >= 15 },
  { p: "Ev_pip", cond: s => s.fac.choir.rank === 0 && s.fac.choir.st > -20 },
  { p: "Ev_abara", cond: s => s.fac.corp.rank === 0 && (skill(s, "tech") >= 4 || repN(s) >= 15) },
  { p: "Ev_fennick", cond: s => s.fac.tally.rank === 0 && s.fac.tally.st > -20 },
  { p: "Ev_aide", cond: s => s.fac.assembly.rank === 0 && repN(s) >= 8 },
  { p: "Ev_rival", cond: s => s.holdings.some(h => h.type === "cart" || h.type === "stall") },
  { p: "Ev_chip" },
  { p: "Ev_crash", cond: s => s.shares > 0 },
  { p: "Ev_ghost", cond: s => skill(s, "tech") >= 8 && !s.flags.ghost },
  { p: "Ev_rain" },
  { p: "Ev_kipp", cond: s => s.fac.police.rank === 0 && s.fac.police.st > -20 && (s.case > 0 || drugUnits(s) > 0 || repN(s) >= 10) },
  { p: "Ev_shakedown", cond: s => !protectedBy(s) && s.cash >= 50 },
  { p: "Ev_vell", cond: s => !s.met.vell && s.day >= 4 },
];

/* ---------- Who's Who: unlock people as you meet them ---------- */
function meet(s, ...keys) {
  for (const k of keys) if (WHO[k] && !s.met[k]) { s.met[k] = true; s.whoNew = (s.whoNew || 0) + 1; }
}
Engine.hooks.afterRender.push((p) => {
  const s = State.v;
  if (!s.origin) return;
  const m = typeof p.meets === "function" ? p.meets(s) : p.meets;
  if (m) meet(s, ...m);
  for (const k in AUTO_MEET) if (AUTO_MEET[k](s)) meet(s, k);
});

/* Saves from older versions lack newer fields. Fill them in. */
Engine.migrate = (s) => {
  for (const k in INITIAL) if (s[k] === undefined) s[k] = clone(INITIAL[k]);
  for (const f in INITIAL.fac) if (!s.fac[f]) s.fac[f] = { st: 0, rank: 0 };
};

/* ============================================================
 * UI: sidebar, dialogs
 * ============================================================ */

function bar(v, max, cls) {
  const w = clamp(Math.round(v / max * 100), 0, 100);
  return `<span class="bar ${cls}"><i style="width:${w}%"></i></span>`;
}

/* Conscience on the 0-100 scale players see (it's -100 to 100 inside). */
const moral100 = s => Math.round((s.moral + 100) / 2);

function drawSidebar() {
  const s = State.v;
  const el = document.getElementById("stats");
  if (!s.origin) { el.innerHTML = `<p class="meta">Nobody knows you yet.</p>`; return; }
  const sk = Object.keys(SKILLS).map(k => {
    const b = chromeBonus(s, k) + gearBonus(s, k);
    return `<tr><td>${SKILLS[k].name}</td><td>${Math.round(s.skills[k])}${b ? `<sup>+${b * 10}</sup>` : ""}</td></tr>`;
  }).join("");
  el.innerHTML = `
    <p class="who">${esc(s.name)}<br><small>${tier(s)} · ${HOMES[s.home].name}</small></p>
    <p class="when">Day ${s.day}, ${SLOTS[Math.min(s.slot, 2)].toLowerCase()}<br><small>${REGIONS[s.loc] ? REGIONS[s.loc].name : ""}</small></p>
    <table class="nums">
      <tr><td>Cash</td><td class="${s.cash < 0 ? "neg" : ""}">${gbp(s.cash)}</td></tr>
      ${s.debt ? `<tr><td>Debt</td><td class="neg">${gbp(s.debt)}</td></tr>` : ""}
      <tr><td>Health</td><td>${s.health}/${s.maxHealth}</td></tr>
      <tr><td colspan="2">${bar(s.health, s.maxHealth, "hp")}</td></tr>
      <tr><td>Heat</td><td>${Math.round(s.heat)}</td></tr>
      <tr><td colspan="2">${bar(s.heat, 100, "heat")}</td></tr>
      <tr><td>Street name</td><td>${repN(s)}</td></tr><tr><td colspan="2">${bar(s.rep, 100, "rep")}</td></tr>
      <tr><td>People say</td><td class="moral-${moralKey(s)}">${moralLabel(s)}</td></tr><tr><td>Conscience</td><td>${moral100(s)}</td></tr><tr><td colspan="2">${bar(moral100(s), 100, "case")}</td></tr>
      ${s.addict >= 1 ? `<tr><td>Habit</td><td class="neg">${Math.round(s.addict)}${s.withdrawal ? " · sick" : ""}</td></tr><tr><td colspan="2">${bar(s.addict, 100, "heat")}</td></tr>` : ""}
      <tr><td>Mood</td><td class="${s.fun <= 15 ? "neg" : ""}">${Math.round(s.fun)}</td></tr><tr><td colspan="2">${bar(s.fun, 100, "mood")}</td></tr>
      <tr><td>Food</td><td class="${!larder(s, "food") ? "neg" : ""}">${larder(s, "food")} meal${larder(s, "food") === 1 ? "" : "s"}</td></tr>
      <tr><td>Drink</td><td class="${!larder(s, "drink") && !["flat", "loft", "penthouse"].includes(s.home) ? "neg" : ""}">${larder(s, "drink")}</td></tr>
      ${s.arrears ? `<tr><td>Bills</td><td class="neg">${gbp(s.arrears)} owed</td></tr>` : billDue(s) <= 2 && BILLS[s.home] ? `<tr><td>Bills</td><td>${gbp(BILLS[s.home])} in ${billDue(s)} day${billDue(s) > 1 ? "s" : ""}</td></tr>` : ""}
      ${s.career ? `<tr><td>Job</td><td>${CAREERS[s.career].name}</td></tr>` : ""}
      ${s.work ? `<tr><td>Work</td><td>${workTitle(s)}</td></tr>` : ""}
      ${s.partner ? `<tr><td>Partner</td><td>${FOLKS[s.partner].name}</td></tr>` : ""}
      ${s.case >= 1 ? `<tr><td>Police file</td><td>${Math.round(s.case)}</td></tr><tr><td colspan="2">${bar(s.case, 100, "case")}</td></tr>` : ""}
      ${drugUnits(s) ? `<tr><td>Stock</td><td>${drugUnits(s)} units</td></tr>` : ""}
    </table>
    <table class="nums skills">${sk}</table>`;
  const who = document.getElementById("nav-who");
  const n = Object.keys(s.met || {}).length;
  who.hidden = !n;
  who.textContent = "Who's Who" + (s.whoNew ? ` (${s.whoNew} new)` : "");
  document.getElementById("nav-people").hidden = !Object.keys(s.rel || {}).length;
  document.getElementById("nav-back").disabled = State.index <= 0;
  document.getElementById("nav-fwd").disabled = State.index >= State.history.length - 1;
}
Engine.hooks.afterRender.push(drawSidebar);

const Dialog = {
  open(title, html) {
    document.getElementById("dlg-title").textContent = title;
    document.getElementById("dlg-body").innerHTML = html;
    document.getElementById("dialog").hidden = false;
  },
  close() { document.getElementById("dialog").hidden = true; },
  /* In-page yes/no, because browsers in frames often refuse confirm(). */
  ask(title, text, yes, fn) {
    Dialog.pending = fn;
    Dialog.open(title, `<p>${text}</p><p><button data-yes="1">${yes}</button> <button id="dlg-close">Never mind</button></p>`);
  },
};

function savesDialog() {
  const rows = ["1", "2", "3"].map(slot => {
    const i = Save.info(slot);
    const desc = i ? `Day ${i.day} · ${new Date(i.at).toLocaleString()}` : "empty";
    return `<tr><td>Slot ${slot}</td><td>${desc}</td>
      <td><button data-save="${slot}">Save</button>
      <button data-load="${slot}" ${i ? "" : "disabled"}>Load</button>
      <button data-erase="${slot}" ${i ? "" : "disabled"}>Erase</button></td></tr>`;
  }).join("");
  Dialog.open("Saves", `<table class="saves">${rows}</table>
    <p class="meta">The game also autosaves every time you click. Saves live in this browser only.</p>`);
}

function ledgerDialog() {
  const s = State.v;
  if (!s.origin) return Dialog.open("Ledger", "<p>Empty pages.</p>");
  const facs = Object.keys(FACTIONS).map(f => {
    const F = s.fac[f];
    return `<tr><td>${cap(FACTIONS[f].name)}</td><td>${FACTIONS[f].ranks[F.rank]}</td><td>${F.st < 0 ? `0 <small class="neg">(they hate you)</small>` : Math.round(F.st) + "/100"}</td></tr>`;
  }).join("");
  const hold = s.holdings.length ? s.holdings.map(h => `<li>${HOLDINGS[h.type].name}, level ${h.level}${h.dirty ? " <span class=\"stamp sm\">dirty</span>" : ""}${h.front ? " <span class=\"stamp sm\">front</span>" : ""}</li>`).join("") : "<li>Nothing yet.</li>";
  const crew = s.crew.length ? s.crew.map(c => `<li>${esc(c.name)} (${SKILLS[c.skill].name} ${c.lvl * 10}), ${jobName(s, c)}</li>`).join("") : "<li>Just you.</li>";
  const chrome = s.chrome.length ? s.chrome.map(id => CHROME[id].name).join(", ") : "none, you're all meat";
  const g = goals(s);
  const book = s.ledger.slice(0, 7).map(l => `<tr><td>Day ${l.day}</td><td>${gbp(l.cash)}</td><td>${gbp(l.worth)}</td></tr>`).join("");
  Dialog.open("Ledger", `
    <p class="hand">${esc(s.name)}. ${ORIGINS[s.origin].name}. Day ${s.day}.</p>
    <p>Worth on paper: <b>${gbp(netWorth(s))}</b> (${tier(s)}). Earned all told: ${gbp(s.earned)}.</p>
    <h4>Who knows you</h4><table class="nums wide">${facs}</table>
    <h4>What you own</h4><ul>${hold}</ul>
    ${s.shares ? `<p>${s.shares} OkLin shares at ${gbp(s.price)}.</p>` : ""}
    <h4>Who works for you</h4><ul>${crew}</ul>
    <h4>Chrome</h4><p>${chrome}</p>
    <h4>Conscience</h4><p>People call you <b>${moralLabel(s).toLowerCase()}</b> (${moral100(s)} out of 100, where 0 is a monster and 100 is a saint).${s.deaths ? ` <span class="neg">${s.deaths} ${s.deaths === 1 ? "person has" : "people have"} died on drugs you sold.</span>` : ""}${s.given ? ` You've given away ${gbp(s.given)}.` : ""}${s.addict >= 10 ? ` Your habit is at ${Math.round(s.addict)}.` : ""}</p>
    <h4>Getting by</h4><p>Mood: <b>${moodLabel(s).toLowerCase()}</b> (${Math.round(s.fun)} of 100). Larder: ${larder(s, "food")} meals and ${larder(s, "drink")} drinks.
      Bills: ${gbp(BILLS[s.home] || 0)} a week, next due in ${billDue(s)} day${billDue(s) > 1 ? "s" : ""}.${s.arrears ? ` <span class="neg">${gbp(s.arrears)} overdue: power and water cut off.</span>` : ""}${s.hunger ? ` <span class="neg">Hungry.</span>` : ""}
      ${s.work ? `Work: ${workTitle(s).toLowerCase()}, ${WORK[s.work.id].name.toLowerCase()}, ${gbp(workPay(s))} a shift.` : "No regular job."}
      ${friends(s).length ? `Friends: ${friends(s).map(id => FOLKS[id].name).join(", ")}.` : ""}${s.partner ? ` You live with ${FOLKS[s.partner].name}.` : ""}</p>
    ${journalHTML(s)}
    <h4>The law</h4><p>Your police file: <b>${Math.round(s.case)}</b> of 100.${protectedBy(s) ? ` On the street, ${protectedBy(s)} keep the uniforms off you.` : " Nobody is protecting you on the street."}${s.busts ? ` Busted ${s.busts} time${s.busts > 1 ? "s" : ""}.` : ""}</p>
    <h4>The way up</h4>
    <ul class="goals">
      <li class="${g.corp ? "ready" : ""}">OkLin board member holding 600+ shares: take the chair.</li>
      <li class="${g.tally ? "ready" : ""}">Tallymen underboss with three businesses, and Fennick gone or three heavies on payroll: take Sept's chair.</li>
      <li class="${g.choir ? "ready" : ""}">Choir conductor with a street name of 40, the flood report, and the pumps or the whistleblower: drown OkLin.</li>
      <li class="${g.assembly ? "ready" : ""}">Assembly speaker with £150k and a street name of 60: run the city.</li>
      <li class="${g.root ? "ready" : ""}">Tech 120 (with chrome or gear), a data den, and a voice in the wires: take root.</li>
      <li class="${g.owner ? "ready" : ""}">Worth £1.5 million: buy the skyline.</li>
      <li class="${g.police ? "ready" : ""}">Untouchable in the Civic Police, with Harrow's ledger or £100k for the captains: take the badge. (Kind enough, and you could clean it up instead.)</li>
      <li class="${g.agent ? "ready" : ""}">OkLin field agent, vice president or better, twelve operations done: run Special Projects.</li>
      <li class="${g.kingpin ? "ready" : ""}">1,200 units sold, three fronts, your own cook, and muscle behind you: own the drug trade.</li>
      <li class="${g.saint ? "ready" : ""}">Kind to the bone (75), a street name of 60, £30k given away: become the Saint of the Sump.</li>
      <li class="${g.butcher ? "ready" : ""}">Cruel to the bone (-75), a street name of 60, four crew: rule Varn by fear.</li>
    </ul>
    <p class="meta">You don't have to pick one. You don't have to pick any.</p>
    ${book ? `<h4>Last week</h4><table class="nums wide"><tr><th></th><th>Cash</th><th>Worth</th></tr>${book}</table>` : ""}`);
}

function bagDialog() {
  const s = State.v;
  const ids = Object.keys(s.inv).filter(id => s.inv[id] > 0);
  if (!ids.length) return Dialog.open("Your bag", `<p>A lighter, a tram pass, a receipt for noodles. Nothing useful.</p>
    <p class="meta">Buy things at the market under the flyover.</p>`);
  const group = (kind, title) => {
    const rows = ids.filter(id => ITEMS[id].kind === kind).map(id => {
      const I = ITEMS[id];
      const use = I.kind === "use" && id !== "fakeid" ? ` <button data-use="${id}">${id === "book" || I.teach ? "Read" : "Use"}</button>${I.teach ? ` <small>(chapter ${((s.pages || {})[id] || 0) + 1} of 5)</small>` : ""}`
        : I.kind === "drug" ? ` <button data-use="${id}">Take one</button>` : "";
      const worth = I.kind === "drug" ? ` <small>(street ${gbp(I.street)} each)</small>` : "";
      return `<li><b>${I.name}</b> ×${s.inv[id]}${worth}${use}<br><small>${I.desc}</small></li>`;
    }).join("");
    return rows ? `<h4>${title}</h4><ul class="bag">${rows}</ul>` : "";
  };
  Dialog.open("Your bag", group("drug", "Stock") + group("chem", "Chemicals") + group("use", "Supplies") + group("gear", "Gear") +
    group("food", "Food (one eaten each night)") + group("drink", "Drink (one each night)") + group("home", "At home") +
    `<p class="meta">${s.holdings.length ? "Your stock is kept at your businesses, so it's not on you when the police stop you. Unless you're out dealing it." : "You don't own anywhere to keep stock, so it's all in your pockets. The police will find it."}</p>`);
}

function useItem(id) {
  const s = State.v;
  if (!have(s, id)) return;
  if (ITEMS[id].kind === "drug") return useDrug(id);
  if (ITEMS[id].teach) return readManual(id);
  if (id === "burner" && s.burnDay === s.day) {
    bagDialog();
    document.getElementById("dlg-body").insertAdjacentHTML("afterbegin", `<p class="hand">You already burned a phone today. A second one in the same day is the kind of pattern they look for.</p>`);
    return;
  }
  take(s, id, 1);
  let msg = "";
  if (id === "pills") { heal(s, 12); msg = "Two painkillers, a strip of plasters and a lie-down. +12 health."; }
  if (id === "book") { cheer(s, 12); msg = pick(["A detective, a dead councillor, a twist you saw coming and enjoyed anyway.", "A romance on a riverboat. You read it in one go and don't tell anyone.", "A history of Varn before the flood. There were beaches."]) + " (+12 mood)"; }
  if (id === "medkit") { heal(s, 25); msg = "You staple yourself back together. +25 health."; }
  if (id === "burner") { s.burnDay = s.day; addCase(s, -6); heat(s, -3); msg = "You make three calls, then drop it off the tram bridge. Your file gets a little thinner."; }
  drawSidebar(); Save.auto();
  bagDialog();
  document.getElementById("dlg-body").insertAdjacentHTML("afterbegin", `<p class="hand">${msg}</p>`);
}

function whoDialog() {
  const s = State.v;
  s.whoNew = 0; drawSidebar(); Save.auto();
  const groups = {};
  for (const k in WHO) (groups[WHO[k].group] = groups[WHO[k].group] || []).push(k);
  const total = Object.keys(WHO).length, known = Object.keys(WHO).filter(k => s.met[k]).length;
  const secrets = Object.keys(WHO).filter(k => s.met[k] && WHO[k].when(s)).length;
  let html = `<p class="meta">${known} of ${total} known. ${secrets} secret${secrets === 1 ? "" : "s"} uncovered.</p>`;
  for (const g in groups) {
    html += `<h4>${g}</h4>`;
    const hidden = groups[g].filter(k => !s.met[k]).length;
    html += groups[g].filter(k => s.met[k]).map(k => {
      const W = WHO[k];
      const open = W.when(s);
      return `<div class="who-entry"><b>${W.name}</b><br><small>${W.role}</small>
        <p>${W.text}</p><p><i>Wants:</i> ${W.wants}</p>
        ${open ? `<p class="secret"><span class="stamp sm">secret</span> ${W.secret}</p>` : `<p class="meta">There's more to know. ${W.hint}</p>`}</div>`;
    }).join("");
    if (hidden) html += `<div class="who-entry locked">??? <small>${hidden} more you haven't met yet.</small></div>`;
  }
  if (s.crew.length) {
    html += `<h4>Your people</h4>` + s.crew.map(c => `<div class="who-entry"><b>${esc(c.name)}</b><br><small>${SKILLS[c.skill].name} ${c.lvl * 10}, ${jobName(s, c)}, ${gbp(c.wage)} a day</small>
      <p>${cap(c.quirk)}. Loyalty ${c.loyalty} out of 100.</p></div>`).join("");
  }
  Dialog.open("Who's Who in Varn", html);
}

function settingsDialog() {
  const cur = Pics.folder();
  const rows = Object.keys(Pics.sets).map(id => {
    const set = Pics.sets[id];
    const active = id === cur;
    return `<li class="${active ? "active" : ""}">
      <button data-img-folder="${esc(id)}" ${active ? "disabled" : ""}>${active ? "Active" : "Use"}</button>
      <span><b>${esc(set.label)}</b><br><small>${esc(set.desc)}</small></span>
    </li>`;
  }).join("");
  Dialog.open("Settings", `
    <h4>Image folder</h4>
    <ul class="settings-list">${rows}</ul>
    <p class="meta">Changes take effect right away and stay saved in this browser.</p>`);
}

function creditsDialog() {
  const cur = Pics.sets[Pics.folder()];
  const base = cur.dir === "img" ? Promise.resolve([]) : fetch("img/credits.json").then(r => r.json()).catch(() => []);
  Promise.all([fetch(cur.dir + "/credits.json").then(r => r.json()), base]).then(([own, fallback]) => {
    // photos this folder doesn't have come from img/, so credit those too
    const list = own.concat(fallback.filter(c => !own.some(o => o.key === c.key)));
    const rows = list.map(c => `<li><b>${esc(c.key)}</b>: <a href="${esc(c.page)}" target="_blank" rel="noopener">${esc(c.title)}</a>, by ${esc(c.artist)} (${esc(c.license)})</li>`).join("");
    Dialog.open("Who made this", creditsText() + `<h4>Photographs (${esc(cur.label)})</h4><ul class="credits">${rows}</ul>`);
  }).catch(() => Dialog.open("Who made this", creditsText() + "<p>See CREDITS.md for the photographers.</p>"));
}

function creditsText() {
  return `
  <p>Sodium Lights is a text management game in the Twine and SugarCube tradition.</p>
  <h4>How it was made</h4>
  <p>The engine is about 250 lines of plain JavaScript, written for this game, no frameworks.
  The pictures are real photographs of real streets, taken by the people credited below and
  shared under free licences. No image in this game was generated.</p>
  <p>The first draft of the code and text was written with an AI assistant (Claude), working to a
  written style guide (STYLE.md) and a checklist that rejects the usual machine tells. We say so
  here because pretending otherwise would be the least human thing in the game. Every line is
  meant to be rewritten by a person, and the repo history shows who changed what.</p>`;
}

document.addEventListener("click", (e) => {
  const t = e.target;
  if (t.id === "nav-back") Engine.back();
  else if (t.id === "nav-fwd") Engine.forward();
  else if (t.id === "nav-saves") savesDialog();
  else if (t.id === "nav-settings") settingsDialog();
  else if (t.id === "nav-ledger") ledgerDialog();
  else if (t.id === "nav-credits") creditsDialog();
  else if (t.id === "nav-bag") bagDialog();
  else if (t.id === "nav-who") whoDialog();
  else if (t.id === "nav-people") peopleDialog();
  else if (t.dataset.imgFolder) { Pics.setFolder(t.dataset.imgFolder); settingsDialog(); }
  else if (t.dataset.use) useItem(t.dataset.use);
  else if (t.id === "nav-restart") Dialog.ask("Start over?", "The autosave goes too. Saved slots stay.", "Start over", () => Engine.restart());
  else if (t.dataset.yes) { const f = Dialog.pending; Dialog.pending = null; Dialog.close(); if (f) f(); }
  else if (t.id === "dlg-close" || t.id === "dialog") Dialog.close();
  else if (t.dataset.save) { if (!Save.save(t.dataset.save)) return Dialog.open("Saves", "<p>This browser won't let the game save here.</p>"); savesDialog(); }
  else if (t.dataset.load) { const ok = Save.load(t.dataset.load); if (ok) Dialog.close(); else Dialog.open("Saves", "<p>That save is damaged.</p>"); }
  else if (t.dataset.erase) { const slot = t.dataset.erase; Dialog.ask("Erase slot " + slot + "?", "It won't come back.", "Erase it", () => { Save.erase(slot); savesDialog(); }); }
});
document.addEventListener("keydown", (e) => { if (e.key === "Escape") Dialog.close(); });
