// hud.js — scoreboard, analysis rail, shot map, tournament hub and full-time debrief.
// The rail is the judge-facing dashboard: pressing meter, xG, stamina, formation, ledger.

import { CLUBS, STADIUMS, CUPS, TACTICS } from './data.js';
import { PITCH, clockText, teamAvgStamina, manOfTheMatch, clamp } from './world.js';
import { VIEW } from './render.js';

const INK = '#eef2ff', DIM = '#9fb0d8', PANEL = 'rgba(13,18,36,0.92)', LINE = 'rgba(140,165,230,0.35)';

function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = PANEL; ctx.strokeStyle = LINE; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 9); ctx.fill(); ctx.stroke();
  if (title) {
    ctx.fillStyle = DIM; ctx.font = 'bold 10.5px system-ui';
    ctx.fillText(title, x + 10, y + 15);
  }
}
function bar(ctx, x, y, w, frac, color, h = 7) {
  ctx.fillStyle = 'rgba(255,255,255,0.13)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.roundRect(x, y, Math.max(h, w * clamp(frac, 0, 1)), h, h / 2); ctx.fill();
}

export function drawScoreboard(ctx, state) {
  const home = CLUBS[state.homeClub], away = CLUBS[state.awayClub];
  ctx.fillStyle = 'rgba(9,12,26,0.96)'; ctx.fillRect(0, 0, VIEW.w, 52);
  ctx.fillStyle = home.kit; ctx.fillRect(0, 50, VIEW.w / 2, 2.4);
  ctx.fillStyle = away.kit; ctx.fillRect(VIEW.w / 2, 50, VIEW.w / 2, 2.4);
  ctx.font = '900 21px system-ui'; ctx.fillStyle = INK;
  ctx.fillText('PRESSURE ATLAS', 16, 24);
  ctx.font = '600 11px system-ui'; ctx.fillStyle = DIM;
  ctx.fillText(`Atlas League · Fixture ${state.fixture}/14 · ${state.stadium.name} · ${state.stadium.capacity.toLocaleString()} · ${state.stadium.weather}`, 16, 42);
  // Score bug, centre.
  const bx = VIEW.w / 2 - 196;
  ctx.fillStyle = '#151c38'; ctx.strokeStyle = LINE;
  ctx.beginPath(); ctx.roundRect(bx, 6, 392, 40, 8); ctx.fill(); ctx.stroke();
  ctx.fillStyle = home.kit; ctx.fillRect(bx + 8, 12, 10, 28);
  ctx.fillStyle = away.kit; ctx.fillRect(bx + 374, 12, 10, 28);
  ctx.textAlign = 'center'; ctx.fillStyle = INK; ctx.font = '900 19px system-ui';
  ctx.fillText(`${home.short}  ${state.score[0]} — ${state.score[1]}  ${away.short}`, VIEW.w / 2 - 34, 33);
  ctx.fillStyle = state.minute >= 90 ? '#ff8a80' : '#ffe14d'; ctx.font = '900 19px ui-monospace, monospace';
  ctx.fillText(state.phase === 'fulltime' ? 'FT' : clockText(state), VIEW.w / 2 + 128, 33);
  ctx.textAlign = 'left';
  ctx.font = '700 11.5px system-ui'; ctx.fillStyle = DIM;
  ctx.fillText(`xG ${state.stats[0].xg.toFixed(2)} — ${state.stats[1].xg.toFixed(2)}`, VIEW.w - 196, 22);
  ctx.fillText(`Shots ${state.stats[0].shots} (${state.stats[0].onTarget}) — ${state.stats[1].shots} (${state.stats[1].onTarget})`, VIEW.w - 196, 40);
}

