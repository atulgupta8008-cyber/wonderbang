// How a creature teaches itself to move: try many ways, keep what worked, change it a little, try again.
// Nobody tells it how. The only thing it's told is how far it got.
import { createBody, genomeSize } from './body.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export function dice(seed) { let a = seed >>> 0; const r = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; r.bell = () => Math.sqrt(-2 * Math.log(r() || 1e-9)) * Math.cos(6.2831853 * r()); return r; }

/** Laws that feel the same to a creature share a name. */
export const kin = (laws) => [laws.gravity, laws.air, laws.grip, laws.bounce].map((v) => Math.round(v * 40) / 40).join(' ');
/** One attempt, in a private world with the same laws. Returns metres a second, roughly. watch(body, second) sees every frame. */
export function attempt(plan, brain, laws, seconds = 5, watch = null, bar = 0) {
  const b = createBody(plan), wet = laws.air > 300; b.brain = brain; Object.assign(b.laws, laws);
  let up = 0, n = 0, x0 = 0, y0 = 0, low = 1, bob = 0, mx = 0; const steps = Math.round(seconds * 60), start = 36;
  for (let i = 0; i < steps; i++) {
    b.effort = Math.min(1, i / 30); b.step();
    if (i === start) { x0 = b.mid[0]; y0 = b.mid[2]; }
    if (i > start) { up += b.up[1]; n++; low = Math.min(low, b.up[1]); bob += b.vel[1] ** 2; if (i === steps - 90) mx = b.mid[0]; }
    watch?.(b, i);
    if (!Number.isFinite(b.mid[0]) || Math.abs(b.mid[1]) > 60) return -1;
    if (!wet && i === 90 && b.mid[0] - x0 < 0.05 && !watch) return (b.mid[0] - x0) / 4 - 0.05; // going nowhere: don't waste time on it
    if (!wet && i === 150 && (b.mid[0] - x0) / 1.9 < Math.max(0.06, bar * 0.6) && !watch) return (b.mid[0] - x0) / 4 - 0.05; // nor on one that's far behind the best. Swimmers start slowly, so they get the full time
    if (!wet && b.up[1] < 0 && laws.gravity > 0) return Math.min(0.15, 0.1 * (b.mid[0] - x0) / (i / 60)); // landed on its head
  }
  const mean = (b.mid[0] - x0) / (seconds - 0.6), late = (b.mid[0] - mx) / 1.5, raw = Math.min(mean, late * 1.15), speed = raw > 2.4 ? 2.4 - (raw - 2.4) * 0.35 : raw, // it has to keep going, not just fall forwards well
    stray = Math.abs(b.mid[2] - y0) / seconds, stand = wet ? 1 : clamp((up / n - 0.3) / 0.6, 0.1, 1) * clamp((low - 0.1) / 0.5, 0.15, 1);
  let strain = 0; for (let k = 1; k < brain.length; k++) strain += brain[k] ** 2;
  return speed * (speed > 0 ? stand : 1) - stray * 0.3 - (strain / plan.K) * 1.1 - Math.max(0, brain[0] - 2.2) * 0.25 - Math.min(0.6, Math.sqrt(bob / n) * (wet ? 0.04 : 0.16));
}

/** A first guess: a ripple running through the body, like a caterpillar, a fish or a trotting dog. */
export function guess(plan, r) {
  const g = new Float32Array(genomeSize(plan)); g[0] = 0.9 + r() * 1.9;
  const kx = (r() * 2 - 1) * 2.4, ky = (r() * 2 - 1) * 2.4, off = Array.from({ length: 4 }, () => r() * 6.283), amp = [0.16 * r(), 0.34 * r(), 0.16 * r(), 0.3 * r()];
  for (let k = 0; k < plan.K; k++) for (let j = 0; j < 4; j++) { const ph = off[j] + kx * plan.mid[k][0] + ky * plan.mid[k][1] + r.bell() * 0.35, a = amp[j] * (0.7 + 0.6 * r()); g[1 + k * 8 + j * 2] = a * Math.cos(ph); g[2 + k * 8 + j * 2] = a * Math.sin(ph); }
  return g;
}
const tidy = (g) => { g[0] = clamp(g[0], 0.5, 3.4); for (let i = 1; i < g.length; i += 2) { const l = Math.hypot(g[i], g[i + 1]); if (l > 0.36) { g[i] *= 0.36 / l; g[i + 1] *= 0.36 / l; } } return g; };

/** Holds a class of brains. ask() hands out the next ones to try, tell() marks them. */
export function createClass(plan, { seed = 1, from = null, size = 48 } = {}) {
  const r = dice(seed); let gen = 0, tries = 0; let best = from ? { g: Float32Array.from(from), s: -9 } : null, elite = [];
  const child = () => {
    const pick = () => elite[Math.floor(r() ** 1.7 * elite.length)].g, A = pick(), B = pick(), out = new Float32Array(A.length), cool = Math.max(0.35, 1 - gen / 34), s = 0.055 * cool * (r() < 0.2 ? 2.2 : 1);
    for (let k = 0; k < plan.K; k++) { const from2 = r() < 0.5 ? A : B; for (let i = 1 + k * 8; i < 9 + k * 8; i++) out[i] = from2[i] + (r() < 0.55 ? r.bell() * s : 0); }
    out[0] = (r() < 0.5 ? A : B)[0] * (1 + r.bell() * 0.09 * cool);
    return tidy(out);
  };
  return {
    ask() { return Array.from({ length: size }, (_, i) => { if (gen === 0) { if (from && i < size) { const g = Float32Array.from(from); if (i) for (let k = 0; k < g.length; k++) g[k] += k ? r.bell() * 0.05 : r.bell() * 0.2; return tidy(g); } return guess(plan, r); } return gen < 8 && r() < 0.25 ? guess(plan, r) : child(); }); },
    tell(list, scores) { const all = list.map((g, i) => ({ g, s: scores[i] })).concat(elite).filter((o) => Number.isFinite(o.s)).sort((x, y) => y.s - x.s); elite = all.slice(0, 9); gen++; tries += list.length; if (!best || elite[0].s > best.s) best = elite[0]; return best; },
    get best() { return best; }, get bar() { return elite.length > 5 ? elite[elite.length - 1].s : 0; }, get gen() { return gen; }, get tries() { return tries; },
  };
}
