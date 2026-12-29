// A soft body with muscles. The same code runs in the town and in the dreams where creatures practise,
// so whatever works in a dream works in the street.
import { muscles } from './shape.js';

export const DT = 1 / 60;
const SUB = 5, H = DT / SUB, G0 = 9.81;
const RHO = 420; // kg per cubic metre
export const SIGNALS = 8; // numbers per muscle
/** A genome is one tempo, then for each muscle: how it stretches and bends, up-down and along, each as a sine and a cosine. */
export const genomeSize = (plan) => 1 + plan.K * SIGNALS;

/** Works out nodes and springs once per drawing. Cheap to copy to a worker: plain arrays only. */
export function makePlan({ cells, w, h, z, eyes }) {
  const { group, mid, K } = muscles(cells, w, h);
  const ids = new Map(), rest = [], node = (i, j, k) => { const key = i * 4096 + j * 2 + k; if (!ids.has(key)) { ids.set(key, rest.length / 3); rest.push(i * w, j * h, k ? z : -z); } return ids.get(key); };
  const edges = new Map(), springs = []; // spring: [a, b, length, kind, group, side, e1, e2, e3, e4]; kind 0 fixed, 1 upright, 2 along, 3 diagonal
  const ext = Array.from({ length: K }, () => [0.01, 0.01]);
  cells.forEach(([i, j], c) => { const g = group[c]; ext[g][0] = Math.max(ext[g][0], Math.abs((i + 0.5) * w - mid[g][0]) + w / 2); ext[g][1] = Math.max(ext[g][1], Math.abs((j + 0.5) * h - mid[g][1]) + h / 2); });
  const edge = (a, b, len, kind, g, side) => { const key = Math.min(a, b) * 65536 + Math.max(a, b); if (!edges.has(key)) { edges.set(key, springs.length); springs.push([a, b, len, kind, g, side, 0, 0, 0, 0]); } return edges.get(key); };
  const count = [];
  cells.forEach(([i, j], c) => {
    const g = group[c], v = [0, 1].map((k) => [node(i, j, k), node(i + 1, j, k), node(i, j + 1, k), node(i + 1, j + 1, k)]);
    v.flat().forEach((n) => { count[n] = (count[n] || 0) + 1; });
    for (const k of [0, 1]) {
      const [a, b, d, e] = v[k];
      const l = edge(a, d, h, 1, g, (i * w - mid[g][0]) / ext[g][0]), r = edge(b, e, h, 1, g, ((i + 1) * w - mid[g][0]) / ext[g][0]);
      const lo = edge(a, b, w, 2, g, (j * h - mid[g][1]) / ext[g][1]), hi = edge(d, e, w, 2, g, ((j + 1) * h - mid[g][1]) / ext[g][1]);
      springs.push([a, e, Math.hypot(w, h), 3, g, 0, l, r, lo, hi], [b, d, Math.hypot(w, h), 3, g, 0, l, r, lo, hi]);
    }
    for (let q = 0; q < 4; q++) edge(v[0][q], v[1][q], 2 * z, 0, g, 0);
    const D = Math.hypot(w, h, 2 * z); springs.push([v[0][0], v[1][3], D, 4, g, 0, 0, 0, 0, 0], [v[1][0], v[0][3], D, 4, g, 0, 0, 0, 0, 0], [v[0][1], v[1][2], D, 4, g, 0, 0, 0, 0, 0], [v[1][1], v[0][2], D, 4, g, 0, 0, 0, 0, 0]);
  });
  const n = rest.length / 3, mass = count.map((c) => (c * RHO * w * h * 2 * z) / 8), M = mass.reduce((a, b) => a + b, 0);
  let cx = 0, cy = 0; for (let i = 0; i < n; i++) { cx += rest[i * 3] * mass[i] / M; cy += rest[i * 3 + 1] * mass[i] / M; }
  for (let i = 0; i < n; i++) { rest[i * 3] -= cx; rest[i * 3 + 1] -= cy; }
  // the outline, for pushing on air and water
  const has = new Set(cells.map(([i, j]) => i * 4096 + j)), skin = [];
  for (const [i, j] of cells) for (const [di, dj, p, q] of [[1, 0, [1, 0], [1, 1]], [-1, 0, [0, 1], [0, 0]], [0, 1, [1, 1], [0, 1]], [0, -1, [0, 0], [1, 0]]]) if (!has.has((i + di) * 4096 + j + dj)) skin.push(node(i + p[0], j + p[1], 0), node(i + q[0], j + q[1], 0), node(i + p[0], j + p[1], 1), node(i + q[0], j + q[1], 1));
  const f = Float32Array, I = Int32Array, m = springs.length;
  return { n, K, M, cx, cy, w, h, z, top: Math.max(...rest.filter((_, i) => i % 3 === 1)), low: Math.min(...rest.filter((_, i) => i % 3 === 1)), eyes, mid: mid.map(([x, y]) => [x - cx, y - cy]),
    rest: f.from(rest), mass: f.from(mass), a: I.from(springs, (s) => s[0]), b: I.from(springs, (s) => s[1]), len: f.from(springs, (s) => s[2]), kind: Uint8Array.from(springs, (s) => s[3]), grp: Uint8Array.from(springs, (s) => s[4]), side: f.from(springs, (s) => s[5]),
    e: I.from(springs.flatMap((s) => s.slice(6))), m, skin: I.from(skin), cells };
}

