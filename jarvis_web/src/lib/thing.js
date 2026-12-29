// Things people can ask for by name, and what the physics needs to know about them. Nothing here draws.
import { THINGS, thingByName } from '../data/things.js';

const NUMBERS = { a: 1, an: 1, the: 1, some: 6, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, twenty: 20, hundred: 24, many: 12, loads: 16 };
const single = (w) => [w, w.replace(/ies$/, 'y'), w.replace(/(ch|sh|s|x|o)es$/, '$1'), w.replace(/ves$/, 'f'), w.replace(/s$/, ''), w.replace(/men$/, 'man')];
/** "10 cows" → { thing, count: 10 }. Null if nobody in town knows what that is. */
export function thingFor(text) {
  let s = text.toLowerCase().replace(/[^a-z0-9' -]/g, ' ').replace(/\b(please|drop|make|give me|i want|add|spawn|giant|huge|enormous|grand|big|little|tiny|some|of)\b/g, ' ').replace(/\s+/g, ' ').trim(), count = 1;
  for (let m; (m = s.match(/^(\d+|[a-z]+) (?=.)/)) && (/^\d/.test(m[1]) || NUMBERS[m[1]]);) { count = Math.max(count, /^\d/.test(m[1]) ? +m[1] : NUMBERS[m[1]]); s = s.slice(m[0].length); }
  const thing = single(s).map((w) => thingByName.get(w)).find(Boolean);
  return thing ? { thing, count: Math.min(24, Math.max(1, count)) } : null;
}
export const NAMES = THINGS.map((t) => t.id);

/** The box a thing fits in: middle and half-sizes. */
export function boundsOf(thing) {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const [, size, at, , turn = [0, 0, 0]] of thing.parts) {
    const [a, b, c, d, e, f] = turn.flatMap((v) => [Math.cos(v), Math.sin(v)]), rows = [[c * e, -c * f, d], [a * f + b * e * d, a * e - b * f * d, -b * c], [b * f - a * e * d, b * e + a * f * d, a * c]];
    rows.forEach((r, i) => { const reach = (Math.abs(r[0]) * size[0] + Math.abs(r[1]) * size[1] + Math.abs(r[2]) * size[2]) / 2; lo[i] = Math.min(lo[i], at[i] - reach); hi[i] = Math.max(hi[i], at[i] + reach); });
  }
  return { mid: lo.map((v, i) => (v + hi[i]) / 2), half: lo.map((v, i) => Math.max(0.12, (hi[i] - v) / 2)) };
}
/** What the physics needs: a ball if it's round, otherwise a box, and what it's made of. */
export function bodyOf(thing) {
  const { half } = boundsOf(thing), round = thing.parts[0][0] === 'ball' && Math.max(...half) / Math.min(...half) < 1.16;
  return [round ? 'ball' : 'box', round ? (half[0] + half[1] + half[2]) / 3 : half, { vt: Math.min(90, 6 * Math.sqrt(thing.rho * Math.min(...half) / 60)), rho: thing.rho, mu: thing.mu, e: Math.min(0.98, thing.e) }];
}

/** AI descriptions go through here. Anything odd is dropped or clamped, so a bad answer can't break the town. */
export function tidyThing(raw) {
  const n = (v, a, b, d) => (Number.isFinite(+v) ? Math.min(b, Math.max(a, +v)) : d), KINDS = ['box', 'ball', 'tube', 'cone', 'ring'], DOES = ['hop', 'fly', 'roll', 'boom', 'rocket', 'pull', 'suck', 'scare', 'fragile', 'glow', 'slam'];
  const parts = (Array.isArray(raw?.parts) ? raw.parts : []).slice(0, 26).filter((p) => p && KINDS.includes(p.kind)).map((p) => [p.kind, ['w', 'h', 'd'].map((k) => n(p[k], 0.05, 8, 0.5)), [n(p.x, -4, 4, 0), n(p.y, 0, 8, 0.5), n(p.z, -4, 4, 0)], /^#[0-9a-f]{6}$/i.test(p.color) ? p.color : '#ffffff', ['tx', 'ty', 'tz'].map((k) => (n(p[k], -180, 180, 0) * Math.PI) / 180)]);
  const name = String(raw?.name || '').toLowerCase().replace(/[^\p{L}\p{N}' -]/gu, '').trim().slice(0, 30);
  if (parts.length < 2 || !name) return null;
  const thing = { id: name, names: [name], parts, rho: n(raw.density, 0.3, 9000, 500), mu: n(raw.grip, 0.05, 1.4, 0.6), e: n(raw.bounce, 0, 0.95, 0.15), does: (Array.isArray(raw.does) ? raw.does : []).filter((d) => DOES.includes(d)).slice(0, 3), fact: String(raw.fact || '').replace(/[<>\u0000-\u001f]/g, ' ').trim().slice(0, 170), ai: true };
  const { half } = boundsOf(thing), k = Math.min(1, 3.6 / Math.max(...half)); // nothing bigger than a house
  if (k < 1) thing.parts = parts.map(([kind, s, a, c, t]) => [kind, s.map((v) => v * k), a.map((v) => v * k), c, t]);
  return thing;
}
