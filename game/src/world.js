// world.js — match state and ball physics: 11v11 on a 105x68 m pitch, fixed-step friendly.
// Pure logic (no DOM), so the headless test suite can import and simulate whole matches.

import { CLUBS, STADIUMS, FORMATIONS, TACTICS, SHIRT_NUMBERS, squadNames } from './data.js';

export const PITCH = { w: 105, h: 68, goalHalf: 3.66, boxW: 16.5, boxH: 40.3, sixW: 5.5, sixH: 18.3, spot: 11, circle: 9.15 };
export const MATCH_SECONDS = 240; // a full 90 minutes in four real minutes
export const CLOCK_RATE = 90 / MATCH_SECONDS; // match-minutes per real second

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const lerp = (a, b, t) => a + (b - a) * t;

function makeTeam(clubIndex, side, rng) {
  const club = CLUBS[clubIndex];
  const homes = FORMATIONS[club.formation];
  const names = squadNames(clubIndex);
  return homes.map(([role, hx, hy], i) => {
    // Away side mirrors: defends the right goal, attacks left.
    const home = side === 0 ? { x: hx, y: hy } : { x: PITCH.w - hx, y: PITCH.h - hy };
    return {
      id: side * 11 + i, team: side, clubIndex, role, num: SHIRT_NUMBERS[i], name: names[i],
      x: home.x, y: home.y, vx: 0, vy: 0, home,
      stamina: 82 + rng() * 18, pace: role === 'GK' ? 5.2 : 6.4 + rng() * 2.2,
      skill: club.rating + (rng() * 8 - 4), goals: 0, assists: 0, tackles: 0, shots: 0,
      rating: 6.4, yellow: false, face: side === 0 ? 1 : -1, kickCd: 0,
    };
  });
}

export function createMatch({ homeClub = 0, awayClub = 1, stadium = 0, seed = 7, minute = 0 } = {}) {
  const rng = makeRng(seed);
  const players = [...makeTeam(homeClub, 0, rng), ...makeTeam(awayClub, 1, rng)];
  const state = {
    rng, seed, homeClub, awayClub, stadiumIndex: stadium,
    stadium: STADIUMS[stadium], players,
    ball: { x: PITCH.w / 2, y: PITCH.h / 2, vx: 0, vy: 0, z: 0, vz: 0, owner: null, lastTouch: null, shotBy: null, curl: 0 },
    minute, score: [0, 0], phase: 'play', phaseT: 0,
    tactic: 1, // High Press by default: the trap is the game's signature
    controlled: 9, // home striker index within players[]
    pressMeter: 0, momentum: 0, crowd: 0.35,
    stats: [
      { shots: 0, onTarget: 0, xg: 0, passes: 0, passOk: 0, tackles: 0, pressWins: 0, possession: 0 },
      { shots: 0, onTarget: 0, xg: 0, passes: 0, passOk: 0, tackles: 0, pressWins: 0, possession: 0 },
    ],
    shotMap: [], events: [], commentary: [], banner: null,
    setPiece: null, coins: 1250, fixture: 7, paused: false, muted: false, echoCombos: 0,
    charge: 0, aim: { x: 88, y: 34 }, lastPasser: null, goalFlash: 0,
  };
  resetKickoff(state, 0);
  return state;
}

export function resetKickoff(state, concedingTeam) {
  for (const p of state.players) { p.x = p.home.x; p.y = p.home.y; p.vx = 0; p.vy = 0; }
  const b = state.ball;
  b.x = PITCH.w / 2; b.y = PITCH.h / 2; b.vx = 0; b.vy = 0; b.z = 0; b.vz = 0; b.curl = 0; b.shotBy = null;
  const striker = state.players[concedingTeam * 11 + 9];
  striker.x = PITCH.w / 2 - (concedingTeam === 0 ? 0.6 : -0.6); striker.y = PITCH.h / 2;
  b.owner = striker; b.lastTouch = striker;
  state.controlled = concedingTeam === 0 ? 9 : nearestToBall(state, 0).id;
  state.pressMeter = 0;
}

