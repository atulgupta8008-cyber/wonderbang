// The band. Nothing is recorded: it plays live, joins in as you grow, and everything you eat is a note.
import { deck, tone, burst, soundOn } from '../lib/sound.js';

const MAJOR = [0, 2, 4, 5, 7, 9, 11], PENTA = [0, 2, 4, 7, 9];
const hz = (n) => 220 * 2 ** (n / 12);
const deg = (d) => MAJOR[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);
const BASS = ['x..x..x.x..x..x.', 'x...x.x...x.x.x.', 'x.x...x.x.x...xx'], KICK = ['x...x...x...x...', 'x..x..x...x.x...'], ARP = [0, 2, 4, 2, 5, 4, 2, 4];

export function createBand() {
  let place = null, level = 0, on = false, next = 0, step = 0, rate = 1, timer = null, bus = null, filter = null, quiet = false, last = 0, seed = 0;
  const audio = () => { const d = deck(); if (d && !bus) { filter = d.ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 900; bus = d.ctx.createGain(); bus.gain.value = 0; filter.connect(bus); bus.connect(d.out); } return d; };
  const root = () => (place?.key || 0) - 12;
  function tick() {
    const d = audio(); if (!d || !on || !place || !soundOn()) return; const { ctx } = d;
    if (next < ctx.currentTime - 0.2) next = ctx.currentTime + 0.05;
    while (next < ctx.currentTime + 0.14) { play(next, step); const beat = 60 / (place.tempo * rate) / 4; next += beat * (step % 2 ? 0.92 : 1.08); step++; if (step % 4 === 1) last = next - beat; }
  }
  function play(at, s) {
    const i = s % 16, bar = Math.floor(s / 16), chord = place.songs[bar % 4], r = root(), o = { at, dest: filter }, fill = bar % 4 === 3 && i > 11;
    if (KICK[seed % 2][i] === 'x') tone(150, 0.2, { ...o, to: 42, vol: level > 0 ? 0.55 : 0.32 });
    if (BASS[seed % 3][i] === 'x') tone(hz(r + deg(chord) - 12), 0.17, { ...o, type: 'triangle', vol: 0.34 });
    if (level >= 1 && (i % 4 === 2 || (level > 3 && i % 2 === 1))) burst(0.04, { at, dest: filter, from: 9000, to: 6500, vol: 0.09, q: 0.7 });
    if (level >= 2 && (i === 4 || i === 12 || (fill && i % 2))) { burst(0.13, { at, dest: filter, from: 2600, to: 1100, vol: 0.24, q: 0.6 }); tone(210, 0.09, { ...o, to: 120, vol: 0.14 }); }
    if (level >= 1 && (i === 0 || i === 6 || (level > 2 && i === 11))) for (const n of [0, 2, 4]) tone(hz(r + 12 + deg(chord + n)), 0.24, { ...o, type: level > 3 ? 'sawtooth' : 'triangle', vol: level > 3 ? 0.035 : 0.075 });
    if (level >= 3 && i % 2 === 0) tone(hz(r + 24 + deg(chord + ARP[(i / 2 + seed) % 8])), 0.13, { ...o, type: 'square', vol: 0.032 });
    if (level >= 4 && (s * 7 + seed) % 5 < 2 && i % 2 === 0) tone(hz(r + 24 + PENTA[(s * 3 + bar + seed) % 5]), 0.3, { ...o, type: 'triangle', vol: 0.08 });
  }
  const settle = () => { const d = audio(); if (!d) return; bus.gain.setTargetAtTime(on && !quiet ? 0.62 : 0, d.ctx.currentTime, 0.25); filter.frequency.setTargetAtTime(rate < 1 ? 500 : 900 + level * 2600, d.ctx.currentTime, 0.4); };
  return {
    start(p, n = 0) { place = p; seed = n; step = 0; level = 0; on = true; next = 0; timer ??= setInterval(tick, 45); settle(); },
    stop() { on = false; settle(); clearInterval(timer); timer = null; },
    level(l) { level = l; settle(); }, rate(r) { if (r !== rate) { rate = r; settle(); } }, hush(q) { quiet = q; settle(); },
    /** Eating makes tunes: each mouthful in a row is the next note up. */
    eat(combo, size, says) {
      if (!deck()) return; const n = Math.min(combo - 1, 24), r = root() + 24, f = hz(r + PENTA[n % 5] + 12 * Math.floor(n / 5) - (size > 1.6 ? 12 : 0));
      tone(f, 0.2, { type: 'triangle', vol: 0.2 }); tone(f * 2, 0.1, { vol: 0.07 }); if (size > 0.9) tone(160, 0.16, { to: 60, vol: Math.min(0.5, 0.16 * size) }); if (combo % 5 === 0) tone(f * 1.5, 0.3, { type: 'triangle', vol: 0.12 });
      if (says && Math.random() < 0.4) tone(says[0] * 1.3, Math.min(0.3, says[2]), { to: says[1], type: 'sawtooth', vol: 0.05 });
    },
    chord(notes, { type = 'triangle', vol = 0.13, gap = 0.07, dur = 0.5 } = {}) { const d = deck(); if (d) notes.forEach((n, i) => tone(hz(root() + 12 + n), dur, { type, vol, at: d.ctx.currentTime + i * gap })); },
    /** 1 on the beat, falling to 0 before the next one. Everything on the planet dances to this. */
    beat(now) { const d = on && !quiet && soundOn() && deck(), len = 60 / ((place?.tempo || 110) * rate), t = d ? d.ctx.currentTime - last : now / 1000, k = ((t % len) + len) % len; return Math.exp(-k * 7); },
    odd(now) { const len = 60 / ((place?.tempo || 110) * rate), d = on && !quiet && soundOn() && deck(), t = (d ? d.ctx.currentTime - last : now / 1000) + len / 2; return Math.exp(-(((t % len) + len) % len) * 7); },
  };
}
