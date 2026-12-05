/* Sodium Lights: things around the game rather than in it.
 * Save codes you can carry between computers, a notebook of what to do next,
 * a map of Varn, and the sound of rain. Loaded after events.js.
 */
"use strict";

/* ============================================================
 * Save codes
 * A save is packed into one line of text. Copy it on one computer,
 * paste it on another. Compressed when the browser can.
 * ============================================================ */
const b64 = {
  fromBytes(bytes) { let s = ""; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s); },
  toBytes(str) { const bin = atob(str); const out = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i); return out; },
};
async function packCode() {
  const json = JSON.stringify(Save.pack());
  const raw = new TextEncoder().encode(json);
  if (typeof CompressionStream === "function") {
    const buf = await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer();
    return "SL1:" + b64.fromBytes(new Uint8Array(buf));
  }
  return "SL0:" + b64.fromBytes(raw);
}
async function unpackCode(code) {
  code = (code || "").replace(/\s+/g, "");
  const m = code.match(/^SL([01]):(.+)$/);
  if (!m) throw new Error("That doesn't look like a Sodium Lights save code. It should start with SL1: or SL0:.");
  let bytes = b64.toBytes(m[2]);
  if (m[1] === "1") {
    if (typeof DecompressionStream !== "function") throw new Error("This browser can't open compressed codes. Try a newer one.");
    bytes = new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
  }
  const d = JSON.parse(new TextDecoder().decode(bytes));
  if (!d || !d.v || !d.v.origin) throw new Error("The code opened, but there's no game inside it.");
  return d;
}
function loadPacked(d) {
  State.v = Object.assign(clone(Engine.initial), d.v);
  if (Engine.migrate) Engine.migrate(State.v);
  State.history = []; State.index = -1;
  Engine.go(d.passage || "Street");
}

const _savesX = savesDialog;
savesDialog = function () {
  _savesX();
  const s = State.v;
  document.getElementById("dlg-body").insertAdjacentHTML("beforeend", `
    <h4>Move a game to another computer</h4>
    <p class="meta">Make a code here, then paste it into Saves on the other computer (or in the artifact). The code is the whole game, so keep it somewhere safe.</p>
    <p>${s.origin ? `<button id="code-make">Make a save code</button> <button id="code-file">Download as a file</button>` : `<span class="meta">Start a game first to make a code.</span>`}</p>
    <textarea id="code-box" class="code-box" rows="4" spellcheck="false" placeholder="Paste a save code here"></textarea>
    <p><button id="code-copy">Copy</button> <button id="code-load">Load this code</button>
      <label class="file-btn"><input type="file" id="code-upload" accept=".txt,text/plain" hidden><span>Open a save file</span></label>
      <span id="code-msg" class="meta"></span></p>`);
};
function codeMsg(t, bad) { const m = document.getElementById("code-msg"); if (m) { m.textContent = t; m.className = bad ? "neg" : "meta"; } }
async function tryLoadCode(text) {
  try {
    const d = await unpackCode(text);
    Dialog.ask("Load this game?", `${esc(d.v.name || "Someone")}, day ${d.v.day}. This replaces the game you're playing now (your save slots stay as they are).`, "Load it", () => { loadPacked(d); Dialog.close(); });
  } catch (e) { codeMsg(e.message, true); }
}
document.addEventListener("click", async (e) => {
  const id = e.target.id;
  if (id === "code-make") {
    const box = document.getElementById("code-box");
    box.value = await packCode(); box.select();
    codeMsg(`${Math.round(box.value.length / 1024)} KB. Copy it, or select it and copy by hand.`);
  } else if (id === "code-copy") {
    const box = document.getElementById("code-box");
    if (!box.value) return codeMsg("Make a code first, or paste one in.", true);
    box.select();
    try { await navigator.clipboard.writeText(box.value); codeMsg("Copied."); }
    catch (err) { try { document.execCommand("copy"); codeMsg("Copied."); } catch (e2) { codeMsg("Your browser won't let me copy. Select the text and copy it yourself.", true); } }
  } else if (id === "code-load") {
    tryLoadCode(document.getElementById("code-box").value);
  } else if (id === "code-file") {
    const code = await packCode(), s = State.v;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([code], { type: "text/plain" }));
    a.download = `sodium-lights-${(s.name || "save").replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-day${s.day}.txt`;
    document.body.appendChild(a); a.click(); a.remove();
    codeMsg("Downloading. If nothing happens, use the code instead.");
  }
});
document.addEventListener("change", (e) => {
  if (e.target.id !== "code-upload" || !e.target.files[0]) return;
  e.target.files[0].text().then(t => { document.getElementById("code-box").value = t.trim(); tryLoadCode(t); });
});

