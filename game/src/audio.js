// Tiny WebAudio synth: every sound is a few oscillators, no audio files.
// Sounds only start after the player's first click or keypress, as
// browsers require a gesture before an AudioContext may run.

let ctx = null;

export function unlockAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
}

function tone(freq, delay, dur, type = 'sine', gain = 0.08) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  plant() { tone(320, 0, 0.09, 'triangle'); tone(210, 0.05, 0.1, 'triangle'); },
  water() { tone(700, 0, 0.16, 'sine', 0.05); tone(520, 0.07, 0.16, 'sine', 0.05); tone(880, 0.13, 0.1, 'sine', 0.04); },
  harvest() { tone(523, 0, 0.09, 'triangle'); tone(659, 0.07, 0.09, 'triangle'); tone(784, 0.14, 0.14, 'triangle'); },
  coin() { tone(988, 0, 0.08, 'square', 0.05); tone(1319, 0.07, 0.16, 'square', 0.05); },
  spray() { tone(1200, 0, 0.05, 'sawtooth', 0.03); tone(1000, 0.05, 0.05, 'sawtooth', 0.03); },
  thud() { tone(140, 0, 0.12, 'sine', 0.1); },
  error() { tone(180, 0, 0.14, 'square', 0.05); },
  dawn() { tone(392, 0, 0.12, 'sine', 0.05); tone(523, 0.1, 0.12, 'sine', 0.05); tone(659, 0.2, 0.2, 'sine', 0.05); },
};
