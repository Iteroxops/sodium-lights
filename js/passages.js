/* Sodium Lights: passages.
 * Each passage is a function of the story variables (s) that returns HTML.
 * Passages only read state. Links change it.
 */
"use strict";

/* A link that spends time doing something, then shows what happened. */
function doIt(text, fn, opts) {
  return link(text, "Outcome", s => { s.out = []; s.pic = null; s.stop = false; s.dealing = false; fn(s); }, opts);
}
function carryOn(s, label) {
  if (dayOver(s)) return link(label || "The day's done. Go home.", "Nightfall", endOfDay, { cls: "big" });
  return link(label || "Back to the street", s.back || "Street", null, { cls: "big" });
}

/* ============ opening ============ */

Story.add("Start", {
  img: "street", tags: ["opening"],
  render: () => `
    <h1 class="title">Sodium<br>Lights</h1>
    <p class="sub">a management game about getting out of the gutter, in any way that works</p>
    <p>Varn is a city of nine million people and one company. The streetlamps are the old sodium kind,
    so everything after dark is the colour of weak tea. OkLin says it will replace them next year.
    OkLin has said that for twenty years.</p>
    <p>You have almost nothing. That's the starting point. Where it ends is up to you: a board seat,
    a crime family, a revolution, an election, a fortune, or something nobody has thought of. Or a
    quiet room somewhere with the door locked. That counts too.</p>
    ${choices([link("Begin", "Wake", null, { cls: "big" })])}
    <p class="meta">Your game autosaves as you play. Saves, the ledger and credits are in the sidebar.</p>`,
});

Story.add("Origin", {
  img: "aerial",
  render: () => `
    <h2>Before</h2>
    <p>Everyone in the Sump has a story about how they got there. Which one is yours?</p>
    ${choices(Object.keys(ORIGINS).map(k => {
      const o = ORIGINS[k];
      const sk = Object.keys(o.skills).filter(x => o.skills[x] > 1).map(x => SKILLS[x].name + " " + o.skills[x] * 10).join(", ");
      return link(`<b>${o.name}.</b>`, "Name", s => {
        s.origin = k;
        Object.assign(s.skills, o.skills);
        s.cash = o.cash; s.debt = o.debt; s.heat = o.heat; s.rep = o.rep;
        for (const f in o.fac) s.fac[f].st = o.fac[f];
        refreshRecruits(s);
      }) + ` <span class="aside">${o.text} <i>(${sk}${o.debt ? ", owes " + gbp(o.debt) : ""})</i></span>`;
    }))}`,
});

Story.add("Name", {
  img: "alley",
  render: (s) => `
    <h2>What do they call you?</h2>
    <p>${ORIGINS[s.origin].text}</p>
    <p>The name on your ID is somebody else's problem. What do people on the street call you?</p>
    <p><input id="nm" maxlength="24" autocomplete="off" placeholder="type a name" value=""></p>
    ${choices([
      link("That's me", "Arrival", s => {
        const v = (document.getElementById("nm").value || "").trim();
        s.name = v || pick(["Kestrel", "Mags", "Ohno", "Teacup", "Juno Vale", "Six"]);
      }, { cls: "big" }),
    ])}
    <p class="meta">Leave it blank and the street will pick one for you.</p>`,
});

Story.add("Arrival", {
  img: "sump",
  render: (s) => `
    <h2>Day one</h2>
    ${s.origin === "amnesiac" ? `<p>So: you're ${esc(s.name)} now. You have ${gbp(s.cash)}, a key that fits nothing and a photograph of a green door.
    Nobody here knows you, and you don't know yourself. Tonight you'll sleep in a doorway unless you find somebody who'll rent you a bunk.</p>`
    : `<p>You wake up in a bunk in the Sump with ${gbp(s.cash)} in your account${s.debt ? `, a debt of ${gbp(s.debt)} that the Tallymen bought off someone else last week,` : ""}
    and a crick in your neck from the pipe that runs along the wall. The pipe is warm. That's the best thing about it.</p>`}
    <p>Here is how Varn works, roughly:</p>
    <ul class="how">
      <li>Each day has a <b>morning, evening and night</b>. Jobs, training and contracts take one of them.
      Shopping, hiring and running your businesses are free.</li>
      <li>At night your businesses pay out, your crew want wages, your rent comes due, and something might happen.</li>
      <li><b>Heat</b> is how much attention you've drawn. It cools off slowly. At 100, people disappear. People like you.</li>
      <li><b>Street name</b> is reputation. It opens doors that money alone won't.</li>
      <li>Five powers run Varn, and one of them wears a uniform. Work for them, against them, or both. Check the <b>Ledger</b> for the ways to the top.</li>
      <li>Your <b>police file</b> grows when you deal. The Civic Police are bent: friends, a gang or a bodyguard keep them off you. Nobody else will.</li>
      <li>Your <b>Bag</b> holds what you carry. <b>Who's Who</b> fills in as you meet people.</li>
      <li>Varn is seven districts. You start in the Sump. Better districts open up as your name grows: they pay more, and they watch you closer. Take the tram.</li>
      <li><b>Health</b> comes back when you sleep (more in a better home), a little every night if you eat well, and fast at Doc Sorrel's clinic for money. Painkillers and med kits work from your Bag.</li>
      <li>Want honest money? The <b>Labour Exchange</b> has real jobs, paid by the shift. And get to know people: friends lift your mood, and some of them you could fall for.</li>
      <li><b>Go home</b> from any street to sleep, cook, study, furnish the place, and spend time with whoever lives there. The <b>Ledger</b> keeps a journal of your milestones.</li>
      <li>You're a person, so you need to <b>eat, drink and have a life</b>. You eat and drink every night from what you've bought at the corner shop. Bills come due once a week. Your <b>mood</b> sinks unless you do something you enjoy.</li>
      <li>Skills unlock <b>perks</b> at 5 and 10. People text you: check your <b>Phone</b>. The weather and the seasons change what's smart to do, and the <b>Courier</b> comes out every week with whatever it thinks of you.</li>
      <li><b>You start with nothing, not even a bed.</b> Sleeping rough heals almost nothing and people rob you. Find a landlord first: Mrs Adeyemi in the Sump rents bunks, if someone points you to her and she believes you.</li>
      <li>Nobody sells you a business without a <b>licence</b>. The licensing office on Kettle Row has three, each with hoops to jump through. The pit needs a <b>fighter's card</b> from Sal Grue. Who you were comes back in dreams.</li>
      <li>Every number you can see runs from <b>0 to 100</b>. Skill checks show your chance of success. <b>Settings</b> has difficulty sliders and a stat editor.</li>
      <li>People notice how you treat them. Be cruel or kind and the city treats you back the same way. Whatever you sell, someone takes, and they can die of it.</li>
    </ul>
    <p>Above you somebody is frying onions. Below you, the water is a foot higher than it was yesterday.</p>
    ${choices([link("Go out", "Street", s => { s.loc = "sump"; }, { cls: "big" })])}`,
});

/* ============ the hub ============ */

const STREET_TEXT = [
  ["Morning. The rain has stopped, which means it's about to start. Kettle Row is rolling up its shutters.",
   "Morning. Delivery drones queue over the tram lines like gulls. Someone is hosing blood off a doorstep with great calm.",
   "Morning. The market smells of fish, diesel and frying dough. A child sells you a weather forecast for one coin. It says 'wet'."],
  ["Evening. The lamps come on and everything turns orange. Office workers ride the trams back down from Glassline, not looking at anyone.",
   "Evening. Karaoke leaks out of every second doorway. In the third doorway, somebody's sharpening a knife and humming along.",
   "Evening. Steam from the noodle carts hangs at head height. You walk through it and come out smelling of broth."],
  ["Night. The Sump is louder at night. Generators, arguments, a radio playing the Choir's station between bursts of static.",
   "Night. OkLin's security drones drift overhead, blinking. Nobody looks up. Looking up is how they get your face.",
   "Night. The tram stops running at one. After that, Varn belongs to whoever's still awake."],
];

/* The Street hub lives in city.js now: one per district. */

/* ============ street jobs ============ */

function courier(s) {
  s.pic = "train";
  const pay = Math.round((rnd(35, 65) + s.skills.muscle * 0.4) * regionPay(s));
  money(s, pay);
  const h = hurt(s, 3);
  say(s, `<p>${pick([
    "Packages up forty flights of stairs, because the lifts in Block C have been 'under review' since spring.",
    "Medicine to the Sump, documents to Glassline, a live crab to an address that turns out to be a dentist.",
    "You spend the shift running sealed boxes between people who won't make eye contact. Nobody tips.",
  ])}</p><p>You make ${gbp(pay)}. Your knees cost you ${h} health.</p>`);
  train(s, "muscle", 1);
  maybeStop(s);
  spend(s);
}

function scav(s) {
  s.pic = "sump";
  const r = check(s, "cunning", 7, s.origin === "sump" || (s.pastKnown && s.past === "sump") ? 1 : 0);
  say(s, r.line);
  if (r.ok) {
    let find = rnd(30, 120) + r.margin * 15;
    let what = pick(["a box of OkLin cable nobody signed for", "three handsets with intact screens", "a coil of copper under a collapsed stair",
      "a drowned delivery drone, motors still good", "a pawn ticket for something called 'the brass hand'"]);
    if (Math.random() < 0.08) { find += 400; what = "a working ocular implant in a sealed bag. You don't ask where the owner went"; }
    money(s, find);
    say(s, `<p>You find ${what}. The scrap man on Fourth gives you ${gbp(find)}.</p>`);
  } else {
    const h = hurt(s, rnd(5, 12), "job");
    say(s, `<p>${pick(["A ceiling gives way.", "Rusted rebar opens your arm.", "Someone else found the spot first, and they had a pipe."])} You lose ${h} health and find nothing.</p>`);
  }
  train(s, "cunning", 1);
  maybeStop(s);
  spend(s);
}

function mark(s) {
  s.pic = "street";
  const r = check(s, "charm", 8);
  say(s, r.line);
  if (r.ok) {
    const take = Math.round((rnd(80, 180) + skill(s, "charm") * 12) * regionPay(s));
    money(s, take); heat(s, 4); rep(s, 0.5);
    say(s, `<p>${pick([
      "A tourist from upriver wants a 'real Sump experience'. You sell him one: a guided tour of a building that doesn't exist.",
      "You run the three-cup game outside the tram station. The pea is in your sleeve. The pea is always in your sleeve.",
      "A junior OkLin manager believes you're a talent scout. He buys dinner, and a 'portfolio fee'.",
    ])} You walk away with ${gbp(take)}.</p>`);
  } else {
    heat(s, 9);
    say(s, `<p>The mark is a plain-clothes OkLin security officer. You run. You get away, mostly. Your face is in a database now.</p>`);
  }
  train(s, "charm", 1);
  maybeStop(s, 0.05);
  spend(s);
}

function skim(s) {
  s.pic = "den";
  const r = check(s, "tech", 9);
  say(s, r.line);
  if (r.ok) {
    const take = Math.round((rnd(150, 350) + skill(s, "tech") * 22) * regionPay(s));
    money(s, take); heat(s, 6);
    say(s, `<p>You sit in a café with a cracked handset and a stolen sniffer and lift fractions of a penny off every payment that passes. By closing time the fractions add up to ${gbp(take)}.</p>`);
  } else {
    heat(s, 14);
    say(s, `<p>The node is a honeypot. OkLin's security pings back before you can pull the plug. You leave your coffee and your dignity.</p>`);
  }
  train(s, "tech", 1);
  maybeStop(s);
  spend(s);
}