/* ============================================================
 * The notebook: what you're in the middle of, and what's next
 * ============================================================ */
const mid = n => n.replace(/^The /, "the ");
const placeAt = p => { const k = Object.keys(REGIONS).find(r => REGIONS[r].places.includes(p)); return k ? mid(REGIONS[k].name) : "somewhere"; };
const muscleCrew = s => s.crew.filter(c => c.skill === "muscle").length;
const yes = b => b ? 1 : 0;
/* Each way to the top, broken into parts you can measure. [label, have, need] */
const WAYS = {
  corp: { name: "OkLin's chair", hint: "Take jobs from Ms. Abara (the Drowned Lamp, or OkLin's tower) to climb OkLin. Buy shares at a share terminal in Kettle Row or Glassline.",
    parts: s => [["OkLin rank", s.fac.corp.rank, 4], ["OkLin shares", s.shares, 600]] },
  tally: { name: "Grandmother Sept's chair", hint: "Fennick's jobs climb the Tallymen. Own three businesses. Either deal with Fennick, or hire three crew who are good with their fists.",
    parts: s => [["Tallymen rank", s.fac.tally.rank, 4], ["Businesses", s.holdings.length, 3], ["Fennick gone, or heavies on the payroll", s.flags.fennickGone ? 3 : muscleCrew(s), 3]] },
  choir: { name: "Drown OkLin", hint: "Pip's jobs climb the Choir, and lead to the flood report and the pumps. You'll need a street name people trust.",
    parts: s => [["Choir rank", s.fac.choir.rank, 4], ["Street name", repN(s), 40], ["The flood report", yes(s.flags.haveReport), 1], ["The pumps or the whistleblower", yes(s.flags.pumpsFree || s.flags.whistle), 1]] },
  assembly: { name: "Speaker of Varn", hint: "Dami's jobs (the Drowned Lamp, or the Assembly chamber in Uptown) climb the Assembly. Then come with £150k and a good name.",
    parts: s => [["Assembly rank", s.fac.assembly.rank, 4], ["Cash", Math.round(s.cash), 150000], ["Street name", repN(s), 60]] },
  root: { name: "Take root", hint: "Get your Tech high: practice, lessons, chrome and a deck all count. A voice in the wires talks to good hackers at night. Own a data den.",
    parts: s => [["Tech", P100(skill(s, "tech")), 120], ["The voice in the wires", yes(s.flags.ghost), 1], ["A data den", yes(s.holdings.some(h => h.type === "den")), 1]] },
  owner: { name: "Buy the skyline", hint: "Just money. Businesses, property and shares all count towards what you're worth.",
    parts: s => [["Worth", Math.round(netWorth(s)), 1500000]] },
  police: { name: "Take the badge", hint: "Sergeant Kipp's jobs climb the police. Harrow's ledger comes from one of them, or bring £100k for the captains.",
    parts: s => [["Police rank", s.fac.police.rank, 4], ["Harrow's ledger, or cash", s.flags.harrowFile ? 100000 : Math.round(s.cash), 100000]] },
  agent: { name: "Run Special Projects", hint: "Get to contractor rank at OkLin, then accept Special Projects at the tower in Glassline. Field operations are under Your job.",
    parts: s => [["Special Projects job", yes(s.career === "agent"), 1], ["OkLin rank", s.fac.corp.rank, 3], ["Operations", s.ops || 0, 12]] },
  kingpin: { name: "Own the drug trade", hint: "Sell a lot. Turn three businesses into fronts. Cook your own in a clinic or works. Have the Tallymen or heavies behind you.",
    parts: s => [["Units sold", s.sold || 0, 1200], ["Fronts", s.holdings.filter(h => h.front).length, 3], ["Cooked your own", yes(s.flags.cooked), 1], ["Muscle behind you", Math.max(s.fac.tally.rank * 1.5, muscleCrew(s)), 3]] },
  saint: { name: "Saint of the Sump", hint: "Be kind, again and again. Give money away (Mama Joon's soup kitchen) and build a name.",
    parts: s => [["Conscience", moral100(s), 88], ["Street name", repN(s), 60], ["Given away", Math.round(s.given), 30000]] },
  butcher: { name: "Rule by fear", hint: "Be cruel, again and again. Build a name and a crew of four.",
    parts: s => [["Cruelty", 100 - moral100(s), 88], ["Street name", repN(s), 60], ["Crew", s.crew.length, 4]] },
};
function wayProgress(s, k) {
  const parts = WAYS[k].parts(s);
  const f = parts.map(([, h, n]) => clamp(h / n, 0, 1));
  return { parts, pct: Math.round(f.reduce((a, b) => a + b, 0) / f.length * 100) };
}
const fmtNum = (n, need) => need >= 1000 ? (need >= 100000 ? gbp(n) : Math.round(n).toLocaleString("en-GB")) : Math.round(n);

