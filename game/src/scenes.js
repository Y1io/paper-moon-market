// Paper Moon Market: three hand-drawn-by-code postcard scenes.
// Each scene is painted twice; the right-hand copy flips the variant of
// every difference that belongs to the level. Panel space is 580 x 500.

export const PANEL_W = 580;
export const PANEL_H = 500;

// Every possible difference: where it sits, how generous its click
// radius is, and the name shown in the found-list toast.
export const DIFFERENCES = [
  { id: 'moon',     x: 498, y: 64,  r: 40, label: 'the moon changed shape' },
  { id: 'kite',     x: 64,  y: 74,  r: 34, label: 'a kite appeared' },
  { id: 'bird',     x: 252, y: 66,  r: 30, label: 'a bird flew off' },
  { id: 'balloon',  x: 382, y: 96,  r: 32, label: 'a balloon drifted away' },
  { id: 'lantern',  x: 145, y: 168, r: 30, label: 'one lantern changed colour' },
  { id: 'clock',    x: 302, y: 152, r: 34, label: 'the clock tells another time' },
  { id: 'window',   x: 62,  y: 212, r: 30, label: 'a window went dark' },
  { id: 'sign',     x: 458, y: 218, r: 34, label: 'the shop sign changed' },
  { id: 'awning',   x: 208, y: 288, r: 40, label: 'the awning stripes changed' },
  { id: 'door',     x: 332, y: 366, r: 36, label: 'the door was repainted' },
  { id: 'parasol',  x: 462, y: 330, r: 40, label: 'the parasol folded away' },
  { id: 'plant',    x: 540, y: 316, r: 30, label: 'a hanging plant vanished' },
  { id: 'apples',   x: 158, y: 412, r: 34, label: 'apples went missing' },
  { id: 'cat',      x: 76,  y: 440, r: 36, label: 'the cat slipped away' },
  { id: 'flowers',  x: 486, y: 436, r: 34, label: 'the flowers changed colour' },
  { id: 'boat',     x: 286, y: 452, r: 36, label: 'a paper boat set sail' },
];

export const LEVELS = [
  {
    name: 'Paper Moon Market', sub: 'Level 1 · dusk in the old lane',
    seconds: 180, hints: 3,
    diffs: ['moon', 'lantern', 'window', 'sign', 'awning', 'cat', 'flowers', 'balloon'],
    palette: {
      sky: ['#1d2a5e', '#3a3f7d', '#8a5a8e'], hill: '#2a2f5e', far: '#232a55',
      buildingA: '#4a3a6b', buildingB: '#5d4470', roof: '#2e2447',
      ground: '#3b3358', groundLine: '#554a7d', glow: '#ffd98a',
      accent: '#ff7a6b', accent2: '#3fd0c9', sign: '#ffe9b8',
    },
  },
  {
    name: 'Harbor at Dawn', sub: 'Level 2 · first light on the water',
    seconds: 210, hints: 3,
    diffs: ['kite', 'bird', 'clock', 'window', 'sign', 'door', 'parasol', 'apples', 'cat', 'boat'],
    palette: {
      sky: ['#7fb2d9', '#f2c99b', '#ffd9a8'], hill: '#6d8cae', far: '#87a6c4',
      buildingA: '#a9715f', buildingB: '#b98a68', roof: '#6e4a3f',
      ground: '#7d6a58', groundLine: '#9a8468', glow: '#fff3c4',
      accent: '#e85d4f', accent2: '#2a9d8f', sign: '#fff6dd',
    },
  },
  {
    name: 'The Glasshouse', sub: 'Level 3 · noon among the orchids',
    seconds: 240, hints: 4,
    diffs: ['moon', 'kite', 'bird', 'lantern', 'clock', 'awning', 'door', 'parasol', 'plant', 'apples', 'flowers', 'boat'],
    palette: {
      sky: ['#bfe8d8', '#e8f6da', '#fdf6d8'], hill: '#7fb98e', far: '#9ccba4',
      buildingA: '#5e8f6e', buildingB: '#739e77', roof: '#3f6b52',
      ground: '#6d7a52', groundLine: '#8a9868', glow: '#fff8c9',
      accent: '#ef6f6c', accent2: '#f4a259', sign: '#fffbe8',
    },
  },
];

