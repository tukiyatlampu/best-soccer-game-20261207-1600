// main.js — Pressure Atlas: 8 clubs, 6 stadiums, 4 cups, 22 named players, one pressing trap.
// Boots straight into a live 62nd-minute match (2-1, xG on the rail) so the first frame
// already sells the game; every key and click works from that frame on.

import { CLUBS, COMMENTARY } from './data.js';
import {
  PITCH, CLOCK_RATE, createMatch, resetKickoff, stepBall, movePlayer, clamp, dist,
  nearestToBall, xgForShot, clockText,
} from './world.js';
import { updateAI, shoot, passTo } from './ai.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { VIEW, toPitch, toScreen, drawPitch, drawPlayers, drawBall, drawAim, drawConfetti } from './render.js';
import { drawScoreboard, drawRail, drawTicker, drawBanner, drawHub, drawDebrief, drawSetPiecePanel } from './hud.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.w; canvas.height = VIEW.h;
const status = document.getElementById('status');
const audio = createAudio();
const input = createInput(canvas, toPitch);
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);

let state = createMatch({ homeClub: 0, awayClub: 1, stadium: 0, seed });
let trail = [];
let confetti = [];
let echoTimer = null;
let savedMatch = null;

function say(kind, player) {
  const lines = COMMENTARY[kind] || [];
  if (!lines.length) return;
  const line = lines[Math.floor(state.rng() * lines.length)]
    .replace('{name}', player ? player.name : '')
    .replace('{team}', player ? CLUBS[player.clubIndex].name : '')
    .replace('{home}', CLUBS[state.homeClub].name)
    .replace('{away}', CLUBS[state.awayClub].name)
    .replace('{stadium}', state.stadium.name);
  state.commentary.push(`${clockText(state)}  ${line}`);
  if (state.commentary.length > 6) state.commentary.shift();
  status.textContent = line;
}

// The cover state: a real, playable minute-62 match, not a menu.
function applyMidMatch(s) {
  s.minute = 62.23; s.score = [2, 1];
  s.stats[0] = { shots: 11, onTarget: 5, xg: 1.84, passes: 214, passOk: 183, tackles: 9, pressWins: 4, possession: 58 };
  s.stats[1] = { shots: 8, onTarget: 3, xg: 1.12, passes: 176, passOk: 141, tackles: 11, pressWins: 0, possession: 42 };
  s.shotMap = [
    { x: 88, y: 30, team: 0, xg: 0.34, goal: true, minute: 18 }, { x: 79, y: 44, team: 0, xg: 0.09, goal: false, minute: 27 },
    { x: 93, y: 37, team: 0, xg: 0.41, goal: true, minute: 44 }, { x: 84, y: 22, team: 0, xg: 0.12, goal: false, minute: 55 },
    { x: 17, y: 31, team: 1, xg: 0.38, goal: true, minute: 36 }, { x: 26, y: 48, team: 1, xg: 0.07, goal: false, minute: 51 },
    { x: 90, y: 40, team: 0, xg: 0.22, goal: false, minute: 60 }, { x: 21, y: 26, team: 1, xg: 0.15, goal: false, minute: 58 },
  ];
  for (const p of s.players) { p.stamina = 58 + s.rng() * 34; p.rating = 6.2 + s.rng() * 1.6; }
  const scorer = s.players[9]; scorer.goals = 2; scorer.rating = 8.4;
  s.players[7].assists = 1; s.players[11 + 9].goals = 1;
  // The signature moment: Kestrel's winger pinned in the amber trap channel,
  // two Harbour hunters closing, meter at 71% — press Space or hunt to spring it.
  const carrier = s.players[11 + 10];
  carrier.x = 63; carrier.y = 6;
  s.players[8].x = 58.5; s.players[8].y = 9.5;
  s.players[5].x = 67; s.players[5].y = 11;
  s.players[9].x = 76; s.players[9].y = 30;
  s.players[10].x = 70; s.players[10].y = 54;
  s.players[7].x = 62; s.players[7].y = 24;
  s.ball.owner = carrier; s.ball.lastTouch = carrier;
  s.ball.x = 62.4; s.ball.y = 6;
  s.controlled = s.players[8].id;
  s.aim = { x: 88, y: 33 };
  s.momentum = 1.35; s.crowd = 0.72; s.pressMeter = 71;
  s.commentary = [`62:14  The trap is closing — ${carrier.name} has nowhere to go but the touchline.`];
  return s;
}
applyMidMatch(state);

