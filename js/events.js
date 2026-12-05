/* Sodium Lights: more nights, more trams, more city.
 * New night events, short scenes on the tram, things you overhear in each
 * district, and more ways for a morning to start. Loaded after layout.js.
 */
"use strict";

Object.assign(INITIAL, { enc: null, nb: {} });
/* Neighbours remember: nb[id] = { was: what you did, day: when } */
const nbSet = (s, id, was) => { s.nb = s.nb || {}; s.nb[id] = Object.assign(s.nb[id] || {}, { was, day: s.day, step: 1 }); };
const homeIn = (s, ...ks) => ks.includes(s.home);
const homeArea = (s, ...ks) => ks.includes(homeRegion(s));
const season = s => seasonOf(s.day).name;
/* A pick that stays put when the page redraws. */
function fixedPick(list, seed) { return list[Math.abs(seed) % list.length]; }

/* ============================================================
 * Night events
 * ============================================================ */

Story.add("Ev_wrongDoor", {
  img: "stairs", tags: ["night"],
  render: (s) => evPage("Wrong door", `<p>Two in the morning. Someone is trying keys in your lock, one after another, very patiently.
    You open up and a man in a Glassline suit falls in. He has an OkLin lanyard, one shoe and a bottle of something green.
    "This isn't the ninety-fourth floor," he says, disappointed in you.</p>`, [
    evDo("Let him sleep it off on your floor", s => {
      s.pic = "office"; conscience(s, 2); standing(s, "corp", 2);
      const tip = rnd(40, 120); money(s, tip);
      say(s, `<p>He snores like a drain. In the morning he's gone, and there's ${gbp(tip)} under the bottle with a note: "SORRY. NICE FLAT." It isn't.</p>`);
    }),
    evDo(`Go through his pockets <small>(Cunning, need 8)</small>`, s => {
      const r = check(s, "cunning", 8); say(s, r.line);
      if (r.ok) { const n = rnd(150, 400); money(s, n); conscience(s, -2); say(s, `<p>${gbp(n)} in cash and a chip you can't read. He never wakes. You put him on the tram at dawn and wave.</p>`); }
      else { heat(s, 6); standing(s, "corp", -2); say(s, `<p>He wakes up with your hand in his jacket and screams the building awake. Security comes looking for him in the morning. They write your name down too.</p>`); }
    }),
    evDo("Call the police to come and get him", s => {
      standing(s, "police", 1); say(s, `<p>Two constables carry him out like a rolled carpet. One of them winks at you. They'll bill OkLin for the ride.</p>`);
    }),
  ]),
});

Story.add("Ev_fire", {
  img: "fire", tags: ["night"],
  render: (s) => evPage("Fire next door", `<p>You wake up coughing. The block next door is burning from the third floor up, and the fire engine is stuck
    behind a tram that won't move because nobody has paid the right person. People are leaning out of windows with their children.</p>`, [
    evDo(`Go in and help carry people out <small>(Muscle, need 9)</small>`, s => {
      const r = check(s, "muscle", 9); say(s, r.line);
      const h = hurt(s, r.ok ? rnd(5, 12) : rnd(20, 35), "street");
      rep(s, r.ok ? 3 : 1); conscience(s, 5); standing(s, "choir", 3);
      say(s, r.ok ? `<p>You make four trips. On the fourth you carry out an old man who keeps apologising for the weight. You lose ${h} health and gain a street that knows your face.</p>`
        : `<p>You get one family out and then the stairwell fills with smoke and someone drags you out by your collar. You lose ${h} health. They remember that you went in.</p>`);
    }),
    evDo("Film it and sell it to the Courier", s => {
      const n = rnd(80, 200); money(s, n); conscience(s, -3);
      say(s, `<p>Your footage runs on the front page. ${gbp(n)}. In the picture you can see a woman on a balcony, holding out a baby to nobody.</p>`);
    }),
    evDo("Go through the flats they left behind", s => {
      const n = rnd(60, 250); money(s, n); conscience(s, -6); heat(s, 3);
      say(s, `<p>${gbp(n)} in jars and shoeboxes. Savings, mostly. You don't look at the photographs.</p>`);
    }),
  ]),
});

Story.add("Ev_drone", {
  img: "towers", tags: ["night"],
  render: (s) => evPage("Something fell", `<p>A crunch on the roof, then silence. When you climb up there's an OkLin delivery drone lying on its back
    with its rotors still twitching, and a parcel strapped underneath it. The label says <i>URGENT: MEDICAL</i>.</p>`, [
    evDo("Open the parcel", s => {
      const r = Math.random();
      if (r < 0.5) { give(s, "medkit", 2); say(s, `<p>Two med kits, still sealed. Somebody in Glassline will have to wait for theirs.</p>`); }
      else if (r < 0.8) { give(s, "pills", 3); say(s, `<p>Painkillers, three boxes. Good ones, the kind they don't sell in the Sump.</p>`); }
      else { money(s, 300); say(s, `<p>A blood sample in a cold box, and a bank card taped to the lid with the PIN written on it. You draw ${gbp(300)} before it stops working.</p>`); }
      conscience(s, -1);
    }),
    evDo("Take it back to OkLin in the morning", s => {
      standing(s, "corp", 3); conscience(s, 1); money(s, 50);
      say(s, `<p>A woman at the drone depot gives you ${gbp(50)} and a form to fill in about how you found it. The form is longer than the reward.</p>`);
    }),
    evDo(`Strip the drone for parts <small>(Tech, need 8)</small>`, s => {
      const r = check(s, "tech", 8); say(s, r.line);
      if (r.ok) { const n = rnd(150, 320); money(s, n); train(s, "tech", 2); say(s, `<p>Motors, a battery, a camera that still works. Vell's people pay ${gbp(n)} for the lot.</p>`); }
      else { heat(s, 5); say(s, `<p>You open the wrong panel and it starts broadcasting its location. You throw it in the canal and walk away fast.</p>`); }
    }),
  ]),
});

Story.add("Ev_lostKid", {
  img: "tram", tags: ["night"],
  render: (s) => evPage("Last tram", `<p>On the way home there's a little boy at the tram stop in pyjamas and wellies, holding a toy robot.
    He says his mum works nights at the fish market and he went to find her and now he doesn't know where anything is.</p>`, [
    evDo("Walk him to the fish market", s => {
      s.pic = "docks"; conscience(s, 3); standing(s, "choir", 1); cheer(s, 5);
      say(s, `<p>His mum is gutting mackerel with a knife the length of your arm. She sees him and drops the knife and the fish and nearly you.
        She gives you a bag of prawns. You don't have anywhere to cook them. You take them anyway.</p>`);
    }),
    evDo("Hand him to the police box", s => {
      standing(s, "police", 1);
      say(s, `<p>The constable on night duty finds him a blanket and a biscuit. He'll be fine. Probably. They'll take his name down, and his mum's, and keep it.</p>`);
    }),
    evDo("Tell him to wait there and go home", s => {
      conscience(s, -3);
      say(s, `<p>You look back once. He's still there, holding the robot up so it can see the trams.</p>`);
    }),
  ]),
});

