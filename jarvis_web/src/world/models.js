// Every object in the town, built from simple shapes.
import * as THREE from 'three';
import { INK, model } from './print.js';
import { FLOOR, HALF, LAKE } from './sim.js';

const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const ball = (r, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b);
const tube = (a, b, h, n = 14) => new THREE.CylinderGeometry(a, b, h, n);
const cone = (r, h, n = 14) => new THREE.ConeGeometry(r, h, n);
const half = (r) => new THREE.SphereGeometry(r, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2);

/** A floor of a building: coloured walls, with windows on every side. */
export function floorModel(hx, hz) {
  const parts = [{ geo: box(hx * 2, FLOOR, hz * 2), hue: true }, { geo: box(hx * 2 + 0.12, 0.16, hz * 2 + 0.12), color: INK.white, at: [0, -FLOOR / 2 + 0.1, 0] }];
  const row = (len, put) => { const n = Math.max(1, Math.round((len * 2) / 1.45)); for (let i = 0; i < n; i++) put((i - (n - 1) / 2) * ((len * 2) / n)); };
  row(hx, (u) => { for (const s of [-1, 1]) parts.push({ geo: box(0.72, 1.15, 0.1), color: INK.night, glow: true, at: [u, 0.12, s * hz] }); });
  row(hz, (u) => { for (const s of [-1, 1]) parts.push({ geo: box(0.1, 1.15, 0.72), color: INK.night, glow: true, at: [s * hx, 0.12, u] }); });
  return model(parts);
}
export function roofModel(kind, hx, hz) {
  if (kind === 'tank') return model([{ geo: tube(1, 1, 1.3), color: INK.white, at: [0, 0.1, 0] }, { geo: cone(1.2, 0.6), hue: true, at: [0, 1.02, 0] }, ...[[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]].map(([x, z]) => ({ geo: tube(0.07, 0.07, 0.5, 5), color: INK.night, at: [x, -0.7, z] }))]);
  if (kind === 'flat') return model([{ geo: box(hx * 2, 0.44, hz * 2), hue: true }, { geo: box(1.2, 0.7, 0.9), color: INK.white, at: [-hx * 0.4, 0.5, 0] }]);
  const s = new THREE.Shape([new THREE.Vector2(-hx, -0.75), new THREE.Vector2(hx, -0.75), new THREE.Vector2(0, 1.35)]);
  return model([{ geo: new THREE.ExtrudeGeometry(s, { depth: hz * 2, bevelEnabled: false }), hue: true, at: [0, 0, -hz] }, { geo: box(0.5, 1.2, 0.5), color: INK.white, at: [hx * 0.45, 0.6, -hz * 0.3] }]);
}
const eye = (x, y, z, r = 0.07) => ({ geo: ball(r, 8, 6), color: INK.night, at: [x, y, z] });
export const MODELS = {
  // people face +x and stand 2 metres tall
  person: () => model([
    { geo: tube(0.3, 0.5, 1.05), hue: true, at: [0, -0.42, 0] }, { geo: tube(0.42, 0.46, 0.14), color: INK.night, at: [0, -0.94, 0] },
    { geo: ball(0.4), color: '#c98a5e', at: [0, 0.48, 0] }, { geo: half(0.43), color: INK.night, at: [-0.03, 0.53, 0], turn: [0, 0, 0.35] },
    eye(0.36, 0.5, 0.14), eye(0.36, 0.5, -0.14),
    { geo: new THREE.CapsuleGeometry(0.1, 0.45, 3, 8), hue: true, at: [0, -0.28, 0.44], turn: [-0.35, 0, 0] }, { geo: new THREE.CapsuleGeometry(0.1, 0.45, 3, 8), hue: true, at: [0, -0.28, -0.44], turn: [0.35, 0, 0] },
  ]),
  car: () => model([
    { geo: box(3.6, 0.72, 1.86), hue: true, at: [0, -0.12, 0] }, { geo: box(1.9, 0.62, 1.6), color: INK.white, at: [-0.2, 0.5, 0] }, { geo: box(1.94, 0.4, 1.3), color: INK.night, at: [-0.2, 0.48, 0] }, { geo: box(1.5, 0.4, 1.64), color: INK.night, at: [-0.2, 0.48, 0] },
    ...[[-1.1, 0.86], [1.1, 0.86], [-1.1, -0.86], [1.1, -0.86]].map(([x, z]) => ({ geo: tube(0.4, 0.4, 0.3), color: INK.night, at: [x, -0.38, z], turn: [Math.PI / 2, 0, 0] })),
    { geo: box(0.08, 0.22, 0.4), color: INK.white, glow: true, at: [1.8, -0.05, 0.6] }, { geo: box(0.08, 0.22, 0.4), color: INK.white, glow: true, at: [1.8, -0.05, -0.6] },
  ]),
  duck: () => model([
    { geo: ball(1.45, 20, 14), color: INK.yellow, scale: [1.12, 0.78, 0.95], at: [0, -0.3, 0] }, { geo: cone(0.7, 1.2, 10), color: INK.yellow, at: [-1.45, 0.25, 0], turn: [0, 0, 0.9] },
    { geo: ball(0.88, 18, 12), color: INK.yellow, at: [0.75, 1.05, 0] }, { geo: cone(0.36, 0.8, 10), color: INK.orange, at: [1.75, 0.98, 0], turn: [0, 0, -Math.PI / 2], scale: [0.7, 1, 1.2] },
    eye(1.38, 1.36, 0.42, 0.15), eye(1.38, 1.36, -0.42, 0.15), { geo: ball(0.6, 12, 8), color: INK.yellow, at: [-0.2, 0.05, 1.12], scale: [1.4, 0.7, 0.4] }, { geo: ball(0.6, 12, 8), color: INK.yellow, at: [-0.2, 0.05, -1.12], scale: [1.4, 0.7, 0.4] },
  ]),
  ball: () => model([{ geo: ball(0.55), hue: true }, { geo: tube(0.562, 0.562, 0.16, 18), color: INK.night }]),
  bird: () => model([{ geo: ball(0.32, 10, 8), color: INK.white, scale: [1.6, 0.8, 0.8] }, { geo: ball(0.2, 8, 6), color: INK.white, at: [0.5, 0.14, 0] }, { geo: cone(0.09, 0.3, 6), color: INK.orange, at: [0.78, 0.12, 0], turn: [0, 0, -Math.PI / 2] }]),
  wing: () => model([{ geo: box(0.42, 0.06, 0.9), color: INK.white, at: [0, 0, 0.45] }, { geo: box(0.3, 0.06, 0.3), color: INK.night, at: [0, 0, 0.98] }]),
  blob: () => model([{ geo: new THREE.IcosahedronGeometry(1, 3), hue: true }]),
  balloon: () => {
    const parts = [];
    for (let i = 0; i < 8; i++) parts.push({ geo: new THREE.SphereGeometry(3, 5, 16, (i * Math.PI) / 4, Math.PI / 4), color: i % 2 ? INK.pink : INK.white, scale: [1, 1.12, 1] });
    parts.push({ geo: tube(1.1, 0.6, 0.9, 16), color: INK.pink, at: [0, -3.3, 0] }, { geo: box(1.3, 0.95, 1.3), color: INK.yellow, at: [0, -5.1, 0] });
    for (const [x, z] of [[-0.55, -0.55], [0.55, -0.55], [-0.55, 0.55], [0.55, 0.55]]) parts.push({ geo: tube(0.035, 0.035, 1.2, 4), color: INK.night, at: [x, -4.15, z] });
    return model(parts);
  },
  tree: () => model([{ geo: tube(0.2, 0.32, 2.2, 7), color: INK.night, at: [0, 1.1, 0] }, { geo: new THREE.IcosahedronGeometry(1.5, 1), hue: true, at: [0, 3.2, 0], scale: [1, 1.15, 1] }, { geo: new THREE.IcosahedronGeometry(0.95, 1), hue: true, at: [0.85, 2.5, 0.3] }, { geo: new THREE.IcosahedronGeometry(0.85, 1), hue: true, at: [-0.75, 2.4, -0.4] }]),
  hammer: () => model([{ geo: box(1.1, 0.16, 0.16), color: INK.yellow, at: [-0.1, 0, 0] }, { geo: box(0.36, 0.44, 0.9), color: INK.night, at: [0.5, 0, 0] }]),
  feather: () => model([{ geo: ball(0.5, 12, 6), color: INK.pink, scale: [1.5, 0.12, 0.42] }, { geo: box(1.7, 0.05, 0.05), color: INK.night }]),
  stone: () => model([{ geo: tube(0.62, 0.62, 0.42, 18), color: INK.night }, { geo: tube(0.4, 0.4, 0.1, 18), color: INK.pink, at: [0, 0.25, 0] }, { geo: box(0.7, 0.12, 0.14), color: INK.pink, at: [0, 0.42, 0] }]),
  cow: () => model([
    { geo: box(1.5, 0.8, 0.8), color: INK.white, at: [0, 0.08, 0] }, { geo: box(0.55, 0.55, 0.6), color: INK.white, at: [0.95, 0.42, 0] }, { geo: box(0.22, 0.32, 0.5), color: INK.pink, at: [1.28, 0.34, 0] }, eye(1.24, 0.6, 0.2, 0.06), eye(1.24, 0.6, -0.2, 0.06),
    { geo: box(0.5, 0.5, 0.84), color: INK.night, at: [-0.3, 0.2, 0] }, ...[[-0.55, 0.25], [0.55, 0.25], [-0.55, -0.25], [0.55, -0.25]].map(([x, z]) => ({ geo: box(0.18, 0.45, 0.18), color: INK.night, at: [x, -0.5, z] })),
  ]),
  meteor: () => model([{ geo: new THREE.DodecahedronGeometry(0.85, 0), color: INK.night }, { geo: new THREE.DodecahedronGeometry(0.5, 0), color: INK.orange, at: [0.4, 0.4, 0.2] }]),
  apple: () => model([{ geo: ball(0.4), color: '#ff3d4f', hue: true }, { geo: tube(0.04, 0.04, 0.25, 5), color: INK.night, at: [0, 0.45, 0] }, { geo: ball(0.14, 8, 6), color: INK.mint, at: [0.14, 0.52, 0], scale: [1.3, 0.4, 0.8] }]),
  crate: () => model([{ geo: box(1.4, 1.4, 1.4), color: INK.yellow, hue: true }, ...[-1, 1].flatMap((s) => [{ geo: box(1.5, 0.2, 0.2), color: INK.orange, at: [0, 0.62 * s, 0.66] }, { geo: box(1.5, 0.2, 0.2), color: INK.orange, at: [0, 0.62 * s, -0.66] }])]),
  fish: () => model([{ geo: ball(0.42, 12, 8), hue: true, scale: [1.5, 0.75, 0.4] }, { geo: cone(0.34, 0.5, 4), hue: true, at: [-0.75, 0, 0], turn: [0, 0, -Math.PI / 2], scale: [1, 1, 0.3] }, eye(0.42, 0.08, 0.13, 0.06), eye(0.42, 0.08, -0.13, 0.06)]),
  book: () => model([{ geo: box(1.1, 0.28, 0.84), hue: true }, { geo: box(1.02, 0.2, 0.86), color: INK.white, at: [0.06, 0, 0] }]),
  snowball: () => model([{ geo: ball(0.5), color: INK.white }]),
};
export const DROP_COLORS = { duck: INK.yellow, apple: '#ff3d4f', fish: INK.orange, book: INK.blue, crate: INK.yellow, ball: INK.pink, car: INK.pink, person: INK.pink };

