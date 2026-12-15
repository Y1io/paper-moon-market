// Paper Moon Market — a spot-the-difference game in three postcards.
// Click a difference on either picture (or aim with the arrow keys and
// press Enter). Find them all before the lanterns burn down.
import { LEVELS, PANEL_W, PANEL_H, diffById, paintScene } from './scenes.js';
import { playFound, playMiss, playHint, playClick, playWin, playLose, setMuted, isMuted, startAmbience } from './audio.js';

const W = 1280, H = 720;
const PANEL_Y = 104;
const PANEL_X = [34, 666];
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');

const state = {
  mode: 'intro',           // intro | playing | paused | won | lost
  levelIndex: 0,
  found: new Set(),
  foundAt: new Map(),
  score: 0, combo: 0, bestCombo: 0, mistakes: 0, hintsLeft: 3,
  timeLeft: 180, lastTick: performance.now(),
  cursor: { side: 0, x: 290, y: 250, visible: false },
  keys: { side: 0, x: 290, y: 250, active: false },
  magnifier: false,
  hint: null,              // { id, until }
  toast: '', toastUntil: 0,
  particles: [], floaters: [], shakeUntil: 0, shakeSide: 0,
  panels: [null, null],
  totalScore: 0,
};

function level() { return LEVELS[state.levelIndex]; }
function remaining() { return level().diffs.length - state.found.size; }

function renderPanels() {
  state.panels = [0, 1].map((side) => {
    const c = document.createElement('canvas');
    c.width = PANEL_W * 2; c.height = PANEL_H * 2;
    const g = c.getContext('2d');
    g.scale(2, 2);
    paintScene(g, level(), side);
    return c;
  });
}

function startLevel(index, keepScore = false) {
  state.levelIndex = index;
  state.found = new Set();
  state.foundAt = new Map();
  state.combo = 0; state.mistakes = 0;
  state.hintsLeft = level().hints;
  state.timeLeft = level().seconds;
  state.hint = null; state.particles = []; state.floaters = [];
  if (!keepScore) { state.score = 0; state.totalScore = 0; state.bestCombo = 0; }
  state.mode = 'playing';
  renderPanels();
  announce(`${level().name}. Find ${level().diffs.length} differences.`);
  toast(`${level().name} — find ${level().diffs.length} differences!`);
}

function announce(text) { statusEl.textContent = text; }
function toast(text, ms = 2600) {
  state.toast = text;
  state.toastUntil = performance.now() + ms;
}

// ---------- marking a difference ----------
function mark(side, x, y) {
  if (state.mode !== 'playing') return;
  startAmbience();
  const hit = level().diffs
    .filter((id) => !state.found.has(id))
    .map(diffById)
    .find((d) => Math.hypot(d.x - x, d.y - y) <= d.r);
  if (hit) {
    state.found.add(hit.id);
    state.foundAt.set(hit.id, performance.now());
    state.combo += 1;
    state.bestCombo = Math.max(state.bestCombo, state.combo);
    const points = 100 + (state.combo - 1) * 25;
    state.score += points;
    playFound(state.combo);
    burst(side, hit.x, hit.y);
    burst(1 - side, hit.x, hit.y);
    state.floaters.push({ side, x: hit.x, y: hit.y - 34, text: `+${points}`, born: performance.now() });
    toast(`Found: ${hit.label}. ${remaining()} to go.`);
    announce(`Found ${hit.label}. ${remaining()} remaining.`);
    if (remaining() === 0) winLevel();
  } else {
    // Clicking an already-found spot is free; anywhere else costs time.
    const already = [...state.found].map(diffById)
      .some((d) => Math.hypot(d.x - x, d.y - y) <= d.r);
    if (already) { toast('You already found that one.'); return; }
    state.mistakes += 1;
    state.combo = 0;
    state.timeLeft = Math.max(0, state.timeLeft - 5);
    state.shakeUntil = performance.now() + 320;
    state.shakeSide = side;
    playMiss();
    state.floaters.push({ side, x, y: y - 18, text: '−5s', born: performance.now(), bad: true });
    toast(state.mistakes >= 5 ? 'Too many wrong guesses!' : 'Not a difference — minus five seconds.');
    if (state.mistakes >= 5 || state.timeLeft <= 0) loseLevel();
  }
}