Story.add("Ev_stray", {
  img: "alley", tags: ["night"],
  render: (s) => evPage("Followed home", `<p>A dog follows you all the way from the tram. Some kind of grey, some kind of big, with one ear up and one ear
    that has given up. When you stop, it stops. When you open your door, it sits down on the step and looks at you.</p>`, [
    evDo("Let it in", s => {
      adoptPet(s, "dog"); const p = s.pets[s.pets.length - 1];
      say(s, `<p>It walks in like it's been here before and lies down on the warmest bit of floor. You call it ${esc(p.name)}. It doesn't object.</p>
        <p class="meta">You have a dog. Feed it (from your food) and it takes some of the hits meant for you.</p>`);
    }),
    evDo("Give it something to eat and shut the door", s => {
      if (have(s, "noodles")) take(s, "noodles", 1); conscience(s, 1);
      say(s, `<p>It eats and then it sits there for a while. In the morning it's gone. You check the step twice on your way out.</p>`);
    }),
    evDo("Shoo it off", s => say(s, `<p>It goes, slowly, looking back. You feel like the villain in a short film.</p>`)),
  ]),
});

Story.add("Ev_leak", {
  img: "rain", tags: ["night"],
  render: (s) => {
    const fee = Math.round(60 * TUNING.price);
    return evPage("Monsoon", `<p>The rain finds a way in. It starts as a drip over the bed and by midnight it's a small brown waterfall,
      and your landlord's phone goes straight to a recording of somebody laughing.</p>`, [
      s.cash >= fee ? evDo(`Pay a roofer who works nights <small>(${gbp(fee)})</small>`, s => { s.cash -= fee; say(s, `<p>He's up there in the storm with a torch in his teeth for an hour. It holds. He charges extra for the torch.</p>`); }) : null,
      evDo(`Fix it yourself <small>(Tech, need 7)</small>`, s => {
        const r = check(s, "tech", 7); say(s, r.line);
        if (r.ok) { train(s, "tech", 1); say(s, `<p>A bin bag, a roll of tape and a lot of swearing. It holds. You feel unreasonably proud.</p>`); }
        else { const h = hurt(s, rnd(4, 9), "street"); cheer(s, -8); say(s, `<p>You slip on the wet roof and come down the hard way. You lose ${h} health, and the leak wins.</p>`); }
      }),
      evDo("Put a bucket under it and go back to sleep", s => { cheer(s, -6); say(s, `<p>Plink. Plink. Plink. You empty it four times. In the morning everything smells of the river.</p>`); }),
    ]);
  },
});

Story.add("Ev_thirst", {
  img: "market", tags: ["night"],
  render: (s) => evPage("No water", `<p>The heat breaks the pumps. By ten o'clock there's no water in the whole block, and a man with a van is
    selling bottles off the back at five times the price. The queue goes round the corner. Old Mrs Petrakis from downstairs is at the back of it, with a walking frame.</p>`, [
    s.cash >= 15 ? evDo("Buy at his price", s => { s.cash -= 15; give(s, "water", 3); nbSet(s, "petrakis", "met"); say(s, `<p>Three bottles, ${gbp(15)}. He takes the money without looking at you. He's already counting the next one.</p>`); }) : null,
    have(s, "water") ? evDo("Give your water to the people in the queue", s => {
      const n = Math.min(3, s.inv.water || 0); take(s, "water", n); conscience(s, 3); rep(s, 1); standing(s, "choir", 1); nbSet(s, "petrakis", "kind");
      say(s, `<p>You give Mrs Petrakis a bottle and the rest go down the queue. The man with the van glares at you. Somebody starts a song.</p>`);
    }) : null,
    have(s, "water") ? evDo("Sell your own water to the queue", s => {
      const n = Math.min(3, s.inv.water || 0); take(s, "water", n); money(s, n * 6); conscience(s, -2); nbSet(s, "petrakis", "sold");
      say(s, `<p>${gbp(n * 6)}. Mrs Petrakis pays you in coins she counts out very slowly.</p>`);
    }) : null,
    evDo("Wait for the pumps", s => { cheer(s, -5); nbSet(s, "petrakis", "met"); say(s, `<p>They come back on at four in the morning, coughing rust. You drink it anyway.</p>`); }),
  ]),
});

Story.add("Ev_fogBoat", {
  img: "fog", tags: ["night"],
  render: (s) => evPage("In the fog", `<p>The fog is so thick you walk home by the sound of the canal. Something bumps the wall beside you:
    a little boat with no lights, and a voice in it asking, very quietly, whether you're the one Rook sent.</p>`, [
    evDo(`Say yes <small>(Cunning, need 9)</small>`, s => {
      const r = check(s, "cunning", 9); say(s, r.line);
      if (r.ok) { const n = rnd(200, 450); money(s, n); heat(s, 6); standing(s, "tally", 2); say(s, `<p>You carry six crates up the steps and you don't ask. The voice pays ${gbp(n)} and the boat goes back into the white.</p>`); }
      else { const h = hurt(s, rnd(10, 20), "street"); heat(s, 4); say(s, `<p>The real one turns up halfway through. Nobody's happy. You lose ${h} health and get home an hour later, wet to the knees.</p>`); }
    }),
    evDo("Say no, and keep walking", s => say(s, `<p>"Then you didn't see us," the voice says. You didn't. You couldn't, anyway.</p>`)),
    evDo("Tell the harbour police at the end of the wall", s => {
      standing(s, "police", 2); standing(s, "tally", -3); heat(s, -3);
      say(s, `<p>The constable writes it down with a pencil and goes back to his flask. In the morning you hear they found the boat. Somebody will know it was you.</p>`);
    }),
  ]),
});

Story.add("Ev_oldName", {
  img: "street", tags: ["night"],
  render: (s) => evPage("Somebody knows you", `<p>A woman stops dead on the stairs and grabs your arm. "It's you," she says. "Where have you been? Everyone said you'd
    gone upriver. Everyone said you were dead." She calls you by a name that isn't yours. Or isn't yours any more.</p>`, [
    evDo("Ask her who you were", s => {
      say(s, `<p>She tells you about a room, and a job, and a district. Halfway through she sees you don't remember, and goes quiet, and pats your hand like you're ill.</p>`);
      recall(s);
    }),
    evDo("Tell her she's got the wrong person", s => {
      cheer(s, -3);
      say(s, `<p>"Maybe," she says. She doesn't believe you. She looks back at you from the landing, twice.</p>`);
    }),
  ]),
});

Story.add("Ev_scamCall", {
  img: "office", tags: ["night"],
  render: (s) => {
    const stake = Math.min(500, Math.round(s.cash * 0.3));
    return evPage("A once-in-a-lifetime opportunity", `<p>Your phone rings at eleven. A man with a voice like warm butter says he's from Glassline Futures,
      and he has a share tip that cannot lose. "OkLin is buying a company tomorrow. Nobody knows. Put in ${gbp(stake)} tonight and wake up with three times that."</p>`, [
      evDo(`Put in ${gbp(stake)}`, s => {
        s.cash -= stake;
        if (Math.random() < 0.2) { money(s, stake * 3); say(s, `<p>Somehow it's real. ${gbp(stake * 3)} lands in the morning. You'll spend years trying to make it happen again.</p>`); }
        else say(s, `<p>The number stops working at midnight. Glassline Futures is a flat above a laundrette in Kettle Row. It closed in the spring.</p>`);
      }),
      evDo(`Keep him talking and trace the call <small>(Tech, need 9)</small>`, s => {
        const r = check(s, "tech", 9); say(s, r.line);
        if (r.ok) { const n = rnd(200, 500); money(s, n); train(s, "tech", 2); say(s, `<p>You find his float account while he's still describing the yacht you'll buy. You take ${gbp(n)}. He's still talking when you hang up.</p>`); }
        else say(s, `<p>He hangs up the moment you start asking questions. Professional.</p>`);
      }),
      evDo("Hang up", s => say(s, `<p>He rings back twice. The third time it's a different voice, from the same company, with a different tip.</p>`)),
    ]);
  },
});

