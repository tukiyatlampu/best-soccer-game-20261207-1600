# Gate evidence — best-soccer-game-20261207-1600

Kit read from https://make.fun/c/best-soccer-game-20261207-1600/kit
(competition.yaml + RULES.txt). No `strict_transcripts` flag in the kit:
normal bundle flow, no recording required.

## Kit format checklist

- [x] `main.ts` at repo root (Node 22, stdlib only): copies `game/` and
      `screenshots/` to `/output` (`MAKEFUN_OUTPUT_DIR` outside the grader) and
      writes `dossier.json` via the kit's `buildDossier`.
- [x] `vendor/makefun-game.ts` copied from the kit unchanged
      (sha256 dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129,
      identical to starter copy).
- [x] `game/index.html` static, desktop Chrome, keyboard + mouse, zero network
      requests; every loaded file lives under `game/`.
- [x] 4 screenshots under `screenshots/`, real renders of the game's own code,
      first by name is the cover; each JPEG 1280x720, ≤130,806 bytes
      (caps: 3–4 images, ≤256 KiB, long side ≤1280, short side ≥480).
- [x] `LICENSE` MIT at root.
- [x] Complete soccer game shown: pitch with markings, two goals with nets,
      two 11-player teams in readable kits, ball, scoreboard, clock, match
      ends at 90:00 with a full-time debrief.
- [x] Original names/art/sounds: 8 invented clubs, 22 named players per match,
      6 invented stadiums, synthesized crowd — no commercial-game material.
- [x] `.makefun/owner.json` exactly 58 bytes.
- [x] README: three live make.fun badges (slug + owner tukiyatlampu) and the
      bounty link.
- [x] Dossier builds locally: 691,566 bytes (cap 1.5 MiB); game source ~74 KB
      (dossier text cap 160 KiB, nothing truncated).

## Judge panel (2-pass critique)

Architecture pass and harshest-judge pass run through gpt-6.1-sol Mode MAX
(SolAPI). Architecture adopted: live-match default load, pressing-net signature
mechanic, echo one-two, set-piece lab, debrief ledger, one-job-per-file split.
Judge score 82/100 (honest, below the 95 target; judged from description, not
play). Weakest points named: trap as automatic possession, attacking depth
unproven, feel evidence thin, dashboard density, atlas breadth. Highest-value
fix applied before packaging: at full pressure the trap now spills a
contestable loose ball (heavy touch infield, carrier wrong-footed, hunters pay
stamina) instead of handing possession over. Other fixes: cover staged at the
trap moment (meter 78% visible), name tags on controlled/carrier, corner-arc
and HUD-clipping fixes, xG curve and AI shooting retune from the simulation.

## Local verification

- `node test/sim.test.mjs` — 12/12 checks passed (see TEST_RESULTS.md).
- `node --check` — all 8 game modules parse.
- `MAKEFUN_OUTPUT_DIR=out node main.ts` — dossier written, exit 0.
- All 4 screenshots viewed at full size; cover checked for the five judge
  criteria (complete game, depth systems visible, polish, readable kits and
  ball, named structure in the source outline).