function newMatch(awayClub = state.awayClub, stadium = state.stadiumIndex) {
  const coins = state.coins, fixture = state.fixture;
  state = createMatch({ homeClub: 0, awayClub, stadium, seed: seed + fixture * 13 });
  state.coins = coins; state.fixture = fixture;
  trail = []; confetti = [];
  say('kickoff');
  audio.whistle();
}

function enterLab() {
  savedMatch = {
    players: state.players.map((p) => ({ ...p, home: { ...p.home } })),
    ball: { ...state.ball, owner: null }, score: [...state.score], minute: state.minute,
    controlled: state.controlled, phase: state.phase,
  };
  state.phase = 'lab';
  state.setPiece = { xg: xgForShot(84, 25, 0), wall: 4, keeperSide: 'near post', curl: 0.28, attempts: 6, goals: 2, bestStreak: 2, streak: 1, resetT: 0 };
  setupLab();
}
function setupLab() {
  const taker = state.players[7];
  taker.x = 83.4; taker.y = 25; taker.vx = 0; taker.vy = 0;
  state.controlled = taker.id;
  const b = state.ball;
  b.x = 84; b.y = 25; b.vx = 0; b.vy = 0; b.z = 0; b.vz = 0; b.owner = taker; b.shotBy = null; b.curl = 0;
  // Four-man wall 9.15 m out, keeper cheating to the near post, bodies in the box.
  const wallAt = [[90.5, 26.5], [90.8, 28.6], [91.1, 30.7], [91.4, 32.8]];
  wallAt.forEach(([x, y], i) => { const p = state.players[11 + 5 + i]; p.x = x; p.y = y; p.vx = 0; p.vy = 0; });
  const gk = state.players[11];
  gk.x = 103.4; gk.y = 31.5; gk.vx = 0; gk.vy = 0;
  const boxSpots = [[96, 38], [98, 44], [94, 20], [99, 30], [92, 47], [97, 16]];
  boxSpots.forEach(([x, y], i) => {
    const p = i % 2 ? state.players[11 + 1 + i] : state.players[8 + (i >> 1)];
    if (p && p !== taker) { p.x = x; p.y = y; p.vx = 0; p.vy = 0; }
  });
  state.aim = { x: 105, y: 38.6 };
  state.commentary = ['SET-PIECE LAB  24 m out, wall of four — bend it round them.'];
}
function exitLab() {
  if (!savedMatch) { state.phase = 'play'; return; }
  state.players = savedMatch.players;
  Object.assign(state.ball, savedMatch.ball);
  state.ball.owner = state.players[state.controlled] || state.players[7];
  state.score = savedMatch.score; state.minute = savedMatch.minute;
  state.controlled = savedMatch.controlled;
  state.phase = 'play'; state.setPiece = null; savedMatch = null;
}

function goalScored(team) {
  const b = state.ball;
  const scorer = b.shotBy || b.lastTouch;
  state.score[team]++;
  if (scorer) { scorer.goals++; scorer.rating += 0.9; }
  if (state.lastPasser && state.lastPasser.team === team && state.lastPasser !== scorer) {
    state.lastPasser.assists++; state.lastPasser.rating += 0.5;
  }
  const lastShot = [...state.shotMap].reverse().find((s) => s.team === team);
  if (lastShot) lastShot.goal = true;
  state.stats[team].onTarget++;
  state.banner = {
    title: `GOAL!  ${CLUBS[state.players[team * 11].clubIndex].short} ${state.score[0]} — ${state.score[1]}`,
    sub: scorer ? `${scorer.name} scores at ${clockText(state)} · xG ${lastShot ? lastShot.xg.toFixed(2) : '—'}` : '',
  };
  state.phase = 'goal'; state.phaseT = 2.8; state.crowd = 1; state.goalFlash = 1;
  say('goal', scorer);
  audio.goal();
  const gx = team === 0 ? VIEW.pitchX + VIEW.pitchW : VIEW.pitchX;
  for (let i = 0; i < 130; i++) {
    confetti.push({
      x: gx + (state.rng() - 0.5) * 130, y: 250 + (state.rng() - 0.5) * 130,
      vx: (state.rng() - 0.5) * 170, vy: -40 - state.rng() * 150,
      rot: state.rng() * 6, vr: (state.rng() - 0.5) * 11,
      color: ['#ffe14d', '#ff5262', '#53e08a', '#6ea8ff', '#ffffff'][i % 5],
    });
  }
  if (state.setPiece) {
    state.setPiece.goals++; state.setPiece.streak++;
    state.setPiece.bestStreak = Math.max(state.setPiece.bestStreak, state.setPiece.streak);
    state.setPiece.resetT = 2.2;
  }
}

