// sim.test.mjs — headless proof: simulate AI-vs-AI minutes, stage the pressing trap,
// check xG shape, stamina bounds and atlas volume. Run: node test/sim.test.mjs
import assert from 'node:assert';
import { CLUBS, STADIUMS, CUPS, FORMATIONS } from '../game/src/data.js';
import { createMatch, stepBall, xgForShot, PITCH } from '../game/src/world.js';
import { updateAI, shoot, passTo, trapZone } from '../game/src/ai.js';

let checks = 0;
const ok = (cond, label) => { assert.ok(cond, label); checks++; console.log(`ok ${checks} - ${label}`); };

ok(CLUBS.length === 8 && STADIUMS.length === 6 && CUPS.length === 4, 'atlas volume: 8 clubs, 6 stadiums, 4 cups');
ok(Object.values(FORMATIONS).every((f) => f.length === 11), 'every formation fields 11 players');

const close = xgForShot(99, 34, 0), far = xgForShot(60, 34, 0), wide = xgForShot(99, 6, 0);
ok(close > 0.45 && close > far && close > wide && far > 0.01, `xG shape sane (close ${close.toFixed(2)} > far ${far.toFixed(2)}, wide ${wide.toFixed(2)})`);
ok(trapZone(6) && trapZone(62) && !trapZone(34), 'trap channels are the wide zones only');

// Simulate three real minutes of AI vs AI (about 67 match-minutes of shape + decisions).
const s = createMatch({ seed: 42 });
let goals = 0;
for (let t = 0; t < 60 * 180; t++) {
  const dt = 1 / 60;
  s.minute += dt * (90 / 240);
  updateAI(s, dt, -1);
  stepBall(s, dt);
  const b = s.ball;
  if (!b.owner) {
    for (const p of s.players) {
      if (p.kickCd <= 0 && Math.hypot(p.x - b.x, p.y - b.y) < 1.2 && b.z < 1.7 && Math.hypot(b.vx, b.vy) < 21) {
        b.owner = p; b.shotBy = null; break;
      }
    }
  }
  if (Math.abs(b.y - PITCH.h / 2) < PITCH.goalHalf && (b.x > PITCH.w || b.x < 0) && b.z < 2.44) {
    goals++; s.score[b.x > PITCH.w ? 0 : 1]++;
    const { resetKickoff } = await import('../game/src/world.js');
    resetKickoff(s, b.x > PITCH.w ? 1 : 0);
  }
  if (b.x < -2 || b.x > PITCH.w + 2 || b.y < -2 || b.y > PITCH.h + 2) {
    const taker = s.players[7]; taker.x = 52; taker.y = 34;
    b.x = 52; b.y = 34; b.vx = 0; b.vy = 0; b.z = 0; b.owner = taker; b.shotBy = null;
  }
}
ok(s.players.every((p) => p.x >= 0 && p.x <= PITCH.w && p.y >= 0 && p.y <= PITCH.h), 'all 22 players stay on the pitch for 3 simulated minutes');
ok(s.players.every((p) => p.stamina >= 18 && p.stamina <= 100), 'stamina stays inside [18, 100]');
ok(s.stats[0].passes + s.stats[1].passes > 40, `passing happens (${s.stats[0].passes + s.stats[1].passes} passes)`);
ok(s.stats[0].shots + s.stats[1].shots >= 3, `shots happen (${s.stats[0].shots + s.stats[1].shots} shots, ${goals} goals, xG ${(s.stats[0].xg + s.stats[1].xg).toFixed(2)})`);
console.log(`sim score ${s.score[0]}-${s.score[1]} at minute ${s.minute.toFixed(0)}`);

// Stage the trap: away carrier pinned wide, two hunters close — meter must fill and snap.
const t2 = createMatch({ seed: 5 });
const carrier = t2.players[11 + 10];
carrier.x = 60; carrier.y = 5;
t2.ball.owner = carrier; t2.ball.x = 60.6; t2.ball.y = 5;
t2.players[8].x = 57; t2.players[8].y = 7;
t2.players[5].x = 63; t2.players[5].y = 8;
let snapped = false, peak = 0;
for (let t = 0; t < 60 * 6 && !snapped; t++) {
  carrier.x = 60; carrier.y = 5; carrier.vx = 0; carrier.vy = 0; // pinned against the touchline
  t2.ball.owner = carrier;
  updateAI(t2, 1 / 60, -1);
  peak = Math.max(peak, t2.pressMeter);
  if (t2.stats[0].pressWins > 0) snapped = true;
}
ok(peak > 40, `pressing meter fills in the trap channel (peak ${peak.toFixed(0)}%)`);
ok(snapped, 'trap snaps: heavy touch spills a contestable loose ball');

// Shot + pass primitives.
const t3 = createMatch({ seed: 9 });
const striker = t3.players[9];
striker.x = 92; striker.y = 34; t3.ball.owner = striker; t3.ball.x = 92.6; t3.ball.y = 34;
const xg = shoot(t3, striker, 0.8, 36.5, 0.2);
ok(xg > 0.3 && t3.shotMap.length === 1 && t3.ball.shotBy === striker, `shot recorded with xG ${xg.toFixed(2)} and curl`);
passTo(t3, t3.players[7], 70, 20, true);
ok(t3.stats[0].passes === 1, 'through ball counted');

console.log(`\nALL ${checks} CHECKS PASSED`);