function urgentNotes(s) {
  const out = [];
  if (s.health < 30) out.push(`You're badly hurt (${s.health}/100). Sleep, see Doc Sorrel in the Sump, or use painkillers or a med kit.`);
  if (larder(s, "food") === 0) out.push("No food in. Buy some at a corner shop or you'll go hungry tonight.");
  if (larder(s, "drink") === 0) out.push("Nothing to drink. Bottled water at any corner shop costs almost nothing.");
  if (s.arrears > 0) out.push(`${gbp(s.arrears)} of bills overdue. Pay them from the street before the Tallymen buy the debt.`);
  if (s.heat >= 70) out.push(`Heat ${Math.round(s.heat)}. Lie low before the police come through your door.`);
  if (s.case >= 70) out.push(`Your police file is at ${Math.round(s.case)}. At 100 they come for you.`);
  if (s.debt > 0) { const d = 7 - (s.day % 7); out.push(`You owe Fennick ${gbp(s.debt)}. His collector comes round in ${d === 7 ? "7" : d} day${d === 1 ? "" : "s"}.`); }
  if (s.addict >= 40) out.push(`Your habit is at ${Math.round(s.addict)}. At 100 it has you.`);
  if (s.fun < 25) out.push("Your mood is low, and that makes everything harder. Go out somewhere.");
  const shaky = s.crew.filter(c => c.loyalty < 35);
  if (shaky.length) out.push(`${shaky.map(c => esc(c.name)).join(" and ")} ${shaky.length > 1 ? "are" : "is"} close to walking out (loyalty under 35).`);
  return out;
}
function errandNotes(s) {
  if (typeof ERRANDS === "undefined") return [];
  const later = [];
  const now = Object.keys(ERRANDS).filter(id => !errDone(s, id)).map(id => {
    const E = ERRANDS[id], st = E.steps[errStep(s, id)];
    const why = st.req && st.req(s);
    if (why && errStep(s, id) === 0) { later.push(`${E.title}: ${why.replace(/\.$/, "")}`); return null; }
    const today = s.errandDay[id] === s.day;
    return `<b>${E.title}</b>: step ${errStep(s, id) + 1} of ${E.steps.length}, "${st.name}". At ${mid(placeName(E.place).name)}, ${placeAt(E.place)}.`
      + (why ? ` <span class="neg">${why}</span>` : today ? ` <span class="meta">You've tried today.</span>` : "");
  }).filter(Boolean);
  if (later.length) now.push(`<span class="meta">Later: ${later.join("; ")}.</span>`);
  return now;
}
function peopleNotes(s) {
  const out = [];
  if (typeof QUESTS !== "undefined") for (const id in QUESTS) {
    const st = questReady(s, id);
    if (st) out.push(`<b>${QUESTS[id].title}</b>: "${st.name}" (step ${questStep(s, id) + 1} of 3). See ${FOLKS[id].name} in ${mid(REGIONS[FOLKS[id].where].name)}.`);
  }
  for (const id in s.rel) {
    const r = s.rel[id], F = FOLKS[id];
    if (!F) continue;
    if (F.date && !r.dating && r.aff >= 45 && !Object.values(s.rel).some(x => x.dating)) out.push(`${F.name} likes you enough to ask out.`);
    if (r.dating && s.partner !== id && r.aff >= 85) out.push(`${F.name} would move in, if you had a flat or better.`);
    if (TEACH[id] && r.aff >= 50) out.push(`${F.name} will teach you ${SKILLS[TEACH[id]].name}.`);
  }
  const unmet = Object.keys(FOLKS).filter(id => !s.rel[id] && (s.visited[FOLKS[id].where] || FOLKS[id].where === "sump"));
  if (unmet.length) out.push(`Not met yet: ${unmet.map(id => `${FOLKS[id].name} (${REGIONS[FOLKS[id].where].name})`).join(", ")}.`);
  return out;
}
function workNotes(s) {
  const out = [];
  if (s.work) {
    const next = PROMOTE_AT[s.work.rank];
    out.push(`${workTitle(s)}, ${WORK[s.work.id].name.toLowerCase()}, in ${mid(REGIONS[WORK[s.work.id].where].name)}. ${next ? `${next - s.work.shifts} more shift${next - s.work.shifts === 1 ? "" : "s"} before they think about promoting you.` : "As high as this job goes."} Miss three days and you're out.`);
  } else out.push("No regular job. The Labour Exchange (the Sump, Kettle Row, Uptown) has honest work paid by the shift.");
  if (s.career) out.push(`${CAREERS[s.career].name}: paid every night. Your duties are under Your job on any street.`);
  return out;
}
function pastNotes(s) {
  if (s.origin !== "amnesiac" || !s.past || s.pastKnown) return [];
  const where = s.memories >= 1 ? ` Something pulls you towards ${mid(REGIONS[PAST_REGION[s.past]].name)}. You dream more there.` : " Memories come back in dreams, every few nights.";
  return [`You've had ${s.memories || 0} of 3 memories back.${where}`];
}
function notebookHTML(s) {
  const sec = (title, list) => list.length ? `<h4>${title}</h4><ul class="notes">${list.map(x => `<li>${x}</li>`).join("")}</ul>` : "";
  const ways = Object.keys(WAYS).map(k => ({ k, ...wayProgress(s, k) })).sort((a, b) => b.pct - a.pct);
  const g = goals(s);
  const wayRow = (w, open) => {
    const W = WAYS[w.k];
    const parts = w.parts.map(([label, h, n]) => `<li class="${h >= n ? "done" : ""}">${label}: ${fmtNum(Math.min(h, n), n)} / ${fmtNum(n, n)}</li>`).join("");
    return `<details class="way" ${open ? "open" : ""}><summary><b>${W.name}</b> <span class="pct">${g[w.k] ? "ready" : w.pct + "%"}</span>${bar(w.pct, 100, g[w.k] ? "rep" : "mood")}</summary>
      <ul class="parts">${parts}</ul><p class="meta">${W.hint}</p></details>`;
  };
  return `<p class="hand">Day ${s.day}. ${esc(s.name)}'s notebook.</p>
    ${sec("Right now", urgentNotes(s).map(x => `<span class="neg">${x}</span>`))}
    ${s.home === "rough" ? sec("A roof", ["You're sleeping in a doorway. Mrs Adeyemi's bunkhouse in the Sump is where to start."]) : ""}
    ${sec("Errands", errandNotes(s))}
    ${sec("Who you were", pastNotes(s))}
    ${sec("Work", workNotes(s))}
    ${sec("People", peopleNotes(s))}
    <h4>The way up</h4><p class="meta">Closest first. When one says ready, the way in appears at the top of the street.</p>
    ${ways.map((w, i) => wayRow(w, i < 2)).join("")}`;
}
function notebookDialog() {
  const s = State.v;
  if (!s.origin) return Dialog.open("Notebook", "<p>Blank pages.</p>");
  Dialog.open("Notebook", notebookHTML(s));
}
/* The ledger keeps the books. The way up moves to the notebook. */
const _ledgerX = ledgerDialog;
ledgerDialog = function () {
  _ledgerX();
  const body = document.getElementById("dlg-body");
  const h = [...body.querySelectorAll("h4")].find(x => x.textContent === "The way up");
  if (!h) return;
  const ul = h.nextElementSibling, note = ul && ul.nextElementSibling;
  if (note && note.classList.contains("meta")) note.remove();
  if (ul && ul.tagName === "UL") ul.remove();
  h.outerHTML = `<p class="meta">Your notebook tracks the ways to the top.</p>`;
};