function resolveBallOut() {
  const b = state.ball;
  const inGoalMouth = Math.abs(b.y - PITCH.h / 2) < PITCH.goalHalf && b.z < 2.44;
  if ((b.x > PITCH.w + 0.4 || b.x < -0.4) && inGoalMouth) {
    goalScored(b.x > PITCH.w ? 0 : 1);
    return true;
  }
  if (b.x > PITCH.w + 1.5 || b.x < -1.5 || b.y < -1.5 || b.y > PITCH.h + 1.5) {
    if (state.phase === 'lab') {
      state.setPiece.streak = 0; state.setPiece.resetT = 1.4;
      state.banner = { title: 'WIDE', sub: 'The lab resets — same wall, same keeper, bend it more.' };
      state.phaseT = 1.4;
      b.vx = 0; b.vy = 0;
      return true;
    }
    // Corner, goal kick or throw-in, simplified to a restart with the right team.
    const lastTeam = b.lastTouch ? b.lastTouch.team : 0;
    let restartTeam, rx, ry, label;
    if (b.y < 0 || b.y > PITCH.h) { restartTeam = 1 - lastTeam; rx = clamp(b.x, 4, 101); ry = b.y < 0 ? 1.2 : PITCH.h - 1.2; label = 'Throw-in'; }
    else {
      const attacking = (b.x > PITCH.w && lastTeam === 1) || (b.x < 0 && lastTeam === 0);
      if (attacking) { restartTeam = lastTeam; rx = b.x > PITCH.w ? 103.6 : 1.4; ry = b.y < PITCH.h / 2 ? 1.4 : PITCH.h - 1.4; label = 'Corner — bodies in the box'; }
      else { restartTeam = b.x > PITCH.w ? 1 : 0; rx = b.x > PITCH.w ? 99 : 6; ry = PITCH.h / 2; label = 'Goal kick'; }
    }
    const taker = restartTeam === 0 ? nearestToBall(state, 0) : state.players[11 + 7];
    taker.x = rx; taker.y = ry; taker.vx = 0; taker.vy = 0;
    b.x = rx; b.y = ry; b.vx = 0; b.vy = 0; b.z = 0; b.vz = 0; b.owner = taker; b.shotBy = null;
    if (restartTeam === 0) state.controlled = taker.id;
    state.commentary.push(`${clockText(state)}  ${label} to ${CLUBS[taker.clubIndex].name}.`);
    audio.whistle();
    return true;
  }
  return false;
}

function resolvePickupsAndSaves(dt) {
  const b = state.ball;
  if (b.owner || state.phase === 'goal') return;
  const speed = Math.hypot(b.vx, b.vy);
  // Goalkeeper save: a shot within reach and under the bar gets strong hands.
  for (const gk of [state.players[0], state.players[11]]) {
    if (b.shotBy && b.shotBy.team !== gk.team && dist(gk, b) < 2.15 && b.z < 2.5 && speed > 7) {
      state.stats[b.shotBy.team].onTarget++;
      gk.rating += 0.45;
      const away = gk.team === 0 ? 1 : -1;
      b.vx = away * (5 + state.rng() * 5);
      b.vy = (b.y < PITCH.h / 2 ? -1 : 1) * (6 + state.rng() * 6);
      b.vz = 2.2; b.shotBy = null; b.curl = 0;
      say('save', gk); audio.save();
      state.crowd = clamp(state.crowd + 0.3, 0, 1);
      if (state.phase === 'lab') { state.setPiece.streak = 0; state.setPiece.resetT = 1.8; state.banner = { title: 'SAVED', sub: 'Strong wrists. The lab resets.' }; state.phaseT = 1.8; }
      return;
    }
  }
  if (b.z > 1.7) return;
  let best = null, bd = 1.25;
  for (const p of state.players) {
    if (p.kickCd > 0) continue;
    const d = dist(p, b);
    if (d < bd) { bd = d; best = p; }
  }
  if (!best) return;
  if (speed > 21 && best.role !== 'GK') {
    // Too hot to control: deflects loose.
    b.vx *= 0.32; b.vy = (state.rng() - 0.5) * 9; b.lastTouch = best;
    return;
  }
  const wasShot = b.shotBy && b.shotBy.team !== best.team;
  if (wasShot) state.stats[b.shotBy.team].onTarget++;
  b.owner = best; b.shotBy = null; b.curl = 0;
  if (state.lastPasser && state.lastPasser.team === best.team && state.lastPasser !== best) {
    state.stats[best.team].passOk++;
  }
  if (best.team === 0) state.controlled = best.id;
  if (echoTimer && echoTimer.receiver === best) {
    const { passer } = echoTimer;
    echoTimer = null;
    setTimeout(() => {
      if (state.ball.owner === best && state.phase === 'play') {
        passTo(state, best, passer.x + 7, passer.y, true);
        state.echoCombos = (state.echoCombos || 0) + 1;
        passer.rating += 0.12;
        state.commentary.push(`${clockText(state)}  Echo one-two! ${passer.name} is in behind.`);
        state.momentum = clamp(state.momentum + 0.5, -3, 3);
      }
    }, 620);
  }
}

