/* ==========================================================
   Pixel Art Scene — "Allison debugging at his setup"
   Everything is drawn on a low-res canvas (≈216px tall) and
   upscaled with `image-rendering: pixelated`.
   Loop: think (bug) → idea → typing → tests pass → coffee → repeat
   ========================================================== */

export const BASE_H = 200;
export const LOOP = 20; // seconds

/* ---------- helpers ---------- */
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const R = (ctx, x, y, w, h, c) => {
  ctx.fillStyle = c;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};
const P = (ctx, x, y, c) => R(ctx, x, y, 1, 1, c);

function sprite(ctx, rows, x, y, pal) {
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    for (let c = 0; c < row.length; c++) {
      const col = pal[row[c]];
      if (col) P(ctx, x + c, y + r, col);
    }
  }
}

function thickLine(ctx, x0, y0, x1, y1, w, color) {
  ctx.fillStyle = color;
  const dx = x1 - x0, dy = y1 - y0;
  const n = Math.max(Math.abs(dx), Math.abs(dy)) || 1;
  const off = Math.floor(w / 2);
  for (let i = 0; i <= n; i++) {
    const x = Math.round(x0 + (dx * i) / n) - off;
    const y = Math.round(y0 + (dy * i) / n) - off;
    ctx.fillRect(x, y, w, w);
  }
}

const hsl = (h, s = 100, l = 60, a = 1) => `hsla(${((h % 360) + 360) % 360},${s}%,${l}%,${a})`;
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (k) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
const clamp01 = (v) => Math.max(0, Math.min(1, v));

/* ---------- tiny 3x5 font ---------- */
const FONT = {
  A: ['.#.', '#.#', '###', '#.#', '#.#'], B: ['##.', '#.#', '##.', '#.#', '##.'],
  D: ['##.', '#.#', '#.#', '#.#', '##.'], E: ['###', '#..', '##.', '#..', '###'],
  F: ['###', '#..', '##.', '#..', '#..'], G: ['.##', '#..', '#.#', '#.#', '.##'],
  I: ['###', '.#.', '.#.', '.#.', '###'], K: ['#.#', '#.#', '##.', '#.#', '#.#'],
  L: ['#..', '#..', '#..', '#..', '###'], N: ['##.', '#.#', '#.#', '#.#', '#.#'],
  O: ['###', '#.#', '#.#', '#.#', '###'], P: ['##.', '#.#', '##.', '#..', '#..'],
  R: ['##.', '#.#', '##.', '#.#', '#.#'], S: ['.##', '#..', '.#.', '..#', '##.'],
  T: ['###', '.#.', '.#.', '.#.', '.#.'], U: ['#.#', '#.#', '#.#', '#.#', '###'],
  Y: ['#.#', '#.#', '.#.', '.#.', '.#.'], ' ': ['...', '...', '...', '...', '...'],
  '>': ['#..', '.#.', '..#', '.#.', '#..'], '.': ['...', '...', '...', '...', '.#.'],
  '0': ['###', '#.#', '#.#', '#.#', '###'], '1': ['.#.', '##.', '.#.', '.#.', '###'],
  '2': ['##.', '..#', '.#.', '#..', '###'], '%': ['#.#', '..#', '.#.', '#..', '#.#'],
  '!': ['.#.', '.#.', '.#.', '...', '.#.'],
};
function text(ctx, str, x, y, color) {
  ctx.fillStyle = color;
  for (let i = 0; i < str.length; i++) {
    const g = FONT[str[i]];
    if (!g) continue;
    for (let r = 0; r < 5; r++)
      for (let c = 0; c < 3; c++) if (g[r][c] === '#') ctx.fillRect(x + i * 4 + c, y + r, 1, 1);
  }
}

/* ---------- sprites ---------- */
// Profile head facing right — short curly dark hair, receding hairline,
// black rectangular glasses, full dark beard with grey hairs.
const HEAD = [
  '....hHhHHh.....',
  '..hHHhHHHHHh...',
  '.hHHHHHhHHHHh..',
  '.HHhHHHHHHHHHS.',
  'HHHHHHHHHSSSSS.',
  'HHHHHHHSSSSSSS.',
  'HHHHHHSSSSSDDD.',
  'HHHHHGGGGGGGGG.',
  'HHHssGSSSSGLEG.',
  'HHHsssSSSSGGGGS',
  'HHBBsSSSSSSSSSS',
  '.HBBBsSSSSSSBBs',
  '.BBbBBSSSSBBBm.',
  '.BBBBBBbBBBBBB.',
  '..BBBbBBBBBbBB.',
  '..sBBBBBBBBBB..',
  '..ssBBBbBBBB...',
];
const FIST = ['.SSs.', 'SSSSs', 'SsSsS', '.SSS.'];
const FLAT = ['SSSSS.', 'SSSSSs', '.sSsSs'];
const MUG = ['.WWWWW', '.WcccW', 'hWWWWw', 'h.WAWw', 'hWWWWw', '.WWWWw', '..www.'];
const QMARK = ['.###.', '#...#', '....#', '..##.', '..#..', '.....', '..#..'];
const BULB = ['..###..', '.##Y##.', '##YY###', '#######', '#######', '.#####.', '..###..', '..ggg..', '..GGG..', '...g...'];
const CHECK = ['......#', '.....##', '#...##.', '##.##..', '.###...', '..#....'];
const CROSS = ['#...#', '.#.#.', '..#..', '.#.#.', '#...#'];

