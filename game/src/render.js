// render.js — the pitch, kits, ball flight and goal theatre. Canvas 2D, procedural art.
// Layout: scoreboard on top, pitch left (880x560), analysis rail right, ticker below.

import { CLUBS } from './data.js';
import { PITCH, clamp } from './world.js';
import { trapZone } from './ai.js';

export const VIEW = { w: 1280, h: 720, pitchX: 16, pitchY: 64, pitchW: 884, pitchH: 556, railX: 912, railW: 352 };

export function toScreen(x, y) {
  return {
    x: VIEW.pitchX + (x / PITCH.w) * VIEW.pitchW,
    y: VIEW.pitchY + (y / PITCH.h) * VIEW.pitchH,
  };
}
export function toPitch(sx, sy) {
  return {
    x: clamp(((sx - VIEW.pitchX) / VIEW.pitchW) * PITCH.w, 0, PITCH.w),
    y: clamp(((sy - VIEW.pitchY) / VIEW.pitchH) * PITCH.h, 0, PITCH.h),
  };
}
const sx = (m) => (m / PITCH.w) * VIEW.pitchW;
const sy = (m) => (m / PITCH.h) * VIEW.pitchH;

export function drawPitch(ctx, state, t) {
  const { pitchX: X, pitchY: Y, pitchW: W, pitchH: H } = VIEW;
  // Surround + crowd banks: dotted heads that bounce harder as crowd level rises.
  ctx.fillStyle = '#0b1020'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const crowd = state.crowd;
  for (let i = 0; i < 260; i++) {
    const cx = X + ((i * 137) % W);
    const top = i % 2 === 0;
    const cy = top ? Y - 14 - ((i * 29) % 26) : Y + H + 12 + ((i * 31) % 22);
    const bounce = Math.sin(t * (4 + crowd * 9) + i * 1.7) * crowd * 2.4;
    ctx.fillStyle = ['#3d5a99', '#c8b28a', '#8a4b5e', '#4e7a5a', '#d8d8e2'][i % 5];
    ctx.beginPath(); ctx.arc(cx, cy + bounce, 2.6, 0, 7); ctx.fill();
  }
  // Mowing stripes.
  for (let i = 0; i < 14; i++) {
    ctx.fillStyle = i % 2 ? '#1d7a3d' : '#229147';
    ctx.fillRect(X + (W / 14) * i, Y, W / 14 + 1, H);
  }
  // Pressing-trap channels glow when the meter is live.
  if (state.pressMeter > 4 && state.ball.owner && state.ball.owner.team === 1) {
    ctx.fillStyle = `rgba(255,176,0,${0.10 + state.pressMeter / 420})`;
    const topH = sy(PITCH.h / 2 - 19), botY = toScreen(0, PITCH.h / 2 + 19).y;
    ctx.fillRect(X, Y, W, topH);
    ctx.fillRect(X, botY, W, Y + H - botY);
    ctx.fillStyle = 'rgba(255,220,120,0.95)';
    ctx.font = 'bold 12px system-ui';
    ctx.fillText('TRAP CHANNEL', X + 10, Y + 16);
    ctx.fillText('TRAP CHANNEL', X + 10, Y + H - 8);
  }
  // Markings.
  ctx.strokeStyle = 'rgba(255,255,255,0.92)'; ctx.lineWidth = 2;
  ctx.strokeRect(X, Y, W, H);
  ctx.beginPath(); ctx.moveTo(X + W / 2, Y); ctx.lineTo(X + W / 2, Y + H); ctx.stroke();
  ctx.beginPath(); ctx.arc(X + W / 2, Y + H / 2, sx(PITCH.circle), 0, 7); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(X + W / 2, Y + H / 2, 3, 0, 7); ctx.fill();
  for (const side of [0, 1]) {
    const gx = side === 0 ? X : X + W;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(gx, gx + dir * sx(PITCH.boxW)), Y + (H - sy(PITCH.boxH)) / 2, sx(PITCH.boxW), sy(PITCH.boxH));
    ctx.strokeRect(Math.min(gx, gx + dir * sx(PITCH.sixW)), Y + (H - sy(PITCH.sixH)) / 2, sx(PITCH.sixW), sy(PITCH.sixH));
    const spot = toScreen(side === 0 ? PITCH.spot : PITCH.w - PITCH.spot, PITCH.h / 2);
    ctx.beginPath(); ctx.arc(spot.x, spot.y, 3, 0, 7); ctx.fill();
    // Goal frame + net.
    const gy = Y + (H - sy(PITCH.goalHalf * 2)) / 2, gh = sy(PITCH.goalHalf * 2);
    ctx.fillStyle = 'rgba(240,248,255,0.30)';
    ctx.fillRect(side === 0 ? gx - 14 : gx, gy, 14, gh);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
    ctx.strokeRect(side === 0 ? gx - 14 : gx, gy, 14, gh);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(side === 0 ? gx - 14 : gx, gy + (gh / 4) * i);
      ctx.lineTo(side === 0 ? gx : gx + 14, gy + (gh / 4) * i); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.92)'; ctx.lineWidth = 2;
  }
  // Corner arcs (quarter circles inside the pitch).
  for (const [cx, cy, a0] of [[X, Y, 0], [X + W, Y, Math.PI / 2], [X + W, Y + H, Math.PI], [X, Y + H, Math.PI * 1.5]]) {
    ctx.beginPath(); ctx.arc(cx, cy, 11, a0, a0 + Math.PI / 2); ctx.stroke();
  }
}