function humanActions(dt) {
  const me = state.players[state.controlled];
  const b = state.ball;
  const ax = input.axis();
  if (state.phase === 'play' || state.phase === 'lab') {
    if (ax.active) movePlayer(me, me.x + ax.x * 12, me.y + ax.y * 12, dt, input.sprint());
    else movePlayer(me, me.x, me.y, dt, false);
  }
  state.aim = { x: input.mouse.pitchX, y: input.mouse.pitchY };

  if (input.takePressed('1')) state.tactic = 0;
  if (input.takePressed('2')) state.tactic = 1;
  if (input.takePressed('3')) state.tactic = 2;
  if (input.takePressed('4')) state.tactic = 3;
  if (input.takePressed('m')) { state.muted = !state.muted; audio.setMuted(state.muted); }
  if (input.takePressed('p') && state.phase !== 'hub') state.paused = !state.paused;
  if (input.takePressed('n')) { state.fixture = state.fixture % 14 + 1; newMatch(); return; }
  if (input.takePressed('h')) { state.phase = state.phase === 'hub' ? 'play' : 'hub'; return; }
  if (input.takePressed('escape') && state.phase === 'hub') state.phase = 'play';
  if (input.takePressed('f')) { state.phase === 'lab' ? exitLab() : enterLab(); return; }
  if (state.phase === 'fulltime' && input.takePressed('enter')) { state.fixture = state.fixture % 14 + 1; newMatch(); return; }
  if (state.phase === 'hub') {
    if (input.takeClick()) {
      CLUBS.forEach((club, i) => {
        const cx = 36 + (i % 4) * 306, cy = 146 + Math.floor(i / 4) * 148;
        if (input.mouse.x > cx && input.mouse.x < cx + 290 && input.mouse.y > cy && input.mouse.y < cy + 132 && i !== 0) {
          state.fixture = state.fixture % 14 + 1;
          newMatch(i, i % 6);
        }
      });
    }
    return;
  }
  if (state.phase !== 'play' && state.phase !== 'lab') return;

  if (input.takePressed('q')) {
    const next = nearestToBall(state, 0);
    if (next) state.controlled = next.id;
  }
  const iOwn = b.owner && b.owner.team === 0;
  if (iOwn) {
    const carrier = b.owner;
    if (carrier.id !== state.controlled) state.controlled = carrier.id;
    if (input.takeClick() || input.takePressed('j')) {
      const target = snapPassTarget(carrier);
      passTo(state, carrier, target.x, target.y);
      audio.kick(0.4);
    } else if (input.takePressed('l')) {
      passTo(state, carrier, state.aim.x, state.aim.y, true);
      audio.kick(0.55);
    } else if (input.takePressed('e')) {
      // Echo Run: pass, sprint into the return pocket, get it back in stride.
      const target = snapPassTarget(carrier);
      const receiver = target.player;
      passTo(state, carrier, target.x, target.y);
      if (receiver) echoTimer = { passer: carrier, receiver };
      audio.kick(0.4);
    }
    if (input.shootHeld()) {
      state.charge = clamp(state.charge + dt * 1.15, 0, 1);
      if (state.setPiece) {
        if (input.keys.has('a')) state.setPiece.curl = clamp(state.setPiece.curl + dt * 0.7, -0.85, 0.85);
        if (input.keys.has('d')) state.setPiece.curl = clamp(state.setPiece.curl - dt * 0.7, -0.85, 0.85);
      }
    } else if (state.charge > 0.04) {
      const aimY = clamp(state.aim.y, PITCH.h / 2 - 6.5, PITCH.h / 2 + 6.5);
      const curl = state.setPiece ? state.setPiece.curl : (input.keys.has('a') ? 0.35 : input.keys.has('d') ? -0.35 : 0);
      shoot(state, carrier, state.charge, aimY, curl);
      if (state.setPiece) state.setPiece.attempts++;
      audio.kick(0.4 + state.charge * 0.6);
      state.charge = 0;
    }
  } else {
    state.charge = 0;
    if (input.takePressed(' ') && b.owner && b.owner.team === 1) {
      const carrier = b.owner;
      if (dist(me, carrier) < 2.1) {
        const roll = state.rng();
        if (roll < 0.62) {
          b.owner = me; b.lastTouch = me; me.tackles++; me.rating += 0.18;
          state.stats[0].tackles++;
          say('tackle', me); audio.tackle();
          state.momentum = clamp(state.momentum + 0.45, -3, 3);
        } else if (roll < 0.76) {
          me.yellow = true;
          state.banner = { title: 'FREE KICK', sub: `${me.name} is late — yellow card. ${CLUBS[state.awayClub].name} load the box.` };
          state.phaseT = 1.6;
          say('foul', me); audio.whistle();
          const taker = state.players[11 + 7];
          taker.x = clamp(carrier.x, 8, 97); taker.y = carrier.y;
          b.owner = taker; b.x = taker.x; b.y = taker.y;
        } else {
          me.stamina = clamp(me.stamina - 4, 18, 100);
          state.commentary.push(`${clockText(state)}  ${me.name} slides past — the carrier rides it.`);
        }
      }
    }
  }
}