/* ---------- static random data (seeded) ---------- */
const rnd = mulberry32(1337);
const STARS = Array.from({ length: 22 }, () => ({ x: rnd(), y: rnd(), p: rnd() * 6.28, s: 0.6 + rnd() * 2 }));
const BUILDINGS = (() => {
  const arr = []; let x = 0;
  while (x < 54) { const w = 4 + Math.floor(rnd() * 6); arr.push({ x, w, h: 8 + Math.floor(rnd() * 18), seed: rnd() }); x += w + 1; }
  return arr;
})();
const CODE_COLORS = ['#c678dd', '#61afef', '#98c379', '#e5c07b', '#e06c75', '#56b6c2', '#abb2bf'];
function makeLine(r) {
  const indent = [0, 2, 4, 4, 6, 2][Math.floor(r() * 6)];
  const tokens = [];
  const n = 1 + Math.floor(r() * 4);
  for (let i = 0; i < n; i++) tokens.push({ w: 2 + Math.floor(r() * 8), c: CODE_COLORS[Math.floor(r() * CODE_COLORS.length)] });
  return { indent, tokens };
}
const codeRnd = mulberry32(42);
const BASE_CODE = Array.from({ length: 9 }, () => makeLine(codeRnd));
const NEW_CODE = Array.from({ length: 12 }, () => makeLine(codeRnd));
const DUST = Array.from({ length: 26 }, () => ({ x: rnd(), y: rnd(), sp: 0.3 + rnd() * 0.7, p: rnd() * 6.28 }));

/* ---------- arm poses (relative to cx) ---------- */
const POSES = {
  THINK: { e: [-75, 121], h: [-81, 106], type: 'fist' },
  TYPE: { e: [-80, 122], h: [-62, 124], type: 'flat' },
  MUG: { e: [-79, 121], h: [-73, 119], type: 'grab' },
  SIP: { e: [-77, 117], h: [-81, 102], type: 'grab' },
};
const TIMELINE = [
  [0, 'THINK'], [7.3, 'THINK'], [7.65, 'TYPE'], [13.6, 'TYPE'], [14.3, 'MUG'], [14.6, 'MUG'],
  [15.2, 'SIP'], [16.8, 'SIP'], [17.3, 'MUG'], [17.6, 'MUG'], [18.3, 'THINK'], [LOOP, 'THINK'],
];
function armPose(lt) {
  for (let i = 0; i < TIMELINE.length - 1; i++) {
    const [t0, a] = TIMELINE[i], [t1, b] = TIMELINE[i + 1];
    if (lt >= t0 && lt < t1) {
      const k = ease(clamp01((lt - t0) / (t1 - t0)));
      const A = POSES[a], B = POSES[b];
      return {
        e: [lerp(A.e[0], B.e[0], k), lerp(A.e[1], B.e[1], k)],
        h: [lerp(A.h[0], B.h[0], k), lerp(A.h[1], B.h[1], k)],
        type: k < 0.5 ? A.type : B.type,
        name: k < 0.5 ? a : b,
      };
    }
  }
  return { ...POSES.THINK, name: 'THINK' };
}

/* ---------- phase helpers ---------- */
function phaseOf(lt) {
  if (lt < 6.6) return 'think';
  if (lt < 7.6) return 'idea';
  if (lt < 13.6) return 'type';
  return 'success';
}
const GLOW = { think: [255, 92, 120], idea: [255, 211, 90], type: [89, 147, 255], success: [61, 220, 151] };

/* ==========================================================
   MAIN DRAW
   ========================================================== */