/* ============================================================
 * A map of Varn
 * ============================================================ */
const MAP_POS = {
  glassline: [300, 50], uptown: [130, 140], oldcity: [470, 140],
  lantern: [130, 240], kettle: [300, 240], docks: [130, 340], sump: [300, 340],
};
const MAP_LINES = [["glassline", "uptown"], ["glassline", "oldcity"], ["uptown", "lantern"], ["uptown", "kettle"], ["oldcity", "kettle"],
  ["lantern", "kettle"], ["kettle", "sump"], ["docks", "sump"], ["lantern", "docks"]];
function mapDialog() {
  const s = State.v;
  if (!s.origin) return Dialog.open("Varn", "<p>You don't know the city yet.</p>");
  const lines = MAP_LINES.map(([a, b]) => `<line x1="${MAP_POS[a][0]}" y1="${MAP_POS[a][1]}" x2="${MAP_POS[b][0]}" y2="${MAP_POS[b][1]}" class="tramline"/>`).join("");
  const nodes = Object.keys(MAP_POS).map(k => {
    const [x, y] = MAP_POS[k], R = REGIONS[k], why = R.access(s);
    const cls = ["node", k === s.loc ? "here" : "", k === homeRegion(s) ? "home" : "", why ? "locked" : ""].join(" ");
    const sub = k === s.loc ? "you are here" : why ? "locked" : drep(s, k) >= 20 ? drepLabel(s, k).toLowerCase() : s.visited[k] ? "" : "not visited";
    return `<g class="${cls}"><rect x="${x - 72}" y="${y - 24}" width="144" height="48" rx="2"/>
      <text x="${x}" y="${y - 3}" class="nm">${R.name}</text><text x="${x}" y="${y + 13}" class="sb">${sub}${k === homeRegion(s) ? " · home" : ""}</text></g>`;
  }).join("");
  const rows = Object.keys(MAP_POS).map(k => {
    const R = REGIONS[k], why = R.access(s);
    const people = Object.keys(FOLKS).filter(id => FOLKS[id].where === k).map(id => FOLKS[id].name);
    return `<li><b>${R.name}</b>${why ? ` <span class="neg">Locked: ${why}.</span>` : ` <small>Fare ${R.fare ? gbp(R.fare) : "free"}. Pay ×${R.pay}, police ×${R.police}.</small>`}<br>
      <small>${R.places.map(p => placeName(p).name).join(", ")}${people.length ? `. People: ${people.join(", ")}` : ""}.</small></li>`;
  }).join("");
  Dialog.open("Varn", `<svg class="map" viewBox="40 15 520 360" role="img" aria-label="Map of Varn's districts">${lines}${nodes}</svg>
    <p class="meta">Tram lines in orange. Higher up the map pays better and watches you closer.</p><ul class="map-list">${rows}</ul>`);
}

