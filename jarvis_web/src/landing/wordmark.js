// The name of the site as ten things you can shove: nine puffy letters, and a planet for the O.
import * as THREE from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ink } from '../world/print.js';
import { stuff } from '../play/stuff.js';
import { CAP, LETTERS } from './letters.js';

const TALL = 58, U = TALL / CAP, DEEP = 13, PUFF = 2.6, O = 1470;
// Two layouts. Every line is cut to the same length, so the name is a solid block on any screen.
const WIDE = { gap: 330, lines: [['W74', 'O', 'N74', 'D74', 'E74', 'R74'], ['B120', 'A120', 'N120', 'G120']] };
const NARROW = { gap: 300, lines: [['W74', 'O', 'N74'], ['D110', 'E110', 'R110'], ['B71', 'A71', 'N71', 'G71']] };
// Who lives on which letter: what, how tall, how far along the letter, which way it's looking.
const RIDERS = { W: ['cat', 10, 0.5, 0.5], N: ['house', 13, 0.2, 0.6], D: ['tree', 15, 0.34, 0], E: ['person', 11, 0.6, 0.9], R: ['cow', 11, 0.42, 0.6], B: ['dog', 9, 0.4, 0.5], A: ['penguin', 10, 0.5, 1.1], N2: ['robot', 11, 0.82, 1], G: ['duck', 10, 0.55, 2.4] };

function trace(d) {
  const path = new THREE.Path();
  for (const [, op, rest] of d.matchAll(/([MLQ])([^MLQ]+)/g)) { const n = rest.trim().split(' ').map((v) => v * U); if (op === 'M') path.moveTo(...n); else if (op === 'L') path.lineTo(...n); else path.quadraticCurveTo(...n); }
  return path;
}
function letterGeo(id, face, side) {
  const [adv, outline, ...holes] = LETTERS[id], shape = new THREE.Shape(trace(outline).getPoints(7)); shape.holes = holes.map((h) => new THREE.Path(trace(h).getPoints(7)));
  const raw = new THREE.ExtrudeGeometry(shape, { depth: DEEP, bevelEnabled: true, bevelThickness: PUFF, bevelSize: PUFF * 0.62, bevelOffset: -PUFF * 0.3, bevelSegments: 5, curveSegments: 6 }); raw.translate((-adv * U) / 2, -TALL / 2, -DEEP / 2);
  const geo = toCreasedNormals(raw, 0.7), at = geo.attributes.position, n = at.count, col = new Float32Array(n * 3), a = new THREE.Color(face), b = new THREE.Color(side); raw.dispose(); geo.clearGroups(); geo.deleteAttribute('uv');
  for (let i = 0; i < n; i += 3) { const c = (at.getZ(i) + at.getZ(i + 1) + at.getZ(i + 2)) / 3 > DEEP / 2 - 0.01 ? a : b; for (let k = 0; k < 3; k++) c.toArray(col, (i + k) * 3); }
  geo.setAttribute('aCol', new THREE.BufferAttribute(col, 3)); geo.setAttribute('aHue', new THREE.BufferAttribute(new Float32Array(n), 1)); geo.setAttribute('aGlow', new THREE.BufferAttribute(new Float32Array(n), 1)); geo.computeBoundingBox(); geo.computeBoundingSphere();
  return geo;
}

