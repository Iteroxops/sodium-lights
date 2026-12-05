/* Sodium Lights: people who stay, and a fairer night.
 * The neighbours from the block come back, and remember what you did.
 * Story events get picked more often than flavour ones. Loaded after extras.js.
 */
"use strict";

const inBlock = s => ["bunk", "capsule", "flat"].includes(s.home);
const nbOf = (s, id) => (s.nb || {})[id];
/* Move a neighbour's story on: next step, from today. */
const nbNext = (s, id, extra) => { const n = s.nb[id]; Object.assign(n, { step: n.step + 1, day: s.day }, extra || {}); };
const nbEnd = (s, id, extra) => { Object.assign(s.nb[id], { step: 99, day: s.day }, extra || {}); };

/* ============================================================
 * Mrs Petrakis, downstairs
 * ============================================================ */
Story.add("Ev_petrakis2", {
  img: "stairs", tags: ["night"],
  render: (s) => {
    const n = nbOf(s, "petrakis");
    const open = n.was === "kind" ? `Mrs Petrakis from downstairs is at your door with a pot of lentil soup the size of a bucket. "For the water," she says. "I don't forget."`
      : n.was === "sold" ? `Mrs Petrakis from downstairs is at your door with a pot of lentil soup. "You sold me water," she says. "Somebody had to. Here. I don't hold grudges, they're bad for the heart."`
      : `Mrs Petrakis from downstairs is at your door. "You're young and you've got legs," she says. "I've got six floors of shopping and a hip made of plastic."`;
    return evPage("Downstairs", `<p>${open}</p>`, [
      n.was === "met" ? evDo(`Carry her shopping up <small>(Muscle, need 6)</small>`, s => {
        const r = check(s, "muscle", 6); say(s, r.line);
        say(s, r.ok ? `<p>Six floors, eleven bags, one of them entirely tins. She makes you tea so strong the spoon stands up, and tells you about her three husbands, in order.</p>`
          : `<p>You drop a bag of eggs on the fourth floor. She laughs until she has to sit down. Then she makes you tea anyway.</p>`);
        cheer(s, 6); conscience(s, 1); nbNext(s, "petrakis", { warm: 1 });
      }) : evDo("Ask her in for tea", s => {
        cheer(s, 10); conscience(s, 1);
        say(s, `<p>She stays two hours. Husband number one was a sailor, number two a crook, and number three, the best one, sold umbrellas. "In Varn," she says, "that's a job for life."</p>`);
        nbNext(s, "petrakis", { warm: 2 });
      }),
      evDo("Thank her and shut the door", s => { cheer(s, 3); say(s, `<p>The soup lasts you three days. It gets better every day.</p>`); give(s, "fresh", 1); nbNext(s, "petrakis", { warm: 0 }); }),
    ]);
  },
});

Story.add("Ev_petrakis3", {
  img: "stairs", tags: ["night"],
  render: (s) => {
    const fee = Math.round(60 * TUNING.price);
    return evPage("A bad cough", `<p>You hear Mrs Petrakis coughing through the floor at midnight. Then you don't hear her at all.
      When you knock, she opens the door in her dressing gown, grey in the face, and tells you it's nothing. It isn't nothing.</p>`, [
      s.cash >= fee ? evDo(`Fetch Doc Sorrel and pay for it <small>(${gbp(fee)})</small>`, s => {
        s.cash -= fee; conscience(s, 3); nbNext(s, "petrakis", { doc: true });
        say(s, `<p>Sorrel comes in her slippers, listens to the old woman's chest and says a word you don't know. Pills, steam, a week in bed. "She'll live," Sorrel says, "because she's too stubborn not to."</p>`);
      }) : dead("Fetch Doc Sorrel", "need " + gbp(fee)),
      evDo("Sit with her until morning", s => {
        cheer(s, -2); conscience(s, 2); nbNext(s, "petrakis", { sat: true });
        say(s, `<p>You make tea she doesn't drink and listen to the radio she can't hear. At four she squeezes your hand and says, "You're a good one." You're not sure you are.</p>`);
      }),
      evDo("It's not your business", s => { conscience(s, -2); nbNext(s, "petrakis"); say(s, `<p>The coughing goes on for a long time. Then it stops.</p>`); }),
    ]);
  },
});