Story.add("Ev_census", {
  img: "stairs", tags: ["night"],
  render: (s) => evPage("Counting heads", `<p>OkLin census drones come up the stairwell at midnight, one landing at a time, scanning every face through every door.
    A recorded voice says that participation is voluntary and refusal will be noted.</p>`, [
    evDo(`Hide until they've gone <small>(Cunning, need 8)</small>`, s => {
      const r = check(s, "cunning", 8); say(s, r.line);
      if (r.ok) say(s, `<p>You lie in the bath with the shower curtain over you for forty minutes. They miss you. Somewhere a database has a hole the shape of you.</p>`);
      else { addCase(s, 3); say(s, `<p>A drone finds you in the bath, which is undignified for both of you. Your face goes on file. Police file +3.</p>`); }
    }),
    evDo("Let it scan you", s => { standing(s, "corp", 1); heat(s, -2); say(s, `<p>A green light, a chime, a voice that thanks you for being counted. You feel smaller, somehow, and safer, and you don't like that.</p>`); }),
    evDo("Throw a shoe at it", s => {
      heat(s, 6); standing(s, "choir", 2); standing(s, "corp", -2); rep(s, 1);
      say(s, `<p>A good throw. It spins into the wall and the whole landing cheers. Somebody films it. It's on the Choir's radio by morning.</p>`);
    }),
  ]),
});

Story.add("Ev_wedding", {
  img: "lanterns", tags: ["night"],
  render: (s) => evPage("Somebody's wedding", `<p>The couple on the fourth floor got married today and the party has spilled down the stairwell: an accordion,
    a cousin with a karaoke machine, a cake on the landing that's leaning like the Assembly building. The bride's grandmother pulls you in by the sleeve.</p>`, [
    evDo("Join in, and bring a present", s => {
      const gift = Math.min(20, Math.max(0, s.cash)); s.cash -= gift; cheer(s, 18); conscience(s, 1);
      say(s, `<p>You dance with the grandmother, who leads. You eat three slices of cake. At four in the morning the groom tells you he loves you, and means it, briefly.</p>`);
    }),
    evDo("Bang on the floor until they turn it down", s => {
      cheer(s, -4); rep(s, -0.5);
      say(s, `<p>They turn it down for ten minutes. Then the accordion comes back, louder, as a point of principle.</p>`);
    }),
    have(s, "beer") ? evDo("Sell them your beer", s => {
      const n = Math.min(6, s.inv.beer || 0); take(s, "beer", n); money(s, n * 12);
      say(s, `<p>${gbp(n * 12)}. They'd have paid double. They'd have paid anything.</p>`);
    }) : null,
  ]),
});

Story.add("Ev_knifeKid", {
  img: "underpass", tags: ["night"],
  render: (s) => evPage("Underpass", `<p>In the underpass by the tram depot a boy steps out with a kitchen knife. He's maybe fifteen.
    The knife is shaking more than he is. "Wallet," he says, and then, because he's been brought up properly, "please."</p>`, [
    evDo("Give him some money and a piece of advice", s => {
      const n = Math.min(40, s.cash); s.cash -= n; conscience(s, 2);
      say(s, `<p>You give him ${gbp(n)} and tell him the Choir runs a kitchen on Fourth Street that doesn't ask questions. He nods like he's heard it before. He might go.</p>`);
    }),
    evDo(`Take the knife off him <small>(Muscle, need 8)</small>`, s => {
      const r = check(s, "muscle", 8); say(s, r.line);
      if (r.ok) { give(s, "knife", 1); rep(s, 1); say(s, `<p>It's easy, which is the sad part. He runs. You keep the knife. It's a good knife. His mum will miss it.</p>`); }
      else { const h = hurt(s, rnd(10, 22), "street"); const n = Math.min(80, s.cash); s.cash -= n; say(s, `<p>He panics and the knife goes in your arm. You lose ${h} health and ${gbp(n)}. He's crying when he runs.</p>`); }
    }),
    evDo(`Talk him out of it <small>(Charm, need 8)</small>`, s => {
      const r = check(s, "charm", 8); say(s, r.line);
      if (r.ok) { conscience(s, 2); say(s, `<p>You talk about football. It turns out you both hate the same team. He puts the knife away to explain why. You walk him to the tram.</p>`); }
      else { const n = Math.min(100, Math.round(s.cash * 0.4)); s.cash -= n; say(s, `<p>He doesn't want to talk. He wants ${gbp(n)}, and he gets it.</p>`); }
    }),
  ]),
});

Story.add("Ev_ghostTram", {
  img: "tram", tags: ["night"],
  render: (s) => evPage("The three o'clock tram", `<p>Everyone in Varn has heard about the tram that runs at three in the morning with no driver and no lights,
    on rails that were pulled up years ago. You can't sleep, so you're at the stop at five to three, feeling stupid. At three o'clock it comes.</p>`, [
    evDo(`Get on <small>(Cunning, need 9)</small>`, s => {
      const r = check(s, "cunning", 9); say(s, r.line);
      if (r.ok) {
        s.flags.ghostLine = true; s.visited.oldcity = 1;
        say(s, `<p>It takes you under the city, past platforms with names nobody uses, and lets you off inside the old walls with the doors sighing shut behind you.
          You walk home by dawn. You know the way in now.</p><p class="up">You can take the tram to the Old City whenever you like.</p>`);
      } else {
        const n = Math.min(30, s.cash); s.cash -= n; cheer(s, -4);
        say(s, `<p>You fall asleep on it. You wake up at the end of a line you've never seen, in a depot full of rusting trams, and pay ${gbp(n)} for a ride home in a fish van.</p>`);
      }
    }),
    evDo("Watch it go past", s => { cheer(s, 4); say(s, `<p>It slows at the stop, as if it's asking. Then it goes on into the dark. You'll tell people about this, and none of them will believe you.</p>`); }),
  ]),
});
const _ocAccess = REGIONS.oldcity.access;
REGIONS.oldcity.access = s => s.flags.ghostLine ? null : _ocAccess(s);

Story.add("Ev_preacher", {
  img: "candles", tags: ["night"],
  render: (s) => evPage("The Lamplighters", `<p>A knock at ten. A thin man in an orange coat with a lantern on a pole. He's a Lamplighter: they believe the
    sodium lamps were left by somebody kinder than OkLin, and that one day they'll all go out at once and the city will finally see the stars.
    He'd like to tell you about it.</p>`, [
    evDo("Give him a few coins for the lamp oil", s => {
      const n = Math.min(5, Math.max(0, s.cash)); s.cash -= n; cheer(s, 4); conscience(s, 1);
      say(s, `<p>He blesses your door with a smear of oil and tells you that you'll be all right. Nobody has said that to you for a while.</p>`);
    }),
    evDo(`Argue theology with him <small>(Charm, need 8)</small>`, s => {
      const r = check(s, "charm", 8); say(s, r.line);
      if (r.ok) { rep(s, 1); cheer(s, 6); say(s, `<p>Two hours on your doorstep. Neither of you wins. He leaves you a pamphlet and says you'd make a good Lamplighter, which is the nicest insult you've ever had.</p>`); }
      else { cheer(s, -2); say(s, `<p>He has an answer for everything, and some of the answers are good. You shut the door feeling like you lost.</p>`); }
    }),
    evDo("Shut the door", s => say(s, `<p>He leaves the pamphlet on the mat anyway. On the back it says THE LIGHTS ARE ON FOR YOU.</p>`)),
  ]),
});