function fight(s) {
  s.pic = "gate";
  const dc = 8 + Math.floor(repN(s) / 20);
  const r = check(s, "muscle", dc);
  say(s, r.line);
  const foe = pick(["a docker called Big Lamb", "a woman with chrome forearms and a grudge against everyone", "a kid half your age and twice your speed", "an ex-OkLin guard with a metal knee"]);
  if (foe.includes("Big Lamb")) meet(s, "lamb");
  if (r.ok) {
    const purse = 100 + repN(s) * 6;
    money(s, purse); rep(s, 3);
    const h = hurt(s, rnd(4, 10), "pit");
    say(s, `<p>You face ${foe}. The crowd is loud, then louder. You win. The purse is ${gbp(purse)}, minus ${h} health in bruises.</p>`);
  } else {
    const h = hurt(s, rnd(15, 28), "pit");
    rep(s, -1);
    say(s, `<p>You face ${foe}. You remember the first minute. Somebody carries you out. That cost ${h} health.</p>`);
  }
  train(s, "muscle", 2);
  maybeStop(s);
  spend(s);
}

function deal(s) {
  s.pic = "alley";
  s.dealing = true;
  const r = check(s, "charm", 7);
  say(s, r.line);
  let room = (r.ok ? 6 : 2) + skill(s, "charm") + Math.max(0, r.margin);
  let made = 0, caseUp = 0;
  const sold = [];
  for (const d of DRUGS) {
    const n = Math.min(room, have(s, d));
    if (!n) continue;
    take(s, d, n); room -= n;
    made += n * ITEMS[d].street * (r.ok ? 1.1 : 0.8) * CUTS[s.cut].mult * (REGIONS[s.loc] || REGIONS.sump).price;
    overdoses(s, d, n);
    caseUp += n * ITEMS[d].case * 1.5;
    sold.push(n + " " + ITEMS[d].name);
  }
  made = Math.round(made);
  money(s, made); addCase(s, caseUp); heat(s, 3);
  say(s, `<p>${r.ok ? pick([
    "You stand outside the all-night laundry and the customers find you. They always find you.",
    "Shift change at the docks. You sell out of your coat pockets in twenty minutes.",
    "A Glassline kid pulls up in a car worth more than your street and buys like it's a dare.",
  ]) : "Slow night. Everyone's skint, or scared, or both. You shift a little and haggle the rest away."}</p>
  <p>You sell ${sold.join(", ")}${s.cut ? `, ${CUTS[s.cut].short}` : ""}, for ${gbp(made)}.</p>`);
  train(s, "charm", 1);
  maybeStop(s, 0.15);
  if (!s.stop) s.dealing = false;
  spend(s);
}

function restAct(s) {
  s.pic = s.home === "bunk" ? "sump" : "housing";
  const n = HOMES[s.home].rest;
  heal(s, n);
  say(s, `<p>You sleep in ${HOMES[s.home].name}. ${s.home === "rough" ? "Someone steps over you twice in the night. The concrete gives nothing back." : s.home === "bunk" ? "The pipe clanks every twenty minutes." : "It's quiet, for Varn."} You get back ${n} health.</p>`);
  spend(s);
}

function lieLow(s) {
  s.pic = "train";
  const n = 8 + (s.home === "bunk" ? 0 : 3);
  heat(s, -n);
  say(s, `<p>${pick([
    "You ride the tram loop end to end, twice, with your hood up. Nobody looks at anybody on the tram.",
    "You sit in the back of a noodle shop and read the same newspaper three times.",
    "You spend the afternoon at your mother's grave. It's on an OkLin lease, like everything else, but the cameras there are broken.",
  ])}</p><p>Heat drops by ${n}.</p>`);
  spend(s);
}

Story.add("Outcome", {
  img: s => s.pic,
  meets: s => s.stop ? ["kipp", "police"] : [],
  render: (s) => s.stop ? `${s.out.join("")}${stopScene(s)}` : `${s.out.join("")}${choices([carryOn(s)])}`,
});

/* ============ the Civic Police on the street ============ */

function pavementTax(s) { return clamp(Math.round(20 + Math.max(0, s.cash) * 0.03), 20, 600); }

function stopScene(s) {
  const tax = pavementTax(s);
  const holding = carrying(s);
  const names = [
    s.fac.tally.rank >= 1 && "Mention Fennick",
    s.fac.police.rank >= 1 && "Remind Kipp you're on his list",
  ].filter(Boolean);
  return `<div class="stop"><h3>Stop and search</h3>
    <p>On the way back, two Civic Police officers step out of a doorway. The big one is Sergeant Kipp: you know him by the
    laugh. His partner never speaks. "Evening, citizen," says Kipp. "Random check. You look random."</p>
    ${holding ? `<p class="bad">You're carrying. If they search you, they'll find it.</p>` : `<p class="meta">You're clean. That won't necessarily help.</p>`}
    ${choices([
      s.cash >= tax ? link(`Pay the "pavement tax" <small>(${gbp(tax)})</small>`, "StopResult", s => {
        s.out = []; s.cash -= tax; standing(s, "police", 1);
        say(s, `<p>Kipp counts it in front of you, slowly, so you know he's counting. "Mind how you go." Nobody writes anything down.</p>`);
      }) : dead("Pay the pavement tax", "you can't cover it"),
      link("Let them search you", "StopResult", s => {
        s.out = [];
        if (carrying(s)) {
          const lost = confiscate(s);
          const fine = Math.min(Math.max(0, s.cash), rnd(100, 300));
          s.cash -= fine; addCase(s, 12); heat(s, 6);
          say(s, `<p>They find ${lost.join(" and ")}. Kipp's partner puts it in his own coat, not an evidence bag. You'll see it on a corner by midnight.</p>
            <p>There's a ${gbp(fine)} "processing fee", and your name goes in the file.</p>`);
        } else {
          const fee = Math.min(Math.max(0, s.cash), rnd(10, 40));
          s.cash -= fee;
          let line = `They turn out your pockets and find nothing worth taking, so they take ${gbp(fee)} for their trouble.`;
          if (Math.random() < 0.4) line += ` Kipp shoves you into the wall on the way past, for the cameras that aren't working. ${hurt(s, rnd(3, 8), "police")} health.`;
          say(s, `<p>${line}</p>`);
        }
      }),
      link("Talk your way out <small>(Charm, need 9)</small>", "StopResult", s => {
        s.out = [];
        const r = check(s, "charm", 9);
        say(s, r.line);
        if (r.ok) say(s, `<p>You ask after Kipp's knee, his pension and his beach. By the end he's telling you about the beach. He waves you on.</p>`);
        else stopGoesBad(s, "Kipp stops smiling.");
      }),
      link("Run <small>(Cunning, need 9)</small>", "StopResult", s => {
        s.out = [];
        const r = check(s, "cunning", 9);
        say(s, r.line);
        if (r.ok) { heat(s, 4); say(s, `<p>Through a noodle shop, over a wall, down a stair only Sump kids know. Kipp is too big for the stair.</p>`); }
        else { standing(s, "police", -3); stopGoesBad(s, "Kipp's partner is faster than he looks.", 10); }
      }),
      have(s, "fakeid") ? link("Show them your fake ID", "StopResult", s => {
        s.out = []; take(s, "fakeid", 1);
        say(s, `<p>Kipp runs it. It comes back as a clean OkLin employee with a pension. "Sorry for the trouble, sir," he says, and means it, which is the worst part. The ID's burnt now.</p>`);
      }) : null,
      ...names.map(n => link(n, "StopResult", s => {
        s.out = [];
        say(s, `<p>The name changes Kipp's whole face. "Should've said." They're gone before you finish the sentence.</p>`);
      })),
    ])}</div>`;
}

function stopGoesBad(s, why, extraHurt) {
  const h = hurt(s, rnd(8, 16) + (extraHurt || 0), "police");
  let line = `${why} You lose ${h} health in an alley with no cameras.`;
  if (carrying(s)) { const lost = confiscate(s); addCase(s, 15); line += ` They take ${lost.join(" and ")}, and your name goes in the file.`; }
  else { const fee = Math.min(Math.max(0, s.cash), rnd(30, 90)); s.cash -= fee; line += ` They take ${gbp(fee)} on the way out.`; }
  heat(s, 5);
  say(s, `<p>${line}</p>`);
}

Story.add("StopResult", {
  img: "alley",
  render: (s) => `${s.out.join("")}${choices([carryOn(s)])}`,
});

/* ============ the market under the flyover ============ */

Story.add("Flyover", {
  img: "food",
  render: (s) => {
    const vell = canBuyFromVell(s);
    const bw = canBuyBlackwater(s);
    const buy = (id, n, label) => {
      const I = ITEMS[id], cost = I.buy * n;
      return s.cash >= cost ? link(`${label || "Buy " + n} <small>(${gbp(cost)})</small>`, "Flyover", s => { s.cash -= cost; give(s, id, n); })
                            : dead(label || "Buy " + n, "need " + gbp(cost));
    };
    const drugRow = (id) => {
      const I = ITEMS[id];
      if (id === "blackwater" && !bw) return `<li><b>${I.name}</b> <small class="meta">Vell doesn't sell this to people she doesn't know well. (Street name 30, or friends in the Tallymen or the police.)</small></li>`;
      const sell = have(s, id) ? link(`Sell her 5 back <small>(${gbp(I.buy * 3)})</small>`, "Flyover", s => { const n = Math.min(5, have(s, id)); take(s, id, n); money(s, Math.round(I.buy * 0.6 * n)); }, { cls: "quiet" }) : "";
      return `<li><b>${I.name}</b> <small>${gbp(I.buy)} each, sells for about ${gbp(I.street)}</small> ${buy(id, 5)} · ${buy(id, 20)} · ${buy(id, 50)} ${sell}<br><span class="aside">${I.desc}</span></li>`;
    };
    const gear = ["knife", "picks", "deck", "pistol"].map(id => {
      const I = ITEMS[id];
      return `<li>${have(s, id) ? `<b>${I.name}</b> <small>(you have one)</small>` : buy(id, 1, `${I.name}`)} <span class="aside">${I.desc}</span></li>`;
    }).join("");
    const supplies = ["medkit", "burner", "fakeid", "precursor"].map(id => {
      const I = ITEMS[id];
      if (id === "precursor" && !vell) return "";
      return `<li>${buy(id, 1, `${I.name}`)} <small>${have(s, id) ? `(you have ${have(s, id)})` : ""}</small> <span class="aside">${I.desc}</span></li>`;
    }).join("");
    return `<h2>Under the flyover</h2>
      <p>Beneath the eight-lane flyover, out of the rain and out of sight of the drones, a market runs all night. Stalls built from car doors
      and shipping pallets. Generators. Someone selling soup that is mostly pepper.</p>
      <h3>Auntie Vell's ambulance</h3>
      ${vell ? `<p>A converted ambulance with the windows painted black. Vell leans out wearing a gas mask pushed up like a hat.
        "Wholesale only, love. Run it through a business and nobody looks twice. Sell it on a corner and everybody does."</p>
        <ul class="choices">${DRUGS.map(drugRow).join("")}</ul>`
      : `<p>A converted ambulance with the windows painted black. A woman in a gas mask looks at you for a long time and slides the window shut.
        She doesn't sell to strangers. Get a bit of a street name, or friends in the Tallymen, and come back.</p>`}
      <h3>Tin Pedro's hardware</h3>
      <p>A stall made of car doors. Pedro talks the whole time you're there, mostly about his ex-wife.</p>
      <ul class="choices">${gear}</ul>
      <h3>Supplies</h3>
      <ul class="choices">${supplies}</ul>
      <p class="meta">You have ${drugUnits(s)} units of stock. Check your Bag in the sidebar.</p>
      ${vell ? cutLinks(s, "Flyover") : ""}
      ${choices([link("Back to the street", "Street")])}`;
  },
});

/* ============ night and morning ============ */

Story.add("Nightfall", {
  img: "towers", tags: ["night"],
  render: (s) => `
    <h2>Night ${s.day - 1}</h2>
    <p>You lie awake and do the sums.</p>
    <ul class="report">${s.report.map(([c, t]) => `<li class="${c}">${t}</li>`).join("") || "<li>Nothing came in. Nothing went out. A quiet sort of poverty.</li>"}</ul>
    <p class="total">Cash: <b class="${s.cash < 0 ? "neg" : ""}">${gbp(s.cash)}</b>${s.out.length ? "" : ""}</p>
    ${choices([link("Sleep", s => pickEvent(s), null, { cls: "big" })])}`,
});

Story.add("Morning", {
  img: s => ["bunk", "rough"].includes(s.home) ? "sump" : "housing",
  render: (s) => `
    <h2>Day ${s.day}</h2>
    <p>${pick([
      "You wake up. That's the first win of the day.",
      "Grey light through the window. Somebody upstairs is practising the trumpet, badly, with real commitment.",
      "The radio says it's going to rain. The radio has never once been wrong about that.",
      "You dreamed about money again. It was the old paper kind, and it was wet.",
    ])}</p>
    ${s.health < 30 ? `<p class="bad">You feel terrible. You should see Doc Sorrel, or at least sleep.</p>` : ""}
    ${s.heat > 70 ? `<p class="bad">There's a drone parked across the street. It has been there all night.</p>` : ""}
    ${choices([link("Out you go", "Street", s => { s.loc = homeRegion(s); }, { cls: "big" })])}`,
});

/* ============ the bar ============ */

Story.add("Bar", {
  img: "club",
  render: (s) => {
    const rumour = pick(RUMOURS(s));
    const recruits = s.recruits.map((r, i) => {
      const cost = r.wage * 3;
      const can = s.cash >= cost;
      return `<li><b>${esc(r.name)}</b>, ${SKILLS[r.skill].name} ${r.lvl * 10}. ${cap(r.quirk)}. Wants ${gbp(r.wage)} a day.
        ${can ? link(`Hire (${gbp(cost)} up front)`, "Bar", s => { s.cash -= cost; const c = s.recruits.splice(i, 1)[0]; s.crew.push(c); })
              : dead("Hire", "need " + gbp(cost))}</li>`;
    }).join("");
    const contacts = Object.keys(FACTIONS).map(f => {
      const F = FACTIONS[f];
      if (s.fac[f].st <= -30) return dead(`${cap(F.name)}`, "they won't talk to you");
      return link(`Talk to ${F.contact}`, "Board", s => { s.sel = f; }) + ` <span class="aside">${cap(F.name)}: ${F.blurb}</span>`;
    });
    return `
      <h2>The Drowned Lamp</h2>
      <p>The bar is a converted pump room. The old valves are still on the walls, painted gold. The drinks are
      cheap and the bartender, Hollis, has one rule: nobody gets killed before closing.</p>
      <p class="hand">Hollis leans over: "${rumour}"</p>
      <h3>Who's buying</h3>${choices(contacts)}
      <h3>Who's looking for work</h3>
      <ul class="choices">${recruits || "<li>Nobody new tonight. Come back in a day or two.</li>"}</ul>
      ${choices([link("Back to the street", "Street")])}`;
  },
});

function RUMOURS(s) {
  const r = [
    "OkLin's share price is a mood ring. Buy when the Choir's loud, sell when they're quiet.",
    "Mother Ilse will sell you anything with walls. She once sold a man a wall.",
    "A noodle cart's the oldest start in Varn. My grandfather had one. Lost it in a card game. Won a bar.",
    "Fennick lends to anyone. Paying him back is the tricky bit. Every seventh day, he sends somebody round.",
    "Doc Sorrel puts chrome in at cost if you don't ask where it came from.",
    "Grandmother Sept hasn't left her flat in eleven years. Doesn't need to.",
    "They say the flood in the lower Sump wasn't an accident. They say a lot of things. Only paper proves anything.",
    "The Assembly's for sale, but not cheap. You'd need a street name people trust, and a hundred and fifty thousand in a bag.",
    "Somebody in the wires has been talking to the better hackers. Only the ones good enough to hear it.",
    "Run anything dirty and the Tallymen want a cut, unless you're high enough up that you're the one cutting.",
    "Heat cools off faster if you've got friends in the Assembly. Or OkLin. Mostly OkLin.",
  ];
  if (s.debt > 0) r.push("You owe Fennick, right? Don't be short on the seventh day. Three strikes and they stop asking.");
  if (s.heat > 60) r.push("You're hot. I mean it. There were two suits in here asking about you.");
  if (!s.holdings.length) r.push("You'll never get out of the gutter doing odd jobs. You need something that makes money while you sleep.");
  return r;
}

Story.add("Board", {
  img: s => ({ corp: "office", tally: "gate", choir: "crowd", assembly: "uptown" })[s.sel],
  render: (s) => {
    const f = s.sel, F = FACTIONS[f], me = s.fac[f];
    const list = offers(s, f);
    const night = dayOver(s);
    if (s.jobDay[f] === s.day) return `<h2>${cap(F.full)}</h2><p>${cap(F.contact)} shakes their head. "You've done enough for us today. Come back tomorrow."</p>${choices([link("Back to the bar", "Bar")])}`;
    const jobs = list.map(c => `
      <div class="job"><h4>${c.title} <small>${gbp(c.pay)}</small></h4>
      <p>${c.text}</p>
      ${choices(c.ways.map(w => night ? dead(w[1], "too late today")
        : link(`${w[1]} <small>(${SKILLS[w[0]].name} ${P100(skill(s, w[0]))}${crewHelp(s, w[0]) ? " with help" : ""}, ${odds(s, w[0], w[2], crewHelp(s, w[0]))}% chance)</small>`,
            "Outcome", s => { s.pic = null; runContract(s, c, w); s.back = "Street"; })))}
      ${c.hurts ? `<p class="meta">This will annoy ${Object.keys(c.hurts).map(x => FACTIONS[x].name).join(" and ")}.</p>` : ""}
      </div>`).join("");
    return `
      <h2>${cap(F.full)}</h2>
      <p>${cap(F.contact)} looks you over. To ${F.name}, you're a <b>${F.ranks[me.rank]}</b> (standing ${Math.round(me.st)}).
      ${me.rank < 4 ? `Get to ${RANK_AT[me.rank + 1]} and you'll be a ${F.ranks[me.rank + 1]}.` : "There's nowhere higher to go except the top."}</p>
      ${jobs || "<p>Nothing for you today. Come back tomorrow.</p>"}
      ${choices([link("Back to the bar", "Bar")])}`;
  },
});

/* ============ business ============ */

Story.add("Realty", {
  img: "walled",
  render: (s) => {
    const rows = Object.keys(HOLDINGS).map(k => {
      const H = HOLDINGS[k];
      const why = [];
      if (s.cash < H.cost) why.push("need " + gbp(H.cost));
      if (repN(s) < H.repReq) why.push("street name " + H.repReq);
      const lw = licenceWhy(s, k); if (lw) why.push(lw);
      const needTxt = H.need ? `Needs ${SKILLS[H.need[0]].name} ${H.need[1] * 10} (yours or a manager's).` : "Anyone can run it.";
      return `<div class="job"><h4>${H.name} <small>${gbp(H.cost)}</small></h4>
        <p>${H.blurb}</p><p class="meta">Makes about ${gbp(H.base)} a day with a manager. ${needTxt}</p>
        ${choices([why.length ? dead("Buy", why.join(", ")) : link("Buy it", "Holdings", s => { buyHolding(s, k); })])}</div>`;
    }).join("");
    return `<h2>Mother Ilse's realty</h2>
      <p>Mother Ilse runs her business from a folding table under an awning. She has a ledger, a cat, and a
      memory for every property deed in the ward. "Everything's for sale," she says. "Some of it's even legal."</p>
      ${rows}${choices([link("Back to the street", "Street")])}`;
  },
});