Story.add("Ev_petrakis4", {
  img: "candles", tags: ["night"],
  render: (s) => {
    const n = nbOf(s, "petrakis");
    if (n.doc) return evPage("Moving on", `<p>Mrs Petrakis is going upriver to live with her daughter. The removal men carry out ninety years of furniture.
      On the last trip she presses something into your hand: her third husband's watch. "He sold umbrellas," she says. "This is the only thing he never sold."</p>`, [
      evDo("Keep it", s => { cheer(s, 10); s.flags.watch = true; nbEnd(s, "petrakis"); say(s, `<p>It loses four minutes a day. You wind it every morning anyway.</p>`); }),
      evDo("Sell it", s => { money(s, 450); conscience(s, -2); nbEnd(s, "petrakis"); say(s, `<p>${gbp(450)} at the pawn counter. The man behind the glass says it's a good watch. You knew that.</p>`); }),
    ]);
    if (n.sat || n.warm) return evPage("An envelope", `<p>Mrs Petrakis died in her sleep, the landlord tells you, on the stairs, as if he's mentioning the weather.
      There's an envelope under your door with your name on it in shaky capitals. Inside: ${gbp(600)} in old notes, and a photograph of a young woman on a beach that isn't there any more.</p>`, [
      evDo("Go to the funeral", s => { money(s, 600); cheer(s, -4); conscience(s, 2); nbEnd(s, "petrakis"); say(s, `<p>Nine people come. One of them is a man selling umbrellas outside, which she would have liked.</p>`); }),
      evDo("Keep the photograph by your bed", s => { money(s, 600); cheer(s, 2); nbEnd(s, "petrakis"); say(s, `<p>The young woman on the beach watches you sleep. She looks like she knew things would turn out fine. They mostly didn't, and she laughed anyway.</p>`); }),
    ]);
    return evPage("Empty", `<p>The flat downstairs is cleared in an afternoon: a skip in the street, ninety years of furniture, a radio still tuned to the old music station.
      Mrs Petrakis died last week. Nobody told you. You didn't ask.</p>`, [
      evDo("Take the radio out of the skip", s => { give(s, "radio", 1); conscience(s, 1); nbEnd(s, "petrakis"); say(s, `<p>It still works. You leave it on the old music station.</p>`); }),
      evDo("Walk past", s => { nbEnd(s, "petrakis"); say(s, `<p>The skip's gone by morning.</p>`); }),
    ]);
  },
});

/* ============================================================
 * The Okafors, across the hall
 * ============================================================ */
Story.add("Ev_okafor2", {
  img: "stairs", tags: ["night"],
  render: (s) => {
    const n = nbOf(s, "okafor");
    if (n.was === "shut") return evPage("Across the hall", `<p>The Okafors' flat is empty. New people move in on Tuesday. Taped to the door, where nobody's taken it down,
      is a child's drawing of a house with a big door and a stick person standing in front of it. You don't know who the stick person is meant to be.</p>`, [
      evDo("Take the drawing down and keep it", s => { conscience(s, 1); cheer(s, -3); nbEnd(s, "okafor"); say(s, `<p>You fold it into your wallet. You're not sure why.</p>`); }),
      evDo("Leave it", s => { nbEnd(s, "okafor"); say(s, `<p>The new people take it down on Wednesday.</p>`); }),
    ]);
    return evPage("Across the hall", `<p>Mr Okafor knocks, in a clean shirt this time. He was a mechanic at the OkLin tram depot until they replaced
      his whole shift with a machine that's broken more than it works. "I can fix anything," he says. "Engines, locks, radios, people's bad days. I owe you. I'd rather work it off than owe it."</p>`, [
      evDo("Take him on", s => {
        s.crew.push({ id: s.nextId++, name: "Emeka Okafor", skill: "tech", lvl: 4, wage: 20, loyalty: 90, quirk: "fixes things nobody asked him to, and brings his own lunch", job: "idle" });
        nbNext(s, "okafor", { hired: true });
        say(s, `<p>He shakes your hand like he's testing a bolt. He's at work before you are, every day.</p><p class="meta">Emeka Okafor joins your crew: Tech 40, ${gbp(20)} a day, very loyal.</p>`);
      }),
      evDo("Ask the Choir to find him work", s => { standing(s, "choir", 2); conscience(s, 2); nbNext(s, "okafor"); say(s, `<p>Pip finds him a job fixing the Sump's pumps. It pays badly. He says it's the best job he's ever had.</p>`); }),
      evDo("Tell him he doesn't owe you anything", s => { conscience(s, 1); nbNext(s, "okafor"); say(s, `<p>"Everybody owes somebody," he says. "That's how a building works."</p>`); }),
    ]);
  },
});

