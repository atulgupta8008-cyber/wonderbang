// The outside of a creature: the drawing itself, puffed up like a balloon and stretched over the soft body.
import * as THREE from 'three';
import { G, SHEET } from './shape.js';
import { INK, ink } from '../world/print.js';
import { INKS, paint } from './paint.js';

const U = SHEET / G;
/** Traces the silhouette and fills it with triangles. Each corner knows how deep inside the body it is. */
function outline(shape) {
  const { mask, deep, box: [x0, y0, x1, y1] } = shape, soft = new Float32Array(G * G);
  let f = Float32Array.from(mask); // blurring first turns stair-steps into curves
  for (let r = 0; r < 2; r++) { for (let y = 1; y < G - 1; y++) for (let x = 1; x < G - 1; x++) { let s = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) s += f[(y + a) * G + x + b]; soft[y * G + x] = s / 9; } f = Float32Array.from(soft); }
  let peak = 1; for (let i = 0; i < deep.length; i++) if (deep[i] < 1e5) peak = Math.max(peak, deep[i]);
  const val = (x, y) => (x < 0 || y < 0 || x >= G || y >= G ? 0 : f[y * G + x]), far = (x, y) => (x < 0 || y < 0 || x >= G || y >= G ? 0 : Math.min(peak, deep[Math.floor(y) * G + Math.floor(x)]));
  const step = 2, pts = [], ids = new Map(), tris = [];
  const put = (key, x, y, d) => { if (!ids.has(key)) { ids.set(key, pts.length); pts.push([x + 0.5, y + 0.5, d]); } return ids.get(key); };
  for (let y = Math.max(0, y0 - 2 - (y0 % step)); y < Math.min(G - step, y1 + 2); y += step) for (let x = Math.max(0, x0 - 2 - (x0 % step)); x < Math.min(G - step, x1 + 2); x += step) {
    const c = [[x, y], [x + step, y], [x + step, y + step], [x, y + step]], v = c.map(([a, b]) => val(a, b)), poly = [];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4, [ax, ay] = c[i], [bx, by] = c[j];
      if (v[i] >= 0.5) poly.push(put(`${ax},${ay}`, ax, ay, far(ax, ay)));
      if ((v[i] >= 0.5) !== (v[j] >= 0.5)) { const t = (0.5 - v[i]) / (v[j] - v[i]); poly.push(put(`e${Math.min(ax, bx)},${Math.min(ay, by)},${ax === bx ? 'v' : 'h'}`, ax + (bx - ax) * t, ay + (by - ay) * t, 0)); }
    }
    for (let i = 2; i < poly.length; i++) tris.push(poly[0], poly[i - 1], poly[i]);
  }
  return { pts, tris, peak };
}