Story.add("Ev_backStreetDoc", {
  img: "clinic", tags: ["night"],
  render: (s) => {
    const k = Object.keys(CHROME).filter(c => !s.chrome.includes(c)).sort((a, b) => CHROME[a].cost - CHROME[b].cost)[0];
    const C = CHROME[k], price = Math.round(C.cost * 0.4);
    return evPage("Cut price", `<p>A man with very clean hands and a very dirty coat catches you on the stairs. He has a kit bag and a cool box.
      "${C.name}," he says. "Fell off a clinic. I'll put it in tonight, in your kitchen, for ${gbp(price)}. Doc Sorrel charges ${gbp(C.cost)}."</p>
      <p class="meta">${C.blurb}</p>`, [
      s.cash >= price ? evDo(`Let him do it <small>(${gbp(price)})</small>`, s => {
        s.cash -= price; s.chrome.push(k); s.pic = "clinic";
        const bad = Math.random() < 0.35;
        const h = hurt(s, bad ? rnd(30, 45) : C.hurt, "surgery");
        say(s, bad ? `<p>It goes in. Then the fever comes, and for two days your kitchen is the whole world. You lose ${h} health. But it works.</p>`
          : `<p>He's quick and he's good, which is frightening. You lose ${h} health. ${C.blurb}</p>`);
      }) : dead("Let him do it", "need " + gbp(price)),
      evDo("Say no", s => say(s, `<p>He shrugs. "Two doors down said yes," he says, and goes to knock on them.</p>`)),
    ]);
  },
});

Story.add("Ev_crewStory", {
  img: "den", tags: ["night"],
  render: (s) => {
    const c = s.crew[s.day % s.crew.length];
    return evPage("Late", `<p>Nobody wants to go home. ${esc(c.name)} gets a bottle out and starts telling the story about the time they
      ${fixedPick(["robbed a Glassline wedding dressed as a waiter, and stayed for the speeches",
        "got stuck in a laundry chute on the forty-first floor for a whole weekend",
        "won a goat in a card game in the Docks and kept it for a year",
        "were nearly a famous singer, for one night, in the Lantern"], s.day)}.
      It gets longer every time they tell it.</p>`, [
      evDo("Stay up and listen", s => {
        cheer(s, 8); for (const x of s.crew) x.loyalty = clamp(x.loyalty + 3, 0, 100);
        say(s, `<p>You stay until the bottle's empty. Everyone's a bit kinder to each other in the morning.</p><p class="meta">Crew loyalty +3.</p>`);
      }),
      evDo("Send everyone home", s => say(s, `<p>They go, grumbling. ${esc(c.name)} finishes the story on the stairs, to nobody.</p>`)),
    ]);
  },
});

Story.add("Ev_lotto", {
  img: "cafe", tags: ["night"],
  render: (s) => evPage("Lucky numbers", `<p>There's an OkLin Lotto ticket in your coat pocket. You don't remember buying it. Tonight's draw is on the radio
    in the flat upstairs, coming through the floor one number at a time.</p>`, [
    evDo("Listen to the numbers", s => {
      const r = Math.random();
      if (r < 0.04) { money(s, 2500); cheer(s, 25); say(s, `<p>Four. Eleven. Nineteen. You stop breathing somewhere around thirty. ${gbp(2500)}. You read it nine more times.</p>`); }
      else if (r < 0.25) { money(s, 40); cheer(s, 6); say(s, `<p>Three numbers. ${gbp(40)}. It feels like more.</p>`); }
      else { cheer(s, -2); say(s, `<p>Not one. Not a single number. Statistically that's almost an achievement.</p>`); }
    }),
    evDo("Throw it away without checking", s => say(s, `<p>You'll never know. That's its own kind of comfort.</p>`)),
  ]),
});

Story.add("Ev_insomnia", {
  img: "umbrellas", tags: ["night"],
  render: (s) => evPage("Four in the morning", `<p>You can't sleep. The ceiling has a crack in it shaped like the tram map, and you've followed every line twice.</p>`, [
    evDo("Get up and walk the city", s => {
      const r = Math.random();
      if (r < 0.4) { const n = rnd(10, 60); money(s, n); say(s, `<p>The streets are empty and the lamps hum. You find ${gbp(n)} in a gutter outside a bar, folded very small. You feel better. Not because of the money.</p>`); }
      else if (r < 0.75) { cheer(s, 8); say(s, `<p>You watch the bakers on Fourth Street start the first batch. One of them gives you a roll for nothing. You eat it on a bench while the sky goes grey.</p>`); }
      else { heat(s, 3); say(s, `<p>A patrol car follows you for three streets at walking pace, just to show you that it can.</p>`); }
    }),
    have(s, "pills") ? evDo("Take something to sleep", s => { take(s, "pills", 1); heal(s, 3); say(s, `<p>You sleep like a dropped coat. You wake up foggy, but you wake up rested.</p>`); }) : null,
    evDo("Lie there", s => { cheer(s, -4); say(s, `<p>You count the trams instead of sheep. The first one comes at five.</p>`); }),
  ]),
});

Story.add("Ev_bailiffs", {
  img: "stairs", tags: ["night"],
  render: (s) => {
    const owed = Math.round(150 * TUNING.price);
    return evPage("Bailiffs", `<p>Shouting on the landing. Two Tallymen with a crowbar are taking the door off the Okafors' flat across the hall.
      Mr Okafor is in his vest, saying he'll have the money Friday. His daughter Ada is watching from behind his legs.</p>`, [
      evDo(`Stand in the doorway <small>(Muscle, need 9)</small>`, s => {
        const r = check(s, "muscle", 9); say(s, r.line);
        if (r.ok) { standing(s, "tally", -3); standing(s, "choir", 2); conscience(s, 3); rep(s, 1); nbSet(s, "okafor", "stood"); say(s, `<p>They size you up and decide it isn't worth it tonight. "Friday," one of them says to Mr Okafor, and to you, "We'll remember your door too."</p>`); }
        else { const h = hurt(s, rnd(12, 22), "tally"); standing(s, "tally", -4); conscience(s, 2); nbSet(s, "okafor", "tried"); say(s, `<p>The crowbar works on people too. You lose ${h} health. They take the door anyway.</p>`); }
      }),
      s.cash >= owed ? evDo(`Pay what he owes <small>(${gbp(owed)})</small>`, s => {
        s.cash -= owed; conscience(s, 4); standing(s, "tally", 1); nbSet(s, "okafor", "paid");
        say(s, `<p>The Tallymen count it twice and leave. Mr Okafor tries to give you his watch. You don't take it. Ada waves at you every morning after that.</p>`);
      }) : null,
      evDo("Close your door", s => { conscience(s, -2); nbSet(s, "okafor", "shut"); say(s, `<p>It takes them twenty minutes. You hear every one.</p>`); }),
    ]);
  },
});