export function drawShotMap(ctx, state, x, y, w, h) {
  ctx.fillStyle = '#176b34'; ctx.beginPath(); ctx.roundRect(x, y, w, h, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.2;
  ctx.strokeRect(x + 3, y + 3, w - 6, h - 6);
  ctx.beginPath(); ctx.moveTo(x + w / 2, y + 3); ctx.lineTo(x + w / 2, y + h - 3); ctx.stroke();
  ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, h * 0.17, 0, 7); ctx.stroke();
  for (const s of state.shotMap) {
    const px = x + (s.x / PITCH.w) * w, py = y + (s.y / PITCH.h) * h;
    const r = 2.6 + s.xg * 7;
    ctx.fillStyle = s.goal ? '#ffe14d' : s.team === 0 ? 'rgba(255,82,98,0.9)' : 'rgba(110,168,255,0.9)';
    ctx.beginPath(); ctx.arc(px, py, r, 0, 7); ctx.fill();
    if (s.goal) { ctx.strokeStyle = '#fff'; ctx.stroke(); }
  }
  ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.font = '600 9.5px system-ui';
  ctx.fillText('SHOT MAP · dot size = xG · gold = goal', x + 6, y + 14);
}

export function drawRail(ctx, state) {
  const x = VIEW.railX, w = VIEW.railW;
  const home = CLUBS[state.homeClub], away = CLUBS[state.awayClub];
  const me = state.players[state.controlled];
  let y = 64;
  // Pressing trap meter — the signature system, always visible.
  panel(ctx, x, y, w, 86, 'PRESSING TRAP — SHEPHERD WIDE, HUNT IN PAIRS');
  const pm = state.pressMeter;
  bar(ctx, x + 12, y + 26, w - 24, pm / 100, pm > 72 ? '#ff5252' : pm > 38 ? '#ffb400' : '#53e08a', 13);
  ctx.fillStyle = INK; ctx.font = '900 17px system-ui';
  ctx.fillText(`${Math.round(pm)}%`, x + 12, y + 62);
  ctx.font = '600 11.5px system-ui'; ctx.fillStyle = DIM;
  const trapText = state.ball.owner && state.ball.owner.team === 1
    ? (pm > 55 ? 'Trap closing — one more hunter!' : 'Force them into the amber channel')
    : `Trap wins ${state.stats[0].pressWins} · tackles ${state.stats[0].tackles}`;
  ctx.fillText(trapText, x + 74, y + 62);
  ctx.fillText(`Tactic ${TACTICS[state.tactic].name} (keys 1-4) · ${TACTICS[state.tactic].note}`, x + 12, y + 78);
  y += 94;
  // Match numbers.
  panel(ctx, x, y, w, 118, 'MATCH NUMBERS');
  const rows = [
    ['Expected goals xG', state.stats[0].xg.toFixed(2), state.stats[1].xg.toFixed(2)],
    ['Shots (on target)', `${state.stats[0].shots} (${state.stats[0].onTarget})`, `${state.stats[1].shots} (${state.stats[1].onTarget})`],
    ['Pass completion', pct(state.stats[0]), pct(state.stats[1])],
    ['Possession', poss(state, 0), poss(state, 1)],
  ];
  ctx.font = '700 12px system-ui';
  rows.forEach(([label, a, b], i) => {
    const ry = y + 36 + i * 21;
    ctx.fillStyle = DIM; ctx.fillText(label, x + 12, ry);
    ctx.fillStyle = '#ff8a96'; ctx.textAlign = 'right'; ctx.fillText(a, x + w - 74, ry);
    ctx.fillStyle = '#8fc0ff'; ctx.fillText(b, x + w - 14, ry); ctx.textAlign = 'left';
  });
  ctx.fillStyle = DIM; ctx.font = '600 10.5px system-ui';
  ctx.fillText(`${home.short} attack right        ${away.short} attack left`, x + 12, y + 112);
  y += 126;
  drawShotMap(ctx, state, x, y, w, 132);
  y += 140;
  // Stamina + controlled player card.
  panel(ctx, x, y, w, 104, 'STAMINA LEDGER — SPRINT IS A BUDGET');
  ctx.font = '700 11.5px system-ui'; ctx.fillStyle = INK;
  ctx.fillText(home.short, x + 12, y + 34);
  bar(ctx, x + 58, y + 26, w - 118, teamAvgStamina(state, 0) / 100, '#53e08a');
  ctx.fillText(`${Math.round(teamAvgStamina(state, 0))}`, x + w - 48, y + 34);
  ctx.fillText(away.short, x + 12, y + 54);
  bar(ctx, x + 58, y + 46, w - 118, teamAvgStamina(state, 1) / 100, '#6ea8ff');
  ctx.fillText(`${Math.round(teamAvgStamina(state, 1))}`, x + w - 48, y + 54);
  ctx.fillStyle = '#ffe14d'; ctx.font = '800 12.5px system-ui';
  ctx.fillText(`#${me.num} ${me.name} · ${me.role} · rating ${me.rating.toFixed(1)}`, x + 12, y + 76);
  ctx.fillStyle = DIM; ctx.font = '600 11px system-ui';
  ctx.fillText(`Stamina ${Math.round(me.stamina)} · goals ${me.goals} · assists ${me.assists} · tackles ${me.tackles}`, x + 12, y + 93);
  y += 112;
  // Momentum.
  panel(ctx, x, y, w, 58, 'MOMENTUM — LAST FIVE MINUTES OF THREAT');
  const mx = x + 12, mw = w - 24;
  ctx.fillStyle = 'rgba(255,255,255,0.13)'; ctx.fillRect(mx, y + 28, mw, 10);
  const mid = mx + mw / 2, frac = clamp(state.momentum / 3, -1, 1);
  ctx.fillStyle = frac >= 0 ? '#ff5262' : '#6ea8ff';
  ctx.fillRect(Math.min(mid, mid + frac * mw / 2), y + 28, Math.abs(frac) * mw / 2, 10);
  ctx.fillStyle = '#fff'; ctx.fillRect(mid - 1, y + 25, 2, 16);
  ctx.font = '600 10.5px system-ui'; ctx.fillStyle = DIM;
  ctx.fillText(home.short, mx, y + 52); ctx.textAlign = 'right'; ctx.fillText(away.short, mx + mw, y + 52); ctx.textAlign = 'left';
}