Story.add("Holdings", {
  img: "market",
  render: (s) => {
    if (!s.holdings.length) return `<p>You don't own anything yet.</p>${choices([link("Back", "Street")])}`;
    const idle = s.crew.filter(c => c.job === "idle" || c.job === "hustle");
    const rows = s.holdings.map(h => {
      const H = HOLDINGS[h.type];
      const m = manager(s, h);
      const run = canRun(s, h);
      const up = Math.round(H.cost * h.level * 0.8);
      const est = Math.round(holdingTake(s, h) - H.base * 0.15 * h.level - staffWages(h));
      return `<div class="job"><h4>${h.name ? `${bizName(h)} <small>(${H.name.toLowerCase()})</small>` : H.name}${h.level > 1 ? " · level " + h.level : ""} ${h.dirty ? '<span class="stamp">dirty</span>' : ""}${h.front ? '<span class="stamp">front</span>' : ""}</h4>
        <p class="meta">${run ? `Clearing about ${gbp(est)} a day.` : `<span class="bad">Nobody here can run it. Needs ${SKILLS[H.need[0]].name} ${H.need[1] * 10}.</span>`}
        ${h.closed ? ` <span class="bad">Shut for ${h.closed} more day(s).</span>` : ""}
        Managed by ${m ? esc(m.name) : "nobody (you drop by when you can, so it runs at 60%)"}. ${(h.staff || []).length} staff.</p>
        ${choices([
          h.level < 3 ? (s.cash >= up ? link(`Expand it (${gbp(up)})`, "Holdings", s => { s.cash -= up; s.holdings.find(x => x.id === h.id).level++; rep(s, 1); })
                                       : dead("Expand", "need " + gbp(up))) : null,
          link(h.dirty ? "Run it clean again" : `${H.dirty} <small>(+70% take, +3 heat a day)</small>`, "Holdings",
            s => { const x = s.holdings.find(x => x.id === h.id); x.dirty = !x.dirty; }),
          link(h.front ? "Stop using it as a drug front" : `Use it as a front for drugs <small>(sells up to ${frontCap(s, h)} units a night from your stock)</small>`, "Holdings",
            s => { const x = s.holdings.find(x => x.id === h.id); x.front = !x.front; }),
          ...(["clinic", "works"].includes(h.type) ? cookLinks(s) : []),
          link(`Make it yours <small>(name, look, ${h.regulars || 0} regulars)</small>`, "BizStyle", s => { s.sel = h.id; }),
          hiringLink(h),
          canRunYourself(s, h) ? doIt("Run it yourself today", s => workOwn(s, h)) : null,
          m ? link(`Take ${esc(m.name)} off it`, "Holdings", s => { const c = s.crew.find(c => c.id === m.id); if (c) c.job = "idle"; else s.holdings.find(x => x.id === h.id).mgr = null; }) : null,
          ...(!m ? idle.map(c => link(`Put ${esc(c.name)} in charge <small>(${SKILLS[c.skill].name} ${c.lvl * 10})</small>`, "Holdings",
            s => { s.crew.find(x => x.id === c.id).job = "h" + h.id; })) : []),
          link(`Sell it <small>(${gbp(H.cost * (0.4 + 0.2 * h.level))})</small>`, "Holdings", s => {
            const i = s.holdings.findIndex(x => x.id === h.id);
            money(s, H.cost * (0.4 + 0.2 * h.level));
            s.crew.forEach(c => { if (c.job === "h" + h.id) c.job = "idle"; });
            s.holdings.splice(i, 1);
          }, { cls: "quiet" }),
        ])}</div>`;
    }).join("");
    return `<h2>Your businesses</h2>
      <p>Ilse's cat has followed you. It inspects each property and seems unimpressed.</p>
      ${s.holdings.some(h => h.front) ? `<p class="meta">Fronts sell from your stock every night: ${drugUnits(s)} units right now. No stock, no sales. Buy at the flyover, or cook it at a clinic or fab works.</p>` : ""}
      ${s.holdings.some(h => h.front) ? cutLinks(s, "Holdings") : ""}
      ${rows}${choices([link("Buy more", "Realty"), link("Back to the street", "Street")])}`;
  },
});

function frontCap(s, h) {
  const H = HOLDINGS[h.type], m = manager(s, h);
  return Math.round(6 * h.level * (1 + Math.log10(Math.max(1, H.base / 50))) * (m && m.skill === "cunning" ? 1.25 : 1));
}