export function drawPlayers(ctx, state, t) {
  const sorted = [...state.players].sort((a, b) => a.y - b.y);
  for (const p of sorted) {
    const club = CLUBS[p.clubIndex];
    const s = toScreen(p.x, p.y);
    const run = Math.hypot(p.vx, p.vy);
    const bob = Math.sin(t * 11 + p.id * 2.1) * clamp(run / 7, 0, 1) * 1.6;
    // Shadow + selection ring.
    ctx.fillStyle = 'rgba(0,0,0,0.30)';
    ctx.beginPath(); ctx.ellipse(s.x, s.y + 10, 9, 3.4, 0, 0, 7); ctx.fill();
    if (p.id === state.controlled && state.phase === 'play') {
      ctx.strokeStyle = '#ffe14d'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.ellipse(s.x, s.y + 10, 13 + Math.sin(t * 6) * 1.6, 5, 0, 0, 7); ctx.stroke();
    }
    if (state.ball.owner === p) {
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.ellipse(s.x, s.y + 10, 11, 4.2, 0, 0, 7); ctx.stroke();
    }
    // Legs in stride.
    ctx.strokeStyle = club.trim; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    const stride = Math.sin(t * 11 + p.id * 2.1) * clamp(run / 6, 0, 1) * 6;
    ctx.beginPath(); ctx.moveTo(s.x, s.y + 2); ctx.lineTo(s.x + stride, s.y + 11); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(s.x, s.y + 2); ctx.lineTo(s.x - stride, s.y + 11); ctx.stroke();
    // Torso: kit with sash, sleeves, head.
    ctx.fillStyle = p.role === 'GK' ? '#ffd23f' : club.kit;
    ctx.beginPath(); ctx.roundRect(s.x - 7.5, s.y - 13 + bob, 15, 16, 5); ctx.fill();
    ctx.fillStyle = p.role === 'GK' ? '#222' : club.kit2;
    ctx.fillRect(s.x - 7.5, s.y - 6 + bob, 15, 3.4);
    ctx.strokeStyle = p.role === 'GK' ? '#ffd23f' : club.kit; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(s.x - 7, s.y - 10 + bob); ctx.lineTo(s.x - 11, s.y - 1 + bob - stride * 0.4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(s.x + 7, s.y - 10 + bob); ctx.lineTo(s.x + 11, s.y - 1 + bob + stride * 0.4); ctx.stroke();
    ctx.fillStyle = ['#f2c79b', '#c98d5f', '#8a5a3b', '#f7d7b5'][p.id % 4];
    ctx.beginPath(); ctx.arc(s.x, s.y - 18 + bob, 5.2, 0, 7); ctx.fill();
    ctx.fillStyle = ['#1c1c22', '#4a2f18', '#0d0d0d', '#6e5136'][p.id % 4];
    ctx.beginPath(); ctx.arc(s.x, s.y - 20 + bob, 5.2, Math.PI, 0); ctx.fill();
    // Shirt number, readable at thumbnail size.
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 9px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(String(p.num), s.x, s.y + 1.5 + bob);
    ctx.textAlign = 'left';
    // Name tag for the two players the eye is following: yours and the carrier.
    if (p.id === state.controlled || state.ball.owner === p) {
      ctx.font = 'bold 10px system-ui'; ctx.textAlign = 'center';
      const label = `#${p.num} ${p.name.split(' ')[1] || p.name}`;
      const w = ctx.measureText(label).width + 10;
      ctx.fillStyle = 'rgba(5,8,20,0.72)';
      ctx.beginPath(); ctx.roundRect(s.x - w / 2, s.y - 42 + bob, w, 14, 4); ctx.fill();
      ctx.fillStyle = p.id === state.controlled ? '#ffe14d' : '#ffffff';
      ctx.fillText(label, s.x, s.y - 31.5 + bob);
      ctx.textAlign = 'left';
    }
    // Stamina pip under the controlled / carrier players.
    if (p.id === state.controlled || state.ball.owner === p) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(s.x - 11, s.y + 14, 22, 3.6);
      ctx.fillStyle = p.stamina > 45 ? '#53e08a' : p.stamina > 28 ? '#ffb400' : '#ff5252';
      ctx.fillRect(s.x - 11, s.y + 14, 22 * (p.stamina / 100), 3.6);
    }
  }
}

