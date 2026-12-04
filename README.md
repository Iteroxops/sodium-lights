# Sodium Lights

A text-based management game in the style of a Twine / SugarCube story. You start in a
bunk in the flooded bottom of Varn, a city run by one company, and climb any way you like.

- **Earn** with street work, scams, hacking or pit fights.
- **Own** noodle carts, pawn counters, clinics, clubs, data dens, tenement blocks, a tower floor.
  Run them clean or dirty.
- **Hire** crew with odd habits and pay them, or don't, and see what happens.
- **Work for** (or against) five powers: OkLin the megacorp, the Tallymen syndicate,
  the Drowned Choir underground, the City Assembly, and the Civic Police.
- **Carry things**: drugs, cooking chemicals, med kits, burners, fake IDs, knives, a pistol.
  Buy from Auntie Vell and Tin Pedro under the flyover.
- **Deal**: on a corner, or turn any business into a front that sells your stock every night.
  No stock, no sales. Cook your own at a clinic or fab works.
- **Mind the police**: the Civic Police are a faction, and they are bent. Your police file
  grows with every deal. Without a gang or protection they'll shake you down on the street.
  Two busts and you're inside.
- **Seven ways to the top**: CEO, crime boss, revolution, Speaker of the city, hacker god,
  police boss, or simply buying the skyline. Plus walking away, and several ways to lose.
- **Who's Who**: a hidden encyclopaedia of every character and faction, filled in as you
  meet them, each with a secret you only learn later.

Every picture is a real photograph by a credited photographer. See [CREDITS.md](CREDITS.md).

## Play

It's static HTML. Serve the folder and open it:

```bash
python3 -m http.server 8000
```

Then visit http://localhost:8000. (Opening `index.html` directly mostly works too; only the
credits list needs a server.) Progress autosaves in your browser; three save slots are in the sidebar.

## Layout

```
index.html          page shell: SugarCube-style sidebar + passage area
css/style.css       the whole look, six colours
js/engine.js        tiny runtime: passages, links, history, saves (no dependencies)
js/data.js          numbers and nouns: businesses, chrome, crew names, contracts, photos
js/game.js          rules: skill checks, the nightly money cycle, events, endings, sidebar
js/passages.js      the story, one Story.add() per passage
img/                photographs + credits.json
tools/              fetch_images.py (rebuilds img/ and CREDITS.md), lint_voice.py
STYLE.md            design and writing rules (the "anti-AI" brief)
PROCESS.md          the research behind it and who made what
```

## Writing a passage

```js
Story.add("Noodles", {
  img: "food",
  render: (s) => `
    <p>The broth is mostly salt. You have ${gbp(s.cash)}.</p>
    ${choices([
      link("Buy a bowl", "Noodles", s => { s.cash -= 5; heal(s, 3); }),
      link("Leave", "Street"),
    ])}`,
});
```

Passages only read state. Links change it (the third argument runs before moving).
That keeps back/forward and saves honest.

## Why not real Twine?

The plan was to build with Tweego and the real SugarCube format. Running a downloaded
compiler binary wasn't allowed in the build environment, so the engine is a small
hand-written stand-in with the same feel. Porting to real SugarCube later is mostly
mechanical: each `Story.add` becomes a `:: Passage` and `link(...)` becomes `<<link>>`.