function winLevel() {
  const bonus = Math.round(state.timeLeft) * 10;
  state.score += bonus;
  state.totalScore = state.score;
  state.mode = 'won';
  playWin();
  for (let i = 0; i < 90; i++) {
    state.particles.push({
      x: Math.random() * W, y: -10 - Math.random() * 160,
      vx: (Math.random() - 0.5) * 40, vy: 90 + Math.random() * 130,
      r: 3 + Math.random() * 4, born: performance.now(), life: 2600,
      col: ['#ffd166', '#ff7a6b', '#3fd0c9', '#ff8fab'][i % 4], screen: true,
    });
  }
  announce(`Level complete. Score ${state.score}.`);
}

function loseLevel() {
  state.mode = 'lost';
  playLose();
  announce('Out of time. The unfound differences are circled.');
}

function useHint() {
  if (state.mode !== 'playing' || state.hintsLeft <= 0) return;
  const left = level().diffs.filter((id) => !state.found.has(id));
  if (!left.length) return;
  state.hintsLeft -= 1;
  state.score = Math.max(0, state.score - 150);
  state.combo = 0;
  state.hint = { id: left[Math.floor(Math.random() * left.length)], until: performance.now() + 2600 };
  playHint();
  toast('A lantern glows near one difference… (−150)');
}

function burst(side, x, y) {
  const cols = ['#ffd166', '#ff7a6b', '#3fd0c9', '#ffffff'];
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2;
    state.particles.push({
      side, x, y, vx: Math.cos(a) * (40 + Math.random() * 80),
      vy: Math.sin(a) * (40 + Math.random() * 80) - 30,
      r: 2 + Math.random() * 3, born: performance.now(), life: 750,
      col: cols[i % cols.length],
    });
  }
}

// ---------- input ----------
function toLogical(event) {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / W, rect.height / H);
  const ox = (rect.width - W * scale) / 2, oy = (rect.height - H * scale) / 2;
  return {
    x: (event.clientX - rect.left - ox) / scale,
    y: (event.clientY - rect.top - oy) / scale,
  };
}
function panelAt(x, y) {
  for (let side = 0; side < 2; side++) {
    if (x >= PANEL_X[side] && x < PANEL_X[side] + PANEL_W && y >= PANEL_Y && y < PANEL_Y + PANEL_H) {
      return { side, x: x - PANEL_X[side], y: y - PANEL_Y };
    }
  }
  return null;
}

const buttons = [];
function button(id, x, y, w, h, label, action, opts = {}) {
  buttons.push({ id, x, y, w, h, label, action, ...opts });
}

