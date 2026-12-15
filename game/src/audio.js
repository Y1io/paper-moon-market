// Tiny WebAudio synth: every sound is generated, no audio files.
let ctx = null;
let muted = false;

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, at, dur, type = 'sine', gain = 0.12) {
  const ac = ensure();
  if (!ac || muted) return;
  const t = ac.currentTime + at;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

// A bright two-note chime, rising with the combo.
export function playFound(combo = 1) {
  const base = 660 * Math.pow(1.059, Math.min(combo - 1, 8));
  tone(base, 0, 0.18, 'sine', 0.14);
  tone(base * 1.5, 0.07, 0.28, 'sine', 0.12);
  tone(base * 2, 0.14, 0.32, 'triangle', 0.06);
}

export function playMiss() {
  tone(196, 0, 0.22, 'triangle', 0.1);
  tone(147, 0.05, 0.3, 'triangle', 0.09);
}

export function playHint() {
  tone(1175, 0, 0.16, 'sine', 0.08);
  tone(1568, 0.1, 0.22, 'sine', 0.07);
}

export function playClick() { tone(880, 0, 0.07, 'triangle', 0.05); }

export function playWin() {
  [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.11, 0.34, 'triangle', 0.11));
}

export function playLose() {
  [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.16, 0.34, 'triangle', 0.1));
}

// Soft paper-and-bells ambience, started on first interaction.
let ambienceTimer = null;
export function startAmbience() {
  if (ambienceTimer || muted) return;
  const notes = [523, 587, 659, 784, 880];
  ambienceTimer = setInterval(() => {
    if (!muted && Math.random() < 0.75) {
      tone(notes[Math.floor(Math.random() * notes.length)], 0, 1.6, 'sine', 0.018);
    }
  }, 2400);
}