Story.add("Ev_splice", {
  img: "servers", tags: ["night"],
  render: (s) => evPage("Borrowing power", `<p>Mrs Hua from next door knocks with a cable in one hand and a plate of dumplings in the other.
    Her power's been cut. Her son Danny has an exam tomorrow and needs light to revise. She'd like to splice into your socket. Just for a while.</p>`, [
    evDo("Let her", s => {
      s.flags.spliced = "free"; conscience(s, 3); cheer(s, 5); nbSet(s, "hua", "free");
      say(s, `<p>You eat the dumplings. Danny passes. From then on your bills are a bit higher and there are dumplings on your step every Sunday.</p>`);
    }),
    evDo("Let her, for a fee", s => {
      s.flags.spliced = "paid"; money(s, 30); nbSet(s, "hua", "paid");
      say(s, `<p>${gbp(30)} a week, she says, and shakes on it. The dumplings stop.</p>`);
    }),
    evDo("Say no", s => { s.flags.spliced = "no"; conscience(s, -1); nbSet(s, "hua", "no"); say(s, `<p>She takes the dumplings back. That's fair.</p>`); }),
  ]),
});

Story.add("Ev_roofCinema", {
  img: "rooftop", tags: ["night"],
  render: (s) => evPage("Pictures on the roof", `<p>Someone has rigged a projector on the roof and is showing an old film on the side of the next tower.
    Half the block is up there on deckchairs and upturned crates, sharing crisps. The sound comes out of a car stereo.</p>`, [
    evDo("Go up and watch", s => {
      cheer(s, 12);
      const here = Object.keys(FOLKS).filter(id => FOLKS[id].where === homeRegion(s) && s.rel[id]);
      if (here.length) { const id = here[s.day % here.length]; warm(s, id, 4); say(s, `<p>${FOLKS[id].name} is up there and saves you a crate. You watch a man in a hat save a city that never existed. It's the best night in weeks.</p>`); }
      else say(s, `<p>You watch a man in a hat save a city that never existed. A stranger shares their crisps without being asked. It's the best night in weeks.</p>`);
    }),
    evDo("Stay in", s => say(s, `<p>You can hear the audience gasp through the ceiling at the good bits. You try to guess what happened.</p>`)),
  ]),
});

Story.add("Ev_rainRough", {
  img: "rain", tags: ["night"],
  render: (s) => evPage("Rain", `<p>The rain comes sideways off the canal and finds every gap in your doorway.
    By midnight you're wet to the bone, and the cardboard you were sleeping on has gone back to being pulp.</p>`, [
    evDo(`Sneak into the tram depot <small>(Cunning, need 8)</small>`, s => {
      const r = check(s, "cunning", 8); say(s, r.line);
      if (r.ok) { heal(s, 4); say(s, `<p>You sleep on the back seat of a tram that won't move until six. It's dry. It's practically a hotel.</p>`); }
      else { heat(s, 3); const h = hurt(s, 6, "street"); say(s, `<p>A guard with a torch moves you on at two. You lose ${h} health walking around until it's light.</p>`); }
    }),
    s.cash >= 10 ? evDo("Pay for a night in a doss house", s => { s.cash -= 10; heal(s, 5); say(s, `<p>${gbp(10)} for a camp bed in a room with forty snoring men. You sleep anyway. Everyone does.</p>`); }) : null,
    evDo("Tough it out", s => { const h = hurt(s, rnd(6, 12), "sickness"); cheer(s, -8); say(s, `<p>You lose ${h} health. You'll find a landlord. You have to.</p>`); }),
  ]),
});

Story.add("Ev_note", {
  img: "noodles", tags: ["night"],
  render: (s) => {
    const h = s.holdings[s.day % s.holdings.length];
    return evPage("Under the shutter", `<p>When you lock up ${bizName(h)} there's a note pushed under the shutter, in a child's handwriting:
      <i>${fixedPick(["Thank you for the free noodles when my dad was poorly. He is better now. I drew you a dog.",
        "Your place is my favourite place. I come here after school because it is warm. Please never close.",
        "My mum says your shop is the only honest one on the street. I don't know what that means but she says it a lot."], s.day)}</i></p>`, [
      evDo("Pin it up behind the counter", s => { cheer(s, 8); rep(s, 0.5); say(s, `<p>It stays there for years. Customers ask about it. You tell them you don't remember who wrote it, but you do.</p>`); }),
      evDo("Put it in your pocket", s => { cheer(s, 4); say(s, `<p>You find it again weeks later, soft from the wash, and read it twice.</p>`); }),
    ]);
  },
});

EVENTS.push(
  { p: "Ev_wrongDoor", cond: s => !homeIn(s, "rough") && s.day >= 3 },
  { p: "Ev_fire", cond: s => homeIn(s, "bunk", "capsule", "flat") && homeArea(s, "sump", "kettle") },
  { p: "Ev_drone", cond: s => !homeIn(s, "rough") && !homeArea(s, "glassline") },
  { p: "Ev_lostKid" },
  { p: "Ev_stray", cond: s => !(s.pets || []).length && !homeIn(s, "rough") },
  { p: "Ev_leak", cond: s => season(s) === "Monsoon" && homeIn(s, "bunk", "capsule", "flat") },
  { p: "Ev_thirst", cond: s => (s.weather === "heat" || season(s) === "Heat season") && !(s.nb && s.nb.petrakis) },
  { p: "Ev_fogBoat", cond: s => s.weather === "fog" || season(s) === "Fog season" },
  { p: "Ev_oldName", cond: s => s.origin === "amnesiac" && s.past && !s.pastKnown && s.memories < 2 && s.day >= 3 },
  { p: "Ev_scamCall", cond: s => s.cash >= 600 },
  { p: "Ev_census", cond: s => homeArea(s, "sump", "kettle", "docks") && !homeIn(s, "rough") },
  { p: "Ev_wedding", cond: s => homeIn(s, "bunk", "capsule", "flat") },
  { p: "Ev_knifeKid", cond: s => s.cash >= 60 },
  { p: "Ev_ghostTram", cond: s => !s.flags.ghostLine && s.day >= 5 },
  { p: "Ev_preacher", cond: s => !homeIn(s, "rough") },
  { p: "Ev_backStreetDoc", cond: s => s.cash >= 500 && Object.keys(CHROME).some(c => !s.chrome.includes(c)) },
  { p: "Ev_crewStory", cond: s => s.crew.length > 0 },
  { p: "Ev_lotto" },
  { p: "Ev_insomnia", cond: s => s.fun < 40 },
  { p: "Ev_bailiffs", cond: s => homeIn(s, "bunk", "capsule", "flat") && !(s.nb && s.nb.okafor) },
  { p: "Ev_splice", cond: s => homeIn(s, "bunk", "capsule", "flat") && !s.flags.spliced },
  { p: "Ev_roofCinema", cond: s => !homeIn(s, "rough") && ["clear", "festival", "heat"].includes(s.weather) },
  { p: "Ev_rainRough", cond: s => homeIn(s, "rough") && ["rain", "storm"].includes(s.weather) },
  { p: "Ev_note", cond: s => s.holdings.length > 0 },
);

/* Letting the neighbour splice in costs a little every night, or pays a little. */
const _nightlyEv = nightlyStart;
nightlyStart = function (s, R) {
  _nightlyEv(s, R);
  if (s.flags.spliced === "free" && !homeIn(s, "rough")) s.cash -= 2;
  if (s.flags.spliced === "paid" && !homeIn(s, "rough") && s.day % 7 === 0) { money(s, 30); R.push(["line", `Next door pays for the power: ${gbp(30)}.`]); }
};