/** wrap(what) gives the model of a thing. The planet stays at the origin and everything else is placed round it. */
export function createWordmark({ narrow, wrap }) {
  const { gap, lines } = narrow ? NARROW : WIDE, group = new THREE.Group(), mat = ink({ tintable: false }), geos = [], letters = [], ray = new THREE.Raycaster();
  const wide = (id) => (id === 'O' ? O : LETTERS[id][0]), long = Math.max(...lines.map((l) => l.reduce((s, id) => s + wide(id), 0))) + 40, rows = [];
  let hole = null;
  lines.forEach((line, row) => {
    const spare = (long - line.reduce((s, id) => s + wide(id), 0)) / (line.length - 1); let x = 0;
    for (const id of line) { rows.push({ id, x: (x + wide(id) / 2) * U, y: -row * (CAP + gap) * U, last: row === lines.length - 1 }); if (id === 'O') hole = rows[rows.length - 1]; x += wide(id) + spare; }
  });
  const width = long * U, height = (lines.length * CAP + (lines.length - 1) * gap) * U, mid = [width / 2 - hole.x, -height / 2 + TALL / 2, 0];
  for (const { id, x, y, last } of rows) {
    if (id === 'O') continue;
    const geo = letterGeo(id, last ? '#ffd83a' : '#ffffff', last ? '#ff6a3d' : '#ff5fa8'); geos.push(geo);
    const mesh = new THREE.Mesh(geo, mat), box = new THREE.Group(); mesh.castShadow = mesh.receiveShadow = true; box.add(mesh); group.add(box);
    const l = { id, last, box, mesh, home: [x - hole.x, y, 0], p: [0, 0, 0], v: [0, 0, 0], r: [0, 0, 0], w: [0, 0, 0], turn: 0, i: letters.length, rider: null };
    const [what, tall, along, look] = RIDERS[last && id[0] === 'N' ? 'N2' : id[0]], s = stuff(what), k = tall / (s.half[1] * 2), rx = (along - 0.5) * wide(id) * U;
    ray.set(new THREE.Vector3(rx, TALL, 0), new THREE.Vector3(0, -1, 0)); const top = ray.intersectObject(mesh)[0]?.point.y ?? TALL / 2;
    const g = wrap(what), sitter = new THREE.Mesh(g, ink({ color: s.own ? ['#ff5fa8', '#ffd83a', '#35cf9a'][l.i % 3] : '#ffffff', tintable: false })); sitter.castShadow = sitter.receiveShadow = true; sitter.scale.setScalar(k); sitter.rotation.y = -look; box.add(sitter);
    l.rider = { mesh: sitter, at: [rx, top + tall / 2 - 0.2, 0], look, y: 0, v: 0, flip: 0 };
    letters.push(l);
  }
  return {
    group, letters, mid, width, height,
    /** Shove a letter. push is sideways, up and back; whoever was standing on it goes flying. */
    kick(l, [x, y, z], spin = 0) { l.v[0] += x; l.v[1] += y; l.v[2] += z; l.w[0] += z * -0.02 + y * 0.012; l.w[1] += x * 0.03; l.w[2] -= x * 0.015; if (spin) l.turn += spin * Math.PI * 2; const r = l.rider; if (r.y < 0.5) { r.v = 38 + Math.hypot(x, y, z) * 0.35; r.spin = Math.random() < 0.5 ? -1 : 1; } },
    step(dt) {
      for (const l of letters) {
        for (let a = 0; a < 3; a++) { l.v[a] += (-l.p[a] * 95 - l.v[a] * 8.5) * dt; l.p[a] += l.v[a] * dt; l.w[a] += (-l.r[a] * 80 - l.w[a] * 7) * dt; l.r[a] += l.w[a] * dt; }
        l.turn *= Math.exp(-dt * 3.4); if (Math.abs(l.turn) < 0.002) l.turn = 0;
        const r = l.rider; if (r.v || r.y > 0) { r.v -= 150 * dt; r.y += r.v * dt; r.flip += dt * 9 * (r.spin || 1); if (r.y <= 0) { r.y = 0; r.v = r.v < -45 ? -r.v * 0.3 : 0; r.flip = 0; r.squash = 0.4; } } r.squash = (r.squash || 0) * Math.exp(-dt * 8);
        r.mesh.position.set(r.at[0], r.at[1] + r.y, r.at[2]); r.mesh.rotation.set(0, -r.look, r.y > 0 ? r.flip : 0);
      }
    },
    dispose() { geos.forEach((g) => g.dispose()); mat.dispose(); letters.forEach((l) => { l.rider.mesh.geometry.dispose(); l.rider.mesh.material.dispose(); }); group.removeFromParent(); },
  };
}
export { TALL };