const RECIPES = [
  { out: "glint", n: 15, drums: 1, dc: 7, name: "Glint" },
  { out: "drift", n: 6, drums: 1, dc: 9, name: "Drift" },
  { out: "blackwater", n: 5, drums: 2, dc: 11, name: "Blackwater" },
];
function cookLinks(s) {
  if (dayOver(s)) return [dead("Cook in the back room", "too late today")];
  return RECIPES.map(R => have(s, "precursor") >= R.drums
    ? doIt(`Cook ${R.n} ${R.name} <small>(${R.drums} drum${R.drums > 1 ? "s" : ""}, Tech, need ${R.dc})</small>`, s => cook(s, R))
    : dead(`Cook ${R.name}`, `need ${R.drums} precursor drum${R.drums > 1 ? "s" : ""}`));
}
function cook(s, R) {
  s.pic = "clinic";
  take(s, "precursor", R.drums);
  s.flags.cooked = true;
  const r = check(s, "tech", R.dc);
  say(s, r.line);
  if (r.ok) {
    const n = R.n + Math.max(0, r.margin);
    give(s, R.out, n);
    addCase(s, 2);
    say(s, `<p>You lock the back room, put the extractor on full and work through the evening in a borrowed respirator. ${n} ${R.name}, bagged and labelled with a little sun with teeth.</p>`);
  } else {
    const h = hurt(s, rnd(5, 15), "cook");
    addCase(s, 5);
    say(s, `<p>Something goes the wrong colour. You get out before the smoke does. The drum's ruined, the neighbours are asking questions, and you've lost ${h} health.</p>`);
  }
  train(s, "tech", 1);
  spend(s);
}

Story.add("Crew", {
  img: "food",
  render: (s) => {
    const rows = s.crew.map(c => {
      const jobs = [["idle", "Stand down"], ["guard", "Watch my back"], ["hustle", "Run small jobs"]]
        .filter(j => j[0] !== c.job)
        .map(j => link(j[1], "Crew", s => { s.crew.find(x => x.id === c.id).job = j[0]; }));
      const mood = c.loyalty >= 70 ? "would take a bullet for you, probably" : c.loyalty >= 40 ? "is fine with the arrangement" : c.loyalty >= 20 ? "is looking at other offers" : "is about to do something stupid";
      return `<div class="job"><h4>${esc(c.name)} <small>${SKILLS[c.skill].name} ${c.lvl * 10} · ${gbp(c.wage)}/day</small></h4>
        <p>${cap(c.quirk)}. Currently ${jobName(s, c)}. ${cap(mood)} (loyalty ${Math.round(c.loyalty)}/100).</p>
        ${choices([...jobs, ...crewExtras(s, c),
          link(`Pay them more <small>(+${gbp(Math.ceil(c.wage * 0.2))}/day, loyalty up)</small>`, "Crew", s => {
            const x = s.crew.find(x => x.id === c.id); x.wage = Math.ceil(x.wage * 1.2); x.loyalty = clamp(x.loyalty + 20, 0, 100); }),
          link("Let them go", "Crew", s => { s.crew = s.crew.filter(x => x.id !== c.id); }, { cls: "quiet" }),
        ])}</div>`;
    }).join("");
    return `<h2>Your crew</h2>
      <p class="meta">Managers make businesses pay. Guards soak up damage and raids. Hustlers bring in a little each night, plus a little heat.
      Idle or hustling crew can tag along on contracts that use their skill, for a +1 each.</p>
      ${rows || "<p>Nobody yet. The Drowned Lamp is where people look for work.</p>"}
      ${choices([link("Back to the street", "Street")])}`;
  },
});

Story.add("Shares", {
  img: "office",
  render: (s) => {
    const p = s.price;
    const lots = [10, 50, 200].map(n =>
      s.cash >= n * p ? link(`Buy ${n} <small>(${gbp(n * p)})</small>`, "Shares", s => { s.cash -= n * p; s.shares += n; }) : dead(`Buy ${n}`, "need " + gbp(n * p)));
    const sells = [10, 50, 200].map(n =>
      s.shares >= n ? link(`Sell ${n} <small>(${gbp(n * p)})</small>`, "Shares", s => { money(s, n * p); s.shares -= n; }) : null);
    return `<h2>OkLin share terminal</h2>
      <p>A kiosk in the tram station, bolted down twice. The screen shows OkLin's logo: a smiling sun. Somebody has drawn teeth on it.</p>
      <p>Price: <b>${gbp(p)}</b> a share (${p >= s.priceWas ? "up" : "down"} from ${gbp(s.priceWas)}). You hold <b>${s.shares}</b>.
      Shares pay a small dividend every night. Six hundred of them and a board seat would make you dangerous.</p>
      ${choices([...lots, ...sells])}${choices([link("Back to the street", "Street")])}`;
  },
});

Story.add("Loans", {
  img: "gate",
  render: (s) => {
    const lim = loanLimit(s);
    const borrow = [100, 500, 2000, 10000].filter(n => n <= lim).map(n =>
      link(`Borrow ${gbp(n)}`, "Loans", s => { s.cash += n; s.debt += n; standing(s, "tally", 1); }));
    const repay = [100, 500, 2000, s.debt].filter((n, i, a) => n > 0 && n <= s.debt && a.indexOf(n) === i).map(n =>
      s.cash >= n ? link(n === s.debt ? `Pay it all off (${gbp(n)})` : `Repay ${gbp(n)}`, "Loans", s => { s.cash -= n; s.debt -= n; if (!s.debt) s.strikes = 0; })
                  : dead(`Repay ${gbp(n)}`, "not enough cash"));
    return `<h2>Fennick's back room</h2>
      <p>Behind a laundry, past the dryers, a room with a desk and a man counting beads. Fennick lends at five per cent.
      Per day. Every seventh day someone comes to collect at least a fifth of what you owe.</p>
      <p>You owe <b>${gbp(s.debt)}</b>. ${s.strikes ? `Strikes: <b class="neg">${s.strikes} of 3</b>.` : ""} He'll lend you up to ${gbp(lim)} more.</p>
      ${choices([...borrow, ...repay])}${choices([link("Back to the street", "Street")])}`;
  },
});

/* ============ body ============ */

Story.add("Clinic", {
  img: "clinic",
  render: (s) => {
    const miss = s.maxHealth - s.health;
    const healCost = Math.round(miss * 3 * (s.moral >= 40 ? 0.6 : s.moral <= -60 ? 1.5 : 1));
    const can = !dayOver(s);
    const chrome = Object.keys(CHROME).filter(id => !s.chrome.includes(id)).map(id => {
      const C = CHROME[id];
      const why = [];
      if (s.cash < C.cost) why.push("need " + gbp(C.cost));
      if (C.req && s.skills[C.req[0]] < C.req[1] * 10) why.push(`${SKILLS[C.req[0]].name} ${C.req[1] * 10}`);
      if (s.chrome.length >= 5) why.push("no room left in you");
      if (s.health <= C.hurt) why.push("too weak for surgery");
      if (!can) why.push("too late today");
      const label = `${C.name} <small>${gbp(C.cost)}${C.skill ? `, +${C.amt * 10} ${SKILLS[C.skill].name}` : ""}</small>`;
      return (why.length ? dead(label, why.join(", ")) : doIt(label, s => {
        s.pic = "clinic"; s.cash -= C.cost; s.chrome.push(id); hurt(s, C.hurt, "surgery");
        say(s, `<p>Doc Sorrel works with the radio on. You count ceiling tiles until you can't. When you wake up: ${C.blurb}</p><p>The surgery cost ${C.hurt} health.</p>`);
        spend(s);
      })) + ` <span class="aside">${C.blurb}</span>`;
    });
    return `<h2>Doc Sorrel's clinic</h2>
      <p>Doc Sorrel is seventy, smokes during surgery, and has never lost a patient she liked.</p>
      ${choices([miss > 0 ? (s.cash >= healCost ? link(`Patch me up <small>(${gbp(healCost)}, back to full)</small>`, "Clinic", s => { s.cash -= healCost; s.health = s.maxHealth; })
                                                : dead("Patch me up", "need " + gbp(healCost))) : dead("Patch me up", "you're fine")])}
      ${s.moral >= 40 ? `<p class="meta">She charges you less than most. "You're one of the decent ones," she says, "God help you."</p>` : s.moral <= -60 ? `<p class="meta">She charges you more than most, and tells you why.</p>` : ""}
      ${s.addict >= 10 ? `<h3>The habit</h3><p>Sorrel looks at your eyes and your hands and doesn't need to ask. Habit: ${Math.round(s.addict)} of 100.</p>
        ${choices([s.cash >= 400 + s.addict * 20 && can ? doIt(`Three days drying out on her back-room cot <small>(${gbp(400 + s.addict * 20)}, takes the rest of the day)</small>`, s => {
          s.pic = "clinic"; s.cash -= 400 + Math.round(s.addict * 20); s.addict = Math.max(0, s.addict - 45); s.withdrawal = false;
          for (const d of DRUGS) take(s, d, have(s, d)); conscience(s, 1);
          say(s, `<p>Sorrel takes your stash and flushes it while you watch. Three days of sweats, bad soup and worse radio. You come out shaky, and lighter. Habit down to ${Math.round(s.addict)}.</p>`);
          s.slot = 2; spend(s);
        }) : dead("Dry out", can ? "need " + gbp(400 + Math.round(s.addict * 20)) : "too late today")])}` : ""}
      <h3>Chrome</h3><p class="meta">Takes the rest of the slot to recover. Up to five pieces.</p>
      ${choices(chrome)}${choices([link("Back to the street", "Street")])}`;
  },
});

const TRAIN_HOW = {
  tech: "Night classes at the drowned library, where the terminals are older than you and twice as patient.",
  muscle: "The boxing gym under the flyover. The coach hits you with a broom when you drop your guard.",
  charm: "Hollis lets you work the bar for nothing. You learn to listen, which is most of it.",
  cunning: "Card games in the back of Ilse's office. You lose, and you learn why.",
};

Story.add("Train", {
  img: "walled",
  render: (s) => `<h2>Getting better</h2>
    <p>Nobody in Varn gets handed anything. You learn it or you buy it.</p>
    ${choices(Object.keys(SKILLS).map(k => {
      const cost = Math.round(1.5 * s.skills[k] * (typeof TUNING !== "undefined" ? TUNING.price : 1));
      if (s.skills[k] >= 100) return dead(SKILLS[k].name, "as good as anyone gets");
      if (dayOver(s)) return dead(SKILLS[k].name, "too late today");
      if (s.cash < cost) return dead(SKILLS[k].name, "need " + gbp(cost));
      return doIt(`${SKILLS[k].name} <small>(${gbp(cost)}; now ${Math.round(s.skills[k])}/100, about +${Math.max(1, Math.round(gainFor(s, k, 3)))})</small>`, s => {
        s.cash -= cost;
        say(s, `<p>${TRAIN_HOW[k]}</p>`);
        train(s, k, 3);
        spend(s);
      }) + ` <span class="aside">${TRAIN_HOW[k]}</span>`;
    }))}
    <h3>Memberships</h3>
    <p class="meta">A little practice every night, and a small lift to your mood. Paid weekly, with your bills.</p>
    ${choices(Object.keys(CLUBS).map(k => { const C = CLUBS[k];
      if (s.member[k]) return link(`Cancel: ${C.name} <small>(${SKILLS[C.skill].name}, ${gbp(C.week)}/week)</small>`, "Train", s => { s.member[k] = false; }, { cls: "quiet" });
      return s.cash >= C.week ? link(`Join: ${C.name} <small>(+1 ${SKILLS[C.skill].name} practice a night, ${gbp(C.week)}/week, first week now)</small>`, "Train", s => { s.cash -= C.week; s.member[k] = true; }) + ` <span class="aside">${C.text}</span>`
        : dead(`Join: ${C.name}`, "need " + gbp(C.week)); }))}
    <p class="meta">Books at any corner shop teach you a chapter a day. Friends can teach you for free once they like you.</p>
    ${choices([link("Back to the street", "Street")])}`,
});

