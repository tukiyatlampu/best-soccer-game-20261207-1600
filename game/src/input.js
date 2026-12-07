// input.js — keyboard and mouse, mapped to pitch metres for aiming.
// WASD/arrows move, mouse aims, click passes, hold right mouse (or K) charges a shot.

export function createInput(canvas, toPitch) {
  const keys = new Set();
  const pressed = new Set();
  const mouse = { x: 640, y: 360, pitchX: 80, pitchY: 34, down: false, rightDown: false, clicked: false, rightClicked: false };

  addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (!keys.has(k)) pressed.add(k);
    keys.add(k);
  });
  addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  addEventListener('blur', () => { keys.clear(); mouse.down = false; mouse.rightDown = false; });
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
    mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
    const p = toPitch(mouse.x, mouse.y);
    mouse.pitchX = p.x; mouse.pitchY = p.y;
  });
  canvas.addEventListener('mousedown', (e) => {
    if (e.button === 0) { mouse.down = true; mouse.clicked = true; }
    if (e.button === 2) { mouse.rightDown = true; mouse.rightClicked = true; }
  });
  addEventListener('mouseup', (e) => {
    if (e.button === 0) mouse.down = false;
    if (e.button === 2) mouse.rightDown = false;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  return {
    keys, mouse,
    axis() {
      let x = 0, y = 0;
      if (keys.has('a') || keys.has('arrowleft')) x -= 1;
      if (keys.has('d') || keys.has('arrowright')) x += 1;
      if (keys.has('w') || keys.has('arrowup')) y -= 1;
      if (keys.has('s') || keys.has('arrowdown')) y += 1;
      const m = Math.hypot(x, y) || 1;
      return { x: x / m, y: y / m, active: x !== 0 || y !== 0 };
    },
    sprint: () => keys.has('shift'),
    shootHeld: () => keys.has('k') || keys.has('x') || mouse.rightDown,
    takePressed(k) { const hit = pressed.has(k); if (hit) pressed.delete(k); return hit; },
    takeClick() { const hit = mouse.clicked; mouse.clicked = false; return hit; },
    endFrame() { pressed.clear(); mouse.clicked = false; mouse.rightClicked = false; },
  };
}