export function drawBall(ctx, state, trail) {
  const b = state.ball;
  for (let i = 0; i < trail.length; i++) {
    const tp = trail[i], s = toScreen(tp.x, tp.y);
    ctx.fillStyle = `rgba(255,255,255,${0.05 + (i / trail.length) * 0.16})`;
    ctx.beginPath(); ctx.arc(s.x, s.y - tp.z * 7, 3 + (i / trail.length) * 3, 0, 7); ctx.fill();
  }
  const s = toScreen(b.x, b.y);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(s.x, s.y + 3, 6 - clamp(b.z, 0, 3), 2.4, 0, 0, 7); ctx.fill();
  const by = s.y - b.z * 7;
  const r = 6.4 + b.z * 0.55;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(s.x, by, r, 0, 7); ctx.fill();
  ctx.strokeStyle = '#22242e'; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.fillStyle = '#22242e';
  for (let i = 0; i < 5; i++) {
    const a = state.minute * 9 + (i / 5) * Math.PI * 2;
    ctx.beginPath(); ctx.arc(s.x + Math.cos(a) * r * 0.58, by + Math.sin(a) * r * 0.58, r * 0.24, 0, 7); ctx.fill();
  }
}

export function drawAim(ctx, state) {
  if (state.phase !== 'play' || !state.ball.owner || state.ball.owner.team !== 0) return;
  const a = toScreen(state.aim.x, state.aim.y);
  const b = toScreen(state.ball.x, state.ball.y);
  ctx.strokeStyle = state.charge > 0 ? 'rgba(255,90,60,0.9)' : 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 1.6; ctx.setLineDash([5, 6]);
  ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(a.x, a.y); ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = '#ffe14d'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(a.x, a.y, 8 + Math.sin(performance.now() / 140) * 1.6, 0, 7); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(a.x - 12, a.y); ctx.lineTo(a.x + 12, a.y);
  ctx.moveTo(a.x, a.y - 12); ctx.lineTo(a.x, a.y + 12); ctx.stroke();
  if (state.charge > 0) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(b.x - 26, b.y - 34, 52, 7);
    ctx.fillStyle = state.charge > 0.82 ? '#ff5252' : '#ffb400';
    ctx.fillRect(b.x - 26, b.y - 34, 52 * state.charge, 7);
  }
}

export function drawConfetti(ctx, pieces, dt) {
  for (const c of pieces) {
    c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 190 * dt; c.rot += c.vr * dt;
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.rot);
    ctx.fillStyle = c.color; ctx.fillRect(-3, -1.6, 6, 3.2); ctx.restore();
  }
}

export { trapZone };
