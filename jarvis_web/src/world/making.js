// Turns a description of a thing (data/things.js, or one the AI wrote) into something solid that falls into the town.
import * as THREE from 'three';
import { boundsOf } from '../lib/thing.js';
import { model } from './print.js';

const FOOD = new Set(['pizza', 'burger', 'banana', 'watermelon', 'donut', 'ice cream', 'cake', 'egg', 'cheese', 'potato', 'carrot', 'apple', 'fish', 'mushroom']);
const SHAPES = { box: () => new THREE.BoxGeometry(1, 1, 1), ball: () => new THREE.SphereGeometry(0.5, 18, 12), tube: () => new THREE.CylinderGeometry(0.5, 0.5, 1, 18), cone: () => new THREE.ConeGeometry(0.5, 1, 18), ring: () => new THREE.TorusGeometry(0.36, 0.14, 10, 26) };
export function modelOf(thing) {
  const { mid } = boundsOf(thing), glow = thing.does.includes('glow');
  return model(thing.parts.map(([kind, size, at, color, turn]) => ({ geo: (SHAPES[kind] || SHAPES.box)(), color, glow, at: at.map((v, i) => v - mid[i]), turn, scale: kind === 'ring' ? [size[0], size[0], size[1] * 3] : size })));
}
/** Gives a thing its habits. Runs after every physics step for as long as the thing exists. */
export function behave(sim, life, b, thing, tell) {
  const does = new Set(thing.does); b.food = FOOD.has(thing.id); b.thing = thing; let t = Math.random() * 1.5, fuse = 2.8, burn = 0;
  if (!does.size) return;
  const DT = 1 / 60, each = (r, f) => { const p = b.p; for (const o of sim.bodies) if (o !== b && !o.gone && o.mode !== 'fly') { const X = o.p[0] - p[0], Y = o.p[1] - p[1], Z = o.p[2] - p[2], d = Math.hypot(X, Y, Z); if (d < r) f(o, X / (d || 1), Y / (d || 1), Z / (d || 1), d); } };
  const push = (o, x, y, z) => { if (o.kind === 'person') sim.setMode(o, 'down'); if (o.kind === 'car') sim.setMode(o, 'loose'); const v = o.rb.linvel(); o.rb.setLinvel({ x: v.x + x, y: v.y + y, z: v.z + z }, true); };
  const shove = (r, f) => { for (const c of life.list) { const m = c.body.mid, X = m[0] - b.p[0], Y = m[1] - b.p[1], Z = m[2] - b.p[2], d = Math.hypot(X, Y, Z) || 1; if (d < r) { const k = f(d), v = c.body.v; for (let i = 0; i < v.length; i += 3) { v[i] += (X / d) * k; v[i + 1] += (Y / d) * k; v[i + 2] += (Z / d) * k; } } } };
  const stop = sim.guest(() => {
    if (b.gone || !sim.bodies.includes(b)) { stop(); return; }
    t -= DT; const v = b.rb.linvel(), g = sim.laws.gravity, low = b.p[1] < b.hh * 1.6 + 0.4;
    if (does.has('hop') && t < 0 && low && g > 0.05 && sim.laws.grip > 0.05) { t = 0.9 + Math.random() * 1.8; const a = Math.random() * 6.28, up = Math.min(7, 3.4 / Math.sqrt(g)), out = Math.hypot(b.p[0], b.p[2]) > 17; b.rb.setLinvel({ x: out ? -b.p[0] * 0.18 : Math.cos(a) * 2.6, y: up, z: out ? -b.p[2] * 0.18 : Math.sin(a) * 2.6 }, true); const q = b.rb.rotation(), ux = 2 * (q.x * q.y - q.w * q.z), uz = 2 * (q.y * q.z + q.w * q.x); b.rb.setAngvel({ x: -uz * 2.4, y: (Math.random() - 0.5) * 2.4, z: ux * 2.4 }, true); if (Math.random() < 0.35) tell('say', b); }
    if (does.has('fly') && g > -0.05) { const lift = Math.max(-6, Math.min(12, (9 - b.p[1]) * 1.6 - v.y * 1.8)); b.rb.setLinvel({ x: v.x + (Math.cos(sim.clock * 0.5 + b.i) * 5 - v.x) * 0.02, y: v.y + (lift + g * 9.81) * DT, z: v.z + (Math.sin(sim.clock * 0.5 + b.i) * 5 - v.z) * 0.02 }, true); const a = b.rb.angvel(), q = b.rb.rotation(), ux = 2 * (q.x * q.y - q.w * q.z), uz = 2 * (q.y * q.z + q.w * q.x); b.rb.setAngvel({ x: a.x * 0.95 - uz * 0.16, y: a.y * 0.95 + 0.02, z: a.z * 0.95 + ux * 0.16 }, true); }
    if (does.has('roll') && low && sim.laws.grip * Math.max(0, g) > 0.1) { const q = b.rb.rotation(), fx = 1 - 2 * (q.y * q.y + q.z * q.z), fz = 2 * (q.x * q.z - q.w * q.y), up = 1 - 2 * (q.x * q.x + q.z * q.z), s = v.x * fx + v.z * fz; if (up > 0.7) { const k = Math.min(9, 7 - s) * sim.laws.grip * DT; b.rb.setLinvel({ x: v.x + fx * k, y: v.y, z: v.z + fz * k }, true); if (Math.hypot(b.p[0], b.p[2]) > 15) { const a = b.rb.angvel(); b.rb.setAngvel({ x: a.x, y: a.y * 0.9 + 0.16 * Math.sign(b.p[2] * fx - b.p[0] * fz || 1), z: a.z }, true); } } }
    if (does.has('rocket')) { burn += DT; if (burn > 1.6 && burn < 8) { const q = b.rb.rotation(), x = 2 * (q.x * q.y - q.w * q.z), y = 1 - 2 * (q.x * q.x + q.z * q.z), z = 2 * (q.y * q.z + q.w * q.x), k = 26 * DT; b.rb.setLinvel({ x: v.x + x * k, y: v.y + y * k, z: v.z + z * k }, true); if (Math.round(burn * 60) % 3 === 0) tell('flame', { p: b.p, d: [-x, -y, -z], r: b.hh }); if (burn < 1.6 + DT * 1.5) tell('launch', b); } }
    if (does.has('boom') && (fuse -= DT) < 0) { sim.vanish(b); tell('boom', { p: b.p }); each(15, (o, x, y, z, d) => { const k = (o.kind === 'block' || o.kind === 'roof' ? 15 : 21) * (1 - d / 16); push(o, x * k, Math.abs(y) * k + k * 0.5, z * k); }); shove(14, (d) => 17 * (1 - d / 15)); }
    if (does.has('pull') || does.has('suck')) { const hard = does.has('suck'), r = hard ? 26 : 13; each(r, (o, x, y, z, d) => { if (o.kind === 'balloon') return; if (hard && d < 2.4 + o.hh * 0.8) { if (o.kind === 'person') { push(o, x * 14, 14, z * 14); return; } sim.vanish(o); tell('gulp', o); return; } const k = (hard ? 62 : 24) * DT / (1 + d * 0.16); if (o.mode === 'walk' && !hard) return; if (hard || o.kind !== 'block' && o.kind !== 'roof') push(o, -x * k, -y * k + (hard ? g * 9.81 * DT * 0.6 : 0), -z * k); }); shove(r, (d) => -(hard ? 40 : 14) * DT / (1 + d * 0.16)); }
    if (does.has('scare') && t < 0.02 && t > -0.02) each(7, (o) => { if (o.kind === 'person' && o.mode === 'walk') { o.dir *= -1; const w = o.rb.linvel(); o.rb.setLinvel({ x: w.x, y: 5, z: w.z }, true); } });
    if (t < -3) t = 1.5;
  });
  if (does.has('fragile') || does.has('slam')) { const off = sim.on((type, d) => { if (b.gone) { off(); return; } if (type !== 'hit' || d.b !== b || d.hit < 6) return; if (does.has('slam')) { off(); sim.events.quake(); tell('boom', { p: b.p, small: true }); } else { off(); sim.vanish(b); tell('pop', b); } }); }
  if (does.has('slam')) b.rb.setLinvel({ x: 0, y: -34, z: 0 }, true);
}
