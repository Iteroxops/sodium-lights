/* Sodium Lights engine.
 * A small hand-rolled runtime that behaves like Twine's SugarCube 2:
 * passages, a story variables object, back/forward history, save slots.
 * No dependencies. Read it top to bottom, it is short on purpose.
 */
"use strict";

const Story = {
  passages: {},
  add(name, def) {
    if (typeof def === "function") def = { render: def };
    this.passages[name] = Object.assign({ name, tags: [] }, def);
  },
  get(name) {
    const p = this.passages[name];
    if (!p) throw new Error("No passage named '" + name + "'");
    return p;
  },
};

const State = {
  v: {},            // story variables, like SugarCube's $vars
  passage: null,    // current passage name
  history: [],      // [{passage, v}] snapshots
  index: -1,
  maxHistory: 40,
};

const clone = (o) => JSON.parse(JSON.stringify(o));

/* ---------- link + action plumbing ---------- */

let actions = {};
let actionSeq = 0;

function act(fn) {
  const id = "a" + (++actionSeq);
  actions[id] = fn;
  return id;
}

/* link("Go home", "Home", s => s.cash -= 5)
 * The setter runs first, then we go to the target.
 * Target may be a function returning a passage name. */
function link(text, target, setter, opts) {
  opts = opts || {};
  const id = act(() => {
    let dest = target;
    if (setter) {
      const r = setter(State.v);
      if (typeof r === "string") dest = r;  // setter can redirect
    }
    if (typeof dest === "function") dest = dest(State.v);
    if (Engine.guard) dest = Engine.guard(State.v, dest) || dest;
    Engine.go(dest || State.passage);
  });
  const cls = "link" + (opts.cls ? " " + opts.cls : "");
  const title = opts.title ? ` title="${esc(opts.title)}"` : "";
  return `<a class="${cls}" data-act="${id}"${title}>${text}</a>`;
}

/* A link that is visibly there but cannot be used, with the reason. */
function dead(text, why) {
  return `<span class="link dead" title="${esc(why)}">${text}<small> (${why})</small></span>`;
}

/* Links wrapped as a choice list. Each entry is html or null (skipped). */
function choices(list) {
  return `<ul class="choices">${list.filter(Boolean).map(x => `<li>${x}</li>`).join("")}</ul>`;
}

function esc(s) {
  return String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}

/* ---------- engine ---------- */

const Engine = {
  hooks: { beforeRender: [], afterRender: [] },

  start(initial, firstPassage) {
    State.v = clone(initial);
    this.initial = clone(initial);
    if (!Save.loadAuto()) this.go(firstPassage);
  },

  go(name, opts) {
    opts = opts || {};
    State.passage = name;
    if (!opts.noHistory) {
      State.history = State.history.slice(0, State.index + 1);
      State.history.push({ passage: name, v: clone(State.v) });
      if (State.history.length > State.maxHistory) State.history.shift();
      State.index = State.history.length - 1;
    }
    this.render();
    if (!opts.noAuto) Save.auto();
  },

  /* Re-draw the current passage without moving (used by sidebar toggles). */
  render() {
    const p = Story.get(State.passage);
    actions = {};
    this.hooks.beforeRender.forEach(f => f(p));
    const out = document.getElementById("passage");
    let html;
    try {
      html = p.render(State.v, p);
    } catch (e) {
      console.error(e);
      html = `<p class="err">Passage '${esc(p.name)}' broke: ${esc(e.message)}</p>`;
    }
    const img = typeof p.img === "function" ? p.img(State.v) : p.img;
    out.innerHTML = (img ? Pics.html(img) : "") + `<div class="body">${html}</div>`;
    out.className = "passage " + (p.tags || []).join(" ");
    out.classList.remove("in"); void out.offsetWidth; out.classList.add("in");
    window.scrollTo(0, 0);
    this.hooks.afterRender.forEach(f => f(p));
  },

  back() {
    if (State.index <= 0) return;
    State.index--;
    this.restore(State.history[State.index]);
  },
  forward() {
    if (State.index >= State.history.length - 1) return;
    State.index++;
    this.restore(State.history[State.index]);
  },
  restore(h) {
    State.v = clone(h.v);
    State.passage = h.passage;
    this.render();
  },
  restart() {
    Save.erase("auto");
    State.history = []; State.index = -1;
    State.v = clone(this.initial);
    this.go("Start");
  },
};

document.addEventListener("click", (e) => {
  const a = e.target.closest("[data-act]");
  if (!a) return;
  e.preventDefault();
  const fn = actions[a.dataset.act];
  if (fn) fn();
});

/* ---------- saves ---------- */

const Save = {
  prefix: "sodium-lights:",
  key(slot) { return this.prefix + slot; },
  pack() {
    return { passage: State.passage, v: State.v, at: Date.now(), day: State.v.day };
  },
  /* Storage can be missing or throw (private mode, sandboxed frames). */
  get(k) { try { return localStorage.getItem(this.key(k)); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(this.key(k), v); return true; } catch (e) { return false; } },
  auto() { this.set("auto", JSON.stringify(this.pack())); },
  loadAuto() { return this.load("auto", true); },
  save(slot) { return this.set(slot, JSON.stringify(this.pack())); },
  load(slot, quiet) {
    const raw = this.get(slot);
    if (!raw) return false;
    try {
      const d = JSON.parse(raw);
      State.v = Object.assign(clone(Engine.initial), d.v);
      if (Engine.migrate) Engine.migrate(State.v);
      State.history = []; State.index = -1;
      Engine.go(d.passage, { noAuto: quiet });
      return true;
    } catch (e) {
      return false;
    }
  },
  info(slot) {
    const raw = this.get(slot);
    if (!raw) return null;
    try { return JSON.parse(raw); } catch (e) { return null; }
  },
  erase(slot) { try { localStorage.removeItem(this.key(slot)); } catch (e) {} },
};

/* ---------- pictures ---------- */
/* Every photo goes through the same treatment (see css .pic) so the set
 * reads as one hand-assembled scrapbook, not a pile of mismatched stock. */
const Pics = {
  list: {},  // filled by data.js: key -> {file, caption}
  sets: {
    img: {
      label: "Wikimedia Commons (img/)",
      dir: "img",
      desc: "Original street photography from Wikimedia Commons.",
    },
    "img-google": {
      label: "Google Images (img-google/)",
      dir: "img-google",
      desc: "Alternate real photographs found via Google Search.",
    },
  },
  folder() {
    const saved = Save.get("img-folder");
    return saved && this.sets[saved] ? saved : "img";
  },
  setFolder(id) {
    if (!this.sets[id]) return;
    Save.set("img-folder", id);
    if (State.passage) Engine.render();
  },
  html(key) {
    const p = this.list[key];
    if (!p) return "";
    const tilt = ((key.length * 37) % 7 - 3) * 0.35; // fixed per photo, not random per visit
    const dir = this.sets[this.folder()].dir;
    return `<figure class="pic" style="--tilt:${tilt}deg;--lift:${p.lift || 1}">
      <div class="frame"><img src="${dir}/${p.file}" alt="${esc(p.alt || p.caption)}" loading="lazy"${dir !== "img" ? ` onerror="this.onerror=null;this.src='img/${p.file}'"` : ""}></div>
      <figcaption>${p.caption}</figcaption></figure>`;
  },
};