export function drawScene(ctx, W, H, oy, t) {
  const lt = t % LOOP;
  const phase = phaseOf(lt);
  const cx = Math.round(W / 2);
  const X = (n) => cx + n;
  const glow = GLOW[phase];
  const glowStr = (a) => `rgba(${glow[0]},${glow[1]},${glow[2]},${a})`;

  ctx.imageSmoothingEnabled = false;

  /* ---- wall ---- */
  const wg = ctx.createLinearGradient(0, 0, 0, H);
  wg.addColorStop(0, '#0a0d17');
  wg.addColorStop(0.75, '#121729');
  wg.addColorStop(1, '#0b0e18');
  ctx.fillStyle = wg;
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.translate(0, oy);

  // wall panels
  for (let x = (cx % 32) - 32; x < W; x += 32) R(ctx, x, -oy, 1, 172 + oy, 'rgba(255,255,255,0.018)');

  // monitor light spilling on the wall
  const mg = ctx.createRadialGradient(X(4), 98, 4, X(4), 98, 130);
  mg.addColorStop(0, `rgba(89,147,255,0.20)`);
  mg.addColorStop(0.35, glowStr(0.07));
  mg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = mg;
  ctx.fillRect(X(-140), -oy, 290, 176 + oy);

  drawWindow(ctx, X(-176), 34, t);
  drawNeon(ctx, X(4), 50, t);
  drawShelf(ctx, X(110), 70, t);

  // baseboard
  R(ctx, 0, 172, W, 4, '#0b0d15');
  R(ctx, 0, 172, W, 1, '#1d2233');

  /* ---- floor ---- */
  R(ctx, 0, 176, W, H, '#0b0d14');
  for (const fy of [181, 188, 197, 209, 224, 242]) R(ctx, 0, fy, W, 1, '#10131d');
  // rug
  R(ctx, X(-135), 179, 250, 20, '#111729');
  R(ctx, X(-133), 181, 246, 1, '#1c2642');
  R(ctx, X(-133), 196, 246, 1, '#1c2642');
  for (let x = X(-128); x < X(110); x += 8) P(ctx, x, 188, '#1c2642');
  // shadows
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(X(-2), 177, 86, 4, 0, 0, Math.PI * 2); ctx.fill();

  drawPlant(ctx, X(-150), 176, t);
  drawTower(ctx, X(74), 114, t);
  drawGuitar(ctx, X(112), 176);

  /* ---- chair ---- */
  drawChair(ctx, X);

  /* ---- character: legs (behind desk) ---- */
  thickLine(ctx, X(-95), 131, X(-66), 131, 6, '#1d2538');
  R(ctx, X(-97), 128, 30, 1, '#28324a');
  thickLine(ctx, X(-67), 133, X(-65), 169, 5, '#1a2133');
  R(ctx, X(-63), 135, 1, 34, '#253049');
  // sneaker
  R(ctx, X(-69), 170, 12, 4, '#d7dbe3');
  R(ctx, X(-69), 174, 13, 2, '#8c93a3');
  R(ctx, X(-63), 171, 4, 1, '#5993ff');

  /* ---- desk ---- */
  R(ctx, X(-76), 122, 147, 11, '#1b1f2c');
  R(ctx, X(-76), 122, 147, 1, '#262b3b');
  R(ctx, X(-76), 133, 147, 4, '#12151f');
  R(ctx, X(-76), 133, 147, 1, '#2e3448');
  R(ctx, X(-72), 137, 4, 39, '#0f121b');
  R(ctx, X(65), 137, 4, 39, '#0f121b');
  // light from screens on the desk
  R(ctx, X(-54), 123, 118, 6, glowStr(0.05));
  R(ctx, X(-54), 123, 118, 3, 'rgba(89,147,255,0.06)');

  // desk mat with RGB edge
  R(ctx, X(-72), 123, 60, 10, '#0d0f17');
  for (let x = 0; x < 60; x++) {
    const c = hsl(x * 6 - t * 90, 90, 58, 0.85);
    P(ctx, X(-72) + x, 123, c);
    P(ctx, X(-72) + x, 132, c);
  }

  /* ---- monitors ---- */
  drawMonitor(ctx, X(-56), 80, (sx, sy) => drawCodeScreen(ctx, sx, sy, lt, t));
  drawMonitor(ctx, X(6), 80, (sx, sy) => drawTermScreen(ctx, sx, sy, lt, t));

  /* ---- keyboard ---- */
  drawKeyboard(ctx, X(-66), 125, t, phase === 'type');
  // mouse
  sprite(ctx, ['.##.', '####', '####'], X(-24), 127, { '#': '#1a1d27' });
  P(ctx, X(-23), 127, hsl(t * 120, 90, 60));
  P(ctx, X(-22), 127, hsl(t * 120 + 40, 90, 60));

  /* ---- character upper body ---- */
  const pose = armPose(lt);
  const breathe = Math.sin((t * Math.PI * 2) / 3.2) > 0 ? 0 : 1;
  const sipping = lt > 15.25 && lt < 16.8;
  const holdingMug = lt >= 14.55 && lt < 17.6;
  const handDy = pose.name === 'THINK' || pose.name === 'SIP' ? breathe : 0;

  // mug on desk + steam
  if (!holdingMug) {
    sprite(ctx, MUG, X(-72), 116, MUG_PAL);
    drawSteam(ctx, X(-69), 115, t);
  }

  // far arm (behind torso)
  const farHand = phase === 'type'
    ? [-48 + (Math.floor(t * 9) % 2), 125 - (Math.floor(t * 11) % 2)]
    : [-58, 125];
  thickLine(ctx, X(-86), 110 + breathe, X(-80), 123, 4, '#101116');
  thickLine(ctx, X(-80), 123, X(farHand[0]), farHand[1], 3, '#a8786a');
  sprite(ctx, FLAT, X(farHand[0]) - 1, farHand[1] - 1, { S: '#b08070', s: '#8f6255' });

  // torso (black t-shirt, leaning forward)
  for (let y = 106 + breathe; y <= 131; y++) {
    const k = (y - 106) / 25;
    let l = Math.round(-96 - 3 * k), r = Math.round(-83 - 2 * k);
    if (y === 106 + breathe) { l += 3; r -= 1; }
    else if (y === 107 + breathe) { l += 1; }
    R(ctx, X(l), y, r - l, 1, '#16171d');
    P(ctx, X(l), y, '#0c0d11');
    P(ctx, X(r - 1), y, '#283150');
    if (y > 114 && y % 6 === 0) R(ctx, X(l + 4), y, 4, 1, '#111217');
  }
  // collar
  R(ctx, X(-92), 106 + breathe, 6, 1, '#0b0c10');

  // head
  const blink = (t % 3.7) < 0.14 || (t % 11.3) < 0.12;
  const hx = X(-93) - (sipping ? 1 : 0);
  const hy = 90 + breathe - (sipping ? 1 : 0);
  sprite(ctx, HEAD, hx, hy, {
    ...HEAD_PAL,
    L: phase === 'think' ? '#e3b7bb' : phase === 'success' ? '#bfe6d3' : phase === 'idea' ? '#f0e2ae' : '#c3d2f2',
    E: blink ? '#b07a62' : '#2b1d14',
  });
  // lens glint flicker
  if (Math.sin(t * 7) > 0.85) P(ctx, hx + 11, hy + 8, 'rgba(255,255,255,0.7)');
  // screen light on the face edge
  R(ctx, hx + 13, hy + 4, 1, 6, 'rgba(120,170,255,0.18)');

  // near arm
  const S = [X(-89), 110 + breathe];
  const E = [X(pose.e[0]), pose.e[1]];
  const Hh = [X(pose.h[0]), pose.h[1] + handDy];
  let hand = Hh;
  if (pose.type === 'flat') hand = [Hh[0], Hh[1] - (Math.floor(t * 8) % 2)];
  const sleeve = [lerp(S[0], E[0], 0.72), lerp(S[1], E[1], 0.72)];
  thickLine(ctx, S[0], S[1], E[0], E[1], 3, '#d4a184');
  thickLine(ctx, S[0], S[1], sleeve[0], sleeve[1], 5, '#1b1c23');
  thickLine(ctx, E[0], E[1], hand[0], hand[1], 3, '#d4a184');
  thickLine(ctx, E[0] + 1, E[1], hand[0] + 1, hand[1], 1, '#b8846a');

  if (holdingMug) {
    sprite(ctx, MUG, hand[0] + 1, hand[1] - 3, MUG_PAL);
    sprite(ctx, FIST, hand[0] - 2, hand[1] - 2, HAND_PAL);
  } else if (pose.type === 'flat') {
    sprite(ctx, FLAT, hand[0] - 1, hand[1] - 1, HAND_PAL);
  } else {
    sprite(ctx, FIST, hand[0] - 2, hand[1] - 2, HAND_PAL);
    // fingers tapping the cheek while thinking
    if (pose.name === 'THINK' && Math.floor(t * 3) % 4 === 0) R(ctx, hand[0] + 1, hand[1] - 4, 1, 2, '#d9a98a');
  }

  /* ---- thought bubble ---- */
  drawBubble(ctx, X(-74), 58, lt, t);

  /* ---- dust in the screen light ---- */
  for (const d of DUST) {
    const x = X(-60) + ((d.x * 130 + Math.sin(t * d.sp + d.p) * 6) % 130);
    const y = 64 + ((d.y * 60 - t * d.sp * 3) % 60 + 60) % 60;
    const a = 0.15 + 0.25 * (0.5 + 0.5 * Math.sin(t * 2 * d.sp + d.p));
    P(ctx, x, y, `rgba(170,200,255,${a})`);
  }

  ctx.restore();

  /* ---- vignette ---- */
  const vg = ctx.createRadialGradient(cx, H * 0.55, H * 0.35, cx, H * 0.55, Math.max(W, H) * 0.75);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(3,4,8,0.65)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);
}

