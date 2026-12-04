# Style guide

The research behind this file is summarised in [PROCESS.md](PROCESS.md). The short version:
players have got very good at spotting machine-made games, and the indie games
that win their trust do it in a handful of concrete ways. We copy those.

## 1. Constraints, chosen on purpose

Indie devs who reject generated assets tend to lock themselves into hard limits
(fixed resolution, a fixed palette, hand-mixed sound) because "restriction forces
deliberate choices, and deliberate choices tend to look good". Ours:

- **Six colours.** Warm black, receipt paper, sodium orange, cold teal, stamp red, gold.
  Defined once in `css/style.css`. Add a colour only if you take one away.
- **Two typefaces**, both from the player's own system: a book serif for prose and a
  monospace for anything that's a number, a label or a machine talking.
- **No neon gradients.** The cyan-and-magenta glow is what every generated cyberpunk
  image looks like. Varn is lit by old sodium lamps, so it's orange and brown and tired.
- **No third-party engine or framework.** The runtime is ~250 lines anyone can read.

## 2. Pictures: real photos, one consistent treatment

- Every image is a **photograph a person took**, from Wikimedia Commons under a free
  licence, credited by name in `CREDITS.md` and in-game. No generated images, ever.
- Every photo gets the **same grade**: greyscale, multiplied onto sodium orange, blacks
  lifted to tarmac brown, halftone screen, taped on at a slight fixed tilt. Same frame,
  same aspect ratio. Mismatched assets at mismatched scales is the "asset flipper" look
  the anti-AI crowd calls out first.
- Hand-drawn bits stay hand-drawn: the lamp in the sidebar is a path typed out by hand,
  wobble included.

## 3. Show the dice

Skill checks print the actual roll, like a till receipt:
`Charm 4 + [3][5] = 12 vs 9: made it`. Players trust a game that shows its working.

## 4. Writing voice

Second person, present tense, short. Varn is tired and funny about it.

**Do**
- Concrete, slightly odd specifics: "a live crab to an address that turns out to be a dentist."
- Let a joke land and move on. One per paragraph, tops.
- Characters have one strange detail each, not a list of adjectives.
- Two things or four things. Three only when it earns it.
- Let some edges stay rough. A sentence that's a bit off but true beats a smooth one that says nothing.

**Don't** (the linter, `tools/lint_voice.py`, enforces most of these)
- Em dashes. Use a full stop.
- "Not just X, it's Y."
- The words: delve, tapestry, testament, palpable, vibrant, bustling, seamless, realm,
  intricate, embark, unleash, boasts, "symphony of", "dance of", "in the heart of".
- Labels instead of description: "gritty", "dystopian", "cyberpunk", "neon-soaked".
- Summing up at the end of a passage. Stop when the thing has happened.
- Tidy morals. Nobody in Varn learns a lesson.

Run it before you commit:

```bash
python3 tools/lint_voice.py
```

## 5. Say how it was made

The anti-AI movement's strongest idea is transparency: "Transparency about process is
one of the few things that actually builds lasting trust." So the in-game credits and
`PROCESS.md` say plainly what was made by whom, including the parts drafted with an AI
assistant. That is also why this game does **not** carry a "No Gen AI" seal: it would
be false. If every line is later rewritten by people, that can change, and the git
history will show it.