Story.add("Housing", {
  img: "housing",
  render: (s) => `<h2>Somewhere to sleep</h2>
    <p>You live in ${HOMES[s.home].name}. Better places heal you faster and make people take you seriously. They also cost.</p>
    ${choices(Object.keys(HOMES).filter(k => k !== s.home && k !== "rough").map(k => {
      const H = HOMES[k];
      const label = `${cap(H.name)} <small>(${H.rent ? gbp(H.rent) + "/night" : "free"}, rest +${H.rest})</small>`;
      const hw = homeWhy(s, k); if (hw) return dead(label, hw);
      if (repN(s) < H.req) return dead(label, "street name " + H.req);
      if (s.cash < H.rent * 3) return dead(label, "need three nights up front, " + gbp(H.rent * 3));
      return link(label, "Housing", s => { s.home = k; s.cash -= H.rent * 2; });
    }))}
    ${choices([link("Back to the street", "Street")])}`,
});

/* ============ events ============ */

function evPage(title, body, opts) {
  return `<h2>${title}</h2>${body}${opts ? choices(opts) : choices([link("Morning comes", "Morning")])}`;
}
/* An event choice: apply fn, print lines, then carry on to the morning. */
function evDo(text, fn) {
  return link(text, "EvResult", s => { s.out = []; fn(s); });
}
Story.add("EvResult", {
  img: s => s.pic,
  render: (s) => `${s.out.join("")}${choices([link("Morning comes", "Morning", null, { cls: "big" })])}`,
});

Story.add("Ev_collector", {
  img: "gate",
  render: (s) => {
    const due = Math.max(100, Math.ceil(s.debt * 0.2));
    return evPage("Seventh day", `<p>A big man in a wet coat is sitting on the end of your bed when you get in. He has an abacus on a chain, like Fennick's, only smaller.
      "Fennick says ${gbp(due)}," he says. "Fennick says tonight."</p>`, [
      s.cash >= due ? evDo(`Pay him ${gbp(due)}`, s => { s.cash -= due; s.debt = Math.max(0, s.debt - due); say(s, `<p>He counts it twice, nods, and leaves the door open behind him.</p>`); })
                    : dead(`Pay ${gbp(due)}`, "you don't have it"),
      evDo("Explain that you're good for it", s => {
        const r = check(s, "charm", 9 + s.strikes * 2);
        say(s, r.line);
        if (r.ok) say(s, `<p>He thinks about it. "Next week. Double." That's not quite what he says, but it's what he means.</p>`);
        else { s.strikes++; const h = hurt(s, rnd(15, 25), "tally"); say(s, `<p>He doesn't argue. He just stands up. You lose ${h} health and gain a strike. That's ${s.strikes} of 3.</p>`); }
      }),
      evDo("Hit him first", s => {
        const r = check(s, "muscle", 11);
        say(s, r.line);
        if (r.ok) { standing(s, "tally", -15); rep(s, 4); s.strikes++; say(s, `<p>He goes down the stairs faster than he came up. The Tallymen will remember this. So will the neighbours, fondly. It still counts as a strike: ${s.strikes} of 3.</p>`); }
        else { s.strikes++; const h = hurt(s, rnd(25, 40), "tally"); say(s, `<p>That was a mistake. You lose ${h} health and gain a strike: ${s.strikes} of 3.</p>`); }
      }),
    ]);
  },
});

Story.add("Ev_raid", {
  img: "towers",
  render: (s) => evPage("Knock knock", `<p>The Civic Police come at four in the morning, the way they always do: six of them, armoured, with a warrant that
    has your name spelled wrong. They are looking for "irregularities". You are very irregular.</p>`, [
    evDo("Let them search and keep your mouth shut", s => {
      const guards = s.crew.filter(c => c.job === "guard").length;
      const loss = Math.round(Math.max(0, s.cash) * (guards ? 0.1 : 0.25));
      s.cash -= loss; heat(s, -25);
      const dirty = s.holdings.filter(h => h.dirty);
      const dodgy = s.holdings.filter(h => h.dirty || h.front);
      if (dodgy.length) { const h = pick(dodgy); h.closed = 3; say(s, `<p>They shut your ${HOLDINGS[h.type].name.toLowerCase()} for three days.</p>`); }
      if (drugUnits(s)) {
        for (const d of DRUGS) take(s, d, Math.ceil(have(s, d) / 2));
        addCase(s, 10);
        say(s, `<p>They find half your stock. It goes in a van that isn't going to the station.</p>`);
      }
      say(s, `<p>They take ${gbp(loss)} as "evidence". You never see it again. But the heat drops.</p>`);
    }),
    s.cash >= 1000 ? evDo("Offer the sergeant a consideration (£1,000)", s => {
      s.cash -= 1000;
      const r = check(s, "charm", 8);
      say(s, r.line);
      if (r.ok) { heat(s, -30); standing(s, "police", 3); say(s, `<p>The sergeant discovers your paperwork is in perfect order.</p>`); }
      else { heat(s, 10); say(s, `<p>She takes the money and writes 'attempted bribery' on her pad. Both things happen.</p>`); }
    }) : null,
    evDo("Out the window and over the roofs", s => {
      const r = check(s, "cunning", 10);
      say(s, r.line);
      if (r.ok) { heat(s, -10); say(s, `<p>You know these roofs. They don't. By sunrise you're eating a pork bun three wards away.</p>`); }
      else { const h = hurt(s, rnd(15, 30), "police"); heat(s, 5); say(s, `<p>The gutter gives way. You lose ${h} health.</p>`); }
    }),
  ]),
});

Story.add("Ev_betrayal", {
  img: "alley",
  render: (s) => {
    const c = s.crew.find(x => x.id === s.sel);
    if (!c) return evPage("Quiet night", "<p>Nothing happens. You check the locks twice anyway.</p>");
    return evPage("Someone's leaving", `<p>${esc(c.name)} hasn't been paid properly in a while, and it shows. You catch them at the door with a bag
      that's heavier than their own stuff should be.</p>`, [
      evDo("Let them go, and the bag too", s => { const t = Math.min(Math.max(0, s.cash), rnd(100, 400)); s.cash -= t; s.crew = s.crew.filter(x => x.id !== c.id); say(s, `<p>They take ${gbp(t)} worth and don't look back.</p>`); }),
      s.cash >= c.wage * 5 ? evDo(`Pay them what you owe, plus some (${gbp(c.wage * 5)})`, s => { s.cash -= c.wage * 5; const x = s.crew.find(x => x.id === c.id); x.loyalty = 60; say(s, `<p>They put the bag down. Neither of you mentions it again.</p>`); }) : null,
      evDo("Stop them", s => {
        const r = check(s, "muscle", 7 + Math.floor(c.lvl / 2));
        say(s, r.line);
        s.crew = s.crew.filter(x => x.id !== c.id);
        if (r.ok) { rep(s, 2); say(s, `<p>The bag stays. ${esc(c.name)} goes. Word gets around that you're not easy to rob.</p>`); }
        else { const h = hurt(s, rnd(10, 20) + (s.moral <= -60 ? 15 : 0), "crew"); s.cash -= Math.min(Math.max(0, s.cash), 300); say(s, `<p>They're better at this than you thought. You lose ${h} health and some cash.</p>`); }
      }),
    ]);
  },
});

Story.add("Ev_election", {
  img: "uptown",
  render: (s) => evPage("Ward elections", `<p>Every thirty days somebody's seat is up. Tonight it's Ward Eleven: Councillor Oyelaran, who fixed one lift,
    against Brandt, who OkLin owns outright. Posters everywhere. Half of them have teeth drawn on.</p>`, [
    evDo("Back Oyelaran", s => { standing(s, "assembly", 6); standing(s, "corp", -3); say(s, `<p>Oyelaran wins by eleven votes. Her aide remembers your face.</p>`); }),
    evDo("Back Brandt", s => { standing(s, "corp", 5); standing(s, "assembly", 2); standing(s, "choir", -3); say(s, `<p>Brandt wins comfortably. He always does. Ms. Abara sends a fruit basket.</p>`); }),
    s.cash >= 2000 ? evDo("Run a candidate of your own (£2,000)", s => {
      s.cash -= 2000;
      const r = check(s, "charm", 10);
      say(s, r.line);
      if (r.ok) { standing(s, "assembly", 12); rep(s, 5); say(s, `<p>Your candidate, a retired schoolteacher with a booming voice, wins. Now there's a councillor who owes you.</p>`); }
      else { rep(s, 1); say(s, `<p>Third place. Still, people heard your name.</p>`); }
    }) : null,
    evDo("Stay out of it", s => say(s, `<p>You sleep through the whole thing. The lifts stay broken either way.</p>`)),
  ]),
});

Story.add("Ev_kid", {
  img: "alley",
  render: (s) => evPage("Small hands", `<p>A kid bumps into you on the way home and says sorry with a smile that's too good. Your pocket is lighter.</p>`, [
    evDo("Chase her", s => {
      const r = check(s, "muscle", 7);
      say(s, r.line);
      if (r.ok) say(s, `<p>You catch her by the collar three alleys later. She hands it back with great dignity and tells you your shoes are ugly.</p>`);
      else { const t = Math.min(Math.max(0, s.cash), rnd(20, 60)); s.cash -= t; say(s, `<p>She's gone. So is ${gbp(t)}.</p>`); }
    }),
    evDo("Let her keep it", s => { const t = Math.min(Math.max(0, s.cash), rnd(20, 60)); s.cash -= t; rep(s, 0.5); conscience(s, 2); say(s, `<p>${gbp(t)}. You were her age once. Somebody let you keep it too.</p>`); }),
    evDo("Offer her work instead", s => {
      const r = check(s, "charm", 8);
      say(s, r.line);
      if (r.ok) { s.crew.push({ id: s.nextId++, name: "Wren No-Surname", skill: "cunning", lvl: 3, wage: 15, loyalty: 80, quirk: "is about eleven and won't say where she sleeps", job: "idle" }); say(s, `<p>She considers this very seriously, then shakes your hand. Wren is on the crew now.</p>`); }
      else { const t = Math.min(Math.max(0, s.cash), rnd(20, 60)); s.cash -= t; say(s, `<p>She laughs and runs. With ${gbp(t)}.</p>`); }
    }),
  ]),
});

Story.add("Ev_flood", {
  img: "sump",
  render: (s) => evPage("High water", `<p>Rain all evening. OkLin's pumps are on their night schedule, which means they're off. The Sump floods to the knee.</p>`, [
    evDo("Bail out your neighbours", s => { const h = hurt(s, 6, "flood"); rep(s, 2); conscience(s, 3); standing(s, "choir", 2); say(s, `<p>You spend half the night passing buckets. People notice. It cost ${h} health.</p>`); }),
    evDo("Save your own things", s => { if (s.home === "bunk") { const h = hurt(s, 4, "flood"); say(s, `<p>Everything you own fits in one bag. You hold it over your head until dawn. ${h} health.</p>`); } else say(s, `<p>You live above the waterline now. You watch from the window. It feels worse than you expected.</p>`); }),
    evDo("Sell sandbags at triple price", s => { const t = rnd(60, 160); money(s, t); rep(s, -2); conscience(s, -3); say(s, `<p>You make ${gbp(t)}. Nobody thanks you.</p>`); }),
  ]),
});

Story.add("Ev_pumps", {
  img: "sump",
  render: () => evPage("The pumps sing", `<p>It rains all night, and the Sump stays dry. The pumps you freed hum under the street like a choir.
    In the morning someone has painted a picture of a pump on your door. You think it's a compliment.</p>`, [
    evDo("Smile", s => { rep(s, 1); say(s, `<p>You smile. It's been a while.</p>`); }),
  ]),
});

