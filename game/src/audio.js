// Embergarden — audio: tiny synthesized blips from the Web Audio API.
// No sound files, no network; the game stays silent until the player
// interacts, which is when browsers allow audio to start.

let ctx = null;

function audio() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      return null;
    }
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function blip(freq, dur, type = 'sine', gain = 0.08, slideTo = null) {
  const ac = audio();
  if (!ac) return;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  g.gain.setValueAtTime(gain, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
  osc.connect(g);
  g.connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + dur);
}

export const sounds = {
  plant() { blip(320, 0.12, 'triangle', 0.09, 520); },
  water() { blip(700, 0.25, 'sine', 0.06, 240); },
  coin() { blip(880, 0.1, 'square', 0.05); setTimeout(() => blip(1320, 0.14, 'square', 0.05), 70); },
  pull() { blip(220, 0.1, 'sawtooth', 0.05, 140); },
  select() { blip(520, 0.06, 'triangle', 0.06); },
  day() { blip(440, 0.15, 'triangle', 0.07, 660); },
  start() { blip(523, 0.12, 'triangle', 0.08); setTimeout(() => blip(659, 0.12, 'triangle', 0.08), 100); setTimeout(() => blip(784, 0.2, 'triangle', 0.08), 200); },
};