const LAWS = { gravity: 1, air: 1, grip: 1, bounce: 0 };
/** One living body. world.ground(x, y, z) gives the floor height; leave it out for an endless flat floor. */
export function createBody(plan, { x = 0, y = 0, z = 0, face = 0 } = {}) {
  const { n, m, K, rest, a, b, len, kind, grp, side, e, skin } = plan;
  const p = new Float64Array(n * 3), q = new Float64Array(n * 3), v = new Float64Array(n * 3), im = Float64Array.from(plan.mass, (k) => 1 / k), now = Float64Array.from(len), touch = new Uint8Array(n), drive = new Float64Array(K * 4);
  const c = Math.cos(face), s = Math.sin(face), lift = y - plan.low + 0.02;
  for (let i = 0; i < n; i++) { const X = rest[i * 3], Z = rest[i * 3 + 2]; p[i * 3] = x + X * c + Z * s; p[i * 3 + 1] = lift + rest[i * 3 + 1]; p[i * 3 + 2] = z - X * s + Z * c; }
  const body = { plan, p, v, touch, t: 0, brain: null, effort: 1, heading: face, turn: 0, laws: { ...LAWS }, wet: 0, water: -1e9, fluid: 0, mid: [x, lift, z], vel: [0, 0, 0], fwd: [c, 0, -s], up: [0, 1, 0], right: [s, 0, c], feet: 0, ground: null, ox: 0, oz: 0 };
  function axes() { // where it is and which way it's pointing, averaged over every node
    let X = 0, Y = 0, Z = 0, A = 0, B = 0, C = 0, M = 0;
    for (let i = 0; i < n; i++) { const k = plan.mass[i], o = i * 3; X += p[o] * k; Y += p[o + 1] * k; Z += p[o + 2] * k; A += v[o] * k; B += v[o + 1] * k; C += v[o + 2] * k; M += k; }
    X /= M; Y /= M; Z /= M; body.mid[0] = X; body.mid[1] = Y; body.mid[2] = Z; body.vel[0] = A / M; body.vel[1] = B / M; body.vel[2] = C / M;
    const f = [0, 0, 0], r = [0, 0, 0], u = [0, 0, 0];
    for (let i = 0; i < n; i++) { const o = i * 3, k = plan.mass[i], dx = (p[o] - X) * k, dy = (p[o + 1] - Y) * k, dz = (p[o + 2] - Z) * k, rx = rest[o], ry = rest[o + 1], rz = rest[o + 2]; f[0] += dx * rx; f[1] += dy * rx; f[2] += dz * rx; u[0] += dx * ry; u[1] += dy * ry; u[2] += dz * ry; r[0] += dx * rz; r[1] += dy * rz; r[2] += dz * rz; }
    const unit = (g, w) => { const l = Math.hypot(...g) || 1; g[0] /= l; g[1] /= l; g[2] /= l; w[0] = g[0]; w[1] = g[1]; w[2] = g[2]; };
    unit(r, body.right); // sideways is the steadiest direction; the other two are measured against it
    const long = Math.hypot(...f) > Math.hypot(...u);
    if (long) { const d = f[0] * r[0] + f[1] * r[1] + f[2] * r[2]; for (let k = 0; k < 3; k++) f[k] -= d * r[k]; unit(f, body.fwd); const F = body.fwd; unit([r[1] * F[2] - r[2] * F[1], r[2] * F[0] - r[0] * F[2], r[0] * F[1] - r[1] * F[0]], body.up); } else { const d = u[0] * r[0] + u[1] * r[1] + u[2] * r[2]; for (let k = 0; k < 3; k++) u[k] -= d * r[k]; unit(u, body.up); const W = body.up; unit([W[1] * r[2] - W[2] * r[1], W[2] * r[0] - W[0] * r[2], W[0] * r[1] - W[1] * r[0]], body.fwd); }
  }
  function flex() { // the brain is a set of rhythms; this turns them into spring lengths
    const g = body.brain;
    if (!g || !body.effort) { for (let i = 0; i < m; i++) now[i] += (len[i] - now[i]) * 0.2; return; }
    const w = body.t * g[0] * 6.2831853, S = Math.sin(w) * body.effort, C = Math.cos(w) * body.effort;
    for (let k = 0; k < K; k++) for (let j = 0; j < 4; j++) drive[k * 4 + j] = g[1 + k * 8 + j * 2] * S + g[2 + k * 8 + j * 2] * C;
    for (let i = 0; i < m; i++) {
      const o = grp[i] * 4;
      if (kind[i] === 1) now[i] = len[i] * Math.min(1.4, Math.max(0.62, 1 + drive[o] + drive[o + 1] * side[i])); else if (kind[i] === 2) now[i] = len[i] * Math.min(1.4, Math.max(0.62, 1 + drive[o + 2] + drive[o + 3] * side[i]));
    }
    for (let i = 0; i < m; i++) if (kind[i] === 3) { const o = i * 4, H1 = (now[e[o]] + now[e[o + 1]]) / 2, W1 = (now[e[o + 2]] + now[e[o + 3]]) / 2; now[i] = Math.sqrt(H1 * H1 + W1 * W1); }
  }
  function swim() { // every patch of skin pushes on what it's moving through
    const thick = body.laws.air * 1.2, deep = body.water;
    if (thick < 25 && body.mid[1] - plan.top - 1 > deep) { const k = 1 / (1 + 0.012 * body.laws.air * Math.hypot(...body.vel) * DT); if (k < 0.99999) for (let i = 0; i < n * 3; i++) v[i] *= k; body.wet = 0; return; }
    const w = 2 * plan.z; let wet = 0;
    for (let i = 0; i < skin.length; i += 4) {
      const A = skin[i] * 3, B = skin[i + 1] * 3, C = skin[i + 2] * 3, D = skin[i + 3] * 3, y = (p[A + 1] + p[B + 1] + p[C + 1] + p[D + 1]) / 4, under = y < deep; if (under) wet++;
      const rho = under ? 1000 : thick; if (rho < 2) continue;
      const ux = p[B] - p[A], uy = p[B + 1] - p[A + 1], uz = p[B + 2] - p[A + 2], wx = p[C] - p[A], wy = p[C + 1] - p[A + 1], wz = p[C + 2] - p[A + 2];
      let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; const area = Math.hypot(nx, ny, nz) || 1e-9; nx /= area; ny /= area; nz /= area;
      const vx = (v[A] + v[B] + v[C] + v[D]) / 4, vy = (v[A + 1] + v[B + 1] + v[C + 1] + v[D + 1]) / 4, vz = (v[A + 2] + v[B + 2] + v[C + 2] + v[D + 2]) / 4, vn = vx * nx + vy * ny + vz * nz;
      const mass = 1 / im[A / 3] + 1 / im[B / 3] + 1 / im[C / 3] + 1 / im[D / 3]; let f = (-0.75 * rho * area * vn * Math.abs(vn) * DT) / mass; f = Math.max(-Math.abs(vn) * 0.5, Math.min(Math.abs(vn) * 0.5, f));
      const drag = 1 - Math.min(0.2, 0.004 * rho * area * Math.hypot(vx, vy, vz) * DT / mass);
      for (const N of [A, B, C, D]) { v[N] = v[N] * drag + f * nx; v[N + 1] = v[N + 1] * drag + f * ny; v[N + 2] = v[N + 2] * drag + f * nz; }
    }
    body.wet = wet / (skin.length / 4 || 1);
    const solid = RHO + (985 - RHO) * Math.min(1, thick / 300); // in thick air they weigh what we do, so they hang there instead of shooting up
    for (let i = 0; i < n; i++) v[i * 3 + 1] += body.laws.gravity * G0 * (p[i * 3 + 1] < deep ? 1000 / (RHO * 1.35) : Math.min(3, thick / solid)) * DT; // floating
  }
  function balance() { // an inner ear: it stops itself tipping sideways, and leans into turns
    const F = body.fwd, R = body.right, want = Math.atan2(Math.sin(body.heading - Math.atan2(-F[2], F[0])), Math.cos(body.heading - Math.atan2(-F[2], F[0])));
    let on = 0; for (let i = 0; i < n; i++) on += touch[i]; body.feet = on;
    const hold = on ? 1 : body.wet || body.laws.air > 100 ? 0.5 : 0.12; if (body.laws.grip < 0.02 && !body.wet && body.laws.air < 100) return;
    let ax = 0, az = 0, ay = 0, M = 0, I = 1e-6;
    for (let i = 0; i < n; i++) { const o = i * 3, k = plan.mass[i], rx = p[o] - body.mid[0], ry = p[o + 1] - body.mid[1], rz = p[o + 2] - body.mid[2], vx = v[o] - body.vel[0], vy = v[o + 1] - body.vel[1], vz = v[o + 2] - body.vel[2]; ax += k * (ry * vz - rz * vy); ay += k * (rz * vx - rx * vz); az += k * (rx * vy - ry * vx); I += k * (rx * rx + ry * ry + rz * rz) * 0.66; M += k; }
    const roll = (ax * F[0] + ay * F[1] + az * F[2]) / I, yaw = ay / I, pitch = (ax * R[0] + ay * R[1] + az * R[2]) / I, nose = body.up[1] > 0 ? F[1] : Math.sign(F[1] || 1); // nose up is positive
    const tip = body.up[1] >= 0 ? R[1] : Math.sign(R[1] || 1) * (2 - Math.abs(R[1]));
    const wr = (tip * 9 - roll * 2.4) * hold * DT * 5, wy = (Math.max(-1.1, Math.min(1.1, want * 2)) - yaw) * hold * DT * 5, wp = Math.abs(nose) < 0.14 ? 0 : (-Math.sign(nose) * (Math.abs(nose) - 0.14) * 9 - pitch * 1.2) * hold * DT * 5;
    for (let i = 0; i < n; i++) { const o = i * 3, rx = p[o] - body.mid[0], ry = p[o + 1] - body.mid[1], rz = p[o + 2] - body.mid[2], wx = F[0] * wr + R[0] * wp, wY = F[1] * wr + R[1] * wp + wy, wz = F[2] * wr + R[2] * wp; v[o] += wY * rz - wz * ry; v[o + 1] += wz * rx - wx * rz; v[o + 2] += wx * ry - wY * rx; }
  }
  function step(collide) {
    body.t += DT; flex(); swim(); balance();
    const g = -body.laws.gravity * G0 * H, mu = 1.15 * body.laws.grip, bounce = body.laws.bounce, floor = body.ground;
    if (collide) collide(body);
    touch.fill(0);
    for (let sub = 0; sub < SUB; sub++) {
      for (let i = 0; i < n * 3; i += 3) { v[i + 1] += g; q[i] = p[i]; q[i + 1] = p[i + 1]; q[i + 2] = p[i + 2]; p[i] += v[i] * H; p[i + 1] += v[i + 1] * H; p[i + 2] += v[i + 2] * H; }
      for (let i = 0; i < m; i++) {
        const A = a[i] * 3, B = b[i] * 3, wa = im[a[i]], wb = im[b[i]], dx = p[B] - p[A], dy = p[B + 1] - p[A + 1], dz = p[B + 2] - p[A + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-9;
        const k = kind[i], soft = k === 4 ? 0.12 : k === 3 ? 0.4 : k === 0 ? 0.7 : 0.55, l = (soft * (d - now[i])) / (d * (wa + wb)), fa = l * wa, fb = l * wb;
        p[A] += dx * fa; p[A + 1] += dy * fa; p[A + 2] += dz * fa; p[B] -= dx * fb; p[B + 1] -= dy * fb; p[B + 2] -= dz * fb;
      }
      for (let i = 0; i < n; i++) {
        const o = i * 3, y = floor ? floor(p[o], p[o + 1], p[o + 2]) : 0, deep = y - p[o + 1]; let up = 0;
        if (deep > 0 && deep < 1.5) { // the floor pushes back, and grips as hard as it's pushed
          touch[i] = 1; const fall = v[o + 1]; p[o + 1] = y; if (bounce > 0.02 && fall < -1) up = -fall * bounce * 0.97;
          const dx = p[o] - q[o], dz = p[o + 2] - q[o + 2], d = Math.hypot(dx, dz), can = mu * deep;
          if (d <= can) { p[o] = q[o]; p[o + 2] = q[o + 2]; } else if (d > 0) { const k = can / d; p[o] -= dx * k; p[o + 2] -= dz * k; }
        }
        v[o] = (p[o] - q[o]) / H; v[o + 1] = up || (p[o + 1] - q[o + 1]) / H; v[o + 2] = (p[o + 2] - q[o + 2]) / H;
      }
    }
    axes();
  }
  axes();
  return Object.assign(body, { step, axes });
}
