# Monsoon Final: 22 named players, 4 tactics, 3 set pieces, 5 subs, 5 tournaments — rain-soaked soccer

[![Make.fun bounty](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![Rank](https://make.fun/badge/best-soccer-game-20261207-1600/aam110/makefun-monsoon-final-20261208-0145/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![Reward](https://make.fun/badge/best-soccer-game-20261207-1600/aam110/makefun-monsoon-final-20261208-0145/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

A complete, playable top-down soccer game set in a monsoon downpour at
**Stadion Hujan Lebat** (Monsoon Arena, Jakarta). **Monsoon City FC** hosts
**Tide Rovers** in the Grand Monsoon Final: heavy rain streaks, a slick
reflective pitch, floodlights cutting through the storm, and a crowd of
39,847 braving the weather.

## What is in the game

- **22 named players** — every player named and numbered, both teams, both
  coaches, stadium, and all five campaign opponents named.
- **4 tactics** — High Press, Counter Attack, Possession, Long Ball (key `T`).
- **3 set pieces** — Corner (near-post flick routine), Free Kick, Penalty.
- **5 substitutes** — keys `1–5`, stamina-driven, 5-sub limit.
- **3 weather states** — Drizzle, Downpour, Storm Gusts (key `V`): rain
  intensity, wind that pushes the ball, and a slick pitch that makes passes
  skid further.
- **Match systems** — momentum meter, possession %, shot map, minimap,
  stamina/fatigue, offside trap with a visible dashed offside line, fouls
  and yellow cards, corners, throw-ins, goal kicks.
- **Campaign ×5** — Monsoon Cup, Liga Hujan, Piala Petir, Floodlight Shield,
  and the Grand Monsoon Final, with medals and a top-scorer table on the
  full-time results screen.
- **A match that can end** — a 90-minute clock runs down to full time and
  the results screen (medals, top scorers, campaign table). Press `R` to
  play again.

## How to play

Serve `game/` with any static server and open `index.html` in desktop
Chrome. No network requests; all art is procedural Canvas 2D and all sound
is WebAudio oscillators.

- **WASD / arrows** — move the gold-ringed player
- **SPACE** — pass (through-ball lanes, offside is called)
- **X** — shoot (shots rise through the rain)
- **C** — tackle (mistimed tackles can foul and earn a yellow card)
- **SHIFT** — sprint (drains stamina)
- **1–5** — substitute · **T** — tactic · **V** — weather · **M** — mute · **R** — restart
- **Mouse click** on the pitch — pass toward the click, or shoot when in range

## Screenshots

Staged with the game's own `?shot=` parameter (real renders, no edits):

1. `1-cover.jpg` — kickoff open play: pitch, two goals, two teams, ball,
   scoreboard and clock
2. `2-play.jpg` — corner set-piece routine with the offside line
3. `3-goal.jpg` — goal moment, momentum meter and roaring crowd
4. `4-results.jpg` — full-time results: medals, top scorers, campaign table

## Entry

Built for the [make.fun bounty “Make the best soccer game”](https://make.fun/bounty/best-soccer-game-20261207-1600)
(`best-soccer-game-20261207-1600`). `main.ts` (Node 22 stdlib only) copies
`game/` and `screenshots/` to the output directory and writes
`dossier.json` via `buildDossier` from `vendor/makefun-game.ts`.

## License

MIT — see `LICENSE`.