export function nearestToBall(state, team, excludeGk = true) {
  let best = null, bd = 1e9;
  for (const p of state.players) {
    if (p.team !== team || (excludeGk && p.role === 'GK')) continue;
    const d = dist(p, state.ball);
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}

export function attackDir(team) { return team === 0 ? 1 : -1; }
export function goalX(team) { return team === 0 ? PITCH.w : 0; } // goal this team attacks

// Expected goals from distance + angle to goal, the standard logistic shape.
export function xgForShot(x, y, team) {
  const gx = goalX(team);
  const d = Math.hypot(gx - x, PITCH.h / 2 - y);
  const a1 = Math.atan2(PITCH.h / 2 - PITCH.goalHalf - y, gx - x);
  const a2 = Math.atan2(PITCH.h / 2 + PITCH.goalHalf - y, gx - x);
  const angle = Math.abs(a2 - a1);
  const logit = -0.7 - 0.07 * d + 2.6 * angle;
  return clamp(1 / (1 + Math.exp(-logit)), 0.01, 0.92);
}

export function kickBall(state, player, tx, ty, power, lift = 0, curl = 0) {
  const b = state.ball;
  const dx = tx - b.x, dy = ty - b.y;
  const d = Math.hypot(dx, dy) || 1;
  b.vx = (dx / d) * power; b.vy = (dy / d) * power;
  b.vz = lift; b.z = Math.max(b.z, 0.05); b.curl = curl;
  b.owner = null; b.lastTouch = player; player.kickCd = 0.35;
}

export function stepBall(state, dt) {
  const b = state.ball;
  if (b.owner) {
    const o = b.owner;
    const lead = 0.55 + Math.hypot(o.vx, o.vy) * 0.06;
    b.x = o.x + o.face * lead * 0.7 + o.vx * 0.05;
    b.y = o.y + o.vy * 0.05 + Math.sin(state.minute * 40 + o.id) * 0.08;
    b.vx = o.vx; b.vy = o.vy; b.z = 0; b.vz = 0;
    return;
  }
  // Curl bends the flight; friction is the stadium surface.
  const speed = Math.hypot(b.vx, b.vy);
  if (speed > 0.1 && b.curl) {
    const bend = b.curl * dt * clamp(speed / 18, 0, 1.4);
    const cos = Math.cos(bend), sin = Math.sin(bend);
    const vx = b.vx * cos - b.vy * sin, vy = b.vx * sin + b.vy * cos;
    b.vx = vx; b.vy = vy;
  }
  b.x += b.vx * dt; b.y += b.vy * dt;
  if (b.z > 0 || b.vz > 0) { b.z += b.vz * dt; b.vz -= 22 * dt; if (b.z < 0) { b.z = 0; b.vz = Math.abs(b.vz) > 2 ? -b.vz * 0.35 : 0; } }
  const fr = b.z > 0.4 ? 0.995 : Math.pow(state.stadium.friction, dt * 2.2);
  b.vx *= fr; b.vy *= fr;
  if (Math.hypot(b.vx, b.vy) < 0.25 && b.z === 0) { b.vx = 0; b.vy = 0; }
}

export function movePlayer(p, tx, ty, dt, sprint = false) {
  const dx = tx - p.x, dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  const fatigue = 0.72 + 0.28 * (p.stamina / 100);
  const top = p.pace * fatigue * (sprint ? 1.42 : 1.0);
  if (d < 0.15) { p.vx *= 0.7; p.vy *= 0.7; }
  else {
    const want = Math.min(top, d * 2.4);
    p.vx = lerp(p.vx, (dx / d) * want, clamp(dt * 7, 0, 1));
    p.vy = lerp(p.vy, (dy / d) * want, clamp(dt * 7, 0, 1));
  }
  p.x = clamp(p.x + p.vx * dt, 0.4, PITCH.w - 0.4);
  p.y = clamp(p.y + p.vy * dt, 0.4, PITCH.h - 0.4);
  const spd = Math.hypot(p.vx, p.vy);
  if (Math.abs(p.vx) > 0.4) p.face = Math.sign(p.vx);
  p.stamina = clamp(p.stamina - dt * (sprint && spd > 4 ? 2.6 : spd > 5.5 ? 0.55 : -0.35), 18, 100);
  if (p.kickCd > 0) p.kickCd -= dt;
}

export function clockText(state) {
  const m = Math.floor(state.minute);
  const s = Math.floor((state.minute - m) * 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function teamAvgStamina(state, team) {
  const ps = state.players.filter((p) => p.team === team);
  return ps.reduce((a, p) => a + p.stamina, 0) / ps.length;
}

export function manOfTheMatch(state) {
  return [...state.players].sort((a, b) => b.rating - a.rating)[0];
}

export { TACTICS };
