# How this was made

## What "anti-AI game design" looks like (research, December 2026)

The look and habits of the "made by humans" indie scene, as reported in 2025 and 2026 coverage
and developer write-ups:

- **Seals and disclosure.** Polygon Treehouse's free "No Gen AI" seal shows up on Steam pages
  (Mythwrecked, Rosewater, Astral Ascent, Quarterstaff). A Steam "Games Without AI" festival
  asks developers to *submit evidence* of process. itch.io has a "no-ai" tag.
  ([GamingOnLinux](https://www.gamingonlinux.com/2025/02/indie-devs-have-begun-adding-a-no-generative-ai-stamp-to-their-store-pages),
  [Notebookcheck](https://www.notebookcheck.net/New-Steam-festival-demands-proof-that-games-were-made-without-generative-AI.1460902.0.html))
- **Self-imposed constraints as a style.** Fixed low resolution, fixed palettes, hand-rendered
  art, hand-mixed sound, hand-tuned colour ramps ("naive RGB darkening looked cold and lifeless").
  The point is that every choice visibly belongs to someone.
  ([lavx.hu write-up on Catlantean 3D](https://news.lavx.hu/article/the-quiet-revival-of-self-imposed-constraints-in-indie-game-development))
- **Imperfection kept on purpose.** "It's crude, but it's good enough." D-Cell framed
  *Unbeatable* as human "right down to the messy bits".
  ([PC Gamer](https://www.pcgamer.com/games/rhythm/every-moment-flawed-and-messy-because-we-are-also-indie-developer-rallies-against-big-studios-increasingly-flippant-remarks-about-generative-ai))
- **Consistency over polish.** The tell most often named by players is mismatched assets:
  different pixel scales, different lighting, the asset-flip look. Players on itch.io say
  even rough hand-made art "has more character".
- **Open process.** Devs publish their methods and tools. Trust comes from showing the work.
  ([Aftermath](https://aftermath.site/video-games-no-ai/),
  [GamesRadar](https://www.gamesradar.com/games/it-creates-lesser-games-indie-game-studios-are-supposed-to-love-generative-ai-so-why-do-the-25-devs-i-spoke-to-avoid-it/))
- **Writing tells to avoid.** Em dashes as a crutch, "delve" and friends, reflexive groups of
  three, "it's not just X, it's Y".
  ([Pangram](https://www.pangram.com/signs-of-ai-writing),
  [Rolling Stone](https://www.rollingstone.com/culture/culture-features/chatgpt-hypen-em-dash-ai-writing-1235314945/))

How each of these is applied here is in [STYLE.md](STYLE.md).

## Who made what

| Part | Made by |
|---|---|
| Photographs | The photographers in [CREDITS.md](CREDITS.md). Real photos of Hong Kong, Tokyo, Shanghai, Pattaya and elsewhere, free licences, unaltered except for the in-browser colour treatment. |
| Lamp drawing | Hand-written SVG path. |
| Engine, rules, passages, first-draft text | Drafted with an AI assistant (Claude), working to STYLE.md and checked by `tools/lint_voice.py`. |
| Design direction, edits from here on | The people in the git log. |

## Why there is no "No AI" badge

Because it would be a lie, and lying about process is the one thing the movement we're
copying cares about most. If you rewrite the text and code yourself, you can earn it.

## Why not Google Images

Most of what Google Images turns up is copyrighted, and the photographers didn't agree to
end up in a game. Wikimedia Commons has the same kind of real street photography with the
permission already given, as long as we credit people. `tools/fetch_images.py` downloads
them and rebuilds CREDITS.md, so where every picture came from is reproducible.