/* ============================================================
 * On the tram: a short scene, now and then, on the way somewhere
 * ============================================================ */
const ENCOUNTERS = [
  { id: "pickpocket", pic: "tram", cond: s => s.cash >= 30,
    text: s => `The carriage is packed. Somewhere between stops you feel a hand slide into your coat, light as a moth.`,
    opts: s => [
      [`Grab the wrist <small>(Cunning, need 8)</small>`, s => {
        const r = check(s, "cunning", 8); say(s, r.line);
        if (r.ok) { rep(s, 0.5); say(s, `<p>The wrist belongs to a girl of about twelve with very old eyes. She shrugs, like it's your loss, and gets off at the next stop. Your money stays where it is.</p>`); }
        else { const n = Math.min(60, Math.round(s.cash * 0.15)); s.cash -= n; say(s, `<p>You grab air. ${gbp(n)} lighter by the time you get off.</p>`); }
      }],
      ["Let it go", s => { const n = Math.min(40, Math.round(s.cash * 0.1)); s.cash -= n; say(s, `<p>${gbp(n)}. Call it a fare. The tram's never cheap.</p>`); }],
    ] },
  { id: "inspector", pic: "tram",
    text: s => `An OkLin ticket inspector works down the carriage. He stops at a woman with shopping bags who can't find her pass, and starts writing a fine that's more than her shopping.`,
    opts: s => [
      [`Stand up for her <small>(Charm, need 8)</small>`, s => {
        const r = check(s, "charm", 8); say(s, r.line);
        if (r.ok) { conscience(s, 2); standing(s, "choir", 1); standing(s, "corp", -1); say(s, `<p>You tell him she showed you her pass at the last stop. He doesn't believe you. He tears up the fine anyway, because the whole carriage is staring at him.</p>`); }
        else { standing(s, "corp", -1); say(s, `<p>He fines her and gives you a look that goes on your record somewhere.</p>`); }
      }],
      ["Keep your head down", s => say(s, `<p>She pays. Everyone looks out of the window. The tram is very quiet until the next stop.</p>`)],
    ] },
  { id: "keycard", pic: "office",
    text: s => `A man in a good coat gets off in a hurry and leaves something on the seat: an OkLin keycard on a lanyard, with his face on it, looking tired.`,
    opts: s => [
      ["Hand it in", s => { standing(s, "corp", 2); conscience(s, 1); say(s, `<p>The driver puts it in a box under his seat with eleven others. "Every day," he says.</p>`); }],
      ["Sell it to someone who'd want it", s => { money(s, 120); heat(s, 3); conscience(s, -1); say(s, `<p>A woman at the Flyover gives you ${gbp(120)} without looking up. You don't ask what doors it opens.</p>`); }],
    ] },
  { id: "busker", pic: "tram",
    text: s => `A busker gets on with a violin made out of a traffic cone and a coat hanger. It sounds terrible. Then it sounds good, which is worse, because now you're listening.`,
    opts: s => [
      ["Give her a couple of quid", s => { s.cash -= Math.min(2, Math.max(0, s.cash)); cheer(s, 6); say(s, `<p>She plays you off the tram. A little bow at the doors. You're in a better mood for an hour.</p>`); }],
      s.origin === "amnesiac" && s.past && !s.pastKnown
        ? ["Hum her the tune that's been stuck in your head", s => { s.memDay -= 2; cheer(s, 3); say(s, `<p>She knows it. "That's an old one," she says, "from ${REGIONS[PAST_REGION[s.past]].name}." She plays it for you. Something in the back of your head turns over.</p>`); }]
        : ["Look out of the window", s => say(s, `<p>She plays to someone else. You hum it all day anyway.</p>`)],
    ] },
  { id: "niko", pic: "tram", cond: s => s.rel.niko,
    text: s => `It's Niko's tram. They see you in the mirror and ring the bell twice, which is apparently against regulations.`,
    opts: s => [
      ["Stand at the front and chat", s => { warm(s, "niko", 4); cheer(s, 4); say(s, `<p>Niko tells you which passengers are spies, which are in love, and which are both. They're probably right about all of them.</p>`); }],
      ["Wave and sit down", s => { warm(s, "niko", 1); say(s, `<p>They wave back with a whole arm, out of the window, at thirty miles an hour.</p>`); }],
    ] },
  { id: "brawl", pic: "docks", cond: s => s.slot >= 1,
    text: s => `Two dockers start swinging at each other over a seat, which is now empty because they're both standing up to fight about it.`,
    opts: s => [
      [`Break it up <small>(Muscle, need 8)</small>`, s => {
        const r = check(s, "muscle", 8); say(s, r.line);
        if (r.ok) { rep(s, 1); say(s, `<p>You get between them and they both decide, at the same time, that they're tired. They share the seat. They end up singing.</p>`); }
        else { const h = hurt(s, rnd(5, 10), "street"); say(s, `<p>They both hit you, which brings them together. You lose ${h} health.</p>`); }
      }],
      [`Bet on the bigger one <small>(£10)</small>`, s => {
        if (s.cash < 10) { say(s, `<p>Nobody takes a bet from someone with empty pockets.</p>`); return; }
        if (Math.random() < 0.5) { money(s, 10); say(s, `<p>The bigger one wins, eventually. You collect ${gbp(10)} from a woman in a hairnet.</p>`); }
        else { s.cash -= 10; say(s, `<p>The smaller one bites. Size isn't everything. ${gbp(10)} gone.</p>`); }
      }],
      ["Move down the carriage", s => say(s, `<p>You watch it in the window's reflection, like television.</p>`)],
    ] },
  { id: "sleeper", pic: "tram",
    text: s => `A man is fast asleep against the window with his mouth open and his wallet halfway out of his back pocket, like it's trying to leave him.`,
    opts: s => [
      ["Wake him up and point at it", s => { conscience(s, 1); say(s, `<p>He jolts, grabs the wallet, glares at you, then works it out. He gives you a mint. It's a nice mint.</p>`); }],
      ["Take it", s => { const n = rnd(20, 90); money(s, n); conscience(s, -2); heat(s, 1); say(s, `<p>${gbp(n)} and a photograph of a dog in a party hat. You keep the money. You leave him the dog.</p>`); }],
      ["Leave him to it", s => say(s, `<p>When you get off, the wallet has nearly made it. Somebody else will finish the job.</p>`)],
    ] },
  { id: "flooded", pic: "rain", cond: s => s.weather === "storm" || s.weather === "rain",
    text: s => `The tram stops dead between stations. The driver comes on the speaker: the tracks are under water ahead, and everyone can wait or walk.`,
    opts: s => [
      [`Help push a stalled car off the line <small>(Muscle, need 7)</small>`, s => {
        const r = check(s, "muscle", 7); say(s, r.line);
        if (r.ok) { rep(s, 1); cheer(s, 4); say(s, `<p>Ten of you get it rolling. The tram moves again and the passengers clap you back on board.</p>`); }
        else { cheer(s, -4); say(s, `<p>You push. It doesn't move. You get back on soaked to the waist and everyone looks at you.</p>`); }
      }],
      ["Walk the rest of the way", s => { cheer(s, -3); say(s, `<p>Water to your shins and something brushing past your ankle that you decide was a plastic bag.</p>`); }],
    ] },
  { id: "leaflet", pic: "crowd",
    text: s => `A Choir kid with a satchel works the carriage, handing out leaflets about a rent strike in the Sump. Most people don't take one.`,
    opts: s => [
      ["Take one and read it", s => { standing(s, "choir", 1); say(s, `<p>It's good. It's angry and clear and spelt right. At the bottom someone's drawn the Choir's bird, flying out of a cage.</p>`); }],
      ["Shake your head", s => say(s, `<p>The kid moves on without a word. They've had worse.</p>`)],
    ] },
  { id: "screen", pic: "towers", cond: s => repN(s) >= 35,
    text: s => `The screen above the doors is running the Courier's headlines. One of them is about you. A man across the aisle looks at the screen, then at you, then at the screen.`,
    opts: s => [
      ["Smile at him", s => { cheer(s, 4); rep(s, 0.5); say(s, `<p>He goes pink and asks you to sign his ticket. You do. He'll lose it by Thursday.</p>`); }],
      ["Pull your collar up", s => { heat(s, -1); say(s, `<p>You get off a stop early, just in case.</p>`); }],
    ] },
  { id: "glass", pic: "towers", cond: s => ["uptown", "glassline"].includes(s.loc) && homeIn(s, "rough", "bunk", "capsule"),
    text: s => `A woman in a coat that costs more than your year moves her shopping bag off the seat next to you, so it won't touch you.`,
    opts: s => [
      ["Stare at her until she looks away", s => { cheer(s, 3); say(s, `<p>It takes four stops. You win.</p>`); }],
      [`Ask her for money <small>(Charm, need 9)</small>`, s => {
        const r = check(s, "charm", 9); say(s, r.line);
        if (r.ok) { money(s, 40); say(s, `<p>She gives you ${gbp(40)} to make you go away. It works. You go away ${gbp(40)} richer.</p>`); }
        else { heat(s, 2); say(s, `<p>She calls the guard. You get off at the next stop and walk.</p>`); }
      }],
    ] },
];

