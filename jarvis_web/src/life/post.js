// Packs a creature into a short piece of text: the drawing, what it's called and everything it has learned.
// That text is the whole creature, so it can live in a link without being stored anywhere.
import { SHEET } from './shape.js';
import { genomeSize } from './body.js';

const STEP = SHEET / 250, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
function thin(p, tol = 3.5) { // drops points that don't change the line
  const n = p.length / 2; if (n < 3) return p; const keep = new Uint8Array(n); keep[0] = keep[n - 1] = 1; const todo = [[0, n - 1]];
  while (todo.length) { const [a, b] = todo.pop(), ax = p[a * 2], ay = p[a * 2 + 1], dx = p[b * 2] - ax, dy = p[b * 2 + 1] - ay, l = Math.hypot(dx, dy); let far = 0, at = -1; for (let i = a + 1; i < b; i++) { const x = p[i * 2] - ax, y = p[i * 2 + 1] - ay, d = l > 1e-6 ? Math.abs(x * dy - y * dx) / l : Math.hypot(x, y); if (d > far) { far = d; at = i; } } if (far > tol) { keep[at] = 1; todo.push([a, at], [at, b]); } }
  return p.filter((_, i) => keep[i >> 1]);
}
const to64 = (bytes) => btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const from64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

export function pack({ drawing, name = '', brain = null }) {
  const out = [1], text = new TextEncoder().encode(name.slice(0, 18)); out.push(text.length, ...text);
  const strokes = drawing.strokes.slice(0, 60); out.push(strokes.length);
  for (const s of strokes) { const p = thin(s.p).slice(0, 508), q = []; for (const v of p) q.push(clamp(Math.round(v / STEP), 0, 250)); out.push(s.c * 32 + clamp(Math.round(s.w / 6), 0, 31), q.length / 2, ...q); }
  const eyes = (drawing.eyes || []).slice(0, 9); out.push(eyes.length); for (const [x, y] of eyes) out.push(clamp(Math.round(x / STEP), 0, 250), clamp(Math.round(y / STEP), 0, 250));
  if (brain) { out.push(brain.length - 1, clamp(Math.round(brain[0] * 60), 0, 255)); for (let i = 1; i < brain.length; i++) out.push(clamp(Math.round(brain[i] * 330) + 128, 0, 255)); } else out.push(0);
  return to64(out);
}
/** Returns null for anything that isn't a creature. */
export function unpack(code) {
  try {
    const b = from64(code); let i = 0; const next = () => { if (i >= b.length) throw new Error('short'); return b[i++]; };
    if (next() !== 1) return null;
    const n = next(), name = new TextDecoder().decode(b.slice(i, i + n)).replace(/[\p{C}<>]/gu, '').slice(0, 18); i += n;
    const strokes = Array.from({ length: next() }, () => { const h = next(), k = next(); return { c: Math.min(5, h >> 5), w: Math.max(6, (h & 31) * 6), p: Array.from({ length: k * 2 }, () => Math.min(250, next()) * STEP) }; }).filter((s) => s.p.length);
    const eyes = Array.from({ length: Math.min(9, next()) }, () => [Math.min(250, next()) * STEP, Math.min(250, next()) * STEP]);
    const m = next(); let brain = null;
    if (m) { brain = new Float32Array(m + 1); brain[0] = next() / 60; for (let k = 1; k <= m; k++) brain[k] = (next() - 128) / 330; }
    return strokes.length ? { drawing: { strokes, eyes }, name, brain } : null;
  } catch { return null; }
}
/** Links round numbers off a little. Rounding first means the creature that arrives is exactly the one that left. */
export const settle = (pet) => unpack(pack(pet));
export const fits = (brain, plan) => brain?.length === genomeSize(plan);