Story.add("Ev_inspector", {
  img: "office",
  render: (s) => {
    const h = pick(s.holdings);
    const bribe = 80 + HOLDINGS[h.type].base;
    return evPage("An inspector calls", `<p>An OkLin Municipal Compliance officer turns up at your ${HOLDINGS[h.type].name.toLowerCase()} with a clipboard and a thermos.
      There are, he says, forty-one violations. There are, he implies, ways to make some of them go away.</p>`, [
      s.cash >= bribe ? evDo(`Make them go away (${gbp(bribe)})`, s => { s.cash -= bribe; standing(s, "corp", 1); say(s, `<p>He finds only two violations, both minor. He takes a bowl of something on the way out.</p>`); }) : null,
      evDo("Argue every single point", s => {
        const r = check(s, "cunning", 9);
        say(s, r.line);
        if (r.ok) say(s, `<p>You know the code better than he does. He leaves confused and slightly impressed.</p>`);
        else { const x = s.holdings.find(x => x.id === h.id); x.closed = 2; say(s, `<p>He closes you for two days out of spite.</p>`); }
      }),
      evDo("Throw him out", s => { heat(s, 8); rep(s, 2); say(s, `<p>He goes, slowly, writing. Heat goes up.</p>`); }),
    ]);
  },
});

Story.add("Ev_friend", {
  img: "food",
  render: () => evPage("An old friend", `<p>Tamsin from the old block finds you at a noodle cart. She looks thin. Her kid needs a lung filter, the good kind, and she's £200 short.</p>`, [
    evDo("Give her the £200", s => { s.cash -= 200; s.flags.friend = "lent"; rep(s, 1); conscience(s, 4); warm(s, "tamsin", 20); say(s, `<p>She cries a little, which embarrasses you both. She says she'll pay you back. People always say that.</p>`); }),
    evDo("Say you can't", s => { s.flags.friend = "refused"; conscience(s, -2); warm(s, "tamsin", 5); say(s, `<p>She nods like she expected it. You buy her noodles. It's not the same.</p>`); }),
  ]),
});

Story.add("Ev_friendBack", {
  img: "food",
  render: () => evPage("Paid back", `<p>Tamsin finds you again. The kid's breathing fine now. She presses an envelope into your hand: the £200 and then some,
    plus a name. "My cousin's on the OkLin night shift. Says if you ever need a door opened, ask."</p>`, [
    evDo("Thank her", s => { money(s, 350); s.flags.friend = "repaid"; standing(s, "choir", 3); standing(s, "corp", 2); say(s, `<p>${gbp(350)}, and a door. Not a bad return.</p>`); }),
  ]),
});

Story.add("Ev_raise", {
  img: "food",
  render: (s) => {
    const c = pick(s.crew);
    return evPage("A word", `<p>${esc(c.name)} wants a word. They've been doing good work, they say, and the rent went up, and everyone knows you're doing well.</p>`, [
      evDo(`Raise their wage to ${gbp(Math.ceil(c.wage * 1.25))}`, s => { const x = s.crew.find(x => x.id === c.id); x.wage = Math.ceil(x.wage * 1.25); x.loyalty = clamp(x.loyalty + 25, 0, 100); say(s, `<p>They grin. Loyalty goes up.</p>`); }),
      evDo("Not right now", s => { const x = s.crew.find(x => x.id === c.id); x.loyalty = clamp(x.loyalty - 15, 0, 100); say(s, `<p>They say they understand. They don't.</p>`); }),
      evDo("Promote them instead (+1 skill, same pay)", s => { const x = s.crew.find(x => x.id === c.id); x.lvl = Math.min(9, x.lvl + 1); x.loyalty = clamp(x.loyalty + 5, 0, 100); say(s, `<p>A new title costs nothing. They seem pleased, for now.</p>`); }),
    ]);
  },
});

Story.add("Ev_protection", {
  img: "gate",
  render: (s) => {
    const fee = Math.round(s.holdings.reduce((t, h) => t + HOLDINGS[h.type].base, 0) * 0.5);
    return evPage("Insurance", `<p>Two Tallymen admire your business. It would be a shame, they agree, if something happened to it. Something like fire.
      Insurance is ${gbp(fee)}.</p>`, [
      s.cash >= fee ? evDo(`Pay ${gbp(fee)}`, s => { s.cash -= fee; standing(s, "tally", 3); say(s, `<p>They tip their hats. Nothing catches fire.</p>`); }) : null,
      evDo("Tell them where to go", s => {
        const r = check(s, "muscle", 9, Math.min(2, s.crew.filter(c => c.job === "guard").length));
        say(s, r.line);
        if (r.ok) { rep(s, 3); standing(s, "tally", -5); say(s, `<p>They go. People on the street saw it. Your street name goes up.</p>`); }
        else { const h = pick(s.holdings); h.closed = 3; standing(s, "tally", -3); say(s, `<p>That night your ${HOLDINGS[h.type].name.toLowerCase()} catches fire. Three days to fix.</p>`); }
      }),
      evDo("Ask to see Fennick", s => { standing(s, "tally", 5); say(s, `<p>Fennick waives the fee if you do some work for him. Check in at the Drowned Lamp.</p>`); }),
    ]);
  },
});

Story.add("Ev_blackout", {
  img: "alley",
  render: () => evPage("Blackout", `<p>The grid drops at midnight. All of it: lamps, trams, the drones. For a few minutes Varn is completely dark and
    completely quiet, and you can see stars over the Sump for the first time in your life.</p><p>Then the shouting starts.</p>`, [
    evDo("Watch the stars", s => { heal(s, 5); say(s, `<p>You lie on the roof until the power comes back. It's the best you've felt in weeks.</p>`); }),
    evDo("Go shopping without paying", s => {
      const r = check(s, "cunning", 8);
      say(s, r.line);
      if (r.ok) { const t = rnd(150, 400); money(s, t); heat(s, 5); say(s, `<p>An electronics shop on Fourth has a broken shutter. You sell what you carried for ${gbp(t)}.</p>`); }
      else { heat(s, 12); say(s, `<p>The power comes back while you're halfway through the window.</p>`); }
    }),
    evDo("Listen to the Choir's radio", s => { standing(s, "choir", 3); say(s, `<p>Their transmitter runs on batteries. They play one song over and over: an old one about water. It's not an accident.</p>`); }),
  ]),
});

Story.add("Ev_festival", {
  img: "street",
  render: () => evPage("Lantern night", `<p>Lantern night. Paper lamps float up from the Sump and get tangled in the cables. The whole street is out.</p>`, [
    evDo("Buy a round for the street (£80)", s => { s.cash -= 80; rep(s, 3); say(s, `<p>People who've never spoken to you know your name now.</p>`); }),
    evDo("Work the crowd", s => { const r = check(s, "charm", 7); say(s, r.line); if (r.ok) { const t = rnd(100, 250); money(s, t); say(s, `<p>You sell lanterns, then advice, then lanterns again. ${gbp(t)}.</p>`); } else say(s, `<p>The crowd's too drunk to buy anything.</p>`); }),
    evDo("Light one for your mother", s => { heal(s, 3); say(s, `<p>It catches on a cable halfway up. It burns there for a while. That's fine. She'd have liked that.</p>`); }),
  ]),
});

Story.add("Ev_sick", {
  img: "clinic",
  render: () => evPage("Sump lung", `<p>You wake up coughing grey. Sump lung: mould, damp, cheap filters. Everyone gets it eventually.</p>`, [
    evDo("Pay for real medicine (£90)", s => { s.cash -= 90; say(s, `<p>The pills taste of tin. They work.</p>`); }),
    evDo("Sweat it out", s => { const h = hurt(s, rnd(10, 18), "sickness"); say(s, `<p>Three bad days, folded into one bad night. ${h} health.</p>`); }),
  ]),
});

Story.add("Ev_reporter", {
  img: "uptown",
  render: () => evPage("Press", `<p>A reporter from the Varn Courier, the last paper OkLin doesn't own, wants to write about you: "local success story".</p>`, [
    evDo("Give her the full story", s => { rep(s, 5); heat(s, 6); say(s, `<p>It runs on page four with a bad photo. Half the ward reads it. So does OkLin.</p>`); }),
    evDo("Give her someone else's story", s => { const r = check(s, "cunning", 8); say(s, r.line); if (r.ok) { standing(s, "choir", 2); rep(s, 1); say(s, `<p>You hand her an OkLin scandal instead. She's thrilled. You're invisible.</p>`); } else { heat(s, 4); say(s, `<p>She sees through it, and writes that you're evasive.</p>`); } }),
    evDo("No comment", s => say(s, `<p>She writes 'declined to comment', which in Varn reads as 'guilty'.</p>`)),
  ]),
});

Story.add("Ev_pip", {
  img: "crowd",
  render: () => evPage("A question", `<p>A kid sits next to you on the tram. "Did you know the flood was on purpose?" she asks. "Did you know who did it? Do you want to do something about it?"
    It's Pip. Everyone in the Sump knows Pip.</p>`, [
    evDo("\"Yes.\"", s => { standing(s, "choir", 10); standing(s, "corp", -2); say(s, `<p>"Why didn't you say?" asks Pip, and gives you a frequency to listen to. You're in, a little.</p>`); }),
    evDo("\"Not my fight.\"", s => say(s, `<p>"Isn't it?" asks Pip, and gets off at the next stop.</p>`)),
  ]),
});

Story.add("Ev_abara", {
  img: "office",
  render: () => evPage("A card", `<p>A woman with a very expensive umbrella stops you outside the station. Ms. Abara, OkLin acquisitions. "We've noticed you,"
    she says, which is either a job offer or a threat. With OkLin it's both.</p>`, [
    evDo("Take her card", s => { standing(s, "corp", 10); say(s, `<p>The card is heavy and warm. It has a chip in it. Of course it does.</p>`); }),
    evDo("Drop the card in a puddle while she watches", s => { standing(s, "corp", -5); standing(s, "choir", 4); rep(s, 2); say(s, `<p>She smiles like she's writing it down. She is.</p>`); }),
  ]),
});

Story.add("Ev_fennick", {
  img: "gate",
  render: () => evPage("A favour", `<p>Fennick himself, outside your door, counting beads. "I need a bag carried," he says. "Tonight. You'll be paid. You'll be remembered."</p>`, [
    evDo("Carry the bag", s => {
      const r = check(s, "cunning", 7);
      say(s, r.line);
      if (r.ok) { money(s, 120); standing(s, "tally", 10); say(s, `<p>You don't look inside. You get ${gbp(120)} and a nod.</p>`); }
      else { heat(s, 8); standing(s, "tally", 4); say(s, `<p>A patrol stops you two streets from the drop. You talk your way out, just. Fennick is still grateful, mostly.</p>`); }
    }),
    evDo("Politely decline", s => { standing(s, "tally", -2); say(s, `<p>"Hm," says Fennick, and moves a bead.</p>`); }),
  ]),
});

Story.add("Ev_aide", {
  img: "uptown",
  render: () => evPage("Three phones", `<p>Councillor Oyelaran's aide corners you at the Drowned Lamp. "You know people in this ward. We need people who know people. Interested?" Two of his phones ring.</p>`, [
    evDo("Sign up to help", s => { standing(s, "assembly", 10); say(s, `<p>He gives you a lanyard. It's the most official thing you've ever owned.</p>`); }),
    evDo("Ask what's in it for you", s => { standing(s, "assembly", 5); money(s, 50); say(s, `<p>"A small stipend," he says, and hands you ${gbp(50)}. Politics.</p>`); }),
  ]),
});

Story.add("Ev_rival", {
  img: "food",
  render: () => evPage("Competition", `<p>Someone has set up across the street from your business, undercutting your prices by half. His sign says HONEST GOODS. That's how you know.</p>`, [
    evDo("Outsell him", s => { const r = check(s, "charm", 8); say(s, r.line); if (r.ok) { rep(s, 2); say(s, `<p>Your regulars stay loyal. By the end of the week he's packed up.</p>`); } else { const t = rnd(50, 150); s.cash -= t; say(s, `<p>He takes your customers for a week. Costs you ${gbp(t)}.</p>`); } }),
    evDo("Find out who's paying him", s => { const r = check(s, "cunning", 8); say(s, r.line); if (r.ok) { standing(s, "tally", 2); say(s, `<p>He's a front for a rival crew. You tell the Tallymen. He's gone by morning.</p>`); } else say(s, `<p>He just really likes cheap noodles, it turns out.</p>`); }),
    evDo("Knock his stall over", s => { heat(s, 5); rep(s, 1); say(s, `<p>Effective. Not subtle.</p>`); }),
  ]),
});