const _guardEv = Engine.guard;
Engine.guard = function (s, dest) {
  const d = _guardEv ? _guardEv(s, dest) : null;
  const to = d || dest;
  if (to === "Street" && State.passage === "Tram" && !(typeof canDrive === "function" && canDrive(s)) && Math.random() < 0.22) {
    const pool = ENCOUNTERS.filter(e => !e.cond || e.cond(s));
    if (pool.length) { s.enc = pick(pool).id; return "Encounter"; }
  }
  return d;
};
Story.add("Encounter", {
  img: s => (ENCOUNTERS.find(e => e.id === s.enc) || {}).pic || "tram",
  render: (s) => {
    const E = ENCOUNTERS.find(e => e.id === s.enc);
    if (!E) return choices([link("Get off", "Street", null, { cls: "big" })]);
    const opts = E.opts(s).filter(Boolean).map(([label, fn]) => link(label, "EncResult", s => { s.out = []; fn(s); }));
    return `<h2>On the way to ${REGIONS[s.loc].name}</h2><p>${E.text(s)}</p>${choices(opts)}`;
  },
});
Story.add("EncResult", {
  img: s => (ENCOUNTERS.find(e => e.id === s.enc) || {}).pic || "tram",
  render: (s) => `${s.out.join("")}${choices([link("Get off the tram", "Street", null, { cls: "big" })])}`,
});

/* ============================================================
 * What you hear on the street
 * ============================================================ */
const OVERHEARD = {
  sump: [
    `Chalked on a pump house: THE WATER IS FINE. Under it, in different chalk: THEN YOU DRINK IT.`,
    `Two old women on a step, arguing about whether the rain used to be warmer.`,
    `A Choir radio in a window: "...and if your landlord says the damp is your fault, ring us..."`,
    `A kid sells paper boats for a penny each. They float for about a minute.`,
    `A man fixes a bicycle with a fork and a lot of hope.`,
    `Someone has painted a door on a wall where there isn't one. People have started knocking on it for luck.`,
    `"He owed Fennick. Then he owed Fennick more. Then he moved upriver. Nobody moves upriver."`,
    `The pump next to the tram stop wheezes like it's telling a long joke.`,
  ],
  kettle: [
    `A shopkeeper rolls up her shutter and shouts the price of fish at nobody in particular.`,
    `"Licence? I've been trading here thirty years. My licence is my face."`,
    `Graffiti on the flyover: OKLIN OWNS THE RAIN. Someone has added: AND THE UMBRELLAS.`,
    `A queue outside the Labour Exchange, reading each other's newspapers over shoulders.`,
    `A man sells phone repairs, knife sharpening and fortune telling from the same stall.`,
    `Two schoolkids trade chrome stickers like they're the real thing.`,
    `A billboard asks if you've considered a career in security. It's been asking for years.`,
    `"Mother Ilse sold my cousin a shop with no back wall. He calls it open plan."`,
  ],
  docks: [
    `Gulls fight over something on the slipway that used to be a fish, or a glove.`,
    `A foghorn, three short and one long. The dockers all look up, then pretend they didn't.`,
    `Chalk on a container: 14 TONIGHT. Nobody says what's at fourteen.`,
    `"Rook doesn't take bribes. Rook takes presents. There's a difference, apparently."`,
    `A crane swings overhead with a car hanging off it, gently, like a toy.`,
    `A woman mends a net with her teeth and a needle as long as her hand.`,
    `The harbour police boat goes past slowly. Everyone on the quay suddenly finds something to tie.`,
    `Someone is frying squid on a barrel. The smell follows you three streets.`,
  ],
  lantern: [
    `A doorman counts the queue with a clicker and doesn't let any of it in.`,
    `A poster for a band called The Unpaid Interns. The gig was last year. The poster's still the best thing on the wall.`,
    `Somebody sings in a window above a club: one song, over and over, getting better.`,
    `"I saw her at the Paper Moon. She looked right through me. Best night of my life."`,
    `A rickshaw driver asleep in his own rickshaw, with a sign on his chest that says BACK IN 5.`,
    `Glitter in the gutters, from last night or the night before.`,
    `A karaoke bar's speakers spill a ballad into the street, ruined with feeling.`,
    `A hen party in matching wigs asks you to take their photo. They're from Glassline. They think this is the real Varn.`,
  ],
  oldcity: [
    `Bells from a temple that hasn't had a priest in forty years. Someone still rings them.`,
    `An old man sells tea from a kettle older than him.`,
    `Washing hung across the alleys so thick the sky is all shirts.`,
    `A Choir mural: a woman holding a lamp up to a wall of faces. Some of the faces have names under them.`,
    `"They tried to knock this place down three times. The walls won. The walls always win."`,
    `Children chalk a hopscotch grid that goes on for a whole street.`,
    `The smell of incense and drains, which is what the Old City smells of.`,
    `A cat sits on a shrine like it's the one being worshipped.`,
  ],
  uptown: [
    `Councillors' cars idle outside the Assembly with their engines running and their drivers asleep.`,
    `A poster: VOTE OYELARAN. Someone's drawn a moustache on it. It suits him.`,
    `"The Speaker's not corrupt. The Speaker's efficient. You pay once."`,
    `A protest of six people with very good signs. A police van of twelve watches them.`,
    `A gallery window with one painting in it, of a beach. Nobody up here has seen a beach.`,
    `Street sweepers in OkLin orange, sweeping streets that are already clean.`,
    `Two lawyers argue on the steps about lunch.`,
    `A statue of a founder no one can name, with a gull on its head that everyone can.`,
  ],
  glassline: [
    `Lift music drifts out of the street itself. They pipe it into the pavement.`,
    `A screen the size of a building shows a woman drinking water, very slowly, for money.`,
    `"Have you tried the new floor? The ninety-seventh. They've got real grass."`,
    `Security drones drift past at head height, humming, polite, curious about you.`,
    `A man in a suit cries quietly into a sandwich on a bench, then checks his watch and stops.`,
    `The air smells of nothing at all. They filter it.`,
    `A courier on a rented scooter weaves between executives like a fish in a pond.`,
    `Down below, through the glass floor of the skybridge, the Sump looks like a map of the Sump.`,
  ],
};
const WEATHER_LINE = {
  rain: `Rain drums on the awnings. Everyone walks fast with their shoulders up.`,
  storm: `The wind takes an umbrella down the street like a kite.`,
  heat: `The tarmac's soft underfoot. Dogs lie in the shade like dropped coats.`,
  fog: `The fog turns the lamps into dandelions. People appear out of it very suddenly.`,
  festival: `Paper lanterns on every wire, and children with sparklers who should be in bed.`,
};
wrapRender("Street", (s, html) => {
  const list = OVERHEARD[s.loc] || OVERHEARD.sump;
  const line = (s.weather !== "clear" && WEATHER_LINE[s.weather] && (s.day + s.slot) % 3 === 0)
    ? WEATHER_LINE[s.weather] : fixedPick(list, s.day * 3 + s.slot + s.loc.length);
  return html.replace(/(<span class="react">[\s\S]*?<\/span><\/p>)/, `$1<p class="hand overheard">${line}</p>`);
});

