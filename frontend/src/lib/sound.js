// Tiny synthesized sound effects (no audio files). Only plays after a user gesture.
let ctx = null;
const KEY = 'replay:sound';

export function isSoundOn() {
  try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; }
}
export function setSoundOn(on) {
  try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* ignore */ }
}

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

/** One "blup": a short sine that drops in pitch, like a bubble bursting. */
function blup(ac, at, freq, vol) {
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, at);
  osc.frequency.exponentialRampToValueAtTime(freq * 0.32, at + 0.09);
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(vol, at + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.12);
  osc.connect(gain).connect(ac.destination);
  osc.start(at); osc.stop(at + 0.14);
}

/** Bubble pop: "blup-blup". `size` (0..1) lowers the pitch for bigger bubbles. */
export function playPop(size = 0.5) {
  if (!isSoundOn()) return;
  const ac = audio(); if (!ac) return;
  const base = 820 - size * 380 + Math.random() * 120;
  const t = ac.currentTime;
  blup(ac, t, base, 0.22);
  blup(ac, t + 0.075, base * 1.35, 0.12);
}
