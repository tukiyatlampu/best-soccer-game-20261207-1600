// data.js — the atlas: 8 fictional clubs, 6 stadiums, 4 cups, 4 formations, 4 tactics.
// Everything here is original: invented names, kits and grounds, no real club or player.

export const CLUBS = [
  { id: 'harbour', name: 'Harbour Athletic', short: 'HAR', city: 'Port Saffron', kit: '#e33f4e', kit2: '#ffffff', trim: '#7d1220', rating: 84, style: 'High press', formation: '4-3-3' },
  { id: 'kestrel', name: 'Kestrel Rovers', short: 'KES', city: 'Millbrook', kit: '#2456c8', kit2: '#ffd23f', trim: '#10275e', rating: 82, style: 'Counter', formation: '4-2-3-1' },
  { id: 'verdant', name: 'Verdant Union', short: 'VER', city: 'Ashgrove', kit: '#159a5c', kit2: '#eafff2', trim: '#075c33', rating: 81, style: 'Possession', formation: '4-4-2' },
  { id: 'obsidian', name: 'Obsidian City', short: 'OBS', city: 'Blackmere', kit: '#22242e', kit2: '#ff8a3d', trim: '#000000', rating: 85, style: 'Low block', formation: '3-5-2' },
  { id: 'solar', name: 'Solar Wanderers', short: 'SOL', city: 'Dunmore', kit: '#ffb400', kit2: '#3a2a00', trim: '#8a5d00', rating: 80, style: 'Wing play', formation: '4-3-3' },
  { id: 'tide', name: 'Tidewater FC', short: 'TID', city: 'Saltmarsh', kit: '#00a7b5', kit2: '#083b4c', trim: '#04505c', rating: 79, style: 'Direct', formation: '4-4-2' },
  { id: 'ember', name: 'Ember Town', short: 'EMB', city: 'Cinderford', kit: '#ff6b35', kit2: '#2b1608', trim: '#7a2d0c', rating: 78, style: 'Chaos press', formation: '3-5-2' },
  { id: 'north', name: 'Northgate', short: 'NOR', city: 'Highfell', kit: '#7c4dff', kit2: '#f2ecff', trim: '#3c1d96', rating: 83, style: 'Positional', formation: '4-2-3-1' },
];

export const STADIUMS = [
  { name: 'Saffron Dock Bowl', capacity: 41208, surface: 'Hybrid grass', friction: 0.86, weather: 'Sea breeze', roof: 'Open bowl' },
  { name: 'Kestrel Park', capacity: 28750, surface: 'Short-cut rye', friction: 0.80, weather: 'Clear, 14C', roof: 'Four stands' },
  { name: 'The Glasshouse', capacity: 36000, surface: 'Indoor turf', friction: 0.74, weather: 'Still air', roof: 'Glass roof' },
  { name: 'Blackmere Arena', capacity: 52900, surface: 'Heavy winter grass', friction: 0.93, weather: 'Light rain', roof: 'Cantilever' },
  { name: 'Dunmore Sun Terrace', capacity: 19400, surface: 'Dry summer pitch', friction: 0.90, weather: 'Hot, 27C', roof: 'Terraces' },
  { name: 'Saltmarsh Causeway', capacity: 33120, surface: 'Slick coastal grass', friction: 0.78, weather: 'Crosswind', roof: 'Open ends' },
];

export const CUPS = [
  { name: 'Atlas League', rounds: '14 rounds', prize: 4200 },
  { name: 'Harbour Cup', rounds: 'Quarter-final', prize: 2600 },
  { name: 'Night Ferry Trophy', rounds: 'Semi-final', prize: 1800 },
  { name: 'Set-Piece Shield', rounds: 'Lab final', prize: 1200 },
];