/** The slab: paper town on top, coloured earth below, with a hole for the lake and a road printed on it. */
export function groundModel() {
  const round = (hx, hz, r, P = THREE.Shape, cx = 0, cz = 0) => { const s = new P(); s.moveTo(cx - hx + r, cz - hz); s.lineTo(cx + hx - r, cz - hz); s.quadraticCurveTo(cx + hx, cz - hz, cx + hx, cz - hz + r); s.lineTo(cx + hx, cz + hz - r); s.quadraticCurveTo(cx + hx, cz + hz, cx + hx - r, cz + hz); s.lineTo(cx - hx + r, cz + hz); s.quadraticCurveTo(cx - hx, cz + hz, cx - hx, cz + hz - r); s.lineTo(cx - hx, cz - hz + r); s.quadraticCurveTo(cx - hx, cz - hz, cx - hx + r, cz - hz); return s; };
  const lakeHole = (grow = 0) => round((LAKE.x1 - LAKE.x0) / 2 + grow, (LAKE.z1 - LAKE.z0) / 2 + grow, 2.4, THREE.Path, (LAKE.x0 + LAKE.x1) / 2, -(LAKE.z0 + LAKE.z1) / 2);
  const flat = (shape, depth) => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 10 });
  const down = [-Math.PI / 2, 0, 0];
  const layer = (d, y, color, hole) => { const s = round(HALF, HALF, 2.5); if (hole) s.holes.push(lakeHole()); return { geo: flat(s, d), color, turn: down, at: [0, y - d, 0] }; };
  const ring = (a, ra, b, rb, y, color) => { const s = round(a, a, ra); s.holes.push(round(b, b, rb, THREE.Path)); return { geo: flat(s, 0.03), color, turn: down, at: [0, y, 0] }; };
  const parts = [layer(2.6, 0, INK.paper, true), layer(1.6, -2.6, INK.pink), layer(2.4, -4.2, INK.yellow), layer(1.4, -6.6, INK.blue)];
  parts[0].hue = true;
  parts.push(ring(21.4, 8.4, 16.6, 3.6, 0, INK.night), ring(22, 9, 21.4, 8.4, 0.01, INK.white), ring(16.6, 3.6, 16, 3, 0.01, INK.white));
  { const s = round((LAKE.x1 - LAKE.x0) / 2 + 0.7, (LAKE.z1 - LAKE.z0) / 2 + 0.7, 2.9, THREE.Shape, (LAKE.x0 + LAKE.x1) / 2, -(LAKE.z0 + LAKE.z1) / 2); s.holes.push(lakeHole()); parts.push({ geo: flat(s, 0.05), color: INK.yellow, turn: down }); }
  { const s = round(5.2, 4.6, 0.6, THREE.Shape, -7.6, -8.6); parts.push({ geo: flat(s, 0.03), color: INK.lilac, turn: down }); const w = round(4.8, 4.2, 0.4, THREE.Shape, -7.6, -8.6); w.holes.push(round(4.6, 4, 0.3, THREE.Path, -7.6, -8.6)); parts.push({ geo: flat(w, 0.05), color: INK.white, turn: down }); }
  for (let i = 0; i < 44; i++) { const side = Math.floor(i / 11), u = ((i % 11) - 5) * 2.5, h = 0.04, along = side % 2 === 0, k = side < 2 ? 1 : -1; if (Math.abs(u) > 12.6) continue; parts.push({ geo: box(along ? 1.1 : 0.18, 0.02, along ? 0.18 : 1.1), color: INK.yellow, at: along ? [u, h, 19 * k] : [19 * k, h, u] }); }
  return model(parts);
}
export const frameModel = () => model([ // the swing's frame, around its pivot
  { geo: tube(0.12, 0.12, 3, 8), color: INK.pink, turn: [Math.PI / 2, 0, 0] },
  ...[-1.4, 1.4].flatMap((z) => [-1, 1].map((s) => ({ geo: tube(0.1, 0.13, 5.85, 7), color: INK.pink, at: [s * 0.85, -2.75, z], turn: [0, 0, s * 0.3] }))),
]);
export const seatModel = () => model([{ geo: tube(0.035, 0.035, 4, 4), color: INK.night, at: [0, -2, 0.5] }, { geo: tube(0.035, 0.035, 4, 4), color: INK.night, at: [0, -2, -0.5] }, { geo: box(0.6, 0.12, 1.2), color: INK.yellow, at: [0, -4, 0] }]);
export const millModel = () => [
  model([{ geo: tube(0.8, 1.5, 7, 8), color: INK.white, at: [0, 3.5, 0] }, { geo: cone(1.1, 1.3, 8), color: INK.pink, at: [0, 7.6, 0] }, { geo: box(0.7, 1.3, 0.1), color: INK.night, at: [0, 0.7, 1.45] }, { geo: box(0.5, 0.6, 0.1), color: INK.night, glow: true, at: [0, 4.4, 1.12] }]),
  model([0, 1, 2, 3].flatMap((i) => { const a = (i * Math.PI) / 2; return [{ geo: box(0.14, 4, 0.12), color: INK.night, at: [Math.sin(a) * 2, Math.cos(a) * 2, 0], turn: [0, 0, -a] }, { geo: box(0.85, 2.9, 0.06), color: INK.yellow, at: [Math.sin(a) * 2.4 + Math.cos(a) * 0.45, Math.cos(a) * 2.4 - Math.sin(a) * 0.45, 0], turn: [0, 0, -a] }]; })),
];
