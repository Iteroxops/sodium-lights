/* Sodium Lights: difficulty you can turn up or down, and a stat editor.
 * The knobs live in this browser (not in a save), so they apply to every game.
 * Every stat the player sees is on a 0-100 scale; this file also turns
 * "(Charm, need 9)" style labels into a plain chance of success.
 * Loaded last.
 */
"use strict";

const TUNE_KEY = "sodium-lights:tuning";
/* Defaults are the "harder" game. "Classic" is how it played before. */
const TUNE_SPEC = {
  dc:     { label: "Skill checks harder by", unit: "", min: 0, max: 40, step: 5, def: 10, classic: 0,
            help: "Added to every target. 10 is about one dice point." },
  income: { label: "Money you earn", unit: "%", min: 40, max: 150, step: 5, def: 80, classic: 100,
            help: "Every payment that comes in: jobs, wages, sales, takings." },
  takings:{ label: "Business takings", unit: "%", min: 40, max: 150, step: 5, def: 85, classic: 100,
            help: "On top of the money setting, for businesses only." },
  price:  { label: "Prices", unit: "%", min: 50, max: 200, step: 5, def: 125, classic: 100,
            help: "Rent, bills, the shop, businesses, chrome, furniture, wheels, training." },
  learn:  { label: "Learning speed", unit: "%", min: 30, max: 200, step: 5, def: 70, classic: 100,
            help: "How fast skills go up from practice, work, books and teachers." },
  police: { label: "Police attention", unit: "%", min: 30, max: 200, step: 5, def: 125, classic: 100,
            help: "How often you get stopped." },
  heat:   { label: "Heat you draw", unit: "%", min: 30, max: 200, step: 5, def: 125, classic: 100,
            help: "How much attention each risky thing draws." },
};
const TUNE_RAW = (() => {
  const out = {};
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(TUNE_KEY) || "{}"); } catch (e) { saved = {}; }
  for (const k in TUNE_SPEC) out[k] = typeof saved[k] === "number" ? saved[k] : TUNE_SPEC[k].def;
  return out;
})();
const TUNING = {};
function applyTuning() {
  TUNING.dc = TUNE_RAW.dc / 10;
  for (const k of ["income", "takings", "price", "learn", "police", "heat"]) TUNING[k] = TUNE_RAW[k] / 100;
  applyPrices();
  try { localStorage.setItem(TUNE_KEY, JSON.stringify(TUNE_RAW)); } catch (e) { /* private mode */ }
}

/* Prices: scale the price tables from their original values. */
const PRICE_TABLES = [
  [HOMES, "rent"], [HOLDINGS, "cost"], [CHROME, "cost"], [FURN, "cost"], [VEHICLES, "cost"], [ITEMS, "buy"],
];
const PRICE_BASE = PRICE_TABLES.map(([T, f]) => Object.fromEntries(Object.keys(T).map(k => [k, T[k][f]])));
const BILLS_BASE = Object.assign({}, BILLS);
function applyPrices() {
  PRICE_TABLES.forEach(([T, f], i) => {
    for (const k in T) if (typeof PRICE_BASE[i][k] === "number") T[k][f] = Math.round(PRICE_BASE[i][k] * TUNING.price);
  });
  for (const k in BILLS_BASE) BILLS[k] = Math.round(BILLS_BASE[k] * TUNING.price);
}

const _moneyT = money;
money = function (s, n) { _moneyT(s, n > 0 ? Math.round(n * TUNING.income) : n); };
const _heatT = heat;
heat = function (s, n) { _heatT(s, n > 0 ? n * TUNING.heat : n); };
TAKE_MODS.push(() => TUNING.takings);
STOP_MODS.push(() => TUNING.police);

/* Subdermal plating: a quarter less damage, instead of extra health. */
const _hurtT = hurt;
hurt = function (s, n, by) {
  if ((s.chrome || []).includes("plate")) n = Math.round(n * 0.75);
  return _hurtT(s, n, by);
};

applyTuning();

/* ============ labels: "need 9" becomes a chance ============ */
Engine.hooks.afterRender.push(() => {
  const s = State.v, el = document.getElementById("passage");
  if (!s.origin || !el) return;
  const re = /\b(Tech|Muscle|Charm|Cunning), need (\d+)/g;
  if (!re.test(el.innerHTML)) return;
  el.innerHTML = el.innerHTML.replace(re, (m, name, dc) => {
    const k = name.toLowerCase();
    return `${name} ${P100(skill(s, k))}, ${odds(s, k, +dc)}% chance`;
  });
});

/* ============ old saves: move to the 0-100 scales ============ */
INITIAL.scale100 = true;
const _migrateT = Engine.migrate;
Engine.migrate = function (s) {
  if (!s.scale100) {
    const old = [0, 15, 40, 75, 120];
    for (const k in s.skills) {
      if (s.skills[k] <= 12) {
        const lvl = s.skills[k], xp = (s.xp && s.xp[k]) || 0;
        s.skills[k] = Math.min(100, lvl * 10 + Math.min(9, Math.floor(xp / Math.max(1, lvl * 3) * 10)));
      }
    }
    for (const f in s.fac) s.fac[f].st = clamp(Math.round(s.fac[f].st * 100 / old[4]), -100, 100);
    s.maxHealth = 100; s.health = Math.min(s.health, 100);
    s.scale100 = true;
  }
  _migrateT(s);
};

