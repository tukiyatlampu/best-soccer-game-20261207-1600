# Test results — Pressure Atlas (best-soccer-game-20261207-1600)

All runs local, 2026-12-08, Node v24.22.1, headless Chromium (Playwright shell).

## Headless simulation — `node test/sim.test.mjs`

```
ok 1 - atlas volume: 8 clubs, 6 stadiums, 4 cups
ok 2 - every formation fields 11 players
ok 3 - xG shape sane (close 0.85 > far 0.03, wide 0.07)
ok 4 - trap channels are the wide zones only
ok 5 - all 22 players stay on the pitch for 3 simulated minutes
ok 6 - stamina stays inside [18, 100]
ok 7 - passing happens (88 passes)
ok 8 - shots happen (8 shots, 4 goals, xG 1.67)
sim score 3-1 at minute 68
ok 9 - pressing meter fills in the trap channel (peak 100%)
ok 10 - trap snaps: heavy touch spills a contestable loose ball
ok 11 - shot recorded with xG 0.45 and curl
ok 12 - through ball counted
ALL 12 CHECKS PASSED
```

Two real bugs were caught and fixed by this suite before packaging: the xG curve
was too steep (long shots clamped to 0.01), and AI carriers never shot (0 shots in
3 simulated minutes) until the shooting threshold and pass-under-pressure rates
were retuned — after the fix the same simulation produces 88 passes, 8 shots,
4 goals.

## Syntax — `node --check` on every game module

All 8 modules pass: ai, audio, data, hud, input, main, render, world.

## Dossier build — `MAKEFUN_OUTPUT_DIR=/tmp/soccer-out node main.ts`

```
dossier.json written (691566 bytes) to /tmp/soccer-out
```

Under the 1.5 MiB dossier cap; game source totals ~74 KB, under the 160 KiB
dossier text cap, so every source file ships whole in the dossier.

## Screenshots — real renders of the game's own code

Served with `node serve.ts`, captured in headless Chromium at 1280x720 via the
game's own `?shot=` presets (states a player reaches with F / H / full time):

| File | State | Bytes |
|---|---|---|
| screenshots/1-cover.jpg | Live 62nd minute, trap at 78%, HAR 2–1 KES | 105,746 |
| screenshots/2-set-piece-lab.jpg | 24 m free kick, wall of four, curl trajectory | 112,074 |
| screenshots/3-tournament-atlas.jpg | 8 clubs, 6 stadiums, 4 cups | 130,806 |
| screenshots/4-full-time.jpg | Full-time debrief, ledger, player of the match | 112,726 |

Each is a whole JPEG, 1280x720 (long side 1280 = cap, short side 720 ≥ 480),
under the 256 KiB per-screenshot cap. All four were viewed and checked:
pitch, both goals, both teams, ball, scoreboard and clock visible on the cover;
no clipped or overlapping HUD text after fixes (corner arcs, shot-map label,
lab panel line).

## Package checks

- `.makefun/owner.json` — exactly 58 bytes including trailing newline.
- `vendor/makefun-game.ts` — byte-identical to the kit copy
  (sha256 dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129).
- README carries the three live make.fun badges for slug
  best-soccer-game-20261207-1600 / owner tukiyatlampu plus the bounty link.
- No network references in game/: no http(s) URLs, no external fonts or assets;
  every script is a relative module under game/src/.
