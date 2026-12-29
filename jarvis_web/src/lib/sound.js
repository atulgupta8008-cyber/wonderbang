// Every sound is made on the spot; there are no audio files. In a town with no air, all of it goes quiet.
let ctx, out, muffle, air = 1, on = true, hum;
const KEY = 'wonderbang.sound';
try { on = localStorage.getItem(KEY) !== 'off'; } catch { /* default to on */ }
export const soundOn = () => on;

function wake() { // browsers only allow sound after a tap or key press
  if (typeof window === 'undefined' || !on) return null;
  if (!ctx) {
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return null;
    ctx = new A(); out = ctx.createGain(); muffle = ctx.createBiquadFilter(); muffle.type = 'lowpass'; muffle.frequency.value = 9000;
    const soft = ctx.createDynamicsCompressor(); muffle.connect(out); out.connect(soft); soft.connect(ctx.destination); out.gain.value = 0.5; ambience(); setAir(air);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
export function arm() { const go = () => wake(); window.addEventListener('pointerdown', go); window.addEventListener('keydown', go); return () => { window.removeEventListener('pointerdown', go); window.removeEventListener('keydown', go); }; }
export function setSound(v) { on = v; try { localStorage.setItem(KEY, v ? 'on' : 'off'); } catch { /* not saved */ } if (v) wake(); if (ctx) out.gain.setTargetAtTime(v ? 0.5 : 0, ctx.currentTime, 0.05); }
export function hush(v) { if (ctx) out.gain.setTargetAtTime(v || !on ? 0 : 0.5, ctx.currentTime, 0.15); }
/** The town's own sounds pass through its air: none in a vacuum, dull and heavy when it's thick. */
export function setAir(a) { air = a; if (!ctx) return; muffle.frequency.setTargetAtTime(a > 20 ? 600 : 9000, ctx.currentTime, 0.4); if (hum) hum.gain.setTargetAtTime(Math.min(1, a) * 0.05, ctx.currentTime, 0.25); }

let hiss = null;
const noise = () => { if (!hiss) { hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const s = ctx.createBufferSource(); s.buffer = hiss; s.loop = true; return s; };
function ambience() {
  const n = noise(), f = ctx.createBiquadFilter(); hum = ctx.createGain(); f.type = 'lowpass'; f.frequency.value = 220; hum.gain.value = 0.05; n.connect(f); f.connect(hum); hum.connect(muffle); n.start();
  const bird = () => { if (on && air > 0.5 && air < 20 && !document.hidden && ctx.state === 'running') { const t = ctx.currentTime, k = 1 + Math.floor(Math.random() * 3); for (let i = 0; i < k; i++) tone(2400 + Math.random() * 900, 0.07, { to: 3200 + Math.random() * 600, vol: 0.018, at: t + i * 0.11, dest: muffle }); } setTimeout(bird, 1800 + Math.random() * 4200); };
  bird();
}
export function tone(f, dur, { to, type = 'sine', vol = 0.2, at, dest = out } = {}) { const t = at ?? ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.02); }
export function burst(dur, { type = 'bandpass', from = 1200, to = 300, vol = 0.3, q = 0.8, dest = out, swell = 0.004, at } = {}) { const t = at ?? ctx.currentTime, n = noise(), f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + swell); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); n.connect(f); f.connect(g); g.connect(dest); n.start(t); n.stop(t + dur + 0.02); }