/* ---------- palettes ---------- */
const HEAD_PAL = {
  h: '#3d2c21', H: '#22170f', S: '#e2b596', s: '#c08a6e', D: '#2a1c14',
  G: '#08080a', B: '#2a1f19', b: '#6e5d52', m: '#a8645a',
};
const HAND_PAL = { S: '#dcab8c', s: '#b8846a' };
const MUG_PAL = { W: '#e6e9f0', w: '#a9b0c0', c: '#3b2416', A: '#5993ff', h: '#c9ced8' };

/* ---------- scene parts ---------- */
function drawWindow(ctx, x, y, t) {
  const w = 56, h = 68;
  R(ctx, x - 2, y - 2, w + 4, h + 4, '#232838');
  const sg = ctx.createLinearGradient(0, y, 0, y + h);
  sg.addColorStop(0, '#070b24');
  sg.addColorStop(1, '#22163f');
  ctx.fillStyle = sg;
  ctx.fillRect(x, y, w, h);
  // stars
  for (const s of STARS) {
    const a = 0.3 + 0.7 * Math.max(0, Math.sin(t * s.s + s.p));
    P(ctx, x + Math.floor(s.x * w), y + Math.floor(s.y * (h - 26)), `rgba(220,230,255,${a})`);
  }
  // moon
  ctx.fillStyle = '#ece8d2';
  ctx.beginPath(); ctx.arc(x + 42, y + 12, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#0a0e28';
  ctx.beginPath(); ctx.arc(x + 44, y + 10, 4.5, 0, Math.PI * 2); ctx.fill();
  // shooting star every ~13s
  const st = t % 13;
  if (st < 0.6) {
    const k = st / 0.6;
    for (let i = 0; i < 5; i++) P(ctx, x + 6 + k * 30 - i, y + 6 + k * 12 - i * 0.4, `rgba(255,255,255,${0.9 - i * 0.18})`);
  }
  // skyline
  for (const b of BUILDINGS) {
    if (b.x >= w) continue;
    const bw = Math.min(b.w, w - b.x);
    R(ctx, x + b.x, y + h - b.h, bw, b.h, '#0b0d1c');
    for (let wy = y + h - b.h + 2; wy < y + h - 1; wy += 3)
      for (let wx = x + b.x + 1; wx < x + b.x + bw - 1; wx += 2) {
        const on = Math.sin(wx * 12.9898 + wy * 78.233 + Math.floor(t / 4 + b.seed * 10)) > 0.55;
        if (on) P(ctx, wx, wy, b.seed > 0.6 ? '#7fb2ff' : '#f2c96b');
      }
  }
  // mullions + sill
  R(ctx, x + w / 2 - 1, y, 2, h, '#232838');
  R(ctx, x, y + 30, w, 2, '#232838');
  R(ctx, x - 5, y + h + 2, w + 10, 3, '#2b3144');
  R(ctx, x - 5, y + h + 5, w + 10, 1, '#141824');
  // moonlight on the wall
  ctx.fillStyle = 'rgba(140,150,255,0.035)';
  ctx.fillRect(x - 6, y - 6, w + 12, h + 12);
}

function drawNeon(ctx, cx, y, t) {
  const ft = t % 9;
  const off = (ft > 4 && ft < 4.08) || (ft > 4.2 && ft < 4.26);
  const c = off ? '#1d2a4a' : '#7fb0ff';
  ctx.save();
  if (!off) { ctx.shadowColor = '#5993ff'; ctx.shadowBlur = 8; }
  // "<"
  thickLine(ctx, cx - 10, y + 7, cx - 16, y + 11, 2, c);
  thickLine(ctx, cx - 16, y + 11, cx - 10, y + 15, 2, c);
  // "/"
  thickLine(ctx, cx + 3, y + 4, cx - 3, y + 17, 2, c);
  // ">"
  thickLine(ctx, cx + 10, y + 7, cx + 16, y + 11, 2, c);
  thickLine(ctx, cx + 16, y + 11, cx + 10, y + 15, 2, c);
  ctx.restore();
  // backplate mounts
  P(ctx, cx - 20, y + 2, '#2a3044'); P(ctx, cx + 20, y + 2, '#2a3044');
}

function drawShelf(ctx, x, y, t) {
  R(ctx, x, y, 52, 2, '#2a2f42');
  R(ctx, x, y + 2, 52, 1, '#151927');
  const books = [[3, 12, '#3b4a7a'], [4, 10, '#7a3b4a'], [3, 13, '#3b7a5c'], [2, 11, '#8a7a3b'], [4, 12, '#4a3b7a'], [3, 9, '#2f5d7a']];
  let bx = x + 3;
  for (const [w, h, c] of books) { R(ctx, bx, y - h, w, h, c); R(ctx, bx, y - h + 2, w, 1, 'rgba(255,255,255,0.15)'); bx += w + 1; }
  // leaning book
  thickLine(ctx, bx + 1, y - 1, bx + 6, y - 10, 2, '#5a6a9a');
  // tiny cube trophy
  R(ctx, x + 32, y - 5, 5, 5, '#5993ff'); R(ctx, x + 32, y - 5, 5, 1, '#94b8ff');
  // pot + trailing vines
  R(ctx, x + 42, y - 6, 7, 6, '#c8735a'); R(ctx, x + 42, y - 6, 7, 1, '#e08a6e');
  const sway = Math.sin(t * 1.2);
  const leaf = '#3fae6a', leaf2 = '#2c8a52';
  for (let i = 0; i < 4; i++) P(ctx, x + 43 + i * 2, y - 8 - (i % 2), i % 2 ? leaf : leaf2);
  for (let i = 0; i < 14; i++) P(ctx, x + 48 + Math.round(Math.sin(i * 0.6 + t) * 1.2 + sway * (i / 14)), y + i, i % 3 ? leaf2 : leaf);
  for (let i = 0; i < 9; i++) P(ctx, x + 44 + Math.round(Math.sin(i * 0.7 + t * 1.3) * 1 + sway * (i / 9)), y + 1 + i, i % 2 ? leaf : leaf2);
}

function drawPlant(ctx, x, floorY, t) {
  R(ctx, x, floorY - 14, 12, 14, '#2a2f42');
  R(ctx, x - 1, floorY - 15, 14, 2, '#363c52');
  const leaves = [[-6, -34], [-2, -40], [3, -42], [8, -38], [12, -32], [-8, -26], [14, -24], [5, -30]];
  leaves.forEach(([lx, ly], i) => {
    const sw = Math.sin(t * 0.9 + i) * 1.5;
    thickLine(ctx, x + 6, floorY - 15, x + 6 + lx + sw, floorY + ly, 1, '#1f6b40');
    thickLine(ctx, x + 6 + lx * 0.6 + sw, floorY + ly * 0.8, x + 6 + lx + sw, floorY + ly, 2, i % 2 ? '#2f9a5a' : '#3fbf70');
  });
}

function drawChair(ctx, X) {
  // backrest
  R(ctx, X(-108), 98, 11, 37, '#1c1f2b');
  R(ctx, X(-107), 96, 9, 2, '#1c1f2b');
  R(ctx, X(-108), 98, 1, 37, '#2b3042');
  R(ctx, X(-104), 102, 2, 28, '#5993ff');
  R(ctx, X(-106), 99, 7, 4, '#252a3a'); // headrest pillow
  // seat
  R(ctx, X(-108), 131, 30, 5, '#1c1f2b');
  R(ctx, X(-108), 131, 30, 1, '#2b3042');
  // column + base
  R(ctx, X(-96), 136, 4, 28, '#2a2e3d');
  R(ctx, X(-112), 164, 36, 2, '#1a1d27');
  for (const wx of [-112, -96, -79]) R(ctx, X(wx), 166, 4, 3, '#07080c');
}

function drawMonitor(ctx, x, y, drawScreen) {
  const w = 58, h = 37;
  const cxm = x + w / 2;
  // stand
  R(ctx, cxm - 2, y + h - 1, 4, 7, '#1a1d27');
  R(ctx, cxm - 8, y + h + 5, 16, 2, '#232838');
  // body
  R(ctx, x, y, w, h, '#0c0e14');
  R(ctx, x, y, w, 1, '#2a2f40');
  const sx = x + 2, sy = y + 2;
  ctx.save();
  ctx.beginPath(); ctx.rect(sx, sy, 54, 32); ctx.clip();
  drawScreen(sx, sy);
  // scanlines
  for (let i = 0; i < 32; i += 2) R(ctx, sx, sy + i, 54, 1, 'rgba(0,0,0,0.12)');
  ctx.restore();
  // power led
  P(ctx, x + w - 4, y + h - 2, '#5993ff');
}

function drawCodeScreen(ctx, sx, sy, lt, t) {
  R(ctx, sx, sy, 54, 32, '#0d1117');
  R(ctx, sx, sy, 54, 2, '#161b22');
  P(ctx, sx + 1, sy + 0, '#ff5f57'); P(ctx, sx + 3, sy + 0, '#febc2e'); P(ctx, sx + 5, sy + 0, '#28c840');
  // sidebar
  R(ctx, sx, sy + 2, 8, 30, '#11161d');
  for (let i = 0; i < 9; i++) R(ctx, sx + 1 + (i % 3 === 0 ? 0 : 2), sy + 4 + i * 3, i % 3 === 0 ? 5 : 4, 1, i === 4 ? '#5993ff' : '#30363d');

  const typing = lt >= 7.6;
  const progress = clamp01((lt - 7.6) / 5.8);
  const newLines = typing ? progress * NEW_CODE.length : 0;
  const full = Math.floor(newLines);
  const partial = newLines - full;
  const lines = [...BASE_CODE.slice(0, typing ? 7 : 9)];
  for (let i = 0; i < full; i++) lines.push(NEW_CODE[i]);
  const partialLine = typing && full < NEW_CODE.length ? NEW_CODE[full] : null;
  const total = lines.length + (partialLine ? 1 : 0);
  const visible = 13;
  const scroll = Math.max(0, total - visible);
  const bugLine = 7;

  let cursor = null;
  for (let i = scroll; i < total; i++) {
    const ly = sy + 4 + (i - scroll) * 2;
    const L = i < lines.length ? lines[i] : partialLine;
    const isPartial = i >= lines.length;
    // line number
    R(ctx, sx + 10, ly, 1, 1, '#3b4250');
    if (!typing && i === bugLine) {
      R(ctx, sx + 9, ly - 1, 45, 2, (Math.floor(t * 3) % 2) ? 'rgba(255,80,100,0.28)' : 'rgba(255,80,100,0.14)');
    }
    let x = sx + 13 + L.indent;
    let budget = isPartial ? Math.floor(partial * 30) : 999;
    for (const tk of L.tokens) {
      const w = Math.min(tk.w, budget);
      if (w <= 0) break;
      R(ctx, x, ly, w, 1, tk.c);
      x += w + 1; budget -= w + 1;
    }
    if (!typing && i === bugLine) {
      // red squiggle
      for (let q = 0; q < 16; q++) P(ctx, sx + 13 + L.indent + q, ly + 1, q % 2 ? '#ff4d5e' : 'rgba(0,0,0,0)');
      cursor = [x, ly];
    }
    if (isPartial || (typing && i === total - 1)) cursor = [x, ly];
  }
  if (cursor && Math.floor(t * 2.5) % 2 === 0) R(ctx, cursor[0], cursor[1] - 1, 1, 2, '#e6edf3');
  // minimap
  R(ctx, sx + 51, sy + 3, 2, 28, '#11161d');
  R(ctx, sx + 51, sy + 3 + Math.min(20, scroll * 2), 2, 6, '#2a3140');
}

function drawTermScreen(ctx, sx, sy, lt, t) {
  R(ctx, sx, sy, 54, 32, '#090d14');
  R(ctx, sx, sy, 54, 2, '#141a24');
  R(ctx, sx + 2, sy, 10, 2, '#1e2633');
  const phase = phaseOf(lt);

  if (phase === 'think' || phase === 'idea') {
    for (let i = 0; i < 3; i++) R(ctx, sx + 2, sy + 4 + i * 2, 10 + ((i * 13) % 20), 1, '#3b4656');
    const on = Math.floor(t * 2) % 2 === 0;
    sprite(ctx, CROSS, sx + 3, sy + 11, { '#': on ? '#ff4d5e' : '#a3303d' });
    text(ctx, 'FAIL', sx + 11, sy + 11, on ? '#ff4d5e' : '#a3303d');
    text(ctx, '1', sx + 31, sy + 11, '#ff9aa5');
    for (let i = 0; i < 5; i++) R(ctx, sx + 4 + (i % 2) * 3, sy + 19 + i * 2, 14 + ((i * 7) % 18), 1, i === 0 ? '#ff6b7a' : '#5a3a44');
  } else if (phase === 'type') {
    const p = clamp01((lt - 7.6) / 6);
    text(ctx, 'BUILD', sx + 2, sy + 4, '#94b8ff');
    R(ctx, sx + 2, sy + 11, 50, 3, '#1a2130');
    R(ctx, sx + 2, sy + 11, Math.round(50 * p), 3, '#5993ff');
    R(ctx, sx + 2, sy + 11, Math.round(50 * p), 1, '#94b8ff');
    const n = Math.floor(lt * 3) % 6;
    for (let i = 0; i < 7; i++) {
      const w = 6 + (((i + n) * 11) % 30);
      R(ctx, sx + 2, sy + 17 + i * 2, w, 1, i === 6 ? '#94b8ff' : '#2e3a4e');
    }
  } else {
    const k = clamp01((lt - 13.6) / 1.2);
    sprite(ctx, CHECK, sx + 2, sy + 4, { '#': '#3ddc97' });
    text(ctx, 'PASS', sx + 11, sy + 5, '#3ddc97');
    text(ctx, '100%', sx + 33, sy + 5, '#8ff0c4');
    // mini dashboard bars
    const bars = [9, 13, 7, 15, 11, 17, 14, 18];
    bars.forEach((b, i) => {
      const bh = Math.round(b * ease(clamp01(k * 1.4 - i * 0.07)));
      R(ctx, sx + 3 + i * 6, sy + 30 - bh, 4, bh, i % 2 ? '#2f6ee8' : '#5993ff');
      R(ctx, sx + 3 + i * 6, sy + 30 - bh, 4, 1, '#94b8ff');
    });
    R(ctx, sx + 2, sy + 30, 50, 1, '#2a3346');
  }
}

function drawKeyboard(ctx, x, y, t, typing) {
  R(ctx, x - 1, y - 1, 39, 8, '#05060a');
  R(ctx, x, y, 37, 7, '#0b0c12');
  const flash = typing ? mulberry32(Math.floor(t * 14)) : null;
  const hot = flash ? [Math.floor(flash() * 36), Math.floor(flash() * 36)] : [];
  for (let r = 0; r < 3; r++) {
    const cols = r === 2 ? 9 : 12;
    for (let c = 0; c < cols; c++) {
      let kx = x + 1 + c * 3, kw = 2;
      if (r === 2 && c === 4) kw = 8; // space bar
      if (r === 2 && c > 4) kx += 6;
      if (r === 2 && c === 4) kx = x + 1 + c * 3;
      const idx = r * 12 + c;
      const col = hot.includes(idx) ? '#ffffff' : hsl(c * 22 - t * 140 + r * 25, 100, 62);
      R(ctx, kx, y + 1 + r * 2, kw, 1, col);
    }
  }
  // under-glow on desk mat
  for (let i = 0; i < 37; i++) P(ctx, x + i, y + 7, hsl(i * 7 - t * 140, 100, 60, 0.35));
}

function drawSteam(ctx, x, y, t) {
  for (let i = 0; i < 6; i++) {
    const k = ((t * 0.6 + i / 6) % 1);
    const px = x + Math.round(Math.sin(t * 2 + i * 1.7 + k * 6) * 1.5);
    const py = y - Math.round(k * 12);
    P(ctx, px, py, `rgba(220,225,235,${0.35 * (1 - k)})`);
  }
}

function drawTower(ctx, x, y, t) {
  const w = 30, h = 62;
  // floor RGB reflection
  ctx.fillStyle = hsl(t * 60, 100, 60, 0.12);
  ctx.beginPath(); ctx.ellipse(x + w / 2, y + h + 1, 22, 3, 0, 0, Math.PI * 2); ctx.fill();
  R(ctx, x, y, w, h, '#161925');
  R(ctx, x, y, w, 1, '#2a2f42');
  R(ctx, x + 1, y + h - 2, 3, 2, '#07080c'); R(ctx, x + w - 4, y + h - 2, 3, 2, '#07080c');
  // glass interior
  const gx = x + 3, gy = y + 3, gw = 21, gh = h - 8;
  R(ctx, gx, gy, gw, gh, '#080a12');
  R(ctx, gx + 1, gy + 1, gw - 2, 40, '#0e1120'); // motherboard
  // RAM sticks
  for (let i = 0; i < 2; i++) {
    R(ctx, gx + 9 + i * 2, gy + 4, 1, 10, '#1c2030');
    P(ctx, gx + 9 + i * 2, gy + 4, hsl(t * 120 + i * 60));
    P(ctx, gx + 9 + i * 2, gy + 5, hsl(t * 120 + i * 60 + 30, 100, 50));
  }
  // AIO pump
  ring(ctx, gx + 5, gy + 9, 3, t * 100);
  P(ctx, gx + 5, gy + 9, '#e6edf3');
  // tubes
  thickLine(ctx, gx + 6, gy + 6, gx + 12, gy + 2, 1, '#22263a');
  // GPU
  R(ctx, gx + 1, gy + 26, 12, 6, '#1d2131');
  R(ctx, gx + 1, gy + 26, 12, 1, '#2c3247');
  for (let i = 0; i < 12; i++) P(ctx, gx + 1 + i, gy + 31, hsl(i * 15 + t * 120));
  // fans along the front
  for (let i = 0; i < 3; i++) fan(ctx, gx + 17, gy + 7 + i * 13, t * 9 + i, t * 80 + i * 40);
  // PSU shroud
  R(ctx, gx, gy + gh - 10, gw, 10, '#121522');
  R(ctx, gx, gy + gh - 10, gw, 1, '#1f2436');
  P(ctx, gx + 3, gy + gh - 6, '#5993ff');
  // glass reflection
  thickLine(ctx, gx + 2, gy + gh - 2, gx + 14, gy + 4, 1, 'rgba(255,255,255,0.06)');
  // front panel RGB strip
  R(ctx, x + 25, y + 2, 4, h - 6, '#10131c');
  for (let i = 0; i < h - 10; i++) P(ctx, x + 26, y + 4 + i, hsl(i * 6 - t * 160, 100, 60));
  P(ctx, x + 27, y + 4, '#5993ff');
}

function ring(ctx, cx, cy, r, hue) {
  for (let a = 0; a < 24; a++) {
    const ang = (a / 24) * Math.PI * 2;
    P(ctx, Math.round(cx + Math.cos(ang) * r), Math.round(cy + Math.sin(ang) * r), hsl(hue + a * 15, 100, 60));
  }
}

function fan(ctx, cx, cy, ang, hue) {
  ring(ctx, cx, cy, 5, hue);
  for (let b = 0; b < 3; b++) {
    const a = ang + (b * Math.PI * 2) / 3;
    for (let r = 1; r <= 3; r++) {
      P(ctx, Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), '#3a4058');
      P(ctx, Math.round(cx + Math.cos(a + 0.45) * r), Math.round(cy + Math.sin(a + 0.45) * r), '#2a2f44');
    }
  }
  P(ctx, cx, cy, '#5c6380');
}

