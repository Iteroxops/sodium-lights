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
  skills: { tech: 1, muscle: 1, charm: 1, cunning: 1 },
  xp: { tech: 0, muscle: 0, charm: 0, cunning: 0 },
  home: "bunk",
  holdings: [], crew: [], recruits: [], chrome: [],
  fac: { corp: { st: 0, rank: 0 }, tally: { st: 0, rank: 0 }, choir: { st: 0, rank: 0 }, assembly: { st: 0, rank: 0 } },
  shares: 0, price: 240, priceWas: 240,
  flags: {}, done: {}, cooldown: {}, jobDay: {},
  out: [], report: [], back: "Street", sel: null,
  ending: null, nextId: 1, ledger: [],
};

/* ---------- small helpers ---------- */
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const yen = (n) => "¥" + Math.round(n).toLocaleString("en-GB");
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
function skill(s, k) { return s.skills[k] + chromeBonus(s, k); }

/* Skill + 2d6 vs a number. Shown to the player like a tabletop roll,
 * because hiding the dice makes it feel like the game is cheating. */
function check(s, k, dc, bonus) {
  bonus = bonus || 0;
  const a = d6(), b = d6();
  const total = skill(s, k) + a + b + bonus;
  const ok = total >= dc;
  const line = `<span class="roll ${ok ? "ok" : "bad"}">${SKILLS[k].name} ${skill(s, k)}${bonus ? " +" + bonus : ""} + [${a}][${b}] = ${total} vs ${dc}: ${ok ? "made it" : "missed"}</span>`;
  return { ok, total, margin: total - dc, line };
}

function train(s, k, n) {
  if (s.skills[k] >= 10) return;
  s.xp[k] += n;
  const need = s.skills[k] * 3;
  if (s.xp[k] >= need) {
    s.xp[k] -= need;
    s.skills[k]++;
    say(s, `<p class="up">Your ${SKILLS[k].name} goes up to ${s.skills[k]}.</p>`);
  }
}

/* ---------- stats ---------- */
function money(s, n) {
  s.cash += n;
  if (n > 0) s.earned += n;
}
function hurt(s, n) {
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
  F.st = clamp(F.st + n, -100, 150);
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
  return s.cash - s.debt + h + s.shares * s.price;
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
function manager(s, h) { return s.crew.find(c => c.job === "h" + h.id); }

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
  return H.base * (1 + 0.5 * (h.level - 1)) * mult * (h.dirty ? 1.7 : 1);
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
    wage: 12 + lvl * lvl * 3, loyalty: 55, quirk: pick(CREW_QUIRK), job: "idle",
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
    say(s, `<p>${pick(WIN_LINES)} ${yen(pay)} lands in your account.${r.margin >= 3 ? " A little extra, for doing it clean." : ""}</p>`);
    standing(s, c.fac, c.st);
    for (const f in c.hurts || {}) standing(s, f, -c.hurts[f]);
    if (c.flag) { s.flags[c.flag] = true; s.done[c.title] = true; }
    else s.cooldown[c.title] = s.day + 3;
    train(s, k, 2);
  } else {
    heat(s, Math.ceil(c.heat * 1.5) + 2);
    standing(s, c.fac, -2);
    let line = pick(LOSE_LINES);
    if (k === "muscle") line += ` It costs you ${hurt(s, rnd(8, 18))} health.`;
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
    owner: netWorth(s) >= 2500000,
  };
}