/* ============================================================
 * Rain you can hear (off unless you turn it on)
 * Made from filtered noise, so there's no sound file to load.
 * ============================================================ */
const SOUND_KEY = "sodium-lights:sound";
const Rain = {
  on: (() => { try { return localStorage.getItem(SOUND_KEY) === "on"; } catch (e) { return false; } })(),
  ctx: null, gain: null,
  start() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = this.ctx = new AC();
    const len = ctx.sampleRate * 4, buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c); let last = 0;
      for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.04 * w) / 1.04; d[i] = last * 3 + w * 0.08; }
    }
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1800;
    const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 200;
    this.gain = ctx.createGain(); this.gain.gain.value = 0;
    src.connect(lp).connect(hp).connect(this.gain).connect(ctx.destination); src.start();
  },
  level() {
    const s = State.v, w = s && s.origin ? s.weather : null;
    return w === "storm" ? 0.5 : w === "rain" ? 0.28 : 0;
  },
  update() {
    if (!this.on) { if (this.gain) this.gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.4); return; }
    const v = this.level();
    if (!v && !this.ctx) return;
    this.start();
    if (!this.ctx) return;
    if (this.ctx.state === "suspended") this.ctx.resume();
    this.gain.gain.setTargetAtTime(v, this.ctx.currentTime, 1.2);
  },
  set(on) { this.on = on; try { localStorage.setItem(SOUND_KEY, on ? "on" : "off"); } catch (e) {} this.update(); },
};
Engine.hooks.afterRender.push(() => Rain.update());
const _settingsX = settingsDialog;
settingsDialog = function () {
  _settingsX();
  const body = document.getElementById("dlg-body");
  body.insertAdjacentHTML("afterbegin", `<h4>Sound</h4><ul class="settings-list"><li class="${Rain.on ? "active" : ""}">
    <button id="rain-toggle">${Rain.on ? "On" : "Off"}</button><span><b>Rain</b><br><small>You hear the rain when it's raining or stormy. Nothing else makes a sound.</small></span></li></ul>`);
};
document.addEventListener("click", (e) => {
  const id = e.target.id;
  if (id === "rain-toggle") { Rain.set(!Rain.on); settingsDialog(); }
  else if (id === "nav-notebook") notebookDialog();
  else if (id === "nav-map") mapDialog();
});