let lastHit = 0;
const SOUNDS = {
  crack: () => { burst(0.09, { from: 5200, to: 1800, vol: 0.5, q: 1.4 }); [3100, 4300, 5200].forEach((f, i) => tone(f, 0.16 + i * 0.05, { vol: 0.05, at: ctx.currentTime + i * 0.025 })); tone(150, 0.3, { to: 45, vol: 0.5 }); },
  mend: () => tone(500, 0.16, { to: 900, vol: 0.12 }),
  hit: ({ hit }) => { const t = performance.now(); if (t - lastHit < 45 || air < 0.02) return; lastHit = t; const v = Math.min(0.3, hit * 0.012); tone(170 - Math.min(90, hit * 3), 0.14, { to: 50, vol: v, dest: muffle }); burst(0.07, { from: 900, to: 260, vol: v * 0.7, dest: muffle }); },
  poke: () => tone(260, 0.16, { to: 620, vol: 0.16, type: 'triangle' }),
  skid: () => air > 0.02 && burst(0.5, { from: 2600, to: 1500, vol: 0.1, q: 7, dest: muffle }),
  rewind: (d) => { burst(d, { from: 300, to: 3800, vol: 0.16, q: 3, swell: d * 0.8 }); tone(110, d, { to: 880, vol: 0.09, type: 'sawtooth' }); },
  jolt: () => { burst(1.6, { type: 'lowpass', from: 1600, to: 60, vol: 0.9 }); tone(90, 1.2, { to: 26, vol: 0.7 }); },
  quake: () => burst(3, { type: 'lowpass', from: 160, to: 50, vol: 0.9, swell: 0.5 }),
  gust: () => burst(3.6, { from: 400, to: 900, vol: 0.3, q: 1.5, swell: 1.4 }),
  snap: () => tone(700, 0.2, { to: 90, vol: 0.25, type: 'triangle' }),
  freeze: () => [2100, 2800, 3500].forEach((f, i) => tone(f, 0.5, { vol: 0.05, at: ctx.currentTime + i * 0.07 })),
  ring: ({ loud }) => { if (loud < 0.005) return; const v = Math.min(0.5, 0.2 * loud ** 0.45); [660, 1320, 1980, 2790].forEach((f, i) => tone(f, 1.8 / (i + 1), { vol: v / (i + 1) })); },
  stamp: () => { tone(120, 0.12, { to: 55, vol: 0.5 }); burst(0.06, { from: 1800, to: 500, vol: 0.25 }); },
  paper: () => burst(0.5, { from: 2400, to: 5200, vol: 0.12, q: 0.6, swell: 0.15 }),
  puff: () => { burst(0.35, { from: 300, to: 1500, vol: 0.3, q: 0.7, swell: 0.2 }); tone(190, 0.34, { to: 760, vol: 0.2, type: 'triangle' }); },
  bump: ({ kick }) => { if (air < 0.02) return; const v = Math.min(0.3, 0.06 + kick * 0.02); tone(210, 0.2, { to: 90, vol: v, type: 'triangle', dest: muffle }); },
  pet: () => { const f = 380 + Math.random() * 240; tone(f, 0.12, { to: f * 1.6, vol: 0.14, type: 'triangle' }); tone(f * 1.5, 0.14, { to: f * 1.2, vol: 0.12, type: 'triangle', at: ctx.currentTime + 0.12 }); },
  lift: () => tone(180, 0.18, { to: 420, vol: 0.14, type: 'triangle' }),
  eat: () => [0, 0.11, 0.22].forEach((d) => tone(240, 0.07, { to: 120, vol: 0.22, type: 'square', at: ctx.currentTime + d })),
  say: ({ thing }) => { if (air < 0.02 || !thing.says) return; const [a, b, d] = thing.says; tone(a, d, { to: b, vol: 0.12, type: 'sawtooth', dest: muffle }); },
  boom: ({ small } = {}) => { burst(small ? 0.7 : 1.5, { type: 'lowpass', from: 2400, to: 50, vol: small ? 0.5 : 0.95 }); tone(120, 0.9, { to: 24, vol: 0.8 }); },
  launch: () => burst(5.5, { type: 'lowpass', from: 300, to: 1400, vol: 0.55, swell: 0.6 }),
  pop: () => { tone(900, 0.07, { to: 200, vol: 0.3 }); burst(0.08, { from: 3000, to: 900, vol: 0.3 }); },
  gulp: () => tone(420, 0.2, { to: 60, vol: 0.16 }),
  scribble: () => burst(0.05, { from: 3600, to: 2400, vol: 0.05, q: 1.5 }),
  solved: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.4, { vol: 0.14, type: 'triangle', at: ctx.currentTime + i * 0.09 })),
  wrong: () => { tone(220, 0.3, { to: 140, vol: 0.2, type: 'square' }); },
};
/** The sound desk, once the browser lets us use it. Null until then. */
export const deck = () => (on && ctx && ctx.state === 'running' ? { ctx, out } : null);
export function play(name, data) { if (!on || !ctx || ctx.state !== 'running') return; SOUNDS[name]?.(data); }