Engine.guard = (s, dest) => {
  if (s.ending) return "Ending";
  if (s.health <= 0) { s.ending = "dead"; return "Ending"; }
  if (s.heat >= 100) {
    if (!s.flags.bailedOut && (s.fac.corp.rank >= 3 || s.fac.tally.rank >= 3 || s.fac.assembly.rank >= 3)) {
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
    const name = HOLDINGS[h.type].name;
    if (h.closed > 0) { h.closed--; R.push(["line", `${name}: shut by the inspectors. ${h.closed ? h.closed + " more day(s)." : "Opens tomorrow."}`]); continue; }
    if (!canRun(s, h)) { R.push(["bad", `${name}: nobody who knows how to run it. Made nothing.`]); continue; }
    const take = Math.round(holdingTake(s, h) * (0.8 + Math.random() * 0.4));
    const upkeep = Math.round(HOLDINGS[h.type].base * 0.15 * h.level);
    gross += take - upkeep;
    R.push(["line", `${name}${h.level > 1 ? " (level " + h.level + ")" : ""}: took ${yen(take)}, cost ${yen(upkeep)} to keep running.`]);
    if (h.dirty) {
      heat(s, 3);
      if (s.fac.tally.rank < 3) {
        const cut = Math.round(take * 0.15);
        gross -= cut;
        R.push(["line", `  The Tallymen take their ${yen(cut)} cut of the dirty side.`]);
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
      R.push(["line", `${c.name} hustled up ${yen(t)}.`]);
    }
  }
  if (wages) {
    s.cash -= wages;
    R.push(["line", `Crew wages: ${yen(wages)}.`]);
    for (const c of s.crew) c.loyalty = clamp(c.loyalty + (s.cash >= 0 ? 1 : -15), 0, 100);
  }

  // rent
  if (H.rent) {
    if (s.cash >= H.rent) { s.cash -= H.rent; R.push(["line", `Rent on ${H.name}: ${yen(H.rent)}.`]); }
    else { s.home = "bunk"; R.push(["bad", `You couldn't make rent. Your things are on the pavement. Back to the Sump.`]); }
  }
  heal(s, HOMES[s.home].daily);
  rep(s, HOMES[s.home].rep * 0.2);

  // debt
  if (s.debt > 0) {
    const i = Math.ceil(s.debt * 0.05);
    s.debt += i;
    R.push(["bad", `Interest on your Tallymen debt: ${yen(i)}. You owe ${yen(s.debt)}.`]);
  }

  // shares
  s.priceWas = s.price;
  const drift = (s.flags.charter ? -0.01 : 0.004) - (s.fac.choir.rank >= 3 ? 0.006 : 0);
  s.price = Math.max(20, Math.round(s.price * (1 + drift + (Math.random() - 0.5) * 0.12)));
  if (s.shares) {
    const div = Math.round(s.shares * s.price * 0.002);
    money(s, div);
    R.push(["line", `OkLin dividend: ${yen(div)}. Share price ${yen(s.price)} (${s.price >= s.priceWas ? "up" : "down"}).`]);
  }

  // heat cools
  const cool = 5 + (s.fac.assembly.rank >= 2 ? 2 : 0) + (s.fac.corp.rank >= 2 ? 1 : 0);
  heat(s, -cool);

  // new faces at the bar every few days
  if (s.day % 3 === 0 || !s.recruits.length) refreshRecruits(s);

  if (s.cash < 0) R.push(["bad", `You're ${yen(-s.cash)} in the red. The crew notices.`]);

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
  if (s.heat >= 50 && Math.random() * 100 < s.heat - 35) return "Ev_raid";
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
  { p: "Ev_sick", cond: s => s.home === "bunk" || s.health < 50 },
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
];

/* ============================================================
 * UI: sidebar, dialogs
 * ============================================================ */

function bar(v, max, cls) {
  const w = clamp(Math.round(v / max * 100), 0, 100);
  return `<span class="bar ${cls}"><i style="width:${w}%"></i></span>`;
}

function drawSidebar() {
  const s = State.v;
  const el = document.getElementById("stats");
  if (!s.origin) { el.innerHTML = `<p class="meta">Nobody knows you yet.</p>`; return; }
  const sk = Object.keys(SKILLS).map(k => {
    const b = chromeBonus(s, k);
    return `<tr><td>${SKILLS[k].name}</td><td>${s.skills[k]}${b ? `<sup>+${b}</sup>` : ""}</td></tr>`;
  }).join("");
  el.innerHTML = `
    <p class="who">${esc(s.name)}<br><small>${tier(s)} · ${HOMES[s.home].name}</small></p>
    <p class="when">Day ${s.day}, ${SLOTS[Math.min(s.slot, 2)].toLowerCase()}</p>
    <table class="nums">
      <tr><td>Cash</td><td class="${s.cash < 0 ? "neg" : ""}">${yen(s.cash)}</td></tr>
      ${s.debt ? `<tr><td>Debt</td><td class="neg">${yen(s.debt)}</td></tr>` : ""}
      <tr><td>Health</td><td>${s.health}/${s.maxHealth}</td></tr>
      <tr><td colspan="2">${bar(s.health, s.maxHealth, "hp")}</td></tr>
      <tr><td>Heat</td><td>${Math.round(s.heat)}</td></tr>
      <tr><td colspan="2">${bar(s.heat, 100, "heat")}</td></tr>
      <tr><td>Street name</td><td>${repN(s)}</td></tr>
    </table>
    <table class="nums skills">${sk}</table>`;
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
    return `<tr><td>${cap(FACTIONS[f].name)}</td><td>${FACTIONS[f].ranks[F.rank]}</td><td>${Math.round(F.st)}</td></tr>`;
  }).join("");
  const hold = s.holdings.length ? s.holdings.map(h => `<li>${HOLDINGS[h.type].name}, level ${h.level}${h.dirty ? " <span class=\"stamp sm\">dirty</span>" : ""}</li>`).join("") : "<li>Nothing yet.</li>";
  const crew = s.crew.length ? s.crew.map(c => `<li>${esc(c.name)} (${SKILLS[c.skill].name} ${c.lvl}), ${jobName(s, c)}</li>`).join("") : "<li>Just you.</li>";
  const chrome = s.chrome.length ? s.chrome.map(id => CHROME[id].name).join(", ") : "none, you're all meat";
  const g = goals(s);
  const book = s.ledger.slice(0, 7).map(l => `<tr><td>Day ${l.day}</td><td>${yen(l.cash)}</td><td>${yen(l.worth)}</td></tr>`).join("");
  Dialog.open("Ledger", `
    <p class="hand">${esc(s.name)}. ${ORIGINS[s.origin].name}. Day ${s.day}.</p>
    <p>Worth on paper: <b>${yen(netWorth(s))}</b> (${tier(s)}). Earned all told: ${yen(s.earned)}.</p>
    <h4>Who knows you</h4><table class="nums wide">${facs}</table>
    <h4>What you own</h4><ul>${hold}</ul>
    ${s.shares ? `<p>${s.shares} OkLin shares at ${yen(s.price)}.</p>` : ""}
    <h4>Who works for you</h4><ul>${crew}</ul>
    <h4>Chrome</h4><p>${chrome}</p>
    <h4>The way up</h4>
    <ul class="goals">
      <li class="${g.corp ? "ready" : ""}">OkLin board member holding 600+ shares: take the chair.</li>
      <li class="${g.tally ? "ready" : ""}">Tallymen underboss with three businesses, and Fennick gone or three heavies on payroll: take Sept's chair.</li>
      <li class="${g.choir ? "ready" : ""}">Choir conductor with a street name of 40, the flood report, and the pumps or the whistleblower: drown OkLin.</li>
      <li class="${g.assembly ? "ready" : ""}">Assembly speaker with ¥150k and a street name of 60: run the city.</li>
      <li class="${g.root ? "ready" : ""}">Tech 12, a data den, and a voice in the wires: take root.</li>
      <li class="${g.owner ? "ready" : ""}">Worth ¥2.5 million: buy the skyline.</li>
    </ul>
    <p class="meta">You don't have to pick one. You don't have to pick any.</p>
    ${book ? `<h4>Last week</h4><table class="nums wide"><tr><th></th><th>Cash</th><th>Worth</th></tr>${book}</table>` : ""}`);
}