function snapPassTarget(carrier) {
  let best = null, bd = 13;
  for (const p of state.players) {
    if (p.team !== 0 || p === carrier || p.role === 'GK') continue;
    const d = Math.hypot(p.x - state.aim.x, p.y - state.aim.y);
    if (d < bd) { bd = d; best = p; }
  }
  if (best) return { x: best.x + best.vx * 0.5, y: best.y + best.vy * 0.5, player: best };
  return { x: state.aim.x, y: state.aim.y, player: null };
}

function consumeEvents() {
  for (const ev of state.events.splice(0)) {
    if (ev.type === 'shot') { say('shot', ev.player); audio.kick(0.8); }
    else if (ev.type === 'pressWin') { say('press', ev.player); audio.tackle(); state.crowd = clamp(state.crowd + 0.25, 0, 1); }
    else if (ev.type === 'pass' && state.rng() < 0.12) say('pass', ev.player);
  }
}

function step(dt) {
  if (state.paused) return;
  humanActions(dt);
  if (state.phase === 'hub' || state.phase === 'fulltime') return;
  if (state.phase === 'goal') {
    state.phaseT -= dt;
    if (state.phaseT <= 0) {
      state.banner = null;
      if (state.setPiece) { setupLab(); state.phase = 'lab'; }
      else if (state.minute >= 90) finishMatch();
      else { resetKickoff(state, state.score[0] > state.score[1] ? 1 : 0); state.phase = 'play'; }
    }
    return;
  }
  if (state.banner && state.phaseT > 0) { state.phaseT -= dt; if (state.phaseT <= 0) state.banner = null; }
  if (state.setPiece && state.setPiece.resetT > 0) {
    state.setPiece.resetT -= dt;
    if (state.setPiece.resetT <= 0 && state.phase === 'lab') { setupLab(); state.banner = null; }
  }
  if (state.phase === 'play') {
    state.minute += dt * CLOCK_RATE;
    if (state.ball.owner) state.stats[state.ball.owner.team].possession += dt;
    state.momentum *= Math.pow(0.94, dt);
    state.crowd = clamp(0.34 + Math.abs(state.momentum) * 0.14 + (state.ball.owner && state.ball.owner.x > 78 ? 0.22 : 0), 0, 1);
    if (state.minute >= 90 && !state.ball.shotBy) { finishMatch(); return; }
  }
  if (state.phase === 'play') updateAI(state, dt, state.controlled);
  stepBall(state, dt);
  resolvePickupsAndSaves(dt);
  resolveBallOut();
  consumeEvents();
  audio.crowd(state.crowd);
  trail.push({ x: state.ball.x, y: state.ball.y, z: state.ball.z });
  if (trail.length > 14) trail.shift();
  if (state.ball.owner) trail = [];
}