function drawGuitar(ctx, x, floorY) {
  // stand
  thickLine(ctx, x + 2, floorY, x + 6, floorY - 12, 1, '#2a2f42');
  thickLine(ctx, x + 10, floorY, x + 6, floorY - 12, 1, '#2a2f42');
  // neck + headstock
  R(ctx, x + 5, floorY - 58, 2, 34, '#c8a070');
  for (let i = 0; i < 8; i++) P(ctx, x + 5, floorY - 56 + i * 4, '#8a6a44');
  R(ctx, x + 4, floorY - 64, 4, 7, '#2a1c14');
  P(ctx, x + 3, floorY - 62, '#cfd5e0'); P(ctx, x + 8, floorY - 60, '#cfd5e0');
  // body (sunburst)
  sprite(ctx, [
    '..rrr.......',
    '.rRRRr..rr..',
    'rRRRRRrrRRr.',
    'rRRwwwRRRRr.',
    'rRwwwwwRRr..',
    '.rRwwwwRRr..',
    '.rRRwwkkRRr.',
    'rRRRRkkRRRRr',
    'rRRRRRRRRRRr',
    'rRRRRRRRRRRr',
    '.rRRRRRRRRr.',
    '..rrRRRRrr..',
    '....rrrr....',
  ], x, floorY - 26, { r: '#5a1a1e', R: '#b33a3a', w: '#e8e2d6', k: '#1a1a1a' });
  // strings
  R(ctx, x + 6, floorY - 56, 1, 40, 'rgba(230,230,240,0.35)');
}

