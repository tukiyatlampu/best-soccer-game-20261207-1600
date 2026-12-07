// ai.js — team shape, the pressing trap, carrier decisions and goalkeepers.
// The signature system: shepherd the carrier into a wide channel, close the trap
// with two or more hunters, and the Pressing Meter forces a heavy touch.

import { PITCH, clamp, dist, movePlayer, kickBall, xgForShot, goalX, attackDir, nearestToBall, TACTICS } from './world.js';

export function trapZone(y) {
  // Wide channels near either touchline are where the trap can snap shut.
  return Math.abs(y - PITCH.h / 2) > 19;
}

function shiftedHome(state, p) {
  const b = state.ball;
  const tactic = TACTICS[state.tactic];
  const ownBall = b.owner && b.owner.team === p.team;
  const pull = p.role === 'GK' ? 0.06 : ownBall ? 0.34 : 0.26;
  let x = p.home.x + (b.x - PITCH.w / 2) * pull;
  let y = p.home.y + (b.y - PITCH.h / 2) * (p.role === 'GK' ? 0.1 : 0.22);
  if (p.team === 0) x += tactic.line * (ownBall ? 0.6 : 1);
  y = PITCH.h / 2 + (y - PITCH.h / 2) * (p.team === 0 ? tactic.width : 1);
  // Forwards stay onside-ish: never camp beyond the last line without the ball.
  if (!ownBall && ['ST', 'LW', 'RW'].includes(p.role)) {
    const limit = p.team === 0 ? 78 : 27;
    x = p.team === 0 ? Math.min(x, limit) : Math.max(x, limit);
  }
  return { x: clamp(x, 1, PITCH.w - 1), y: clamp(y, 1, PITCH.h - 1) };
}

function goalkeeper(state, p, dt) {
  const b = state.ball;
  const gx = p.team === 0 ? 2.2 : PITCH.w - 2.2;
  const threat = Math.abs(b.x - gx) < 34;
  const ty = clamp(PITCH.h / 2 + (b.y - PITCH.h / 2) * (threat ? 0.62 : 0.3), PITCH.h / 2 - 5.5, PITCH.h / 2 + 5.5);
  const tx = gx + (p.team === 0 ? 1 : -1) * (threat ? 1.6 : 0.4);
  movePlayer(p, tx, ty, dt, threat);
  // Claim a slow loose ball in the box.
  if (!b.owner && b.z < 1.2 && dist(p, b) < 1.5 && Math.hypot(b.vx, b.vy) < 9 && b.shotBy === null) {
    b.owner = p; b.lastTouch = p;
    state.events.push({ type: 'claim', player: p });
  }
  // Distribution: roll it to a full-back after a beat.
  if (b.owner === p) {
    p.holdT = (p.holdT || 0) + dt;
    if (p.holdT > 1.1) {
      p.holdT = 0;
      const mate = state.players[p.team * 11 + (state.rng() < 0.5 ? 1 : 4)];
      kickBall(state, p, mate.x, mate.y, 15, 2.5);
      state.stats[p.team].passes++;
      state.events.push({ type: 'pass', player: p, to: mate });
    }
  }
}

function carrierDecision(state, p, dt) {
  // Only the away carrier (and a home carrier the player is not steering) thinks here.
  const b = state.ball;
  const dir = attackDir(p.team);
  const gx = goalX(p.team);
  const dGoal = Math.hypot(gx - p.x, PITCH.h / 2 - p.y);
  const pressure = state.players
    .filter((q) => q.team !== p.team && q.role !== 'GK')
    .reduce((m, q) => Math.min(m, dist(q, p)), 99);
  p.thinkT = (p.thinkT || 0) - dt;
  if (p.thinkT <= 0) {
    p.thinkT = 0.35 + state.rng() * 0.4;
    const xg = xgForShot(p.x, p.y, p.team);
    if (dGoal < 34 && (xg > 0.09 || pressure < 2.2) && state.rng() < 0.8) {
      shoot(state, p, 0.55 + state.rng() * 0.4);
      return;
    }
    if (pressure < 3.4 || state.rng() < 0.18) {
      const mates = state.players.filter((q) => q.team === p.team && q !== p && q.role !== 'GK');
      const open = mates
        .map((q) => ({ q, score: (q.x - p.x) * dir * 1.4 - Math.abs(q.y - p.y) * 0.35 + state.rng() * 9 }))
        .sort((a, c) => c.score - a.score)[0].q;
      const lead = 0.55;
      kickBall(state, p, open.x + open.vx * lead, open.y + open.vy * lead, clamp(dist(p, open) * 1.35, 9, 24));
      state.stats[p.team].passes++;
      state.lastPasser = p;
      state.events.push({ type: 'pass', player: p, to: open });
      return;
    }
  }
  // Dribble: toward goal, veering away from the nearest hunter.
  let tx = p.x + dir * 14, ty = PITCH.h / 2 + (p.y - PITCH.h / 2) * 0.72;
  const hunter = nearestToBall(state, 1 - p.team);
  if (hunter && dist(hunter, p) < 5) ty += (p.y < hunter.y ? -7 : 7);
  movePlayer(p, tx, ty, dt, pressure < 3.5);
}