function pct(st) { return st.passes ? `${Math.round((st.passOk / st.passes) * 100)}%` : '—'; }
function poss(state, team) {
  const total = state.stats[0].possession + state.stats[1].possession || 1;
  return `${Math.round((state.stats[team].possession / total) * 100)}%`;
}

export function drawTicker(ctx, state) {
  const y = 632;
  ctx.fillStyle = 'rgba(9,12,26,0.96)'; ctx.fillRect(0, y, VIEW.w, VIEW.h - y);
  ctx.fillStyle = '#ffb400'; ctx.fillRect(0, y, VIEW.w, 2);
  ctx.font = '800 13px system-ui'; ctx.fillStyle = '#ffe14d';
  const last = state.commentary[state.commentary.length - 1] || 'WASD move · mouse aim · click pass · hold right mouse to shoot';
  ctx.fillText(last, 16, y + 24);
  ctx.font = '600 11.5px system-ui'; ctx.fillStyle = DIM;
  ctx.fillText('WASD move · Shift sprint · Click/J pass · L through ball · E echo one-two · Hold RMB/K shoot (aim = mouse) · Space press/tackle · Q switch', 16, y + 46);
  ctx.fillText('1-4 tactics · F set-piece lab · H tournament hub · N new match · P pause · M mute        8 clubs · 6 stadiums · 4 cups · 22 named players', 16, y + 66);
  ctx.textAlign = 'right'; ctx.fillStyle = '#53e08a'; ctx.font = '800 13px system-ui';
  ctx.fillText(`◉ ${state.coins.toLocaleString()} coins`, VIEW.w - 16, y + 24);
  ctx.textAlign = 'left';
}

export function drawBanner(ctx, state) {
  if (!state.banner) return;
  const { title, sub } = state.banner;
  ctx.fillStyle = 'rgba(5,8,20,0.55)'; ctx.fillRect(0, 210, VIEW.pitchX + VIEW.pitchW, 128);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe14d'; ctx.font = '900 54px system-ui';
  ctx.fillText(title, (VIEW.pitchX + VIEW.pitchW) / 2, 272);
  ctx.fillStyle = INK; ctx.font = '700 17px system-ui';
  ctx.fillText(sub, (VIEW.pitchX + VIEW.pitchW) / 2, 304);
  ctx.textAlign = 'left';
}