Story.add("Ev_chip", {
  img: "alley",
  render: () => evPage("Lost property", `<p>In a puddle by the tram stop: an OkLin keychip, still blinking. Someone senior is going to have a very bad morning.</p>`, [
    evDo("Sell it to the Tallymen", s => { money(s, 500); heat(s, 6); standing(s, "tally", 3); say(s, `<p>Fennick gives you ${gbp(500)} without counting. That's how you know it was worth more.</p>`); }),
    evDo("Return it to OkLin", s => { standing(s, "corp", 6); money(s, 100); say(s, `<p>A reward of ${gbp(100)} and a form letter thanking you for your 'citizenship'.</p>`); }),
    evDo("Give it to Pip", s => { standing(s, "choir", 7); standing(s, "corp", -2); say(s, `<p>"Do you know what this opens?" asks Pip. You don't. She does.</p>`); }),
  ]),
});

Story.add("Ev_crash", {
  img: "office",
  render: () => evPage("Red numbers", `<p>The share terminal in the station is flashing red. Rumour says an OkLin cooling plant failed upriver.</p>`, [
    evDo("Sell before it gets worse", s => { s.price = Math.round(s.price * 0.85); const t = Math.floor(s.shares / 2) * s.price; money(s, t); s.shares -= Math.floor(s.shares / 2); say(s, `<p>You dump half at ${gbp(s.price)} and get ${gbp(t)}.</p>`); }),
    evDo("Buy the dip", s => { s.price = Math.round(s.price * 0.75); say(s, `<p>Price drops to ${gbp(s.price)}. If you have the cash, now's the time. Tomorrow at the terminal.</p>`); }),
    evDo("Ignore it", s => { s.price = Math.round(s.price * 0.8); say(s, `<p>It drops to ${gbp(s.price)}. It'll come back. Probably.</p>`); }),
  ]),
});

Story.add("Ev_ghost", {
  img: "den",
  render: () => evPage("Something in the wires", `<p>Your handset lights up at three in the morning. No number. Just text, typing itself:</p>
    <p class="hand">you are good enough to hear me now. most people are not. there is a door at the bottom of the city. i can show you where. it costs nothing. it costs everything.</p>`, [
    evDo("Type back: show me", s => { s.flags.ghost = true; say(s, `<p>A map arrives. A route through OkLin's oldest systems, down to the root. You'll need a data den and better hands than you have now. But you know the way.</p>`); }),
    evDo("Turn the handset off", s => say(s, `<p>You lie there in the dark. It doesn't message again. Probably.</p>`)),
  ]),
});

Story.add("Ev_rain", {
  img: "street",
  render: () => evPage("Rain", `<p>It rains. Nothing else happens. Somebody plays an accordion in the next building until two in the morning, and you find you don't mind.</p>`),
});

Story.add("Ev_marlow", {
  img: "train",
  render: (s) => {
    const bribe = 400 + Math.round(s.case) * 25;
    return evPage("The grey coat", `<p>A woman in a grey coat has been on the same tram as you three days running. Tonight she sits down next to you.
      "Detective Inspector Marlow," she says. "Serious Crimes. I've been reading about you." She has your file on her knee.
      It's thicker than you'd like.</p>`, [
      s.cash >= bribe ? evDo(`Ask what it would cost to make it thinner <small>(${gbp(bribe)})</small>`, s => {
        s.cash -= bribe; addCase(s, -35); standing(s, "police", 4); s.flags.marlowPaid = true;
        say(s, `<p>She names a figure without blinking. When you pay it, she tears out a third of the pages and hands them to you. "Burn those," she says. "I'll know if you don't."</p>`);
      }) : dead("Offer her money", "you'd need " + gbp(bribe)),
      evDo("Give her someone bigger <small>(Cunning, need 10)</small>", s => {
        const r = check(s, "cunning", 10);
        say(s, r.line);
        if (r.ok) { addCase(s, -40); standing(s, "tally", -6); say(s, `<p>You give her a Tallymen accountant and three addresses. Her eyes light up. Yours is suddenly the boring file.</p>`); }
        else { addCase(s, 10); say(s, `<p>She writes down everything you say, including the bits that were lies. Especially those.</p>`); }
      }),
      evDo("Shut your fronts down for a while", s => {
        s.holdings.forEach(h => { h.front = false; });
        addCase(s, -15);
        say(s, `<p>You go legitimate overnight. Noodles are just noodles again. Marlow will notice, and she'll get bored. Maybe.</p>`);
      }),
      evDo("Say nothing and get off at the next stop", s => { addCase(s, 5); say(s, `<p>She doesn't follow you. She doesn't need to.</p>`); }),
    ]);
  },
});

Story.add("Ev_busted", {
  img: "towers",
  render: (s) => {
    const friends = s.fac.police.rank >= 3 && !s.flags.fileLost;
    return evPage("Busted", `<p>Your file is full. The Civic Police come mob-handed: three vans and a camera crew from an OkLin channel.
      They take your door off its hinges and your fronts apart.</p>`, [
      friends ? evDo("Call your friends at the station", s => {
        s.flags.fileLost = true; s.case = 50;
        say(s, `<p>A captain arrives, has a quiet word, and the vans leave. By morning half your file has been lost in a filing error. That favour is used up.</p>`);
      }) : null,
      evDo("Go quietly", s => {
        s.busts++;
        if (s.busts >= 2) { s.ending = "inside"; return; }
        const fine = Math.round(Math.max(0, s.cash) * 0.3);
        s.cash -= fine;
        for (const d of DRUGS) take(s, d, have(s, d));
        s.holdings.forEach(h => { if (h.front || h.dirty) { h.closed = 5; h.front = false; } });
        s.case = 40; heat(s, -30); rep(s, -5);
        say(s, `<p>A night in the cells, a hearing that lasts four minutes, a fine of ${gbp(fine)}. They take every unit of stock you had, and you're pretty sure none of it reaches the evidence room. Your dodgy businesses are sealed for five days.</p>
          <p class="bad">The magistrate says the next time will be the last time. She doesn't mean for her.</p>`);
      }),
    ]);
  },
});

Story.add("Ev_kipp", {
  img: "street",
  render: () => evPage("A friendly word", `<p>Sergeant Kipp buys you a drink at the Drowned Lamp, which has never happened to anyone. "You've got a face people talk to,"
    he says. "I like faces like that. The station pays for faces like that. Pays in money, and pays in not looking."</p>`, [
    evDo("Take his card", s => { standing(s, "police", 10); standing(s, "choir", -2); say(s, `<p>The card just says KIPP and a number. On the back, in pencil: "cash preferred".</p>`); }),
    evDo("Tell him you don't talk to police", s => { standing(s, "police", -4); rep(s, 2); standing(s, "choir", 2); say(s, `<p>He laughs, finishes your drink as well as his, and leaves you the bill.</p>`); }),
  ]),
});

Story.add("Ev_shakedown", {
  img: "alley",
  render: (s) => {
    const fee = clamp(Math.round(s.cash * 0.1), 30, 400);
    return evPage("Pavement tax", `<p>A patrol car follows you home at walking pace. When you reach your door, two officers get out. You've been
      "loitering", they say. There's a fine. There's always a fine, if nobody's got your back.</p>`, [
      evDo(`Pay the fine (${gbp(fee)})`, s => { s.cash -= fee; say(s, `<p>No receipt. "See you next week," one says, and it isn't a joke.</p>`); }),
      evDo("Refuse", s => {
        const h = hurt(s, rnd(8, 18), "police");
        standing(s, "police", -3); rep(s, 1); conscience(s, 1);
        say(s, `<p>They take it out of you instead. ${h} health. Next morning your neighbours nod at you on the stairs.</p>`);
      }),
      evDo("Find out who you'd need to know so this stops", s => {
        say(s, `<p>Hollis tells you later: "Get in with the Tallymen, or with the police themselves, or keep someone big walking next to you. Or get a name so loud they don't dare."</p>`);
      }),
    ]);
  },
});

Story.add("Ev_vell", {
  img: "food",
  render: () => evPage("The ambulance", `<p>Under the flyover there's an ambulance with blacked-out windows that never goes anywhere. A woman in a gas mask is selling
    from the back to a queue of very polite people. Somebody tells you her name is Auntie Vell, and that she only sells to people with a bit of a name.</p>`, [
    evDo("Remember her", s => { meet(s, "vell"); say(s, `<p>You file it away. Somebody's going to get rich selling what she makes. Could be you.</p>`); }),
  ]),
});

/* ============ escapes ============ */

Story.add("Bailout", {
  img: "towers",
  render: (s) => evPage("Friends in high places", `<p>The van comes for you at dawn. Three blocks later it stops. Someone makes a call. The doors open, and an
    apologetic officer tells you it was a misunderstanding. It was not. Somebody you work for decided you were worth keeping. Once.</p>
    <p class="meta">Heat is down to 60. That won't happen twice.</p>`, [link("Back to it", "Street", null, { cls: "big" })]),
});

Story.add("Retire", {
  img: "walled",
  render: (s) => `<h2>Out</h2>
    <p>You could stop. Sell everything, take the money, buy a small flat somewhere upriver with a window that faces something
    other than another window. You'd be worth about ${gbp(netWorth(s))}. Nobody would ever have heard of you.</p>
    ${choices([link("Do it", "Ending", s => { s.ending = "retired"; }), link("Not yet", "Street")])}`,
});

/* ============ finales ============ */

/* A finale is three moves, each a different way in. Two of them have to go your way.
 * Once the first move is made there's no walking away. */
const FIN_GOOD = ["It holds. You feel the room tilt your way.", "Somebody who was against you looks away first.",
  "It lands exactly where you meant it to.", "For a moment nobody breathes. Then they nod."];
const FIN_BAD = ["It slips. You can see it on their faces.", "Not like that. Not this time.",
  "Somebody saw it coming. Somebody always does.", "It goes wrong in a small way, and small ways add up."];
function finFor(s, name) { return s.fin && s.fin.p === name ? s.fin : { p: name, round: 0, wins: 0, used: [] }; }
function finale(title, pic, body, ways, win, failFn) {
  return {
    img: pic, tags: ["finale"],
    render: (s, P) => {
      const f = finFor(s, P.name);
      const tally = f.round
        ? `<p class="tally">${"●".repeat(f.wins)}${"○".repeat(f.round - f.wins)} <small>${f.wins} of ${f.round} gone your way. You need two of three.</small></p>
           <p class="meta">${f.round === 1 ? "It's started. There's no walking away from it now." : "One last move. Everything rides on it."}</p>`
        : `<p class="meta">Three moves, each a different way in. Two of the three have to go your way.</p>`;
      const opts = ways.map(([k, label, dc], i) => f.used.includes(i) ? null
        : link(`${label} <small>(${SKILLS[k].name} ${P100(skill(s, k))}, ${odds(s, k, dc)}% chance)</small>`, "FinaleResult", s => {
          s.out = [];
          const fin = s.fin = finFor(s, P.name);
          const r = check(s, k, dc);
          say(s, r.line);
          fin.round++; fin.used = fin.used.concat([i]);
          if (r.ok) { fin.wins++; say(s, `<p>${pick(FIN_GOOD)}</p>`); }
          else { heat(s, 4); say(s, `<p>${pick(FIN_BAD)}</p>`); }
          if (fin.wins >= 2) { s.fin = null; s.ending = typeof win === "function" ? win(s) : win; }
          else if (fin.round - fin.wins >= 2) { s.fin = null; failFn(s); }
        }));
      return `<h2>${title}</h2>${f.round ? "" : body(s)}${tally}${choices(opts)}
        ${f.round ? "" : choices([link("Not yet", "Street", null, { cls: "quiet" })])}`;
    },
  };
}