// Formation homes in pitch metres (105 x 68), attacking left to right.
export const FORMATIONS = {
  '4-3-3': [
    ['GK', 4, 34], ['LB', 18, 10], ['CB', 15, 27], ['CB', 15, 41], ['RB', 18, 58],
    ['CM', 34, 20], ['DM', 30, 34], ['CM', 34, 48],
    ['LW', 52, 12], ['ST', 57, 34], ['RW', 52, 56],
  ],
  '4-4-2': [
    ['GK', 4, 34], ['LB', 18, 10], ['CB', 15, 27], ['CB', 15, 41], ['RB', 18, 58],
    ['LM', 38, 10], ['CM', 34, 27], ['CM', 34, 41], ['RM', 38, 58],
    ['ST', 55, 27], ['ST', 55, 41],
  ],
  '3-5-2': [
    ['GK', 4, 34], ['CB', 16, 18], ['CB', 14, 34], ['CB', 16, 50],
    ['LWB', 36, 7], ['CM', 34, 24], ['DM', 29, 34], ['CM', 34, 44], ['RWB', 36, 61],
    ['ST', 55, 27], ['ST', 55, 41],
  ],
  '4-2-3-1': [
    ['GK', 4, 34], ['LB', 18, 10], ['CB', 15, 27], ['CB', 15, 41], ['RB', 18, 58],
    ['DM', 29, 27], ['DM', 29, 41], ['LW', 46, 12], ['AM', 44, 34], ['RW', 46, 56], ['ST', 57, 34],
  ],
};

export const TACTICS = [
  { key: '1', name: 'Balanced', press: 0.55, line: 0.0, width: 1.0, tempo: 1.0, note: 'Mid block, mixed passing' },
  { key: '2', name: 'High Press', press: 0.95, line: 7.0, width: 0.92, tempo: 1.12, note: 'Trap wide, win it high' },
  { key: '3', name: 'Counter', press: 0.35, line: -6.0, width: 1.08, tempo: 1.25, note: 'Sit, spring the wings' },
  { key: '4', name: 'Possession', press: 0.65, line: 3.0, width: 1.18, tempo: 0.85, note: 'Keep it, probe, recycle' },
];

// Original squad name pools; each club fields the 11 named players below.
const FIRST = ['Arlo', 'Bram', 'Cato', 'Dario', 'Elio', 'Fenn', 'Goran', 'Hugo', 'Iker', 'Joris', 'Kian', 'Luka', 'Milo', 'Nico', 'Orin', 'Pavel', 'Quim', 'Rune', 'Santi', 'Tomas', 'Ugo', 'Vito', 'Wren', 'Yann', 'Zev', 'Alba', 'Bodhi', 'Ciro', 'Dante', 'Ezra', 'Florian', 'Gael'];
const LAST = ['Vane', 'Kest', 'Marlow', 'Osei', 'Brandt', 'Ivers', 'Kova', 'Lind', 'Marsh', 'Nordin', 'Osman', 'Pell', 'Quist', 'Renn', 'Sorin', 'Tavel', 'Urbano', 'Voss', 'Wilder', 'Yilmaz', 'Zanetti', 'Arbor', 'Brack', 'Cinder', 'Dorn', 'Estève', 'Falk', 'Grange', 'Hollow', 'Ibarra', 'Juno', 'Kade'];

export function squadNames(clubIndex) {
  const names = [];
  for (let i = 0; i < 11; i++) {
    const f = FIRST[(clubIndex * 7 + i * 3) % FIRST.length];
    const l = LAST[(clubIndex * 5 + i * 4 + 1) % LAST.length];
    names.push(`${f} ${l}`);
  }
  return names;
}

export const SHIRT_NUMBERS = [1, 3, 4, 5, 2, 8, 6, 10, 11, 9, 7];

export const COMMENTARY = {
  kickoff: ['Under way at {stadium}.', 'The Atlas League rolls on — {home} against {away}.'],
  pass: ['{name} keeps it moving.', 'Patient from {team}, probing for the gap.'],
  press: ['The trap snaps shut on the touchline!', '{team} hunt in a pack — the crowd loves it.'],
  shot: ['{name} lets fly!', 'Struck early by {name}!'],
  save: ['Tipped round the post — what a stop!', 'The keeper reads it all the way.'],
  goal: ['GOAL! {name} buries it for {team}!', 'The net ripples — {team} score!'],
  tackle: ['Crunching challenge from {name}.', '{name} wins it cleanly.'],
  foul: ['Free kick. The wall is being measured out.'],
  fulltime: ['Full time. The ledger is written.'],
};
