// Creatures living in the town: bumping into things, falling in the lake, going for a walk.
// No drawing here, so tests can run a whole town of them in Node.
import { LAKE, TREES, HALF } from '../world/sim.js';
import { DT, createBody } from './body.js';

const R = 4.3; // nothing on a creature is further than this from its middle
const inLake = (x, z, m = 0) => x > LAKE.x0 - m && x < LAKE.x1 + m && z > LAKE.z0 - m && z < LAKE.z1 + m;
/** Height of the floor at a point. In the lake that's the bottom, unless it's frozen. */
function floorAt(sim) {
  return (x, y, z) => {
    if (Math.abs(x) > HALF || Math.abs(z) > HALF) return -1e9;
    if (!inLake(x, z)) return 0;
    if (sim.lake.ice > 0.6) return sim.waterTop();
    return -LAKE.depth;
  };
}

export function createLife(sim) {
  const list = [], floor = floorAt(sim), heard = new Set(), emit = (t, d) => heard.forEach((f) => f(t, d));
  let clock = 0, ids = 0;

  function add(plan, { x = 0, z = 4, y = 0, face = 0, ...more } = {}) {
    const body = createBody(plan, { x, y, z, face }); body.ground = floor;
    const c = { id: ++ids, body, plan, goal: null, wait: 1.5, stuck: 0, gone: false, held: null, down: 0, tape: [], every: 1, skip: 0, cells: new Float32Array(plan.cells.length * 3), reach: 0.5 * Math.max(plan.w, plan.h) + 0.12, mood: 'new', born: clock, walked: 0, ...more };
    c.corners = plan.cells.map((_, i) => i); // filled in below: the eight nodes of each cell
    const key = new Map(); for (let i = 0; i < plan.n; i++) key.set(`${Math.round((plan.rest[i * 3] + plan.cx) / plan.w)},${Math.round((plan.rest[i * 3 + 1] + plan.cy) / plan.h)},${plan.rest[i * 3 + 2] > 0 ? 1 : 0}`, i);
    c.corners = Int32Array.from(plan.cells.flatMap(([i, j]) => [0, 1].flatMap((k) => [[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b]) => key.get(`${i + a},${j + b},${k}`)))));
    c.prev = Float64Array.from(body.p); list.push(c); emit('born', c); return c;
  }
  const remove = (c) => { const i = list.indexOf(c); if (i >= 0) list.splice(i, 1); };

  // ---- bumping into things -------------------------------------------------------------------
  function spots(c) { const { p } = c.body, k = c.corners, o = c.cells; for (let i = 0; i < o.length / 3; i++) for (let a = 0; a < 3; a++) { let s = 0; for (let j = 0; j < 8; j++) s += p[k[i * 8 + j] * 3 + a]; o[i * 3 + a] = s / 8; } }
  function bump(c) {
    const { body, plan } = c, { p, v, mid } = body, S = body.right, arm = Math.max(0, plan.z - c.reach * 0.8); let knocks = 0;
    for (const b of sim.bodies) {
      if (b.gone || b.mode === 'fly' || b.kind === 'blob') continue;
      const big = b.shape === 'box' ? Math.hypot(b.size[0], b.size[1], b.size[2]) * b.s : b.hh * b.s, dx = b.p[0] - mid[0], dy = b.p[1] - mid[1], dz = b.p[2] - mid[2];
      if (dx * dx + dy * dy + dz * dz > (R + big) ** 2) continue;
      const t = b.rb.translation(), lv = b.rb.linvel(), M = b.rb.mass(); let jx = 0, jy = 0, jz = 0, best = 0, at = null, nudge = 0;
      if (b.shape === 'box') {
        const q = b.rb.rotation(), hx = b.size[0] * b.s + 0.06, hy = b.size[1] * b.s + 0.06, hz = b.size[2] * b.s + 0.06, av = b.rb.angvel();
        // the box's own axes
        const xx = 1 - 2 * (q.y * q.y + q.z * q.z), xy = 2 * (q.x * q.y + q.w * q.z), xz = 2 * (q.x * q.z - q.w * q.y), yx = 2 * (q.x * q.y - q.w * q.z), yy = 1 - 2 * (q.x * q.x + q.z * q.z), yz = 2 * (q.y * q.z + q.w * q.x), zx = xy * yz - xz * yy, zy = xz * yx - xx * yz, zz = xx * yy - xy * yx;
        for (let i = 0; i < plan.n; i++) {
          const o = i * 3, X = p[o] - t.x, Y = p[o + 1] - t.y, Z = p[o + 2] - t.z, a = X * xx + Y * xy + Z * xz, e = X * yx + Y * yy + Z * yz, f = X * zx + Y * zy + Z * zz, ax = hx - Math.abs(a), ay = hy - Math.abs(e), az = hz - Math.abs(f);
          if (ax < 0 || ay < 0 || az < 0) continue;
          let nx, ny, nz, d; if (ay < ax && ay < az) { const s = Math.sign(e) || 1; nx = yx * s; ny = yy * s; nz = yz * s; d = ay; } else if (ax < az) { const s = Math.sign(a) || 1; nx = xx * s; ny = xy * s; nz = xz * s; d = ax; } else { const s = Math.sign(f) || 1; nx = zx * s; ny = zy * s; nz = zz * s; d = az; }
          const px = Math.min(d, 0.12); p[o] += nx * px; p[o + 1] += ny * px; p[o + 2] += nz * px;
          const bx = lv.x + av.y * Z - av.z * Y, by = lv.y + av.z * X - av.x * Z, bz = lv.z + av.x * Y - av.y * X, m = plan.mass[i], vn = (v[o] - bx) * nx + (v[o + 1] - by) * ny + (v[o + 2] - bz) * nz;
          if (vn < 0) { const j = (-vn * (1 + sim.laws.bounce * 0.9)) / (1 / m + 1 / M); v[o] += (j / m) * nx; v[o + 1] += (j / m) * ny; v[o + 2] += (j / m) * nz; jx -= j * nx; jy -= j * ny; jz -= j * nz; if (j > best) { best = j; at = { x: p[o], y: p[o + 1], z: p[o + 2] }; } }
          const grip = 1 - Math.min(0.5, 0.4 * sim.laws.grip); if (ny > 0.5) { v[o] = bx + (v[o] - bx) * grip; v[o + 2] = bz + (v[o + 2] - bz) * grip; body.touch[i] = 1; }
        }
      } else { // round things meet the creature's cells, each one a little sausage lying sideways
        const rad = (b.shape === 'capsule' ? b.size[1] : b.size) * b.s + c.reach, tall = b.shape === 'capsule' ? b.size[0] * b.s : 0;
        for (let i = 0; i < plan.cells.length; i++) {
          let X = t.x - c.cells[i * 3], Y = t.y - c.cells[i * 3 + 1], Z = t.z - c.cells[i * 3 + 2]; Y -= Math.max(-tall, Math.min(tall, Y));
          const u = Math.max(-arm, Math.min(arm, X * S[0] + Y * S[1] + Z * S[2])); X -= u * S[0]; Y -= u * S[1]; Z -= u * S[2];
          const d = Math.hypot(X, Y, Z); if (d > rad || d < 1e-6) continue;
          const nx = X / d, ny = Y / d, nz = Z / d, o0 = c.corners[i * 8] * 3, cv = [0, 0, 0]; let m = 0; for (let j = 0; j < 8; j++) { const o = c.corners[i * 8 + j] * 3; cv[0] += v[o] / 8; cv[1] += v[o + 1] / 8; cv[2] += v[o + 2] / 8; m += plan.mass[o / 3]; }
          void o0; const vn = (lv.x - cv[0]) * nx + (lv.y - cv[1]) * ny + (lv.z - cv[2]) * nz, out = Math.min(4, (rad - d) * 9), want = out - vn;
          if (want <= 0) continue;
          const j = (want * (vn < -1 ? 1 + b.e * 0.5 : 1)) / (1 / m + 1 / M) * 0.5; jx += j * nx; jy += j * ny; jz += j * nz; best = Math.max(best, j); nudge = Math.max(nudge, rad - d);
          for (let k = 0; k < 8; k++) { const o = c.corners[i * 8 + k] * 3; v[o] -= (j / m) * nx; v[o + 1] -= (j / m) * ny; v[o + 2] -= (j / m) * nz; }
        }
      }
      const kick = Math.hypot(jx, jy, jz) / M;
      if (kick < 0.02) continue;
      if (b.kind === 'person' && b.mode === 'walk' && kick > 0.5) sim.setMode(b, 'down');
      if (b.kind === 'car' && b.mode === 'drive' && kick > 1.4) sim.setMode(b, 'loose');
      const k = Math.min(1, 9 / kick), J = { x: jx * k, y: jy * k, z: jz * k };
      if (at && M < 60000) b.rb.applyImpulseAtPoint(J, at, true); else b.rb.applyImpulse(J, true);
      if (kick > 2.4 && clock - (b.bumped || -9) > 0.6) { b.bumped = clock; knocks++; emit('bump', { c, b, kick }); }
    }
    for (const t of TREES) { // trunks don't move
      if (Math.abs(t.x - mid[0]) > R || Math.abs(t.z - mid[2]) > R || mid[1] > 6) continue;
      const r = 0.42 * t.s; for (let i = 0; i < plan.n; i++) { const o = i * 3, X = p[o] - t.x, Z = p[o + 2] - t.z, d = Math.hypot(X, Z); if (d >= r || p[o + 1] > 2.6 * t.s) continue; const nx = X / (d || 1), nz = Z / (d || 1), vn = v[o] * nx + v[o + 2] * nz; p[o] = t.x + nx * r; p[o + 2] = t.z + nz * r; if (vn < 0) { v[o] -= vn * nx; v[o + 2] -= vn * nz; } }
    }
    for (const other of list) { // and each other
      if (other.id <= c.id || other.gone || Math.hypot(other.body.mid[0] - mid[0], other.body.mid[1] - mid[1], other.body.mid[2] - mid[2]) > 2 * R) continue;
      const A = c.cells, B = other.cells, rad = (c.reach + other.reach) * 0.95, wide = (plan.z + other.plan.z) * 0.62;
      for (let i = 0; i < A.length; i += 3) for (let j = 0; j < B.length; j += 3) {
        const X = B[j] - A[i], Y = B[j + 1] - A[i + 1], Z = B[j + 2] - A[i + 2], s = X * S[0] + Y * S[1] + Z * S[2], u = Math.max(-wide + 0.2, Math.min(wide - 0.2, s)), a = X - u * S[0], e = Y - u * S[1], f = Z - u * S[2], d = Math.hypot(a, e, f);
        if (d > rad || d < 1e-6) continue; const g = ((rad - d) / d) * 1.1, share = other.plan.M / (plan.M + other.plan.M);
        for (let k = 0; k < 8; k++) { const o = c.corners[(i / 3) * 8 + k] * 3, w = other.corners[(j / 3) * 8 + k] * 3; v[o] -= a * g * share; v[o + 1] -= e * g * share; v[o + 2] -= f * g * share; other.body.v[w] += a * g * (1 - share); other.body.v[w + 1] += e * g * (1 - share); other.body.v[w + 2] += f * g * (1 - share); }
      }
    }
    return knocks;
  }
  function banks({ body, plan }) { // the lake has steep sides
    const { p, v } = body, t = sim.lake.ice > 0.6 ? sim.waterTop() : 0;
    for (let i = 0; i < plan.n; i++) {
      const o = i * 3, x = p[o], y = p[o + 1], z = p[o + 2];
      if (y > t - 0.25 || y < -5 || inLake(x, z) || Math.abs(x) > HALF || Math.abs(z) > HALF) continue;
      const cx = Math.max(LAKE.x0 + 0.02, Math.min(LAKE.x1 - 0.02, x)), cz = Math.max(LAKE.z0 + 0.02, Math.min(LAKE.z1 - 0.02, z)), away = Math.hypot(cx - x, cz - z);
      if (away < 1 && away < -y) { p[o] = cx; p[o + 2] = cz; if (cx !== x) v[o] *= 0.2; if (cz !== z) v[o + 2] *= 0.2; } else { p[o + 1] = 0; v[o + 1] = Math.max(0, v[o + 1]); }
    }
  }

  // ---- deciding where to go -------------------------------------------------------------------
  const clear = (x, z, me) => { // how bad it would be to stand here
    let bad = Math.abs(x) > HALF - 4 || Math.abs(z) > HALF - 4 ? 6 : 0;
    if (inLake(x, z, 1.6) && sim.lake.volume > 0.3) bad += me.swims ? 0.2 : 2.5;
    for (const t of TREES) if (Math.hypot(t.x - x, t.z - z) < 2) bad += 1.4;
    for (const b of sim.bodies) { if (b.gone || b.p[1] - b.hh * b.s > 3.5) continue; if (b.kind === 'block' && b.f === 0) { if (Math.abs(b.p[0] - x) < b.size[0] + 2 && Math.abs(b.p[2] - z) < b.size[2] + 2) bad += 4; } else if (b.kind === 'car' && Math.hypot(b.p[0] - x, b.p[2] - z) < 4) bad += 2; }
    for (const o of list) if (o !== me && !o.gone && Math.hypot(o.body.mid[0] - x, o.body.mid[2] - z) < 4) bad += 1.5;
    return bad;
  };
  function decide(c) {
    const { mid } = c.body, still = c.last ? Math.hypot(mid[0] - c.last[0], mid[2] - c.last[1]) : 9; c.last = [mid[0], mid[2]];
    if (c.busy) { c.body.heading = 0; return; } // practising: keep going straight
    c.stuck = still < 0.12 && !c.goal?.stay ? c.stuck + 1 : 0;
    const there = c.goal && Math.hypot(c.goal.x - mid[0], c.goal.z - mid[2]) < 3.2;
    if (there) { emit('there', c); }
    if (!c.asleep) { let near = 26, meal = null; for (const b of sim.bodies) if (b.food && !b.gone && b.p[1] < 4) { const d = Math.hypot(b.p[0] - mid[0], b.p[2] - mid[2]); if (d < near) { near = d; meal = b; } } if (meal) { c.goal = { x: meal.p[0], z: meal.p[2], until: clock + 9 }; if (near < 4.4 && Math.abs(meal.p[1] - mid[1]) < 4) { sim.vanish(meal); c.eaten = (c.eaten || 0) + 1; c.goal = null; for (let i = 1; i < c.body.v.length; i += 3) c.body.v[i] += 2.6; emit('eat', { c, b: meal }); } } }
    if (!c.goal || there || c.stuck > 14 || clock > c.goal.until) { for (let i = 0; i < 12; i++) { const x = (Math.random() * 2 - 1) * 17, z = (Math.random() * 2 - 1) * 17; if (clear(x, z, c) < 1 && Math.hypot(x - mid[0], z - mid[2]) > 6) { c.goal = { x, z, until: clock + 26 }; break; } } if (c.stuck > 14) c.stuck = 0; }
    if (!c.goal) return;
    const aim = Math.atan2(-(c.goal.z - mid[2]), c.goal.x - mid[0]); let best = 1e9, pick = aim;
    for (let i = -6; i <= 6; i++) { const a = aim + i * 0.42; let cost = Math.abs(i) * 0.34 + Math.abs(Math.atan2(Math.sin(a - c.body.heading), Math.cos(a - c.body.heading))) * 0.22; for (const d of [3.2, 5.4, 8]) cost += clear(mid[0] + Math.cos(a) * d, mid[2] - Math.sin(a) * d, c) * (d < 4 ? 1 : d < 6 ? 0.7 : 0.35); if (cost < best) { best = cost; pick = a; } }
    c.body.heading = pick;
  }

  // ---- every step ---------------------------------------------------------------------------------
  let tick = 0;
  const api = { away: false };
  function step() {
    if (api.away) return;
    clock += DT; tick++;
    const laws = sim.laws, w = laws.spin * 0.95;
    for (const c of list) {
      if (c.gone) continue;
      const { body } = c, { p, v, mid } = body;
      Object.assign(body.laws, { gravity: laws.gravity, air: laws.air, grip: laws.grip, bounce: laws.bounce });
      body.water = inLake(mid[0], mid[2], 0.5) && sim.lake.ice < 0.6 && sim.lake.volume > 0.05 ? sim.waterTop() : -1e9;
      if ((tick + c.id * 7) % 12 === 0) decide(c);
      if (c.wait > 0) c.wait -= DT;
      body.effort += ((c.wait > 0 || c.asleep ? 0 : c.limp ? 0.3 : 1) - body.effort) * 0.05;
      if (w) for (let o = 0; o < v.length; o += 3) { v[o] += (w * w * p[o] - 2 * w * v[o + 2]) * DT; v[o + 2] += (w * w * p[o + 2] + 2 * w * v[o]) * DT; }
      if (laws.pull > 0.01) { let ax = 0, ay = 0, az = 0, mass = 1; for (const b of sim.bodies) if (!b.gone && b.mode !== 'fly' && b.m) { const X = b.p[0] - mid[0], Y = b.p[1] - mid[1], Z = b.p[2] - mid[2], d2 = X * X + Y * Y + Z * Z + 12, k = b.m / (d2 * Math.sqrt(d2)); ax += X * k; ay += Y * k; az += Z * k; mass += b.m; } const K = (laws.pull * 900) / mass * DT; for (let o = 0; o < v.length; o += 3) { v[o] = (v[o] + ax * K) * 0.9975; v[o + 1] = (v[o + 1] + ay * K) * 0.9975; v[o + 2] = (v[o + 2] + az * K) * 0.9975; } }
      if (c.held) { const h = c.held, X = h.x - mid[0], Y = h.y - mid[1], Z = h.z - mid[2]; for (let o = 0; o < v.length; o += 3) { v[o] += (X * 7 - v[o]) * 0.14; v[o + 1] += (Y * 7 - v[o + 1]) * 0.14 + laws.gravity * 9.81 * DT; v[o + 2] += (Z * 7 - v[o + 2]) * 0.14; } }
      c.prev.set(p); spots(c); bump(c); body.step(); banks(c);
      for (let o = 0; o < v.length; o += 3) { const s = Math.hypot(v[o], v[o + 1], v[o + 2]); if (s > 45) { v[o] *= 45 / s; v[o + 1] *= 45 / s; v[o + 2] *= 45 / s; } }
      c.walked += Math.hypot(body.vel[0], body.vel[2]) * DT;
      const lost = !Number.isFinite(mid[0]) || mid[1] < -40 || mid[1] > 95 || Math.abs(mid[0]) > 130 || Math.abs(mid[2]) > 130;
      if (lost) { if (!Number.isFinite(mid[0]) || laws.gravity > 0.1 && laws.spin < 0.1 && laws.pull < 0.1) { place(c, 1, 24, 4); emit('back', c); } else { c.gone = true; emit('gone', c); } } else if (!sim.normal && ++c.skip % (2 * c.every) === 0) { c.tape.push(Float32Array.from(p)); if (c.tape.length > 500) { c.tape = c.tape.filter((_, i) => i % 2 === 0); c.every *= 2; } }
    }
  }
  function place(c, x, y, z, face = c.body.heading) { // set it down somewhere, in one piece
    const f = createBody(c.plan, { x, y, z, face }); c.body.p.set(f.p); c.body.v.fill(0); c.body.heading = face; c.body.axes(); c.prev.set(c.body.p); c.gone = false; c.goal = null; c.tape = []; c.every = 1;
  }
  /** Time runs backwards for them too. k goes from 0, now, to 1, the moment before things were broken. */
  function rewind(k) { for (const c of list) { const t = c.tape; if (!t.length) continue; c.gone = false; c.body.p.set(t[Math.round((t.length - 1) * (1 - k))]); c.prev.set(c.body.p); c.body.v.fill(0); c.body.axes(); } }
  function rested() { for (const c of list) { if (!Number.isFinite(c.body.mid[0]) || (c.gone && !c.tape.length)) place(c, 0, 12, 5); c.gone = false; c.tape = []; c.every = 1; c.skip = 0; c.body.v.fill(0); c.goal = null; c.wait = 0.4; } }
  const stop = sim.guest(step);
  return Object.assign(api, { list, add, remove, place, rewind, rested, step, stop, clear, on: (f) => { heard.add(f); return () => heard.delete(f); }, at: () => clock });
}