Story.add("Ev_okafor3", {
  img: "office", tags: ["night"],
  render: (s) => {
    const fee = Math.round(250 * TUNING.price);
    return evPage("Ada", `<p>Ada Okafor is taller than she was, all elbows and opinions. She's won a place at the OkLin Academy, the only girl from the block who ever has.
      The place is free. The uniform, the books and the tablet aren't. Her dad is pretending it's fine. It isn't.</p>`, [
      s.cash >= fee ? evDo(`Pay for the uniform and books <small>(${gbp(fee)})</small>`, s => {
        s.cash -= fee; conscience(s, 3); nbNext(s, "okafor", { ada: "academy" });
        say(s, `<p>Ada wears the uniform up and down the stairs for an hour, to make sure everyone sees. Her dad cries in the kitchen where he thinks nobody can hear.</p>`);
      }) : dead("Pay for the uniform and books", "need " + gbp(fee)),
      evDo("Tell her about the Choir's night school instead", s => { standing(s, "choir", 2); nbNext(s, "okafor", { ada: "choir" }); say(s, `<p>"OkLin made the flood," you tell her. "Learn from people who'll tell you that." She thinks about it for a long time. Then she goes to Pip.</p>`); }),
      evDo("It's not your problem", s => { nbNext(s, "okafor", { ada: "none" }); say(s, `<p>She doesn't go. She gets a job on the noodle carts. She's very good at it, which isn't the point.</p>`); }),
    ]);
  },
});

Story.add("Ev_okafor4", {
  img: "servers", tags: ["night"],
  render: (s) => {
    const n = nbOf(s, "okafor");
    if (n.ada === "academy") return evPage("A favour from the Academy", `<p>Ada comes home at Festival in an OkLin cadet jacket, already on a data team.
      She finds you on the stairs. "I've seen your file," she says quietly. "The police one. It's a mess. Some of it doesn't need to be there."</p>`, [
      evDo("Let her tidy it", s => { addCase(s, -15); conscience(s, -1); nbEnd(s, "okafor"); say(s, `<p>Two days later, fifteen pages of your police file stop existing. Ada never mentions it again.</p><p class="meta">Police file -15.</p>`); }),
      evDo("Tell her not to risk it", s => { conscience(s, 3); nbEnd(s, "okafor"); say(s, `<p>"You paid for my books," she says. "I was going to risk something for somebody someday." But she doesn't, because you asked.</p>`); }),
    ]);
    if (n.ada === "choir") return evPage("The Choir's paper", `<p>The Choir's paper has a new writer: A. Okafor, sixteen. This week's piece is about the people who
      kept her family's door on its hinges. It names you.</p>`, [
      evDo("Read it twice", s => { rep(s, 3); standing(s, "choir", 3); nbEnd(s, "okafor"); say(s, `<p>People in the Sump nod at you in the street for a week. Street name +3.</p>`); }),
    ]);
    return evPage("The noodle cart", `<p>Ada runs her own noodle cart now, at the end of your street. She's good. She charges you full price, every time, and looks you in the eye while she does it.</p>`, [
      evDo("Pay full price", s => { s.cash -= Math.min(6, Math.max(0, s.cash)); give(s, "rice", 1); nbEnd(s, "okafor"); say(s, `<p>It's the best bowl in the Sump. You'd never tell her.</p>`); }),
    ]);
  },
});