/** Builds the mesh. Call update() after the body has moved. */
export function createSkin(shape, plan, corners, drawing) {
  const { pts, tris, peak } = outline(shape), rim = pts.map((p) => p[2] === 0), N = pts.length;
  const at = [], uv = []; // two sides, sharing the points along the edge
  const twin = pts.map((_, i) => (rim[i] ? i : -1)); let n = N; pts.forEach((_, i) => { if (!rim[i]) twin[i] = n++; });
  const index = []; for (let i = 0; i < tris.length; i += 3) { const [a, b, c] = [tris[i], tris[i + 1], tris[i + 2]]; if (shape.flip > 0) index.push(a, c, b, twin[a], twin[b], twin[c]); else index.push(a, b, c, twin[a], twin[c], twin[b]); }
  const near = (X, Y) => { let best = 0, bd = 1e9; plan.cells.forEach(([i, j], c) => { const dx = Math.max(i * plan.w - X, 0, X - (i + 1) * plan.w), dy = Math.max(j * plan.h - Y, 0, Y - (j + 1) * plan.h), d = dx * dx + dy * dy; if (d < bd - 1e-9) { bd = d; best = c; } }); return best; };
  const tie = (x, y, z) => { const [X, Y] = shape.toBody(x, y), c = near(X, Y), [i, j] = plan.cells[c], a = X / plan.w - i, b = Y / plan.h - j, t = (z / plan.z + 1) / 2; return { c, w: [0, 1].flatMap((k) => [[0, 0], [1, 0], [0, 1], [1, 1]].map(([p, q]) => (p ? a : 1 - a) * (q ? b : 1 - b) * (k ? t : 1 - t))) }; };
  const round = (d) => plan.z * 1.02 * Math.sqrt(Math.max(0, 1 - (1 - Math.min(1, d / Math.min(peak, 13))) ** 2));
  const ties = Array(n); pts.forEach(([x, y, d], i) => { const z = rim[i] ? 0 : round(d + 0.6); ties[i] = tie(x, y, z); if (!rim[i]) ties[twin[i]] = tie(x, y, -z); uv[i] = uv[twin[i]] = [(x * U) / SHEET, 1 - (y * U) / SHEET]; });
  const who = new Uint16Array(n * 8), how = new Float32Array(n * 8); ties.forEach((t, i) => { for (let k = 0; k < 8; k++) { who[i * 8 + k] = corners[t.c * 8 + k]; how[i * 8 + k] = t.w[k]; } at.push(0, 0, 0); });
  const geo = new THREE.BufferGeometry(), pos = new THREE.Float32BufferAttribute(at, 3), nor = new THREE.Float32BufferAttribute(at.slice(), 3); pos.setUsage(THREE.DynamicDrawUsage); nor.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', pos); geo.setAttribute('normal', nor); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv.flat(), 2)); geo.setAttribute('aCol', new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(1), 3)); geo.setAttribute('aHue', new THREE.Float32BufferAttribute(new Float32Array(n).fill(1), 1)); geo.setAttribute('aGlow', new THREE.Float32BufferAttribute(new Float32Array(n), 1)); geo.setIndex(index); const order = Uint32Array.from(index);
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 512; paint(canvas.getContext('2d'), drawing, 512, { bleed: true });
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const mat = ink({ tintable: true }); mat.map = map;
  const group = new THREE.Group(), mesh = new THREE.Mesh(geo, mat); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; group.add(mesh);
  // eyes: one on each side for every eye drawn
  const plain = (color) => { const g = new THREE.SphereGeometry(1, 16, 12), k = g.attributes.position.count, c = new THREE.Color(color); g.setAttribute('aCol', new THREE.Float32BufferAttribute(Array.from({ length: k }, () => [c.r, c.g, c.b]).flat(), 3)); g.setAttribute('aHue', new THREE.Float32BufferAttribute(new Float32Array(k), 1)); g.setAttribute('aGlow', new THREE.Float32BufferAttribute(new Float32Array(k), 1)); return g; };
  const whites = plain(INK.white), pupils = plain(INK.night), eyeMat = ink({ tintable: false });
  const eyes = shape.eyes.flatMap(([X, Y]) => { const c = near(X, Y), [i, j] = plan.cells[c], sx = shape.flip > 0 ? shape.box[0] + X / shape.unit : shape.box[2] - X / shape.unit, sy = shape.box[3] - Y / shape.unit, d = Math.min(peak, deepAt(shape, sx, sy)), r = Math.min(0.62, Math.max(0.3, d * shape.unit * 0.55)); void i; void j;
    return [1, -1].map((side) => { const eye = new THREE.Group(), w = new THREE.Mesh(whites, eyeMat), p = new THREE.Mesh(pupils, eyeMat); w.scale.setScalar(r); w.castShadow = true; eye.add(w, p); group.add(eye); return { eye, w, p, r, side, tie: tie(sx, sy, side * Math.max(plan.z * 0.4, round(d) - r * 0.25)) }; }); });
  const V = new THREE.Vector3(), L = new THREE.Vector3(), M = new THREE.Matrix4(), F = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3();
  let blink = 2, shut = 0;
  const point = (t, p, out) => { let x = 0, y = 0, z = 0; for (let k = 0; k < 8; k++) { const o = corners[t.c * 8 + k] * 3, w = t.w[k]; x += p[o] * w; y += p[o + 1] * w; z += p[o + 2] * w; } return out.set(x, y, z); };
  /** puff: 0 is flat as paper, 1 is fully blown up. lookAt: a point in the town, or null to look ahead. */
  function update(body, dt = 0, { puff = 1, lookAt = null, asleep = false } = {}) {
    const p = body.p, a = pos.array, b = nor.array, S = body.right, m = body.mid;
    for (let i = 0; i < n; i++) { let x = 0, y = 0, z = 0; for (let k = i * 8, e = k + 8; k < e; k++) { const o = who[k] * 3, w = how[k]; x += p[o] * w; y += p[o + 1] * w; z += p[o + 2] * w; } if (puff < 1) { const s = ((x - m[0]) * S[0] + (y - m[1]) * S[1] + (z - m[2]) * S[2]) * (puff - 1); x += s * S[0]; y += s * S[1]; z += s * S[2]; } a[i * 3] = x; a[i * 3 + 1] = y; a[i * 3 + 2] = z; }
    b.fill(0);
    for (let i = 0; i < order.length; i += 3) { const A = order[i] * 3, B = index[i + 1] * 3, C = index[i + 2] * 3, ux = a[B] - a[A], uy = a[B + 1] - a[A + 1], uz = a[B + 2] - a[A + 2], vx = a[C] - a[A], vy = a[C + 1] - a[A + 1], vz = a[C + 2] - a[A + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; b[A] += x; b[A + 1] += y; b[A + 2] += z; b[B] += x; b[B + 1] += y; b[B + 2] += z; b[C] += x; b[C + 1] += y; b[C + 2] += z; }
    for (let i = 0; i < n * 3; i += 3) { const l = Math.sqrt(b[i] * b[i] + b[i + 1] * b[i + 1] + b[i + 2] * b[i + 2]) || 1; b[i] /= l; b[i + 1] /= l; b[i + 2] /= l; }
    pos.needsUpdate = nor.needsUpdate = true;
    blink -= dt; if (blink < 0) { blink = 1.4 + Math.random() * 4; shut = 1; } shut = Math.max(0, shut - dt * 7); const open = asleep ? 0.12 : 1 - Math.sin(Math.min(1, shut) * Math.PI) * 0.9;
    F.set(...body.fwd); Y.set(...body.up); Z.set(...body.right);
    for (const e of eyes) {
      point(e.tie, p, V); if (puff < 1) { const s = ((V.x - m[0]) * S[0] + (V.y - m[1]) * S[1] + (V.z - m[2]) * S[2]) * (puff - 1); V.addScaledVector(Z, s); }
      e.eye.position.copy(V); e.eye.quaternion.setFromRotationMatrix(M.makeBasis(F, Y, Z)); e.eye.scale.set(1, Math.max(0.08, open), 1);
      if (lookAt) L.set(...lookAt).sub(V).normalize(); else L.copy(F); // the pupil rolls round the ball, but stays where you can see it
      const x = L.dot(F), y = L.dot(Y), z = 0.75 * e.side + Math.max(0, L.dot(Z) * e.side) * e.side * 0.7, l = Math.hypot(x * 0.75, y * 0.75, z); e.p.position.set((x * 0.75 / l) * e.r * 0.66, (y * 0.75 / l) * e.r * 0.66, (z / l) * e.r * 0.66); e.p.scale.setScalar(e.r * 0.5);
    }
  }
  return { group, update, triangles: index.length / 3, dispose() { geo.dispose(); map.dispose(); mat.dispose(); whites.dispose(); pupils.dispose(); eyeMat.dispose(); group.removeFromParent(); } };
}
const deepAt = (shape, x, y) => shape.deep[Math.min(G - 1, Math.max(0, Math.floor(y))) * G + Math.min(G - 1, Math.max(0, Math.floor(x)))] || 1;
export { INKS };