canvas.addEventListener('pointermove', (e) => {
  const p = toLogical(e);
  const hit = panelAt(p.x, p.y);
  if (hit) { state.cursor = { ...hit, visible: true }; state.keys.active = false; }
  else state.cursor.visible = false;
  canvas.style.cursor = buttons.some((b) => inRect(p, b)) ? 'pointer' : 'crosshair';
});
canvas.addEventListener('pointerdown', (e) => {
  canvas.focus();
  const p = toLogical(e);
  const b = [...buttons].reverse().find((btn) => inRect(p, btn));
  if (b) { playClick(); b.action(); return; }
  if (state.mode === 'intro') { startLevel(state.levelIndex); return; }
  const hit = panelAt(p.x, p.y);
  if (hit) mark(hit.side, hit.x, hit.y);
});
function inRect(p, r) { return p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h; }

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  startAmbience();
  if (state.mode === 'intro' && (k === 'enter' || k === ' ')) { startLevel(state.levelIndex); return; }
  if (k === 'h') useHint();
  else if (k === 'z') { state.magnifier = !state.magnifier; toast(state.magnifier ? 'Magnifier on — it follows your cursor.' : 'Magnifier off.'); }
  else if (k === 'm') setMuted(!isMuted());
  else if (k === 'p' || k === 'escape') togglePause();
  else if (k === 'r') startLevel(state.levelIndex, state.levelIndex > 0);
  else if (['1', '2', '3'].includes(k)) startLevel(Number(k) - 1);
  else if (k === 'tab') { e.preventDefault(); state.keys.side = 1 - state.keys.side; state.keys.active = true; }
  else if (k.startsWith('arrow')) {
    const step = e.shiftKey ? 3 : 14;
    state.keys.active = true;
    if (k === 'arrowleft') state.keys.x -= step;
    if (k === 'arrowright') state.keys.x += step;
    if (k === 'arrowup') state.keys.y -= step;
    if (k === 'arrowdown') state.keys.y += step;
    state.keys.x = clamp(state.keys.x, 8, PANEL_W - 8);
    state.keys.y = clamp(state.keys.y, 8, PANEL_H - 8);
  } else if (k === 'enter' || k === ' ') {
    if (state.mode === 'won') nextLevel();
    else if (state.mode === 'lost') startLevel(state.levelIndex, state.levelIndex > 0);
    else mark(state.keys.side, state.keys.x, state.keys.y);
  }
});
function togglePause() {
  if (state.mode === 'playing') state.mode = 'paused';
  else if (state.mode === 'paused') state.mode = 'playing';
}
function nextLevel() {
  if (state.levelIndex < LEVELS.length - 1) startLevel(state.levelIndex + 1, true);
  else startLevel(0);
}
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// ---------- drawing ----------
function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function text(str, x, y, size, col, align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px "Segoe UI", system-ui, sans-serif`;
  ctx.fillStyle = col; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
function fmtTime(s) {
  s = Math.max(0, Math.ceil(s));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function draw(now) {
  buttons.length = 0;
  // Backdrop: deep indigo paper with a faint star field
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#1b1533'); bg.addColorStop(1, '#2a1e47');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255,244,200,0.5)';
  for (let i = 0; i < 70; i++) {
    const x = (i * 173) % W, y = (i * 97) % H;
    ctx.beginPath(); ctx.arc(x, y, i % 5 === 0 ? 1.8 : 1, 0, Math.PI * 2); ctx.fill();
  }

  drawHeader(now);
  for (let side = 0; side < 2; side++) drawPanel(side, now);
  drawBottom(now);
  drawParticles(now);
  if (state.mode === 'intro') drawIntro();
  if (state.mode === 'paused') drawOverlay('Paused', 'The lanterns wait for you.', [['Resume (P)', togglePause]]);
  if (state.mode === 'won') drawWin();
  if (state.mode === 'lost') drawLose();
}

function drawHeader(now) {
  text('Paper Moon Market', 36, 34, 34, '#fff3d6', 'left', 800);
  text(level().sub, 38, 66, 16, '#c9b8e8', 'left', 600);

  // The remaining counter: big, centred, impossible to miss
  const cx = W / 2;
  rr(cx - 150, 8, 300, 82, 36);
  ctx.fillStyle = 'rgba(255,209,102,0.14)'; ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.4; ctx.stroke();
  const pulse = 1 + Math.sin(now / 380) * 0.03;
  ctx.save(); ctx.translate(cx - 62, 42); ctx.scale(pulse, pulse);
  text(String(remaining()), 0, 2, 52, '#ffd166', 'center', 900);
  ctx.restore();
  text(remaining() === 1 ? 'difference' : 'differences', cx + 6, 32, 17, '#fff3d6', 'left', 700);
  text('left to find', cx + 6, 54, 17, '#ffd166', 'left', 700);
  // Found pips under the pill
  const total = level().diffs.length;
  for (let i = 0; i < total; i++) {
    const x = cx - ((total - 1) * 22) / 2 + i * 22;
    ctx.beginPath(); ctx.arc(x, 78, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = i < state.found.size ? '#3fd0c9' : 'rgba(255,255,255,0.22)';
    ctx.fill();
    if (i < state.found.size) text('✓', x, 79, 9, '#123', 'center', 900);
  }

  // Score, combo, timer, hearts on the right
  text(`Score ${state.score}`, W - 36, 28, 24, '#ffffff', 'right', 800);
  if (state.combo >= 2) text(`Combo ×${state.combo}`, W - 36, 54, 17, '#3fd0c9', 'right', 800);
  const urgent = state.timeLeft <= 30 && state.mode === 'playing';
  text(`⏱ ${fmtTime(state.timeLeft)}`, W - 196, 28, 24, urgent ? '#ff7a6b' : '#ffe9b8', 'right', 800);
  // Timer bar
  rr(W - 330, 44, 134, 8, 4); ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fill();
  const frac = clamp(state.timeLeft / level().seconds, 0, 1);
  rr(W - 330, 44, 134 * frac, 8, 4);
  ctx.fillStyle = urgent ? '#ff7a6b' : '#ffd166'; ctx.fill();
  for (let i = 0; i < 5; i++) {
    text(i < 5 - state.mistakes ? '♥' : '♡', W - 300 + i * 26, 70, 20,
         i < 5 - state.mistakes ? '#ff8fab' : 'rgba(255,255,255,0.3)', 'center', 800);
  }
  text('mistakes', W - 36, 70, 13, '#c9b8e8', 'right', 600);
}

function drawPanel(side, now) {
  const x0 = PANEL_X[side];
  let shakeX = 0;
  if (now < state.shakeUntil && state.shakeSide === side) {
    shakeX = Math.sin(now / 18) * 5 * ((state.shakeUntil - now) / 320);
  }
  // Postcard frame
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8;
  rr(x0 - 8 + shakeX, PANEL_Y - 8, PANEL_W + 16, PANEL_H + 16, 18);
  ctx.fillStyle = '#fdf6e3'; ctx.fill();
  ctx.restore();
  ctx.save();
  rr(x0 + shakeX, PANEL_Y, PANEL_W, PANEL_H, 12); ctx.clip();
  ctx.drawImage(state.panels[side], x0 + shakeX, PANEL_Y, PANEL_W, PANEL_H);
  // Lantern flicker
  const flick = 0.05 + Math.sin(now / 240 + side) * 0.02;
  ctx.fillStyle = `rgba(255,190,90,${flick})`;
  ctx.fillRect(x0 + shakeX, PANEL_Y, PANEL_W, PANEL_H);

  // Hint glow
  if (state.hint && now < state.hint.until) {
    const d = diffById(state.hint.id);
    const t = (now % 900) / 900;
    for (const [r, a] of [[34 + t * 30, 0.8 * (1 - t)], [40, 0.9]]) {
      ctx.beginPath(); ctx.arc(x0 + shakeX + d.x, PANEL_Y + d.y, r, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255,209,102,${a})`; ctx.lineWidth = 4; ctx.stroke();
    }
    text('✦', x0 + shakeX + d.x, PANEL_Y + d.y - 52, 26, '#ffd166', 'center', 900);
  }

  // Found markers on both copies
  for (const id of state.found) {
    const d = diffById(id);
    const age = now - (state.foundAt.get(id) || 0);
    const pop = age < 280 ? 1 + Math.sin((age / 280) * Math.PI) * 0.45 : 1;
    const r = Math.max(24, d.r - 4) * pop;
    ctx.beginPath(); ctx.arc(x0 + shakeX + d.x, PANEL_Y + d.y, r, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(63,208,201,0.16)'; ctx.fill();
    ctx.strokeStyle = '#2ee6a8'; ctx.lineWidth = 4.5; ctx.stroke();
    ctx.beginPath(); ctx.arc(x0 + shakeX + d.x, PANEL_Y + d.y, r + 5, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2; ctx.stroke();
    // Check badge
    const bx = x0 + shakeX + d.x + r * 0.72, by = PANEL_Y + d.y - r * 0.72;
    ctx.beginPath(); ctx.arc(bx, by, 11, 0, Math.PI * 2);
    ctx.fillStyle = '#2ee6a8'; ctx.fill();
    text('✓', bx, by + 1, 14, '#0b2e2a', 'center', 900);
  }

  // On a loss, reveal what was missed in amber
  if (state.mode === 'lost') {
    for (const id of level().diffs) {
      if (state.found.has(id)) continue;
      const d = diffById(id);
      ctx.beginPath(); ctx.arc(x0 + shakeX + d.x, PANEL_Y + d.y, Math.max(24, d.r - 4), 0, Math.PI * 2);
      ctx.strokeStyle = '#ffb703'; ctx.lineWidth = 4; ctx.setLineDash([8, 6]); ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  ctx.restore();

  // Original / copy tag
  rr(x0 + 14, PANEL_Y + 12, side === 0 ? 104 : 118, 30, 15);
  ctx.fillStyle = 'rgba(20,14,40,0.72)'; ctx.fill();
  text(side === 0 ? 'ORIGINAL' : 'THE COPY', x0 + 14 + (side === 0 ? 52 : 59), PANEL_Y + 28, 14, '#ffe9b8', 'center', 800);

  // Aim ring: mouse cursor or keyboard crosshair
  const aim = state.keys.active
    ? (state.keys.side === side ? state.keys : null)
    : (state.cursor.visible && state.cursor.side === side ? state.cursor : null);
  if (aim && state.mode === 'playing') {
    const ax = x0 + aim.x, ay = PANEL_Y + aim.y;
    if (state.magnifier && !state.keys.active) drawMagnifier(side, aim, ax, ay);
    ctx.beginPath(); ctx.arc(ax, ay, 17, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.beginPath(); ctx.arc(ax, ay, 19.5, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(20,14,40,0.55)'; ctx.lineWidth = 1.4; ctx.stroke();
    for (const [dx, dy] of [[0, -24], [0, 24], [-24, 0], [24, 0]]) {
      ctx.beginPath();
      ctx.moveTo(ax + dx * 0.72, ay + dy * 0.72);
      ctx.lineTo(ax + dx, ay + dy);
      ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 2.6; ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(ax, ay, 2.6, 0, Math.PI * 2);
    ctx.fillStyle = '#ffd166'; ctx.fill();
  }
}

function drawMagnifier(side, aim, ax, ay) {
  const R = 96, zoom = 2.2;
  ctx.save();
  ctx.beginPath(); ctx.arc(ax, ay, R, 0, Math.PI * 2); ctx.clip();
  ctx.drawImage(state.panels[side],
    (aim.x - R / zoom) * 2, (aim.y - R / zoom) * 2, (R * 2 / zoom) * 2, (R * 2 / zoom) * 2,
    ax - R, ay - R, R * 2, R * 2);
  ctx.restore();
  ctx.beginPath(); ctx.arc(ax, ay, R, 0, Math.PI * 2);
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 5; ctx.stroke();
  ctx.beginPath(); ctx.arc(ax, ay, R + 4, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(20,14,40,0.6)'; ctx.lineWidth = 2; ctx.stroke();
  // Handle
  ctx.beginPath();
  ctx.moveTo(ax + R * 0.72, ay + R * 0.72);
  ctx.lineTo(ax + R * 0.72 + 34, ay + R * 0.72 + 34);
  ctx.strokeStyle = '#8a5a3b'; ctx.lineWidth = 13; ctx.lineCap = 'round'; ctx.stroke();
}

function drawBottom(now) {
  const y = 628;
  const defs = [
    [`💡 Hint (${state.hintsLeft})`, useHint, state.hintsLeft > 0],
    [state.magnifier ? '🔍 Magnifier on' : '🔍 Magnifier (Z)', () => { state.magnifier = !state.magnifier; }, true],
    [state.mode === 'paused' ? '▶ Resume' : '⏸ Pause (P)', togglePause, true],
    ['↺ Restart (R)', () => startLevel(state.levelIndex, state.levelIndex > 0), true],
    [isMuted() ? '🔇 Sound off' : '🔊 Sound (M)', () => setMuted(!isMuted()), true],
  ];
  let x = 36;
  for (const [label, action, enabled] of defs) {
    const w = label.length * 9.4 + 34;
    rr(x, y, w, 46, 23);
    ctx.fillStyle = enabled ? 'rgba(255,243,214,0.13)' : 'rgba(255,255,255,0.05)'; ctx.fill();
    ctx.strokeStyle = enabled ? 'rgba(255,209,102,0.65)' : 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 1.8; ctx.stroke();
    text(label, x + w / 2, y + 24, 17, enabled ? '#fff3d6' : 'rgba(255,255,255,0.4)', 'center', 700);
    if (enabled) button(label, x, y, w, 46, label, action);
    x += w + 14;
  }
  // Level picker
  for (let i = 0; i < LEVELS.length; i++) {
    const lx = W - 36 - (LEVELS.length - i) * 64;
    rr(lx, y, 52, 46, 14);
    ctx.fillStyle = i === state.levelIndex ? '#ffd166' : 'rgba(255,243,214,0.13)'; ctx.fill();
    text(String(i + 1), lx + 26, y + 24, 20, i === state.levelIndex ? '#3a2a10' : '#fff3d6', 'center', 900);
    button(`level${i}`, lx, y, 52, 46, String(i + 1), () => startLevel(i));
  }
  text('level', W - 36 - LEVELS.length * 64 - 8, y + 24, 14, '#c9b8e8', 'right', 600);

  // Toast / instructions line
  const showing = now < state.toastUntil;
  text(showing ? state.toast
               : 'Click a difference on either picture · Arrow keys + Enter to mark · Tab switches picture · H hint · Z magnifier',
       W / 2, 700, showing ? 19 : 15, showing ? '#ffd166' : '#a793cf', 'center', showing ? 800 : 600);
}

function drawParticles(now) {
  state.particles = state.particles.filter((pt) => now - pt.born < pt.life);
  for (const pt of state.particles) {
    const t = (now - pt.born) / 1000;
    const x = pt.screen ? pt.x + pt.vx * t : PANEL_X[pt.side] + pt.x + pt.vx * t;
    const y = pt.screen ? pt.y + pt.vy * t : PANEL_Y + pt.y + pt.vy * t + 130 * t * t;
    ctx.globalAlpha = 1 - (now - pt.born) / pt.life;
    ctx.beginPath(); ctx.arc(x, y, pt.r, 0, Math.PI * 2);
    ctx.fillStyle = pt.col; ctx.fill();
  }
  ctx.globalAlpha = 1;
  state.floaters = state.floaters.filter((f) => now - f.born < 1100);
  for (const f of state.floaters) {
    const t = (now - f.born) / 1100;
    ctx.globalAlpha = 1 - t;
    text(f.text, PANEL_X[f.side] + f.x, PANEL_Y + f.y - t * 44, 24,
         f.bad ? '#ff7a6b' : '#2ee6a8', 'center', 900);
  }
  ctx.globalAlpha = 1;
}

function drawOverlay(title, sub, actions) {
  ctx.fillStyle = 'rgba(16,10,34,0.62)'; ctx.fillRect(0, 0, W, H);
  const w = 560, h = 300, x = (W - w) / 2, y = (H - h) / 2;
  rr(x, y, w, h, 26); ctx.fillStyle = '#fdf6e3'; ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; ctx.stroke();
  text(title, W / 2, y + 66, 42, '#3a2a5e', 'center', 900);
  text(sub, W / 2, y + 112, 19, '#6b5a8e', 'center', 600);
  actions.forEach(([label, action], i) => {
    const bw = 300, bx = (W - bw) / 2, by = y + 150 + i * 62;
    rr(bx, by, bw, 50, 25); ctx.fillStyle = i === 0 ? '#ff7a6b' : '#e8ddc4'; ctx.fill();
    text(label, W / 2, by + 26, 20, i === 0 ? '#ffffff' : '#3a2a5e', 'center', 800);
    button(label, bx, by, bw, 50, label, action);
  });
}

function drawIntro() {
  ctx.fillStyle = 'rgba(16,10,34,0.55)'; ctx.fillRect(0, 0, W, H);
  const w = 640, h = 380, x = (W - w) / 2, y = (H - h) / 2;
  rr(x, y, w, h, 28); ctx.fillStyle = '#fdf6e3'; ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; ctx.stroke();
  text('Paper Moon Market', W / 2, y + 58, 44, '#3a2a5e', 'center', 900);
  text('Two postcards of the same lane — but someone repainted one.', W / 2, y + 102, 18, '#6b5a8e', 'center', 600);
  const lines = [
    '🔍  Click each difference on either picture to circle it.',
    '⏱  Beat the lantern clock; a wrong click costs 5 seconds.',
    '♥  Five mistakes and the market closes.',
    '💡  Hints glow, the magnifier (Z) zooms, combos pay extra.',
    '⌨  Arrow keys aim, Enter marks, Tab switches picture.',
  ];
  lines.forEach((l, i) => text(l, x + 70, y + 150 + i * 34, 18, '#43355f', 'left', 600));
  const bw = 320, bx = (W - bw) / 2, by = y + h - 72;
  rr(bx, by, bw, 52, 26); ctx.fillStyle = '#ff7a6b'; ctx.fill();
  text(`Start — find ${level().diffs.length} differences`, W / 2, by + 27, 20, '#ffffff', 'center', 800);
  button('start', bx, by, bw, 52, 'start', () => startLevel(state.levelIndex));
}

function drawWin() {
  const last = state.levelIndex === LEVELS.length - 1;
  drawOverlay(last ? '🏮 Market Master!' : '✦ Postcard complete!',
    `Score ${state.score} · Best combo ×${state.bestCombo} · ${fmtTime(state.timeLeft)} to spare`,
    last ? [['Play again from Level 1', () => startLevel(0)]]
         : [[`Next: ${LEVELS[state.levelIndex + 1].name} →`, nextLevel],
            ['Replay this level', () => startLevel(state.levelIndex, state.levelIndex > 0)]]);
}
function drawLose() {
  drawOverlay('The lanterns went out',
    `${remaining()} difference${remaining() === 1 ? '' : 's'} stayed hidden — circled in amber behind this card.`,
    [['Try again', () => startLevel(state.levelIndex, state.levelIndex > 0)],
     ['Back to Level 1', () => startLevel(0)]]);
}

// ---------- main loop ----------
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

function frame(now) {
  const dt = Math.min(0.1, (now - state.lastTick) / 1000);
  state.lastTick = now;
  if (state.mode === 'playing' && !shotMode) {
    state.timeLeft -= dt;
    if (state.timeLeft <= 0) { state.timeLeft = 0; loseLevel(); }
  }
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / W, rect.height / H);
  const dpr = canvas.width / rect.width;
  ctx.setTransform(dpr * scale, 0, 0, dpr * scale,
    dpr * (rect.width - W * scale) / 2, dpr * (rect.height - H * scale) / 2);
  draw(now);
  requestAnimationFrame(frame);
}

// ---------- screenshot presets (real game state, frozen clock) ----------
function applyShot(preset) {
  const setups = {
    1: { level: 0, found: ['moon', 'lantern', 'cat'], time: 134, score: 350, mistakes: 1, combo: 2 },
    2: { level: 1, found: ['kite', 'clock', 'door', 'apples'], time: 161, score: 720, mistakes: 1, combo: 3, hint: 'parasol' },
    3: { level: 2, found: ['lantern', 'awning', 'plant', 'flowers', 'boat'], time: 188, score: 1240, mistakes: 0, combo: 4, magnifier: true },
    4: { level: 0, found: null, time: 74, score: 1550, mistakes: 1, combo: 5, won: true },
  };
  const s = setups[preset] || setups[1];
  startLevel(s.level, true);
  const ids = s.found || [...level().diffs];
  for (const id of ids) {
    state.found.add(id);
    state.foundAt.set(id, performance.now() - 2000);
  }
  state.timeLeft = s.time; state.score = s.score;
  state.mistakes = s.mistakes; state.combo = s.combo; state.bestCombo = s.combo;
  state.toastUntil = 0;
  if (s.hint) state.hint = { id: s.hint, until: performance.now() + 60000 };
  if (s.magnifier) {
    state.magnifier = true;
    const d = diffById('clock');
    state.cursor = { side: 1, x: d.x, y: d.y, visible: true };
  } else {
    state.cursor = { side: 0, x: 408, y: 330, visible: true };
  }
  if (s.won) { state.mode = 'won'; state.totalScore = s.score; }
}

renderPanels();
if (shotMode) applyShot(Number(shotMode));
requestAnimationFrame(frame);
canvas.focus();