function creditsDialog() {
  fetch("img/credits.json").then(r => r.json()).then(list => {
    const rows = list.map(c => `<li><b>${esc(c.key)}</b>: <a href="${esc(c.page)}" target="_blank" rel="noopener">${esc(c.title)}</a>, by ${esc(c.artist)} (${esc(c.license)})</li>`).join("");
    Dialog.open("Who made this", creditsText() + `<h4>Photographs</h4><ul class="credits">${rows}</ul>`);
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
  else if (t.id === "nav-ledger") ledgerDialog();
  else if (t.id === "nav-credits") creditsDialog();
  else if (t.id === "nav-restart") Dialog.ask("Start over?", "The autosave goes too. Saved slots stay.", "Start over", () => Engine.restart());
  else if (t.dataset.yes) { const f = Dialog.pending; Dialog.pending = null; Dialog.close(); if (f) f(); }
  else if (t.id === "dlg-close" || t.id === "dialog") Dialog.close();
  else if (t.dataset.save) { if (!Save.save(t.dataset.save)) return Dialog.open("Saves", "<p>This browser won't let the game save here.</p>"); savesDialog(); }
  else if (t.dataset.load) { const ok = Save.load(t.dataset.load); if (ok) Dialog.close(); else Dialog.open("Saves", "<p>That save is damaged.</p>"); }
  else if (t.dataset.erase) { const slot = t.dataset.erase; Dialog.ask("Erase slot " + slot + "?", "It won't come back.", "Erase it", () => { Save.erase(slot); savesDialog(); }); }
});
document.addEventListener("keydown", (e) => { if (e.key === "Escape") Dialog.close(); });