Story.add("FinaleResult", {
  img: s => s.fin ? (Story.passages[s.fin.p] || {}).img : null,
  render: (s) => `${s.out.join("")}${s.fin && !s.ending ? choices([link("Make the next move", s.fin.p, null, { cls: "big" })]) : choices([link("Carry on", "Street")])}`,
});

Story.add("Finale_corp", finale("The spring meeting", "office",
  s => `<p>Forty-first floor. Twelve chairs around a table cut from a single piece of something that used to be a tree. You have
    ${s.shares} shares, a seat, and enough votes, if they hold. The chairman is ninety-one and has been chairman since before you were born.</p>`,
  [["charm", "Make the speech", 13], ["cunning", "Call in every favour at once", 13], ["tech", "Make sure the vote counts the right way", 14]],
  "ceo",
  s => { standing(s, "corp", -25); heat(s, 20); say(s, `<p>The vote fails by one. Ms. Abara voted against you. You'll need to climb back.</p>`); }));

Story.add("Finale_tally", finale("Grandmother Sept", "gate",
  s => `<p>Sept's flat is on the top floor of a building the Tallymen own completely. She is small, wrapped in a blanket, and counting
    beads on an abacus that has been in her family for six generations. "You want my chair," she says. It is not a question.</p>`,
  [["charm", "Ask her to give it to you", 13], ["muscle", "Take it", 12], ["cunning", "Show her you already own every counter but her", 13]],
  "tally",
  s => { standing(s, "tally", -30); const h = hurt(s, 30); say(s, `<p>She laughs, and her grandsons come in. You leave by the stairs, quickly, ${h} health lighter.</p>`); }));

Story.add("Finale_choir", finale("The Drowning", "crowd",
  s => `<p>The report is ready. A thousand voices in the Sump are ready. Pip asks, "If we play it on every screen in Varn at once,
    and turn the pumps on full, and walk up to Glassline together, will they stop us?" Nobody knows.</p>`,
  [["charm", "Lead the march", 13], ["tech", "Take every screen in the city", 13], ["cunning", "Time it to the minute", 13]],
  "choir",
  s => { standing(s, "choir", -20); heat(s, 30); say(s, `<p>OkLin gets the screens back in four minutes. The march scatters. People are arrested. You aren't, yet.</p>`); }));

Story.add("Finale_assembly", finale("The Speaker's race", "uptown",
  s => `<p>Ninety-one councillors, one chair. You have money, a street name, and a list of who owes you what. You need forty-six votes.</p>`,
  [["charm", "Win them over", 13], ["cunning", "Buy the swing votes", 12]],
  "speaker",
  s => { s.cash -= 50000; standing(s, "assembly", -20); say(s, `<p>You lose by three votes and fifty thousand quid. Brandt is Speaker. He sends you a fruit basket, with a note: "Better luck."</p>`); }));

Story.add("Finale_root", finale("The door at the bottom", "den",
  s => `<p>Under the fish-smelling racks of your data den you open a channel the voice showed you. Down through OkLin's newest systems,
    into older ones, into the original city code from before OkLin bought it, to the one account that was never closed: <code>root</code>.</p>`,
  [["tech", "Go all the way down", 14], ["cunning", "Let the voice lead", 13]],
  "root",
  s => { heat(s, 35); hurt(s, 20); say(s, `<p>Black ICE. Your nerve lace burns. You rip the cable out in time, mostly.</p>`); }));

Story.add("Finale_police", finale("The badge", "uptown",
  s => `<p>Three precinct captains meet you in the back of a karaoke club, because that's where the force does its real business. They want Harrow
    gone and somebody reasonable in his place. ${s.flags.harrowFile ? "You have his ledger. Every bribe he's ever taken, in his own handwriting." : `You have ${gbp(s.cash)} and they have prices.`}`,
  [["cunning", "Put Harrow's own ledger on his desk", 13], ["charm", "Win the captains over", 13], ["muscle", "Make it a short night", 12]],
  s => s.moral >= 40 ? "cleansweep" : "police",
  s => { standing(s, "police", -30); addCase(s, 30); say(s, `<p>One of the captains was Harrow's man. By morning your file has new pages, and you have fewer friends.</p>`); }));

Story.add("Finale_owner", {
  img: "towers", tags: ["finale"],
  render: (s) => `<h2>The skyline</h2>
    <p>You're worth ${gbp(netWorth(s))}. That's enough to buy Varn's tallest tower outright. Not a floor. The whole thing.
    Including the roof, where OkLin keeps its big sun logo.</p>
    ${choices([link("Buy it. Take the sun down.", "Ending", s => { s.ending = "owner"; }, { cls: "gold" }), link("Not yet", "Street", null, { cls: "quiet" })])}`,
});

/* ============ endings ============ */

const ENDINGS = {
  ceo: ["The Glass Chair", "office", s => `The board votes ${skill(s, "charm") > 8 ? "eight to four" : "seven to five"}. The old chairman shakes your hand with a grip like a dead bird.
    By the end of the week your face is on the OkLin sun. You started in a bunk in the Sump. Now you own the pumps that flood it. You can turn them on. You can
    leave them off. Every morning, someone puts a report on your desk and waits for you to decide.`],
  tally: ["The Counting Chair", "gate", s => `Grandmother Sept hands you the family abacus. "Count well," she says, and retires to a flat by the sea that the Tallymen
    also own. Every debt in Varn now passes through your fingers. OkLin pays you to keep the peace. The Choir pays you to look away. You are the most
    powerful person in the city that nobody can vote out.`],
  choir: ["The Drowning", "crowd", s => `The report plays on every screen in Varn at once. The pumps roar. Ten thousand people walk up to Glassline singing a song about
    water, and the guards, who live in the Sump too, step aside. OkLin's charter is torn up within a month. The city is run by assemblies now, block by block,
    loudly and badly. They ask you to lead. You say no, then yes, then you ask them a question. That's how the Choir works.`],
  speaker: ["Speaker of Varn", "uptown", s => `Forty-seven votes. You are Speaker of the Varn City Assembly. The first thing you do is fix the lifts in Block C.
    The second thing is to open OkLin's city charter and read it slowly, aloud, in the chamber, every clause, until the Assembly has no choice but to vote on it.
    You started with nothing. Now the whole city has to listen to you.`],
  root: ["Root", "den", s => `The account opens. Every lamp, pump, door and drone in Varn answers to you now, and nobody knows. You turn the Sump's pumps on
    and leave them on. You switch the streetlamps to white, just for one night, just to see it. Then you put them back to orange. Some things should stay
    the way they are. Somewhere in the wires, something says thank you, and goes quiet.`],
  owner: ["The Skyline", "towers", s => `You buy the tallest tower in Glassline. The first night, you have the OkLin sun taken down from the roof and you stand up
    there alone in the wind. From up here the Sump is a smear of orange light. You can see the block where you had your bunk. You could buy that too.
    You probably will.`],
  retired: ["Upriver", "walled", s => `You sell everything. You take the slow tram upriver to a town where the lamps are white and nobody has heard of OkLin.
    You buy a flat with a window that faces a hill. Some mornings you miss the noise. Most mornings you don't. You got out. That's the top, for some people.`],
  dead: ["Lights Out", "sump", s => `You don't get up. Somebody finds you eventually. The Sump has a way of folding people back into itself: your bunk is
    rented again within the day, your things are sold within the week. Hollis puts a glass on the bar for you at closing. That's something.`],
  vanished: ["Missing", "towers", s => `The van comes at four in the morning and this time nobody calls to stop it. Your name comes off the building registry.
    Your accounts close. A month later a new kid sleeps in your bunk and doesn't know you existed. OkLin doesn't arrest people in Varn. It edits them.`],
  police: ["The Badge", "uptown", s => `Harrow retires to his mother's flat with a pension and a cough. The captains make you Deputy Commissioner on paper and everything
    else in practice. Now every arrest in Varn goes across your desk first. Kipp salutes you in the street. Marlow sends her files to you before she sends them anywhere
    else. You started out paying the pavement tax. Now you set it.`],
  inside: ["Varn Central", "walled", s => `The second time, nobody loses the paperwork. Varn Central Holding is a converted OkLin cooling plant, so the cells are cold and
    the walls hum. Your businesses are seized and auctioned. Kipp buys one at a discount. You get eleven years, which in Varn means until somebody pays.
    Nobody pays.`],
  tallied: ["Paid in Full", "gate", s => `The Tallymen stop asking. They take your accounts, your things, and then they take you to a fab works on the river where
    people work off what they owe. Fennick moves a bead. It's the last time anyone counts you.`],
};

Story.add("Ending", {
  img: s => s.ending === "dead" && DEATHS[s.deathBy] ? DEATHS[s.deathBy][1] : (ENDINGS[s.ending] || ENDINGS.dead)[1], tags: ["ending"],
  render: (s) => {
    let [title, , text] = ENDINGS[s.ending] || ENDINGS.dead;
    if (s.ending === "dead" && DEATHS[s.deathBy] && s.deathBy !== "street") { const D = DEATHS[s.deathBy]; title = D[0]; text = () => D[2]; }
    const good = !["dead", "vanished", "tallied", "inside", "addicted"].includes(s.ending);
    return `<p class="stamp big ${good ? "" : "red"}">${good ? "THE END" : "CLOSED"}</p>
      <h2>${title}</h2><p>${text(s)}</p>
      <div class="tally"><p class="hand">${esc(s.name)}, ${ORIGINS[s.origin] ? ORIGINS[s.origin].name.toLowerCase() : "nobody"}.
      ${s.day} day${s.day === 1 ? "" : "s"}. Earned ${gbp(s.earned)}. Worth ${gbp(netWorth(s))} at the end.
      ${s.holdings.length} businesses, ${s.crew.length} crew, ${s.chrome.length} pieces of chrome.
      ${s.deaths ? `${s.deaths} ${s.deaths === 1 ? "person" : "people"} died on your product.` : ""} ${s.given ? `Gave away ${gbp(s.given)}.` : ""}</p>
      <p class="hand">${MORAL_CODA[moralKey(s)]}${s.partner && FOLKS[s.partner] ? ` ${FOLKS[s.partner].name} was with you, all the way to the end.` : ""}</p></div>
      ${choices([link("Start a new life", "Start", s => { Object.assign(s, clone(INITIAL)); }, { cls: "big" })])}
      <p class="meta">There are thirteen ways to the top and more than fifteen ways to the bottom. People will remember which one you took.</p>`;
  },
});

/* ============ who you meet where (feeds the Who's Who) ============ */
const MEETS = {
  Bar: ["hollis"], Realty: ["ilse"], Clinic: ["sorrel"], Loans: ["fennick", "tally"], Flyover: ["vell", "pedro"],
  Shares: ["oklin"], Ev_collector: ["fennick", "tally"], Ev_raid: ["police"], Ev_election: ["oyelaran", "brandt", "assembly"],
  Ev_friend: ["tamsin"], Ev_friendBack: ["tamsin"], Ev_pip: ["pip", "choir"], Ev_abara: ["abara", "oklin"],
  Ev_fennick: ["fennick", "tally"], Ev_aide: ["dami", "assembly"], Ev_ghost: ["voice"], Ev_marlow: ["marlow", "police"],
  Ev_busted: ["police"], Ev_kipp: ["kipp", "police"], Ev_shakedown: ["police"], Ev_protection: ["tally"],
  Ev_blackout: ["choir"], Ev_inspector: ["oklin"],
  Finale_corp: ["lindqvist", "abara"], Finale_tally: ["sept"], Finale_choir: ["pip"], Finale_assembly: ["oyelaran", "brandt"],
  Finale_police: ["harrow"], Finale_root: ["voice"],
  Board: s => ({ corp: ["abara", "oklin"], tally: ["fennick", "tally"], choir: ["pip", "choir"], assembly: ["dami", "assembly"], police: ["kipp", "police"] })[s.sel] || [],
};
for (const name in MEETS) {
  const p = Story.passages[name];
  if (p && !p.meets) p.meets = MEETS[name];
}