export function shoot(state, p, power01, aimY = null, curl = 0) {
  const b = state.ball;
  const gx = goalX(p.team);
  const ty = aimY ?? PITCH.h / 2 + (state.rng() * 2 - 1) * (2.6 + power01 * 2.2);
  const power = 19 + power01 * 17;
  const lift = power01 > 0.72 ? 5.5 + (power01 - 0.72) * 16 : power01 * 3.2;
  kickBall(state, p, gx, ty, power, lift, curl);
  b.shotBy = p;
  const xg = xgForShot(p.x, p.y, p.team);
  p.shots++; p.rating += xg * 0.35;
  const st = state.stats[p.team];
  st.shots++; st.xg += xg;
  state.shotMap.push({ x: p.x, y: p.y, team: p.team, xg, goal: false, minute: state.minute });
  state.momentum = clamp(state.momentum + (p.team === 0 ? 1 : -1) * (0.25 + xg), -3, 3);
  state.events.push({ type: 'shot', player: p, xg });
  return xg;
}

export function passTo(state, p, tx, ty, through = false) {
  const d = Math.hypot(tx - p.x, ty - p.y);
  kickBall(state, p, tx, ty, clamp(d * (through ? 1.55 : 1.3), 8, 27), through ? 1.2 : 0);
  state.ball.shotBy = null;
  state.stats[p.team].passes++;
  state.lastPasser = p;
  state.events.push({ type: 'pass', player: p });
}

function updatePressingTrap(state, dt) {
  const b = state.ball;
  const tactic = TACTICS[state.tactic];
  if (!b.owner || b.owner.team !== 1 || state.phase !== 'play') {
    state.pressMeter = Math.max(0, state.pressMeter - dt * 26);
    return;
  }
  const carrier = b.owner;
  const hunters = state.players.filter((p) => p.team === 0 && p.role !== 'GK' && dist(p, carrier) < 8.5);
  const inTrap = trapZone(carrier.y);
  if (hunters.length >= 2 && inTrap) {
    state.pressMeter += dt * (17 + tactic.press * 22) * (hunters.length >= 3 ? 1.35 : 1);
  } else if (hunters.length >= 1 && inTrap) {
    state.pressMeter += dt * 7;
  } else {
    state.pressMeter -= dt * 15;
  }
  state.pressMeter = clamp(state.pressMeter, 0, 100);
  if (state.pressMeter >= 100) {
    // The trap snaps: a heavy touch spills the ball into reachable space.
    // Nobody is handed possession — hunters, carrier and cover race for it,
    // and the hunters pay stamina for committing, so a failed press costs shape.
    state.pressMeter = 0;
    const winner = hunters.sort((a, c) => dist(a, carrier) - dist(c, carrier))[0];
    const spillY = carrier.y < PITCH.h / 2 ? 1 : -1;
    b.owner = null; b.lastTouch = carrier; b.shotBy = null; b.curl = 0;
    b.vx = -3.5 - state.rng() * 3; // back toward the hunters' side
    b.vy = spillY * (4.5 + state.rng() * 3); // infield, where the cover stands
    b.z = 0.15; b.vz = 1.4;
    carrier.kickCd = 0.55; // wrong-footed: cannot instantly re-collect
    for (const h of hunters) h.stamina = clamp(h.stamina - 3.5, 18, 100);
    winner.tackles++; winner.rating += 0.22;
    state.stats[0].pressWins++; state.stats[0].tackles++;
    state.momentum = clamp(state.momentum + 0.9, -3, 3);
    state.controlled = winner.id;
    state.events.push({ type: 'pressWin', player: winner, victim: carrier });
  }
}

export function updateAI(state, dt, humanControlledId) {
  const b = state.ball;
  updatePressingTrap(state, dt);
  for (const p of state.players) {
    if (p.id === humanControlledId && state.phase === 'play') continue;
    if (p.role === 'GK') { goalkeeper(state, p, dt); continue; }
    if (b.owner === p) { carrierDecision(state, p, dt); continue; }
    // Nearest two defenders hunt the carrier; everyone else holds shape.
    const defending = b.owner && b.owner.team !== p.team;
    if (defending) {
      const mates = state.players
        .filter((q) => q.team === p.team && q.role !== 'GK')
        .sort((a, c) => dist(a, b.owner) - dist(c, b.owner));
      const rank = mates.indexOf(p);
      const hunt = p.team === 0 ? rank < 2 : rank < 1;
      if (hunt && dist(p, b.owner) < 26) {
        // Angle the run to shepherd wide, into the trap channel.
        const shepherd = p.team === 0 ? Math.sign(b.owner.y - PITCH.h / 2 || 1) * 2.4 : 0;
        movePlayer(p, b.owner.x, b.owner.y + shepherd, dt, dist(p, b.owner) > 4);
        continue;
      }
    }
    if (!b.owner && b.z < 1.6) {
      // Chase a loose ball if you are your team's closest.
      const closest = nearestToBall(state, p.team);
      if (closest === p && dist(p, b) < 30) { movePlayer(p, b.x + b.vx * 0.25, b.y + b.vy * 0.25, dt, true); continue; }
    }
    const home = shiftedHome(state, p);
    // Attacking runs: far-side winger and striker stretch the line.
    if (b.owner && b.owner.team === p.team && ['ST', 'LW', 'RW'].includes(p.role)) {
      home.x += attackDir(p.team) * 6;
    }
    movePlayer(p, home.x, home.y, dt, dist(p, home) > 9);
  }
}
