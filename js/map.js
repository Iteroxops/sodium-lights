/* ============================================================
 * The tram map
 * A transit diagram of Varn: three lines, seven stops. Click a stop
 * to see what's there, and ride there if you're free to move.
 * Riding goes through the Tram page's own links, so fares, fake IDs,
 * wheels and tram encounters all work the same as from the street.
 * ============================================================ */
const TRAM_STOPS = {
  glassline: [440, 112], uptown: [260, 162], oldcity: [530, 222],
  lantern: [150, 262], kettle: [360, 262], docks: [150, 372], sump: [360, 372],
};
const TRAM_ROUTES = [
  { id: "harbour", name: "Harbour Line", col: "#f29a3a", stops: ["docks", "sump", "kettle", "oldcity", "glassline"],
    d: "M150,372 H360 V262 H490 L530,222 V202 L440,112" },
  { id: "hill", name: "Hill Line", col: "#5fa898", stops: ["docks", "lantern", "uptown", "glassline"],
    d: "M150,372 V262 L250,162 H390 L440,112" },
  { id: "cross", name: "Crosstown", col: "#15100c", stops: ["lantern", "kettle", "uptown"],
    d: "M150,262 H360 L260,162" },
];
/* where each stop's name sits: dx, dy, anchor */
const TRAM_LABEL = {
  glassline: [-20, -8, "end"], uptown: [0, -24, "middle"], oldcity: [20, 4, "start"],
  lantern: [-20, -16, "end"], kettle: [18, -28, "start"], docks: [0, 34, "middle"], sump: [0, 34, "middle"],
};
/* the city climbs: bands behind the diagram, top to bottom */
const TRAM_BANDS = [[44, 134, "THE TOP"], [134, 200, "THE HILL"], [200, 318, "THE MIDDLE"], [318, 412, "SEA LEVEL"]];

let mapPick = null;

function linesAt(k) { return TRAM_ROUTES.filter(r => r.stops.includes(k)); }
function tramFare(s, k) {
  if (typeof canDrive === "function" && canDrive(s)) return 0;
  return (s.work && s.work.id === "tram") || (typeof isFriend === "function" && isFriend(s, "niko")) ? 0 : REGIONS[k].fare || 1;
}
function canRideNow() {
  const p = State.passage;
  return p === "Street" || p === "Tram" || (typeof isHub === "function" && isHub(p));
}
function stopFlags(s, k) {
  const R = REGIONS[k];
  const errand = R.places.some(p => typeof placeBadge === "function" && placeBadge(s, p));
  const quest = Object.keys(FOLKS).some(id => FOLKS[id].where === k && typeof questWaiting === "function" && questWaiting(s, id));
  return { waiting: errand || quest, fresh: !s.visited[k] && k !== s.loc };
}
function wordFor(v, words) { return v >= 2 ? words[3] : v >= 1.4 ? words[2] : v >= 0.95 ? words[1] : words[0]; }

