// Tiny WebAudio ink sounds: pen scratches, well dips, key chimes. No assets.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensure() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.06, slideTo = null) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  amp.gain.setValueAtTime(gain, ac.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + dur);
}

export const sfx = {
  step() { tone(220 + Math.random() * 60, 0.05, 'triangle', 0.025); },
  ink() { tone(520, 0.09, 'sine', 0.04, 780); },
  well() { tone(330, 0.22, 'sine', 0.07, 660); },
  key() { tone(880, 0.14, 'triangle', 0.07); setTimeout(() => tone(1318, 0.2, 'triangle', 0.07), 90); },
  star() { tone(1046, 0.16, 'sine', 0.06, 1568); },
  thorn() { tone(180, 0.25, 'sawtooth', 0.05, 90); },
  unlock() { [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.07), i * 110)); },
  win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.08), i * 130)); },
  denied() { tone(160, 0.16, 'square', 0.035); },
};