/* ============================================================
 * The Drowned Lamp, split: who's buying, and who's for hire
 * ============================================================ */
function contactLinks(s) {
  return Object.keys(FACTIONS).map(f => {
    const F = FACTIONS[f];
    if (s.fac[f].st <= -30) return dead(`${cap(F.name)}`, "they won't talk to you");
    return link(`Talk to ${F.contact}`, "Board", s => { s.sel = f; }) + ` <span class="aside">${cap(F.name)}, ${FACTIONS[f].ranks[s.fac[f].rank].toLowerCase()}: ${F.blurb}</span>`;
  });
}
function recruitRows(s) {
  return s.recruits.map((r, i) => {
    const cost = r.wage * 3;
    return `<li><b>${esc(r.name)}</b>, ${SKILLS[r.skill].name} ${r.lvl * 10}. ${cap(r.quirk)}. Wants ${gbp(r.wage)} a day.
      ${s.cash >= cost ? link(`Hire (${gbp(cost)} up front)`, "BarHire", s => { s.cash -= cost; const c = s.recruits.splice(i, 1)[0]; s.crew.push(c); }) : dead("Hire", "need " + gbp(cost))}</li>`;
  }).join("");
}
wrapRender("Bar", (s, html) => html.replace(/<h3>Who's buying<\/h3>[\s\S]*?<h3>Who's looking for work<\/h3>\s*<ul class="choices">[\s\S]*?<\/ul>/,
  tiles([
    tile("Who's buying", "the five powers, and their jobs", "BarContacts"),
    tile("Who's looking for work", s.recruits.length ? `${s.recruits.length} people at the bar` : "nobody tonight", "BarHire", null, { cls: s.crew.length ? "own" : "" }),
  ])));
Story.add("BarContacts", {
  img: "club",
  render: (s) => `<h2>Who's buying</h2>
    <p>Each of Varn's powers keeps somebody at the Drowned Lamp. They all sit with their backs to the wall.</p>
    ${choices(contactLinks(s))}${choices([link("Back to the bar", "Bar")])}`,
});
Story.add("BarHire", {
  img: "club",
  render: (s) => `<h2>Who's looking for work</h2>
    <p>Hollis keeps a list behind the till of who's reliable, who's cheap, and who's both, which is nobody.</p>
    <ul class="choices">${recruitRows(s) || "<li>Nobody new tonight. Come back in a day or two.</li>"}</ul>
    ${s.crew.length ? choices([link(`Your crew (${s.crew.length})`, "Crew")]) : ""}
    ${choices([link("Back to the bar", "Bar")])}`,
});