function tramSVG(s) {
  const pick = mapPick, here = s.loc, home = homeRegion(s);
  const bands = TRAM_BANDS.map(([y1, y2, t], i) =>
    `<rect x="0" y="${y1}" width="680" height="${y2 - y1}" fill="${i % 2 ? "#e2d5ba" : "#eadfc8"}"/>
     <text x="671" y="${(y1 + y2) / 2}" class="band" transform="rotate(-90 671 ${(y1 + y2) / 2})">${t}</text>`).join("");
  const cut = `<path d="M612,44 C576,120 492,168 468,232 C446,300 488,360 488,470" class="cut"/>
    <text x="604" y="84" class="water" transform="rotate(-58 604 84)">the Cut</text>
    <g class="bridge"><path d="M452,254 h30 M452,270 h30"/></g>`;
  const bay = `<path d="M0,414 C170,406 330,422 680,408 V470 H0 Z" class="bay"/>
    <g class="pier">${[96, 120, 176, 200].map(x => `<rect x="${x}" y="408" width="9" height="${x % 3 ? 26 : 20}"/>`).join("")}</g>
    <text x="300" y="452" class="water spaced">THE BAY</text>`;
  const landmarks = `<path d="M300,300 C330,288 390,240 420,232" class="flyover"/><text x="296" y="314" class="land" text-anchor="end">the flyover</text>
    <text x="260" y="120" class="land" text-anchor="middle">Assembly · Police HQ</text>
    <text x="478" y="94" class="land">OkLin tower</text>
    <text x="548" y="252" class="land">Choir hall</text>
    <text x="418" y="388" class="land">Drowned Lamp · soup kitchen</text>`;
  const routes = TRAM_ROUTES.map(r => `<path d="${r.d}" class="route" stroke="${r.col}"/>`).join("");
  const routeNames = `<text x="255" y="364" class="rname" fill="#a85a12">HARBOUR LINE</text>
    <text x="141" y="318" class="rname" fill="#3d6f66" transform="rotate(-90 141 318)">HILL LINE</text>
    <text x="255" y="254" class="rname" fill="#15100c">CROSSTOWN</text>`;
  const stops = Object.keys(TRAM_STOPS).map(k => {
    const [x, y] = TRAM_STOPS[k], R = REGIONS[k], why = R.access(s), [dx, dy, anchor] = TRAM_LABEL[k];
    const inter = linesAt(k).length > 1, f = stopFlags(s, k), fare = tramFare(s, k);
    const sub = why ? "locked" : k === here ? "you are here" : fare ? gbp(fare) : "free";
    const cls = ["stop", why ? "locked" : "", k === pick ? "picked" : "", k === here ? "here" : ""].join(" ");
    const tagX = anchor === "end" ? x + dx - 4 - R.name.length * 7.9 : anchor === "middle" ? x + R.name.length * 3.95 + 6 : x + dx + R.name.length * 7.9 + 6;
    return `<g class="${cls}" data-stop="${k}" tabindex="0" role="button" aria-label="${esc(R.name)}"><title>${esc(R.name)}${why ? ": " + esc(why) : ""}</title>
      <circle cx="${x}" cy="${y}" r="26" class="hit"/>
      ${k === pick ? `<circle cx="${x}" cy="${y}" r="${inter ? 18 : 15}" class="ring"/>` : ""}
      <circle cx="${x}" cy="${y}" r="${inter ? 11 : 8}" class="dot"/>
      ${k === here ? `<circle cx="${x}" cy="${y}" r="4" fill="#c4433b"/>` : ""}
      <text x="${x + dx}" y="${y + dy}" text-anchor="${anchor}" class="nm">${R.name}</text>
      <text x="${x + dx}" y="${y + dy + 14}" text-anchor="${anchor}" class="sb${why ? " neg" : k === here ? " hr" : ""}">${sub}</text>
      ${f.waiting && !why ? `<g transform="translate(${tagX},${y + dy - 10})"><circle r="7" cx="5" cy="5" fill="#e3bf55" stroke="#15100c" stroke-width="1.2"/><text x="5" y="9" class="bang">!</text></g>` : ""}
      ${f.fresh && !why && !f.waiting ? `<text x="${tagX}" y="${y + dy}" class="new">new</text>` : ""}
      ${k === home ? `<g transform="translate(${x - 30},${y - 8})"><path d="M0,6 L6,0 L12,6 V14 H0 Z" fill="#eadfc8" stroke="#15100c" stroke-width="1.4"/><rect x="4.5" y="9" width="3" height="5" fill="#15100c"/></g>` : ""}
    </g>`;
  }).join("");
  const key = `<g transform="translate(22,64)" class="key">
    ${TRAM_ROUTES.map((r, i) => `<line x1="0" y1="${i * 17}" x2="24" y2="${i * 17}" stroke="${r.col}" stroke-width="6" stroke-linecap="round"/><text x="32" y="${i * 17 + 4}">${r.name}</text>`).join("")}
    <circle cx="12" cy="56" r="6" fill="#eadfc8" stroke="#15100c" stroke-width="2.5"/><text x="32" y="60">change here</text>
    <circle cx="12" cy="74" r="6" fill="#eadfc8" stroke="#15100c" stroke-width="2.5" stroke-dasharray="3 2" opacity=".6"/><text x="32" y="78">locked</text>
    <circle cx="12" cy="92" r="6" fill="#e3bf55" stroke="#15100c" stroke-width="1.2"/><text x="9" y="96" class="bang">!</text><text x="32" y="96">something waiting</text>
  </g>`;
  const wheels = typeof canDrive === "function" && canDrive(s);
  return `<svg class="tram-map" viewBox="0 0 680 470" role="img" aria-label="Tram map of Varn">
    ${bands}${bay}${cut}${landmarks}${routes}${routeNames}${stops}${key}
    <rect x="0" y="0" width="680" height="44" fill="#15100c"/>
    <circle cx="27" cy="22" r="11" fill="none" stroke="#f29a3a" stroke-width="3.5"/><rect x="12" y="19" width="30" height="6" fill="#f29a3a"/>
    <text x="52" y="27" class="title">VARN TRAMWAYS</text>
    <text x="664" y="27" class="hdr" text-anchor="end">Day ${s.day}, ${SLOTS[Math.min(s.slot, 2)].toLowerCase()} · ${wheels ? "you have wheels: travel is free" : s.slot >= 2 ? "night service, every twenty minutes" : "a tram every six minutes"}</text>
  </svg>`;
}