function drawBubble(ctx, x, y, lt, t) {
  let content = null;
  if (lt >= 1 && lt < 4.2) content = 'q';
  else if (lt >= 4.2 && lt < 6.6) content = 'dots';
  else if (lt >= 6.6 && lt < 7.8) content = 'bulb';
  if (!content) return;
  const appear = lt - (content === 'q' ? 1 : 0);
  // trailing dots
  if (appear > 0) { R(ctx, x - 2, y + 28, 2, 2, '#c9d6f5'); }
  if (appear > 0.15) { R(ctx, x + 1, y + 22, 3, 3, '#c9d6f5'); }
  if (content === 'q' && appear < 0.3) return;

  const bw = 22, bh = 18;
  R(ctx, x + 1, y, bw - 2, bh, '#e8eefc');
  R(ctx, x, y + 1, bw, bh - 2, '#e8eefc');
  R(ctx, x + 1, y + bh - 2, bw - 2, 1, '#b8c6e8');
  const ix = x + bw / 2, iy = y + bh / 2;
  if (content === 'q') {
    const bob = Math.floor(t * 3) % 2;
    sprite(ctx, QMARK, ix - 2, iy - 4 + bob, { '#': '#2f6ee8' });
  } else if (content === 'dots') {
    const n = Math.floor(t * 3) % 4;
    for (let i = 0; i < 3; i++) R(ctx, ix - 6 + i * 5, iy - 1, 2, 2, i < n ? '#2f6ee8' : '#b8c6e8');
  } else {
    ctx.save();
    ctx.shadowColor = '#ffd35a'; ctx.shadowBlur = 6;
    sprite(ctx, BULB, ix - 3, iy - 5, { '#': '#ffcf3f', Y: '#fff6c8', g: '#7a8296', G: '#9aa2b6' });
    ctx.restore();
    if (Math.floor(t * 6) % 2 === 0) {
      P(ctx, ix - 6, iy - 6, '#ffcf3f'); P(ctx, ix + 6, iy - 6, '#ffcf3f');
      P(ctx, ix - 8, iy - 1, '#ffcf3f'); P(ctx, ix + 8, iy - 1, '#ffcf3f');
      P(ctx, ix, iy - 8, '#ffcf3f');
    }
  }
}