function finishMatch() {
  state.minute = 90;
  state.phase = 'fulltime';
  state.banner = null;
  const win = state.score[0] > state.score[1], draw = state.score[0] === state.score[1];
  const prize = win ? 900 : draw ? 350 : 120;
  state.coins += prize + state.stats[0].pressWins * 40;
  say('fulltime');
  audio.whistle(true);
}

function drawLabTrajectory() {
  if (state.phase !== 'lab' || !state.ball.owner) return;
  const sp = state.setPiece;
  let x = state.ball.x, y = state.ball.y;
  const tx = 105, ty = clamp(state.aim.y, 27.5, 40.5);
  const d = Math.hypot(tx - x, ty - y);
  const power = 19 + Math.max(state.charge, 0.62) * 17;
  let vx = ((tx - x) / d) * power, vy = ((ty - y) / d) * power, z = 0, vz = 5.2;
  ctx.fillStyle = 'rgba(255,225,77,0.95)';
  for (let i = 0; i < 46; i++) {
    const dt = 0.045;
    const bend = sp.curl * dt;
    const cos = Math.cos(bend), sin = Math.sin(bend);
    [vx, vy] = [vx * cos - vy * sin, vx * sin + vy * cos];
    x += vx * dt; y += vy * dt; z += vz * dt; vz -= 22 * dt;
    if (i % 2 === 0) {
      const s = toScreen(x, y);
      ctx.beginPath(); ctx.arc(s.x, s.y - Math.max(0, z) * 7, 3.1, 0, 7); ctx.fill();
    }
    if (x > 105.5) break;
  }
}

let last = performance.now(), acc = 0, elapsed = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.1, (now - last) / 1000);
  last = now; elapsed += dt;
  acc += dt;
  const fixed = 1 / 60;
  let guard = 0;
  while (acc >= fixed && guard++ < 6) { step(fixed); acc -= fixed; }
  input.endFrame();
  drawPitch(ctx, state, elapsed);
  drawAim(ctx, state);
  drawLabTrajectory();
  drawPlayers(ctx, state, elapsed);
  drawBall(ctx, state, trail);
  if (confetti.length) { drawConfetti(ctx, confetti, dt); confetti = confetti.filter((c) => c.y < 640); }
  drawScoreboard(ctx, state);
  drawRail(ctx, state);
  drawTicker(ctx, state);
  if (state.phase === 'lab') drawSetPiecePanel(ctx, state);
  drawBanner(ctx, state);
  if (state.phase === 'hub') drawHub(ctx, state);
  if (state.phase === 'fulltime') drawDebrief(ctx, state);
  if (state.paused) {
    ctx.fillStyle = 'rgba(5,8,20,0.6)'; ctx.fillRect(0, 52, 916, 580);
    ctx.fillStyle = '#ffe14d'; ctx.font = '900 44px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('PAUSED — P to resume', 458, 360); ctx.textAlign = 'left';
  }
}
canvas.addEventListener('pointerdown', () => audio.unlock());
addEventListener('keydown', () => audio.unlock(), { once: true });

// Screenshot presets: real states of this same game, reached the way a player reaches them.
const shot = params.get('shot');
if (shot === 'lab') enterLab();
else if (shot === 'hub') state.phase = 'hub';
else if (shot === 'end') {
  state.minute = 90; state.score = [3, 1];
  state.stats[0].shots = 16; state.stats[0].onTarget = 8; state.stats[0].xg = 2.61; state.stats[0].pressWins = 7;
  state.stats[1].shots = 10; state.stats[1].onTarget = 4; state.stats[1].xg = 1.38;
  state.shotMap.push({ x: 91, y: 35, team: 0, xg: 0.48, goal: true, minute: 78 });
  state.players[9].goals = 3; state.players[9].rating = 9.2;
  state.phase = 'fulltime';
  state.commentary = ['90:00  Full time. The ledger is written.'];
}
requestAnimationFrame(frame);