/* ============================================================
 * Mornings, nights and the bar
 * ============================================================ */
const WAKE = {
  any: [
    "You wake up. That's the first win of the day.",
    "Grey light through the window. Somebody upstairs is practising the trumpet, badly, with real commitment.",
    "The radio says it's going to rain. The radio has never once been wrong about that.",
    "You dreamed about money again. It was the old paper kind, and it was wet.",
    "A tram goes past and everything you own rattles politely.",
    "You wake up with the feeling you've forgotten something. Then you remember everything, which is worse.",
    "Somebody's frying onions three floors down. It's the best alarm clock in Varn.",
    "The lamps go off outside, one by one, like someone counting.",
  ],
  rough: [
    "You wake up in the doorway with a stiff neck and a pigeon looking at you like you're in its seat.",
    "A shopkeeper wakes you by sweeping round you. She doesn't say anything. She sweeps very carefully.",
    "Your shoes are still there. Good start.",
  ],
  bunk: [
    "Forty people snore in forty different keys. One of them talks in his sleep about a woman called Doreen.",
    "Someone's taken your towel again. You suspect the man in bunk nine. He suspects everyone.",
  ],
  capsule: ["You sit up and hit your head on the ceiling. You do this every morning. Your head has a dent the shape of the capsule."],
  flat: ["Your own four walls. One of them is damp, but it's your damp.", "The kettle takes four minutes. You've learned to love those four minutes."],
  loft: ["Sunlight across the floorboards. You lie there and count the windows. They're all yours."],
  penthouse: ["You wake up above the clouds. Somewhere under them it's raining on everyone you used to know."],
  Monsoon: ["The rain hasn't stopped for a week. You've started to hear it as a kind of music, which is a bad sign."],
  "Heat season": ["Already hot at six. The air tastes of tarmac and someone else's breakfast."],
  "Fog season": ["You can't see the building across the street. For a minute it's like the city's gone and you're the only thing left."],
};
wrapRender("Morning", (s, html) => {
  const pool = [...WAKE.any, ...(WAKE[s.home] || []), ...(WAKE[season(s)] || [])];
  if (s.partner && FOLKS[s.partner]) pool.push(`${FOLKS[s.partner].name} has stolen all the covers again and is asleep in a cocoon, looking pleased with themselves.`);
  if ((s.pets || []).length) pool.push(`${esc(s.pets[0].name)} is sitting on your chest, staring at you, because it's breakfast time and you're the one with thumbs.`);
  if ((s.kids || []).length) pool.push(`Small feet run past your door, and somebody shouts that they can't find their other shoe.`);
  const line = fixedPick(pool, s.day * 7 + s.home.length);
  return html.replace(/(<\/h2>[\s\S]*?<p>)[\s\S]*?(<\/p>)/, `$1${line}$2`);
});

const SUMS = {
  rough: "You lie on cardboard and do the sums with your eyes shut.",
  bunk: "You lie in your bunk, under a stranger's feet, and do the sums.",
  capsule: "You lie in the capsule, a foot from the ceiling, and do the sums.",
  penthouse: "You stand at the window with the whole city lit up below and do the sums.",
};
wrapRender("Nightfall", (s, html) => html.replace("You lie awake and do the sums.", SUMS[s.home] || "You lie awake and do the sums."));

const _rumoursEv = RUMOURS;
RUMOURS = function (s) {
  return _rumoursEv(s).concat([
    "There's a tram at three in the morning with no driver. Don't get on it. Or do. Depends how lost you want to be.",
    "The Lamplighters say the lamps'll all go out one day. I've got candles in the back, just in case they're right.",
    "Someone's selling chrome out of a cool box on the stairs in Kettle Row. Half price, half the time it works.",
    "OkLin's counting heads again. Means they're about to build something. Means someone's about to move.",
    "Mrs Petrakis on Pump Street has outlived three husbands and two landlords. My money's on her.",
    "Quill on pier six can forge anything except a conscience. He tried once. Nobody bought it.",
    "The fog season's the best time to move anything you don't want seen. Ask Rook. Don't tell him I said so.",
  ]);
};

/* ============================================================
 * More photos: places, leisure and the weather
 * ============================================================ */
Object.assign(Story.passages.Flyover, { img: "flyover" });
Object.assign(Story.passages.PoliceHQ, { img: "police" });
Object.assign(Story.passages.ChoirHall, { img: "candles" });
Object.assign(Story.passages.Lodgings, { img: "stairs" });
Object.assign(Story.passages.Tram, { img: "tram" });
LEISURE.bath.pic = "bath"; LEISURE.temple.pic = "temple";
REGIONS.kettle.pics = ["market", "food", "cafe"];
REGIONS.oldcity.pics = ["walled", "temple", "crowd"];
REGIONS.uptown.pics = ["uptown", "flyover", "uptown"];
REGIONS.sump.pics = ["sump", "alley", "underpass"];
const WEATHER_PIC = { rain: ["umbrellas", "rain", "rain"], storm: ["rain", "rain", "rain"], fog: ["fog", "fog", "fog"], festival: ["lanterns", "lanterns", "lanterns"] };
for (const p of ["Street", "Hustle"]) {
  const P = Story.passages[p], base = P.img;
  P.img = s => {
    const w = WEATHER_PIC[s.weather];
    if (w && !(s.weather === "fog" && !["docks", "sump"].includes(s.loc))) return w[Math.min(s.slot, 2)];
    return typeof base === "function" ? base(s) : base;
  };
}
Story.passages.Unwind.img = s => s.weather === "festival" ? "lanterns" : (REGIONS[s.loc] || REGIONS.sump).pics[2];
