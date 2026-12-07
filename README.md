# Pressure Atlas — 8 clubs, 6 stadiums, 4 cups, 22 named players, one pressing trap

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/tukiyatlampu/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/tukiyatlampu/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

Bounty: https://make.fun/bounty/best-soccer-game-20261207-1600

A complete 11v11 soccer game in the browser, built around one idea: **the pressing
trap**. Shepherd the carrier into a glowing amber touchline channel, close it with two
hunters, and the Pressing Meter forces a heavy touch. It boots straight into the 62nd
minute — Harbour Athletic 2–1 Kestrel Rovers, trap at 71% — so the first frame is
already a match, not a menu.

## Play

```sh
node serve.ts        # then open http://localhost:8080
```

No build step, no network, no dependencies. `game/index.html` is plain static files.

| Input | Action |
|---|---|
| WASD / arrows | Move the ringed player |
| Shift | Sprint (drains that player's stamina) |
| Mouse | Aim passes and shots |
| Click / J | Pass (snaps to the teammate near your aim) |
| L | Through ball into space |
| E | Echo one-two: pass, sprint, get it back in stride |
| Hold right mouse / K | Charge a shot; release to strike (A/D adds curl) |
| Space | Press / tackle (late ones are fouls and yellows) |
| Q | Switch to the player nearest the ball |
| 1–4 | Tactics: Balanced, High Press, Counter, Possession |
| F | Set-piece lab: 24 m free kicks, wall of four, curl preview |
| H | Tournament atlas: pick your next opponent from 8 clubs |
| N / P / M | New match / pause / mute |

## Systems on screen

- **Pressing trap** — amber channels, live meter, trap-win counter.
- **xG everywhere** — every shot priced by distance and angle, plotted on the shot
  map with dot size = xG, gold = goal.
- **Stamina ledger** — 22 individual stamina bars; sprint is a budget, tired legs
  are slower and the full-time ledger charges you for recovery.
- **Momentum, commentary, crowd** — synthesized crowd bed that swells with threat
  and erupts on goals; no audio files.
- **Tournament atlas** — 8 original clubs, 6 stadiums whose surfaces change ball
  friction, 4 cups, clickable fixtures.
- **Full-time debrief** — xG, shots, possession, pass completion, trap wins,
  shot map, coin ledger, player of the match.

## Structure

One job per file, so the dossier outline reads like a table of contents:

- `game/src/data.js` — clubs, stadiums, cups, formations, tactics, squads
- `game/src/world.js` — match state, ball physics, xG model (pure, testable)
- `game/src/ai.js` — team shape, pressing trap, carrier decisions, goalkeepers
- `game/src/input.js` — keyboard and mouse, mapped to pitch metres
- `game/src/audio.js` — synthesized crowd, whistle, boot and goal roar
- `game/src/render.js` — pitch, kits, ball flight, goal theatre
- `game/src/hud.js` — scoreboard, analysis rail, hub, debrief
- `game/src/main.js` — loop, actions, restarts, screenshot presets

## Verify

```sh
node test/sim.test.mjs                    # 12 headless checks, AI-vs-AI simulation
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # writes out/dossier.json
```

`main.ts` (Node 22, stdlib only) copies `game/` and `screenshots/` to the output
directory and writes `dossier.json` with the kit's vendored `buildDossier`.
See `TEST_RESULTS.md` for the recorded runs. MIT licensed; every club, player,
stadium and sound is original.