function stopCard(s, k) {
  const R = REGIONS[k], why = R.access(s), fare = tramFare(s, k);
  const lines = linesAt(k).map(r => `<i class="ln" style="background:${r.col}"></i>${r.name}`).join(" ");
  const places = R.places.map(p => { const n = placeName(p); return `<li>${n.name}${n.sub ? ` <small>${n.sub}</small>` : ""}${typeof placeBadge === "function" && placeBadge(s, p) ? ` <b class="flag">!</b>` : ""}</li>`; }).join("");
  const people = Object.keys(FOLKS).filter(id => FOLKS[id].where === k).map(id =>
    `<li>${FOLKS[id].name} <small>${s.rel[id] ? (typeof personSub === "function" ? personSub(s, id) : "") : "not met"}</small>${typeof questWaiting === "function" && questWaiting(s, id) ? ` <b class="flag">!</b>` : ""}</li>`).join("");
  const work = R.jobs.filter(j => JOBS[j]).map(j => JOBS[j].label).join(", ");
  const known = drep(s, k) >= 1 ? drepLabel(s, k) : s.visited[k] ? "nobody knows you yet" : "you've never been";
  let act;
  if (k === s.loc) act = `<p class="meta">You're here.</p>`;
  else if (why && !(k === "glassline" && have(s, "fakeid"))) act = `<p class="neg">Locked: ${why}.</p>`;
  else if (!canRideNow()) act = `<p class="meta">Finish what you're doing first, then you can ride from here.</p>`;
  else if (s.cash < fare) act = `<p class="neg">You can't afford the ${gbp(fare)} fare.</p>`;
  else act = `<p><button data-ride="${k}" class="ride">${typeof canDrive === "function" && canDrive(s) ? "Drive there" : `Ride there (${fare ? gbp(fare) : "free"})`}</button>${why ? ` <small>You'll need your fake ID at the checkpoint.</small>` : ""}</p>`;
  return `<div class="stop-card">
    <h3>${R.name}${k === homeRegion(s) ? ` <small>home</small>` : ""}</h3>
    <p class="lines">${lines}</p>
    <p class="hand">${R.text[Math.min(s.slot, 2)]}</p>
    <table class="stop-facts"><tr><td>Fare</td><td>${k === s.loc ? "you're here" : fare ? gbp(fare) : "free"}</td><td>Pay</td><td>${wordFor(R.pay, ["poor", "ordinary", "good", "the best in Varn"])} (×${R.pay})</td></tr>
      <tr><td>Police</td><td>${wordFor(R.police, ["thin on the ground", "around", "everywhere", "on every corner"])}</td><td>Prices</td><td>${wordFor(R.price, ["cheap", "fair", "steep", "eye-watering"])}</td></tr>
      <tr><td>You're</td><td colspan="3">${known}</td></tr></table>
    ${places ? `<h4>Places</h4><ul>${places}</ul>` : ""}
    ${people ? `<h4>People</h4><ul>${people}</ul>` : ""}
    ${work ? `<h4>Work</h4><p class="meta">${work}.</p>` : ""}
    ${act}
  </div>`;
}

function mapDialog() {
  const s = State.v;
  if (!s.origin) return Dialog.open("Varn", "<p>You don't know the city yet.</p>");
  if (!mapPick || !REGIONS[mapPick]) mapPick = s.loc;
  Dialog.open("Varn", `${tramSVG(s)}<p class="meta map-tip">Click a stop to see what's there. The city climbs from the bay: higher up pays better and watches you closer.</p>${stopCard(s, mapPick)}`);
  document.querySelector("#dialog .sheet").classList.add("wide");
}

const _dlgOpenMap = Dialog.open;
Dialog.open = function (title, html) {
  const sh = document.querySelector("#dialog .sheet");
  if (sh) sh.classList.remove("wide");
  return _dlgOpenMap.call(this, title, html);
};

function rideTo(k) {
  Dialog.close();
  if (State.passage !== "Tram") Engine.go("Tram");
  const name = REGIONS[k].name;
  const a = Array.from(document.querySelectorAll("#passage a.link")).find(el => el.firstChild && el.firstChild.textContent.trim() === name);
  if (a) a.click();
}

document.addEventListener("click", (e) => {
  const stop = e.target.closest && e.target.closest("[data-stop]");
  if (stop) { mapPick = stop.getAttribute("data-stop"); mapDialog(); return; }
  const ride = e.target.closest && e.target.closest("[data-ride]");
  if (ride) rideTo(ride.getAttribute("data-ride"));
});
document.addEventListener("keydown", (e) => {
  if ((e.key === "Enter" || e.key === " ") && e.target.closest && e.target.closest("[data-stop]")) {
    e.preventDefault(); mapPick = e.target.closest("[data-stop]").getAttribute("data-stop"); mapDialog();
  }
});