/* ============ Settings: difficulty and a stat editor ============ */
function tuneRow(k) {
  const T = TUNE_SPEC[k], v = TUNE_RAW[k];
  return `<li class="tune"><label><b>${T.label}</b> <span id="tv-${k}">${v}${T.unit}</span><br>
    <input type="range" data-tune="${k}" min="${T.min}" max="${T.max}" step="${T.step}" value="${v}"></label>
    <small>${T.help} Normal: ${T.def}${T.unit}.</small></li>`;
}
const STAT_FIELDS = [
  ["cash", "Cash (£)", s => Math.round(s.cash), (s, v) => { s.cash = v; }, -100000, 100000000],
  ["health", "Health", s => s.health, (s, v) => { s.health = v; }, 1, 100],
  ["fun", "Mood", s => Math.round(s.fun), (s, v) => { s.fun = v; }, 0, 100],
  ["heat", "Heat", s => Math.round(s.heat), (s, v) => { s.heat = v; }, 0, 100],
  ["rep", "Street name", s => repN(s), (s, v) => { s.rep = v; }, 0, 100],
  ["moral", "Conscience (0 monster, 100 saint)", s => moral100(s), (s, v) => { s.moral = v * 2 - 100; }, 0, 100],
  ["case", "Police file", s => Math.round(s.case), (s, v) => { s.case = v; }, 0, 100],
  ["addict", "Habit", s => Math.round(s.addict), (s, v) => { s.addict = v; }, 0, 100],
  ...Object.keys(SKILLS).map(k => [`sk-${k}`, SKILLS[k].name, s => Math.round(s.skills[k]), (s, v) => { s.skills[k] = v; }, 0, 100]),
  ...Object.keys(FACTIONS).map(f => [`fac-${f}`, `Standing: ${FACTIONS[f].name}`, s => Math.round(s.fac[f].st), (s, v) => {
    s.fac[f].st = v; let r = 0; for (let i = 0; i < RANK_AT.length; i++) if (v >= RANK_AT[i]) r = i; s.fac[f].rank = r; }, -100, 100]),
];
function statEditorHTML() {
  const s = State.v;
  if (!s.origin) return `<p class="meta">Start a game to edit your stats.</p>`;
  return `<table class="nums wide stat-edit">${STAT_FIELDS.map(([id, label, get, , lo, hi]) =>
    `<tr><td>${label}</td><td><input type="number" data-stat="${id}" min="${lo}" max="${hi}" value="${get(s)}"></td></tr>`).join("")}</table>
    <p><button id="stats-apply">Apply</button> <span id="stats-msg" class="meta"></span></p>`;
}
const _settingsT = settingsDialog;
settingsDialog = function () {
  _settingsT();
  document.getElementById("dlg-body").insertAdjacentHTML("beforeend", `
    <h4>Difficulty</h4>
    <p class="meta">These apply to every game in this browser, straight away.</p>
    <ul class="settings-list tune-list">${Object.keys(TUNE_SPEC).map(tuneRow).join("")}</ul>
    <p><button id="tune-normal">Normal (harder)</button> <button id="tune-classic">Classic (easier)</button></p>
    <h4>Edit your stats</h4>
    <p class="meta">For testing. Everything is on a 0-100 scale except cash. Standing goes below 0 when a faction hates you.</p>
    ${statEditorHTML()}`);
};
function setTune(preset) {
  for (const k in TUNE_SPEC) TUNE_RAW[k] = TUNE_SPEC[k][preset];
  applyTuning(); settingsDialog(); if (State.v.origin) Engine.render();
}
document.addEventListener("input", e => {
  const k = e.target.dataset && e.target.dataset.tune;
  if (!k) return;
  TUNE_RAW[k] = +e.target.value;
  document.getElementById("tv-" + k).textContent = TUNE_RAW[k] + TUNE_SPEC[k].unit;
  applyTuning();
});
document.addEventListener("change", e => { if (e.target.dataset && e.target.dataset.tune && State.v.origin) Engine.render(); });
document.addEventListener("click", e => {
  const id = e.target.id;
  if (id === "tune-normal") setTune("def");
  else if (id === "tune-classic") setTune("classic");
  else if (id === "stats-apply") {
    const s = State.v;
    for (const [fid, , , set, lo, hi] of STAT_FIELDS) {
      const inp = document.querySelector(`[data-stat="${fid}"]`);
      if (!inp || inp.value === "") continue;
      set(s, clamp(Math.round(+inp.value), lo, hi));
    }
    Save.auto(); Engine.render();
    document.getElementById("stats-msg").textContent = "Done.";
  }
});