/* ============================================================
 * Mrs Hua and Danny, next door
 * ============================================================ */
Story.add("Ev_hua2", {
  img: "lanterns", tags: ["night"],
  render: (s) => {
    const n = nbOf(s, "hua");
    if (n.was === "no") return evPage("Results day", `<p>Danny Hua failed the exam. You hear it through the wall: not shouting, worse, a long quiet.
      In the morning he's out on the noodle carts with his school bag still on.</p>`, [
      evDo("Tell him one exam isn't everything", s => { conscience(s, 1); nbNext(s, "hua"); say(s, `<p>"Easy for you to say," he says. It is. He takes the advice anyway, or something like it.</p>`); }),
      s.holdings.length ? evDo("Offer him work at your place", s => {
        s.crew.push({ id: s.nextId++, name: "Danny Hua", skill: "tech", lvl: 3, wage: 18, loyalty: 75, quirk: "revises for a resit between customers", job: "idle" });
        conscience(s, 2); nbNext(s, "hua", { hired: true });
        say(s, `<p>Mrs Hua knocks that night with a plate of dumplings. She doesn't say anything. She doesn't have to.</p><p class="meta">Danny Hua joins your crew: Tech 30.</p>`);
      }) : null,
      evDo("Stay out of it", s => { nbEnd(s, "hua"); say(s, `<p>Mrs Hua stops saying hello on the stairs.</p>`); }),
    ]);
    return evPage("Results day", `<p>Danny Hua passed, top of his year. There's a party next door: the whole family, a karaoke machine, a cake shaped like a graduation hat.
      ${n.was === "free" ? "Mrs Hua invites you in before anyone else." : "Mrs Hua says family only, and then, after a pause, \"and you.\""}</p>`, [
      evDo("Go, and bring a present", s => {
        s.cash -= Math.min(20, Math.max(0, s.cash)); cheer(s, 14); nbNext(s, "hua");
        say(s, `<p>You sing a duet with Danny's grandmother. Everyone agrees it was a mistake. Everyone agrees it was the best part.</p>`);
      }),
      evDo("Send a card", s => { cheer(s, 3); nbNext(s, "hua"); say(s, `<p>The card goes on their fridge. You see it through the door for months.</p>`); }),
    ]);
  },
});

Story.add("Ev_hua3", {
  img: "servers", tags: ["night"],
  render: (s) => evPage("Danny's new job", `<p>Danny Hua works on OkLin's camera network now, in a basement in Kettle Row with forty screens and no windows.
    He catches you on the stairs. "If there's ever anything on a camera you'd rather wasn't," he says, very casually, "I'm on nights."</p>`, [
    evDo("There's a recording you'd like gone", s => { heat(s, -15); nbEnd(s, "hua"); say(s, `<p>A week of footage has a fault in it. Nobody can explain the fault. Heat -15.</p>`); }),
    evDo("Ask him to teach you how the network works", s => { train(s, "tech", 4); nbEnd(s, "hua"); say(s, `<p>Three evenings on his laptop at the kitchen table, with his mum feeding you both. You learn more than you expected to.</p>`); }),
    evDo("Tell him to keep his nose clean", s => { conscience(s, 2); nbEnd(s, "hua"); say(s, `<p>"That's what Mum said," he says, disappointed in both of you.</p>`); }),
  ]),
});