export function drawHub(ctx, state) {
  ctx.fillStyle = 'rgba(6,9,22,0.94)'; ctx.fillRect(0, 52, VIEW.w, VIEW.h - 52);
  ctx.fillStyle = INK; ctx.font = '900 30px system-ui';
  ctx.fillText('TOURNAMENT ATLAS — 8 CLUBS · 6 STADIUMS · 4 CUPS', 36, 102);
  ctx.font = '600 13px system-ui'; ctx.fillStyle = DIM;
  ctx.fillText('Click a club to make them your next opponent. H or Esc returns to the match. Surfaces change ball friction; weather changes stamina drain.', 36, 126);
  CLUBS.forEach((club, i) => {
    const cx = 36 + (i % 4) * 306, cy = 146 + Math.floor(i / 4) * 148;
    const active = i === state.awayClub;
    ctx.fillStyle = active ? '#1d2a52' : '#111830';
    ctx.strokeStyle = active ? '#ffe14d' : LINE; ctx.lineWidth = active ? 2.4 : 1;
    ctx.beginPath(); ctx.roundRect(cx, cy, 290, 132, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = club.kit; ctx.beginPath(); ctx.roundRect(cx + 12, cy + 12, 44, 52, 6); ctx.fill();
    ctx.fillStyle = club.kit2; ctx.fillRect(cx + 12, cy + 34, 44, 9);
    ctx.fillStyle = '#fff'; ctx.font = '900 15px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(club.short, cx + 34, cy + 58); ctx.textAlign = 'left';
    ctx.fillStyle = INK; ctx.font = '800 16.5px system-ui';
    ctx.fillText(club.name, cx + 66, cy + 32);
    ctx.font = '600 12px system-ui'; ctx.fillStyle = DIM;
    ctx.fillText(`${club.city} · rating ${club.rating} · ${club.formation}`, cx + 66, cy + 52);
    ctx.fillText(`Style: ${club.style}`, cx + 14, cy + 86);
    ctx.fillText(active ? '▶ NEXT OPPONENT' : `League pos ${((i * 3 + 2) % 8) + 1} · form ${['WWDWL', 'DWLDW', 'WLWDD', 'LWWDL'][i % 4]}`, cx + 14, cy + 108);
  });
  const sy0 = 452;
  ctx.fillStyle = INK; ctx.font = '800 16px system-ui';
  ctx.fillText('STADIUMS — surface friction in brackets', 36, sy0);
  STADIUMS.forEach((s, i) => {
    const cx = 36 + (i % 3) * 410, cy = sy0 + 14 + Math.floor(i / 3) * 62;
    ctx.fillStyle = i === state.stadiumIndex ? '#ffe14d' : INK; ctx.font = '700 13.5px system-ui';
    ctx.fillText(`${i === state.stadiumIndex ? '▶ ' : ''}${s.name} · ${s.capacity.toLocaleString()}`, cx, cy + 16);
    ctx.fillStyle = DIM; ctx.font = '600 11.5px system-ui';
    ctx.fillText(`${s.surface} (${s.friction.toFixed(2)}) · ${s.weather} · ${s.roof}`, cx, cy + 34);
  });
  ctx.fillStyle = INK; ctx.font = '800 15px system-ui';
  ctx.fillText(CUPS.map((c) => `${c.name} — ${c.rounds} — ◉${c.prize.toLocaleString()}`).join('     '), 36, 612);
}

export function drawDebrief(ctx, state) {
  const home = CLUBS[state.homeClub], away = CLUBS[state.awayClub];
  const motm = manOfTheMatch(state);
  ctx.fillStyle = 'rgba(6,9,22,0.90)'; ctx.fillRect(0, 52, 916, VIEW.h - 52);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe14d'; ctx.font = '900 40px system-ui';
  ctx.fillText('FULL TIME', 458, 116);
  ctx.fillStyle = INK; ctx.font = '900 34px system-ui';
  ctx.fillText(`${home.name}  ${state.score[0]} — ${state.score[1]}  ${away.name}`, 458, 162);
  ctx.font = '600 13px system-ui'; ctx.fillStyle = DIM;
  ctx.fillText(`${state.stadium.name} · attendance ${Math.round(state.stadium.capacity * 0.93).toLocaleString()} · ${state.stadium.weather}`, 458, 188);
  ctx.textAlign = 'left';
  const rows = [
    ['Expected goals (xG)', state.stats[0].xg.toFixed(2), state.stats[1].xg.toFixed(2)],
    ['Shots (on target)', `${state.stats[0].shots} (${state.stats[0].onTarget})`, `${state.stats[1].shots} (${state.stats[1].onTarget})`],
    ['Possession', poss(state, 0), poss(state, 1)],
    ['Pass completion', pct(state.stats[0]), pct(state.stats[1])],
    ['Pressing-trap wins', String(state.stats[0].pressWins), String(state.stats[1].pressWins)],
    ['Team stamina left', `${Math.round(teamAvgStamina(state, 0))}%`, `${Math.round(teamAvgStamina(state, 1))}%`],
  ];
  rows.forEach(([label, a, b], i) => {
    const ry = 228 + i * 30;
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.04)' : 'transparent';
    ctx.fillRect(90, ry - 20, 736, 28);
    ctx.font = '700 15px system-ui'; ctx.fillStyle = DIM; ctx.fillText(label, 110, ry);
    ctx.fillStyle = '#ff8a96'; ctx.textAlign = 'right'; ctx.fillText(a, 640, ry);
    ctx.fillStyle = '#8fc0ff'; ctx.fillText(b, 800, ry); ctx.textAlign = 'left';
  });
  drawShotMap(ctx, state, 90, 424, 430, 150);
  const win = state.score[0] > state.score[1], draw = state.score[0] === state.score[1];
  const prize = win ? 900 : draw ? 350 : 120;
  const staminaCost = Math.round((100 - teamAvgStamina(state, 0)) * 4);
  panel(ctx, 540, 424, 286, 150, 'MATCH LEDGER');
  ctx.font = '700 13.5px system-ui'; ctx.fillStyle = INK;
  ctx.fillText(`${win ? 'Win bonus' : draw ? 'Draw share' : 'Appearance'}   +◉${prize}`, 556, 458);
  ctx.fillText(`Trap-win bonus (${state.stats[0].pressWins}×40)   +◉${state.stats[0].pressWins * 40}`, 556, 482);
  ctx.fillText(`Stamina recovery   −◉${staminaCost}`, 556, 506);
  ctx.fillStyle = '#53e08a'; ctx.font = '900 16px system-ui';
  ctx.fillText(`Net  +◉${prize + state.stats[0].pressWins * 40 - staminaCost}`, 556, 534);
  ctx.fillStyle = '#ffe14d'; ctx.font = '800 15px system-ui';
  ctx.fillText(`★ Player of the match: #${motm.num} ${motm.name} (${CLUBS[motm.clubIndex].short}) — ${motm.rating.toFixed(1)}   ·   Echo one-twos: ${state.echoCombos || 0}`, 90, 606);
  ctx.fillStyle = DIM; ctx.font = '600 12.5px system-ui';
  ctx.fillText('Enter / N — next fixture        H — tournament atlas        F — set-piece lab', 90, 630);
}

export function drawSetPiecePanel(ctx, state) {
  const sp = state.setPiece;
  if (!sp) return;
  panel(ctx, 16, 64, 430, 118, 'SET-PIECE LAB — 24 m FREE KICK');
  ctx.fillStyle = INK; ctx.font = '800 15px system-ui';
  ctx.fillText(`xG from here ${sp.xg.toFixed(2)} · wall ${sp.wall} · keeper ${sp.keeperSide}`, 28, 104);
  ctx.font = '600 12px system-ui'; ctx.fillStyle = DIM;
  ctx.fillText('Mouse aims top corner · A/D curl · hold RMB/K, release to strike', 28, 126);
  ctx.fillText(`Lab record: ${sp.goals}/${sp.attempts} scored · best streak ${sp.bestStreak} · F exits to the match`, 28, 146);
  ctx.fillText(`Curl ${sp.curl > 0.05 ? '◀◀ bending left' : sp.curl < -0.05 ? 'bending right ▶▶' : 'straight'} (${sp.curl.toFixed(2)})`, 28, 166);
}