const byId = Object.fromEntries(DIFFERENCES.map((d) => [d.id, d]));
export function diffById(id) { return byId[id]; }

// Deterministic pseudo-random so both copies share every star and cobble.
function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
function circle(c, x, y, r, fill) {
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function ellipse(c, x, y, rx, ry, fill, rot = 0) {
  c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function poly(c, pts, fill) {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function line(c, x1, y1, x2, y2, stroke, w = 2) {
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
  c.strokeStyle = stroke; c.lineWidth = w; c.lineCap = 'round'; c.stroke();
}

// Paint one copy of a level. side 0 = original, side 1 = altered copy.
export function paintScene(c, level, side) {
  const p = level.palette;
  const alt = (id) => side === 1 && level.diffs.includes(id);
  const rand = rng(1234 + LEVELS.indexOf(level) * 77);

  // Sky
  const sky = c.createLinearGradient(0, 0, 0, 340);
  sky.addColorStop(0, p.sky[0]); sky.addColorStop(0.6, p.sky[1]); sky.addColorStop(1, p.sky[2]);
  c.fillStyle = sky; c.fillRect(0, 0, PANEL_W, PANEL_H);

  // Stars / pollen sparkles (identical in both copies)
  for (let i = 0; i < 90; i++) {
    const x = rand() * PANEL_W, y = rand() * 210, r = 0.8 + rand() * 1.7;
    circle(c, x, y, r, `rgba(255,250,220,${0.25 + rand() * 0.6})`);
  }
  // Clouds
  for (const [x, y, s] of [[120, 52, 1], [330, 38, 0.8], [470, 120, 0.65]]) {
    c.fillStyle = 'rgba(255,255,255,0.20)';
    ellipse(c, x, y, 52 * s, 15 * s, c.fillStyle);
    ellipse(c, x + 34 * s, y + 5 * s, 38 * s, 12 * s, c.fillStyle);
    ellipse(c, x - 36 * s, y + 6 * s, 34 * s, 11 * s, c.fillStyle);
  }

  // Moon (difference): full paper moon vs crescent
  const mg = c.createRadialGradient(498, 64, 8, 498, 64, 74);
  mg.addColorStop(0, 'rgba(255,240,190,0.85)'); mg.addColorStop(1, 'rgba(255,240,190,0)');
  c.fillStyle = mg; c.fillRect(410, 0, 170, 150);
  circle(c, 498, 64, 30, '#fdf3cf');
  circle(c, 486, 54, 6, 'rgba(220,195,140,0.55)');
  circle(c, 510, 76, 4.5, 'rgba(220,195,140,0.5)');
  if (alt('moon')) circle(c, 514, 54, 27, p.sky[0]);

  // Kite (difference): only in the altered copy
  if (alt('kite')) {
    poly(c, [[64, 42], [88, 74], [64, 108], [40, 74]], '#ffcf5c');
    poly(c, [[64, 42], [88, 74], [64, 74]], '#ff7a6b');
    poly(c, [[64, 74], [88, 74], [64, 108]], '#3fd0c9');
    c.beginPath(); c.moveTo(64, 108);
    c.quadraticCurveTo(48, 140, 66, 168);
    c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 1.6; c.stroke();
    for (const [x, y] of [[56, 128], [60, 148]]) poly(c, [[x, y], [x + 12, y + 5], [x, y + 10]], '#ff7a6b');
  }

  // Bird (difference): present in the original, gone in the copy
  if (!alt('bird')) {
    c.strokeStyle = '#2c2c44'; c.lineWidth = 3; c.lineCap = 'round';
    c.beginPath(); c.arc(240, 70, 13, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
    c.beginPath(); c.arc(266, 70, 13, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
    circle(c, 253, 66, 3.4, '#2c2c44');
  }
  // Two distant birds, always there
  for (const [x, y] of [[180, 92], [420, 44]]) {
    c.strokeStyle = 'rgba(40,40,70,0.65)'; c.lineWidth = 2.2;
    c.beginPath(); c.arc(x - 8, y, 8, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
    c.beginPath(); c.arc(x + 8, y, 8, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
  }

  // Balloon (difference)
  if (!alt('balloon')) {
    ellipse(c, 382, 88, 21, 26, '#ef6f6c');
    ellipse(c, 374, 78, 7, 11, 'rgba(255,255,255,0.45)');
    poly(c, [[376, 112], [388, 112], [382, 122]], '#c44b47');
    c.beginPath(); c.moveTo(382, 122);
    c.quadraticCurveTo(372, 146, 386, 168);
    c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 1.6; c.stroke();
  }

  // Distant hills and rooftops
  poly(c, [[0, 250], [90, 190], [200, 238], [320, 182], [450, 232], [580, 196], [580, 340], [0, 340]], p.hill);
  c.fillStyle = p.far;
  for (const [x, w, h] of [[8, 74, 120], [96, 58, 92], [430, 66, 108], [508, 64, 84]]) {
    c.fillRect(x, 330 - h, w, h);
    poly(c, [[x - 5, 330 - h], [x + w / 2, 330 - h - 26], [x + w + 5, 330 - h]], p.far);
  }

  // Main buildings: left house, centre tower, right shop
  building(c, p, 28, 168, 150, 212, p.buildingA);
  building(c, p, 238, 118, 128, 262, p.buildingB);
  building(c, p, 398, 158, 154, 222, p.buildingA);
  // Tower spire and weather vane
  poly(c, [[232, 122], [302, 58], [372, 122]], p.roof);
  line(c, 302, 58, 302, 34, '#ffe9b8', 3);
  poly(c, [[302, 34], [326, 40], [302, 47]], p.accent);
  circle(c, 302, 58, 5, '#ffe9b8');

  // Clock (difference): ten past ten vs twenty to four
  circle(c, 302, 152, 27, '#fff6dd');
  c.beginPath(); c.arc(302, 152, 27, 0, Math.PI * 2);
  c.strokeStyle = '#8a5a3b'; c.lineWidth = 5; c.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    line(c, 302 + Math.cos(a) * 20, 152 + Math.sin(a) * 20,
            302 + Math.cos(a) * 24, 152 + Math.sin(a) * 24, '#8a5a3b', 2);
  }
  const hands = alt('clock') ? [[3.7, 14], [8, 20]] : [[10.17, 14], [2, 20]];
  for (const [h, len] of hands) {
    const a = (h / 12) * Math.PI * 2 - Math.PI / 2;
    line(c, 302, 152, 302 + Math.cos(a) * len, 152 + Math.sin(a) * len, '#43302a', 4);
  }
  circle(c, 302, 152, 3.6, '#c44b47');

  // Windows; one is a difference (lit vs dark)
  const windows = [
    [126, 212], [62, 272], [126, 272],
    [272, 222], [332, 222], [272, 282],
    [432, 212], [496, 212], [496, 272],
  ];
  for (const [x, y] of windows) drawWindow(c, p, x, y, true);
  // The difference window: upper-left of the left house, lit vs dark.
  drawWindow(c, p, 62, 212, !alt('window'));

  // Shop sign (difference): fish vs star
  line(c, 430, 186, 458, 196, '#5b4636', 4);
  rr(c, 430, 194, 56, 48, 8); c.fillStyle = '#6e4a3f'; c.fill();
  rr(c, 435, 199, 46, 38, 6); c.fillStyle = p.sign; c.fill();
  if (alt('sign')) drawStar(c, 458, 218, 15, '#e8a13c');
  else {
    ellipse(c, 456, 218, 16, 9, '#2a9d8f');
    poly(c, [[470, 218], [482, 208], [482, 228]], '#2a9d8f');
    circle(c, 447, 215, 2.6, '#fff');
  }

  // Lantern strings across the lane; one lantern is a difference
  lanternString(c, p, -10, 96, 300, 150, 7, alt('lantern') ? 3 : -1);
  lanternString(c, p, 300, 150, 592, 92, 7, -1);
  lanternString(c, p, 40, 250, 540, 236, 9, -1);

  // Awning over the left stall (difference: stripe colour)
  const stripe = alt('awning') ? '#3fd0c9' : '#ff7a6b';
  for (let i = 0; i < 7; i++) {
    c.fillStyle = i % 2 ? '#fff3dd' : stripe;
    const x = 132 + i * 22;
    poly(c, [[x, 262], [x + 22, 262], [x + 27, 296], [x - 5, 296]], c.fillStyle);
    c.beginPath(); c.arc(x + 11, 296, 11, 0, Math.PI); c.fill();
  }
  line(c, 140, 296, 140, 392, '#5b4636', 5);
  line(c, 276, 296, 276, 392, '#5b4636', 5);

  // Door (difference: teal vs red), centre tower
  rr(c, 306, 318, 52, 92, 24); c.fillStyle = alt('door') ? '#c44b47' : '#1f7a72'; c.fill();
  rr(c, 313, 326, 38, 76, 18); c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 3; c.stroke();
  circle(c, 348, 366, 4.5, '#ffd98a');
  // Step and welcome mat
  c.fillStyle = 'rgba(0,0,0,0.22)'; c.fillRect(298, 410, 68, 9);
  rr(c, 310, 412, 44, 8, 4); c.fillStyle = p.accent; c.fill();

  // Parasol over the right stall (difference: open vs folded)
  line(c, 462, 330, 462, 404, '#5b4636', 5);
  if (alt('parasol')) {
    poly(c, [[462, 292], [474, 356], [450, 356]], '#f4a259');
    poly(c, [[462, 292], [474, 356], [462, 356]], '#e85d4f');
  } else {
    for (let i = 0; i < 6; i++) {
      const a1 = Math.PI + (i / 6) * Math.PI, a2 = Math.PI + ((i + 1) / 6) * Math.PI;
      poly(c, [[462, 330],
               [462 + Math.cos(a1) * 62, 330 + Math.sin(a1) * 40],
               [462 + Math.cos(a2) * 62, 330 + Math.sin(a2) * 40]],
           i % 2 ? '#fff3dd' : '#f4a259');
    }
    line(c, 462, 330, 462, 282, '#5b4636', 4);
    circle(c, 462, 280, 5, '#e85d4f');
  }

  // Hanging plant (difference)
  if (!alt('plant')) {
    line(c, 540, 262, 540, 292, '#5b4636', 3);
    poly(c, [[524, 292], [556, 292], [548, 318], [532, 318]], '#c96f4a');
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      ellipse(c, 540 + Math.cos(a) * 15, 288 + Math.sin(a) * 8, 11, 5, i % 2 ? '#4e9b5f' : '#67b877', a);
    }
    circle(c, 540, 284, 8, '#67b877');
  }

  // Ground: cobbled lane with a puddle catching the light
  c.fillStyle = p.ground; c.fillRect(0, 380, PANEL_W, 120);
  c.strokeStyle = p.groundLine; c.lineWidth = 2;
  for (let row = 0; row < 4; row++) {
    const y = 398 + row * 27;
    for (let x = (row % 2) * 26 - 10; x < PANEL_W; x += 52) {
      c.beginPath(); c.ellipse(x + 24, y, 24, 9, 0, 0, Math.PI * 2); c.stroke();
    }
  }
  ellipse(c, 286, 462, 74, 15, 'rgba(190,220,255,0.35)');
  ellipse(c, 286, 460, 52, 9, 'rgba(255,240,200,0.4)');

  // Paper boat (difference): sails in the altered copy's puddle
  if (alt('boat')) {
    poly(c, [[262, 452], [310, 452], [298, 466], [274, 466]], '#fff6dd');
    poly(c, [[286, 452], [286, 428], [304, 452]], '#ffffff');
    poly(c, [[286, 452], [286, 434], [272, 452]], '#ffd9a8');
    line(c, 286, 428, 286, 452, '#8a5a3b', 2);
  }

  // Market stalls: counters, crates, jars, bread
  stall(c, p, 118, 380, 176);
  stall(c, p, 398, 380, 150);
  // Jars and bottles on the left counter
  const jarCols = ['#ef6f6c', '#f4a259', '#3fd0c9', '#ffd166', '#9b7ede'];
  jarCols.forEach((col, i) => {
    const x = 196 + i * 19;
    rr(c, x, 356 - (i % 2) * 7, 14, 24 + (i % 2) * 7, 5); c.fillStyle = col; c.fill();
    c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(x + 3, 360 - (i % 2) * 7, 3, 14);
  });
  // Bread loaves on the right counter
  for (let i = 0; i < 4; i++) {
    ellipse(c, 420 + i * 26, 372, 13, 8, '#e0a458');
    line(c, 414 + i * 26, 368, 426 + i * 26, 368, '#b97c38', 2);
  }

  // Crate of apples (difference: five vs two)
  crate(c, 128, 404, 62, 40);
  const apples = alt('apples') ? [[146, 404], [172, 404]]
                                : [[140, 406], [158, 400], [176, 406], [149, 394], [167, 394]];
  for (const [x, y] of apples) {
    circle(c, x, y, 9, '#e5484d');
    ellipse(c, x - 3, y - 3, 3, 4, 'rgba(255,255,255,0.55)');
    line(c, x, y - 8, x + 3, y - 14, '#5b4636', 2);
    ellipse(c, x + 7, y - 13, 5, 2.6, '#4e9b5f', -0.5);
  }
  // Crate of oranges beside it, always full
  crate(c, 196, 416, 54, 34);
  for (const [x, y] of [[210, 416], [228, 412], [242, 418], [219, 404]]) {
    circle(c, x, y, 8.5, '#f49c3f');
    ellipse(c, x - 3, y - 3, 2.6, 3.6, 'rgba(255,255,255,0.5)');
  }

  // Cat on a crate (difference: present vs slipped away)
  crate(c, 40, 452, 72, 38);
  if (!alt('cat')) drawCat(c, 76, 440);

  // Flower pots (difference: pink vs yellow blooms)
  flowerPot(c, 486, 452, alt('flowers') ? '#ffd166' : '#ff8fab');
  flowerPot(c, 522, 460, '#b388eb');
  flowerPot(c, 34, 396, '#ff8fab');

  // People: a shopper with a basket and a child pointing at the lanterns
  person(c, 250, 452, '#3fd0c9', '#f2c09a', 1);
  person(c, 392, 458, '#ffd166', '#c98a5e', 0.72);
  line(c, 404, 436, 424, 414, '#c98a5e', 5);

  // String of bunting in the foreground corners
  bunting(c, -6, 6, 190, 44, p);
  bunting(c, 586, 6, 400, 44, p);

  // Soft vignette so the postcard feels printed, not flat
  const vg = c.createRadialGradient(290, 250, 220, 290, 250, 430);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(20,10,40,0.28)');
  c.fillStyle = vg; c.fillRect(0, 0, PANEL_W, PANEL_H);
}

function building(c, p, x, y, w, h, fill) {
  c.fillStyle = fill; c.fillRect(x, y, w, h);
  // Brick hints
  c.strokeStyle = 'rgba(0,0,0,0.10)'; c.lineWidth = 1.4;
  for (let yy = y + 18; yy < y + h; yy += 22) line(c, x + 4, yy, x + w - 4, yy, 'rgba(0,0,0,0.10)', 1.4);
  // Roof with tiles
  poly(c, [[x - 10, y + 4], [x + w / 2, y - 42], [x + w + 10, y + 4]], p.roof);
  c.strokeStyle = 'rgba(255,255,255,0.14)';
  for (let i = 1; i < 5; i++) {
    const t = i / 5;
    line(c, x - 10 + (w / 2 + 10) * t, y + 4 - 46 * t, x + w + 10 - (w / 2 + 10) * t, y + 4 - 46 * t,
         'rgba(255,255,255,0.14)', 1.6);
  }
  circle(c, x + w / 2, y - 44, 5, '#ffd98a');
}

function drawWindow(c, p, x, y, lit) {
  rr(c, x - 16, y - 16, 32, 40, 14);
  c.fillStyle = lit ? p.glow : '#2c3350'; c.fill();
  c.strokeStyle = 'rgba(60,40,30,0.8)'; c.lineWidth = 3.4; c.stroke();
  line(c, x, y - 16, x, y + 24, 'rgba(60,40,30,0.7)', 2.4);
  line(c, x - 16, y + 4, x + 16, y + 4, 'rgba(60,40,30,0.7)', 2.4);
  if (lit) {
    ellipse(c, x, y + 4, 26, 30, 'rgba(255,215,130,0.20)');
    // A tiny plant silhouette on the sill
    circle(c, x - 7, y + 18, 4.5, 'rgba(70,110,70,0.85)');
    circle(c, x + 7, y + 18, 4, 'rgba(70,110,70,0.85)');
  }
  // Flower box
  rr(c, x - 18, y + 25, 36, 8, 3); c.fillStyle = '#8a5a3b'; c.fill();
  for (let i = 0; i < 4; i++) circle(c, x - 12 + i * 8, y + 24, 3.4, i % 2 ? '#ff8fab' : '#ffd166');
}

function lanternString(c, p, x1, y1, x2, y2, n, diffIndex) {
  const sag = 34;
  c.beginPath(); c.moveTo(x1, y1);
  c.quadraticCurveTo((x1 + x2) / 2, Math.max(y1, y2) + sag, x2, y2);
  c.strokeStyle = 'rgba(30,24,50,0.75)'; c.lineWidth = 2; c.stroke();
  const cols = ['#ff7a6b', '#ffd166', '#3fd0c9', '#ff8fab', '#f4a259'];
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const x = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * ((x1 + x2) / 2) + t * t * x2;
    const y = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * (Math.max(y1, y2) + sag) + t * t * y2;
    let col = cols[i % cols.length];
    if (i === diffIndex) col = '#3fd0c9'; // the odd one out (was red)
    if (diffIndex === -1 && x1 < 0 && i === 3) col = '#ff7a6b';
    lantern(c, x, y + 14, col);
  }
  void p;
}

function lantern(c, x, y, col) {
  const g = c.createRadialGradient(x, y, 2, x, y, 30);
  g.addColorStop(0, 'rgba(255,225,160,0.55)'); g.addColorStop(1, 'rgba(255,225,160,0)');
  c.fillStyle = g; c.fillRect(x - 30, y - 30, 60, 60);
  ellipse(c, x, y, 13, 16, col);
  c.strokeStyle = 'rgba(0,0,0,0.22)'; c.lineWidth = 1.4;
  for (const dx of [-8, -4, 0, 4, 8]) {
    c.beginPath(); c.ellipse(x, y, Math.abs(dx) + 3, 16, 0, 0, Math.PI * 2); c.stroke();
  }
  c.fillStyle = '#8a5a3b'; c.fillRect(x - 6, y - 19, 12, 5); c.fillRect(x - 6, y + 14, 12, 5);
  line(c, x, y + 19, x, y + 30, '#ffd166', 2.4);
  circle(c, x, y + 32, 2.6, '#ffd166');
}

function drawStar(c, x, y, r, fill) {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 ? r * 0.45 : r;
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    i ? c.lineTo(px, py) : c.moveTo(px, py);
  }
  c.closePath(); c.fillStyle = fill; c.fill();
}

function stall(c, p, x, y, w) {
  rr(c, x, y, w, 16, 5); c.fillStyle = '#8a5a3b'; c.fill();
  c.fillStyle = '#6e4630'; c.fillRect(x + 8, y + 16, w - 16, 52);
  c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 2;
  for (let i = 1; i < 5; i++) line(c, x + 8 + (i * (w - 16)) / 5, y + 18, x + 8 + (i * (w - 16)) / 5, y + 66, 'rgba(0,0,0,0.25)', 2);
  // Striped cloth hanging from the counter edge
  for (let i = 0; i < Math.floor(w / 18); i++) {
    c.fillStyle = i % 2 ? '#fff3dd' : p.accent;
    c.fillRect(x + 4 + i * 18, y + 14, 18, 12);
  }
}

function crate(c, x, y, w, h) {
  c.fillStyle = '#a97a4c'; c.fillRect(x, y, w, h);
  c.strokeStyle = 'rgba(70,45,25,0.65)'; c.lineWidth = 2.4;
  c.strokeRect(x + 1, y + 1, w - 2, h - 2);
  line(c, x, y + h / 2, x + w, y + h / 2, 'rgba(70,45,25,0.5)', 2);
  line(c, x, y, x + w, y + h, 'rgba(70,45,25,0.35)', 2);
  line(c, x + w, y, x, y + h, 'rgba(70,45,25,0.35)', 2);
}

function drawCat(c, x, y) {
  // Sitting cat, tail curled round its paws
  ellipse(c, x, y + 8, 17, 14, '#3a3a52');
  circle(c, x, y - 10, 12, '#3a3a52');
  poly(c, [[x - 11, y - 16], [x - 8, y - 28], [x - 2, y - 18]], '#3a3a52');
  poly(c, [[x + 11, y - 16], [x + 8, y - 28], [x + 2, y - 18]], '#3a3a52');
  poly(c, [[x - 9, y - 18], [x - 7.5, y - 25], [x - 4, y - 18]], '#ff8fab');
  poly(c, [[x + 9, y - 18], [x + 7.5, y - 25], [x + 4, y - 18]], '#ff8fab');
  circle(c, x - 4.5, y - 11, 2, '#ffd166');
  circle(c, x + 4.5, y - 11, 2, '#ffd166');
  poly(c, [[x - 2, y - 6], [x + 2, y - 6], [x, y - 3.4]], '#ff8fab');
  c.beginPath(); c.arc(x + 14, y + 14, 12, Math.PI * 0.9, Math.PI * 1.9);
  c.strokeStyle = '#3a3a52'; c.lineWidth = 6; c.lineCap = 'round'; c.stroke();
  ellipse(c, x - 8, y + 21, 6, 3.4, '#3a3a52');
  ellipse(c, x + 8, y + 21, 6, 3.4, '#3a3a52');
  // Collar bell
  c.beginPath(); c.arc(x, y - 1, 8, Math.PI * 0.15, Math.PI * 0.85);
  c.strokeStyle = '#e5484d'; c.lineWidth = 3.4; c.stroke();
  circle(c, x, y + 6, 3.2, '#ffd166');
}

function flowerPot(c, x, y, col) {
  poly(c, [[x - 15, y], [x + 15, y], [x + 10, y + 24], [x - 10, y + 24]], '#c96f4a');
  c.fillStyle = '#a85638'; c.fillRect(x - 16, y - 5, 32, 7);
  for (const [dx, dy] of [[-11, -14], [0, -20], [11, -14], [-6, -8], [7, -9]]) {
    line(c, x, y - 4, x + dx, y + dy, '#4e9b5f', 2.4);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      circle(c, x + dx + Math.cos(a) * 5, y + dy + Math.sin(a) * 5, 4.2, col);
    }
    circle(c, x + dx, y + dy, 3.4, '#fff3c4');
  }
  ellipse(c, x - 13, y - 6, 8, 4, '#67b877', -0.6);
  ellipse(c, x + 13, y - 6, 8, 4, '#4e9b5f', 0.6);
}

function person(c, x, y, coat, skin, s) {
  // Head, hair bun, coat, legs, basket
  circle(c, x, y - 62 * s, 11 * s, skin);
  c.beginPath(); c.arc(x, y - 65 * s, 11.5 * s, Math.PI, Math.PI * 2);
  c.fillStyle = '#43302a'; c.fill();
  circle(c, x + 10 * s, y - 72 * s, 5 * s, '#43302a');
  poly(c, [[x - 13 * s, y], [x - 9 * s, y - 50 * s], [x + 9 * s, y - 50 * s], [x + 13 * s, y]], coat);
  rr(c, x - 3 * s, y - 50 * s, 6 * s, 34 * s, 3 * s); c.fillStyle = 'rgba(255,255,255,0.35)'; c.fill();
  line(c, x - 6 * s, y, x - 7 * s, y + 16 * s, '#43302a', 6 * s);
  line(c, x + 6 * s, y, x + 8 * s, y + 16 * s, '#43302a', 6 * s);
  line(c, x - 9 * s, y - 44 * s, x - 20 * s, y - 22 * s, coat, 7 * s);
  // Basket with greens
  poly(c, [[x - 32 * s, y - 24 * s], [x - 10 * s, y - 24 * s], [x - 14 * s, y - 6 * s], [x - 28 * s, y - 6 * s]], '#b98a4c');
  circle(c, x - 26 * s, y - 27 * s, 6 * s, '#67b877');
  circle(c, x - 16 * s, y - 28 * s, 6 * s, '#4e9b5f');
  circle(c, x - 21 * s, y - 31 * s, 5 * s, '#ff8fab');
}

function bunting(c, x1, y1, x2, y2, p) {
  c.beginPath(); c.moveTo(x1, y1);
  c.quadraticCurveTo((x1 + x2) / 2, y1 + 52, x2, y2);
  c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 1.8; c.stroke();
  const cols = [p.accent, '#ffd166', p.accent2, '#ff8fab'];
  for (let i = 0; i < 7; i++) {
    const t = (i + 0.5) / 7;
    const x = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * ((x1 + x2) / 2) + t * t * x2;
    const y = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * (y1 + 52) + t * t * y2;
    poly(c, [[x - 10, y], [x + 10, y], [x, y + 20]], cols[i % cols.length]);
  }
}