/* When each next scene is due: [neighbour, step, days after the last, passage, needs to live in the block] */
const NB_CHAIN = [
  ["petrakis", 1, 4, "Ev_petrakis2", true], ["petrakis", 2, 7, "Ev_petrakis3", true], ["petrakis", 3, 8, "Ev_petrakis4", false],
  ["okafor", 1, 5, "Ev_okafor2", true], ["okafor", 2, 10, "Ev_okafor3", false], ["okafor", 3, 12, "Ev_okafor4", false],
  ["hua", 1, 4, "Ev_hua2", true], ["hua", 2, 10, "Ev_hua3", false],
];
NIGHT_EVENTS.push(s => {
  const due = NB_CHAIN.filter(([id, step, gap, , block]) => {
    const n = nbOf(s, id);
    if (!n || n.step !== step || s.day - n.day < gap) return false;
    if (id === "hua" && step === 2 && n.was === "no" && !n.hired) return false;
    return !block || inBlock(s);
  });
  return due.length && Math.random() < 0.4 ? pick(due)[3] : null;
});

/* Your block, when you're home. */
wrapRender("Home", (s, html) => {
  if (!inBlock(s) || !s.nb) return html;
  const bits = [];
  const p = nbOf(s, "petrakis"), o = nbOf(s, "okafor"), h = nbOf(s, "hua");
  if (p && p.step < 99) bits.push("Mrs Petrakis's radio comes up through the floor, playing songs older than the building.");
  if (o && o.step < 99 && o.was !== "shut") bits.push(o.hired ? "Emeka has fixed the stairwell light. Nobody asked him to." : "Ada Okafor is doing her homework on the landing, where the light's better.");
  if (h && h.step < 99) bits.push(h.was === "no" ? "Next door is quiet." : "Next door smells of dumplings, as usual.");
  return bits.length ? html.replace("</h2>", `</h2><p class="meta">${bits.join(" ")}</p>`) : html;
});

/* ============================================================
 * Event pacing: the story's own events come up more often
 * than flavour, so people you need to meet aren't drowned out.
 * ============================================================ */
const EV_WEIGHT = {
  Ev_pip: 4, Ev_abara: 4, Ev_fennick: 4, Ev_aide: 4, Ev_kipp: 4, Ev_vell: 4, Ev_ghost: 4,
  Ev_rival: 3, Ev_protection: 3, Ev_inspector: 3, Ev_friend: 3, Ev_friendBack: 3, Ev_raise: 3, Ev_reporter: 3, Ev_crash: 3,
  Ev_grief: 3, Ev_revenge: 3, Ev_partnerAsk: 3, Ev_partnerSurprise: 3, Ev_crewAsk: 2, Ev_oldName: 3, Ev_ghostTram: 2,
};
const FLAVOUR = new Set(["Ev_wrongDoor", "Ev_fire", "Ev_drone", "Ev_lostKid", "Ev_stray", "Ev_leak", "Ev_thirst", "Ev_fogBoat", "Ev_scamCall",
  "Ev_census", "Ev_wedding", "Ev_knifeKid", "Ev_preacher", "Ev_backStreetDoc", "Ev_crewStory", "Ev_lotto", "Ev_insomnia", "Ev_bailiffs",
  "Ev_splice", "Ev_roofCinema", "Ev_rainRough", "Ev_note"]);
const evWeight = p => EV_WEIGHT[p] || (FLAVOUR.has(p) ? 1 : 2);
function weightedEvent(s) {
  const pool = EVENTS.filter(e => !e.cond || e.cond(s));
  let total = pool.reduce((t, e) => t + evWeight(e.p), 0), r = Math.random() * total;
  for (const e of pool) { r -= evWeight(e.p); if (r <= 0) return e.p; }
  return pool.length ? pool[pool.length - 1].p : "Morning";
}
const _pickEventS = pickEvent;
pickEvent = function (s) {
  const p = _pickEventS(s);
  // a random event came up: choose which one by weight instead of evenly
  // (a storm flood is the weather talking, not the dice: leave it)
  return p !== "Ev_flood" && EVENTS.some(e => e.p === p) ? weightedEvent(s) : p;
};
