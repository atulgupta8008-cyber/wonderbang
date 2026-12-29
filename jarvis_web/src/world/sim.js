// The town's physics. Nothing is drawn here, so tests can run it in Node.
// Rapier handles collisions; this file adds the laws: air, water, traction, spin, mutual pull.
import { LAKE, SWING } from './spots.js';
import { normalise, isNormal } from '../lib/recipe.js';

export const HALF = 30; // the town is a 60 by 60 metre slab
export { LAKE, SWING };
export const ANCHOR = { x: -25.5, y: 0, z: -25.5 };
export const ROPE = 13;
const G0 = 9.81;
const DT = 1 / 60;
const AIR = 1.2; // kg per cubic metre
const LANES = { car: 19, inner: 14.5, outer: 23.2 };

export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/** A point on a square loop with rounded corners. s is the distance travelled along it. */
export function loop(half, s, r = 6) {
  const side = 2 * (half - r), arc = (Math.PI / 2) * r, part = side + arc;
  s = ((s % (4 * part)) + 4 * part) % (4 * part);
  const k = Math.floor(s / part), u = s - k * part;
  let x, z, dx, dz; // the first side runs along the front edge, towards +x
  if (u < side) { x = -half + r + u; z = half; dx = 1; dz = 0; } else {
    const a = (u - side) / r;
    x = half - r + Math.sin(a) * r; z = half - r + Math.cos(a) * r; dx = Math.cos(a); dz = -Math.sin(a);
  }
  for (let i = 0; i < k; i++) { [x, z] = [z, -x]; [dx, dz] = [dz, -dx]; }
  return { x, z, dx, dz };
}
export const loopLength = (half, r = 6) => 4 * (2 * (half - r) + (Math.PI / 2) * r);

/** One moment of a pendulum. Shared by the swing in the town and the swing test. */
export function swingStep(s, laws, dt) {
  const fluid = AIR * laws.air;
  const g = laws.gravity * G0 * (985 - fluid) / (985 + fluid / 2);
  s.w += (-(g / SWING.L) * Math.sin(s.a) - (0.004 * laws.air) * s.w * Math.abs(s.w)) * dt;
  s.a += s.w * dt;
}
/** Seconds for one full swing, or null if it never comes back. */
export function swingPeriod(laws) {
  const s = { a: 0.5, w: 0 };
  const cross = [];
  for (let t = 0; t < 60 && cross.length < 2; t += DT / 4) { const a = s.a; swingStep(s, laws, DT / 4); if (a < 0 && s.a >= 0) cross.push(t); }
  return cross.length === 2 && laws.gravity > 0.01 ? cross[1] - cross[0] : null;
}

export const BUILDINGS = [ // x, z, width, depth, floors, roof, colour, halves?
  [-10, -9, 5.2, 5, 4, 'gable', 0, 1], [-3.4, -9.6, 5, 4.6, 5, 'flat', 1, 1], [3.4, -9, 5.2, 5, 3, 'gable', 2, 1], [10, -9.4, 5, 4.6, 5, 'tank', 3, 1],
  [-16.5, -26.6, 5.6, 4.6, 3, 'gable', 2, 0], [-8, -26.8, 5, 4.4, 5, 'flat', 0, 0], [0.5, -26.6, 6, 4.6, 2, 'gable', 3, 0], [9, -26.8, 5, 4.4, 4, 'tank', 1, 0], [18, -26.6, 5.6, 4.6, 2, 'gable', 0, 0],
  [-26.8, -12, 4.4, 5.4, 4, 'flat', 3, 0], [-26.6, -2.5, 4.6, 5.6, 2, 'gable', 1, 0], [-26.8, 7, 4.4, 5, 3, 'tank', 2, 0],
];
export const FLOOR = 2.5;
export const TREES = (() => {
  const r = rng(11), out = [];
  const fixed = [[-12.2, 12.2], [-6.4, -5.2], [0.4, 1.2], [-12.6, -4.4], [12.6, -4.6], [0.2, -4.6]];
  fixed.forEach(([x, z]) => out.push({ x, z, s: 0.8 + r() * 0.4 }));
  while (out.length < 26) {
    const x = (r() * 2 - 1) * 28.6, z = (r() * 2 - 1) * 28.6, m = Math.max(Math.abs(x), Math.abs(z));
    if (m < 25.2 || x < -23 && z < 12 || z < -23 && x < 22) continue;
    if (out.every((t) => Math.hypot(t.x - x, t.z - z) > 2.6)) out.push({ x, z, s: 0.8 + r() * 0.7 });
  }
  return out;
})();
// vt: falling speed in ordinary air. rho: density. mu: grip. e: natural bounce.
const STUFF = {
  block: { vt: 60, rho: 1800, mu: 0.75, e: 0.02 }, roof: { vt: 60, rho: 1500, mu: 0.75, e: 0.02 },
  person: { vt: 42, rho: 985, mu: 0.6, e: 0.15 }, car: { vt: 65, rho: 2500, mu: 0.6, e: 0.1 },
  duck: { vt: 40, rho: 80, mu: 0.4, e: 0.45 }, ball: { vt: 32, rho: 75, mu: 0.5, e: 0.72 },
  balloon: { vt: 5, rho: 1.08, mu: 0.6, e: 0.2 }, bird: { vt: 14, rho: 700, mu: 0.6, e: 0.2 }, blob: { vt: 9, rho: 1000, mu: 0.02, e: 0.05 },
};
const DROP = { // shape, rough size, and what it's made of
  duck: ['ball', 0.6, 'duck'], cow: ['box', [0.85, 0.65, 0.5], 'person'], ball: ['ball', 0.55, 'ball'], meteor: ['ball', 0.8, { vt: 160, rho: 3400, mu: 0.8, e: 0.02 }],
  apple: ['ball', 0.4, { vt: 26, rho: 800, mu: 0.5, e: 0.25 }], crate: ['box', [0.7, 0.7, 0.7], { vt: 24, rho: 400, mu: 0.6, e: 0.1 }], fish: ['box', [0.7, 0.32, 0.2], { vt: 30, rho: 1010, mu: 0.15, e: 0.2 }],
  book: ['box', [0.55, 0.14, 0.42], { vt: 14, rho: 700, mu: 0.6, e: 0.05 }], snowball: ['ball', 0.5, { vt: 18, rho: 300, mu: 0.4, e: 0 }], car: ['box', [1.8, 0.7, 0.95], 'car'], person: ['capsule', [0.75, 0.6], 'person'],
  hammer: ['box', [0.5, 0.22, 0.22], { vt: 70, rho: 6000, mu: 0.7, e: 0.05 }], feather: ['box', [0.5, 0.05, 0.14], { vt: 1.6, rho: 1050, mu: 0.3, e: 0 }], stone: ['box', [0.55, 0.25, 0.55], { vt: 90, rho: 2700, mu: 0.5, e: 0.02 }],
};
const BLOBS = 34;

export function createSim(R, { seed = 7, people = 22, cars = 5 } = {}) {
  const rand = rng(seed);
  const world = new R.World({ x: 0, y: -G0, z: 0 });
  world.timestep = DT;
  const bodies = [];
  const heard = new Set();
  const emit = (type, data) => heard.forEach((f) => f(type, data));
  const MIN = R.CoefficientCombineRule.Min, MAX = R.CoefficientCombineRule.Max;
  let laws = normalise().laws, recipe = normalise(), normal = true;
  let queue = [], gust = 0, quake = 0, clock = 0, sinceBreak = 0;
  const kinds = {}; // things people have asked for: same form as DROP
  const guests = new Set(); // creatures people have drawn; they take their turn after everything else

  const groundCols = [];
  const solid = (hx, hy, hz, x, y, z, ice) => {
    const c = world.createCollider(R.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setFrictionCombineRule(MIN).setRestitutionCombineRule(MAX).setFriction(4).setRestitution(0));
    if (!ice) groundCols.push(c);
    return c;
  };
  { // the slab, with a hole for the lake
    const { x0, x1, z0, z1, depth } = LAKE, D = 3;
    const box = (ax, bx, az, bz, top) => solid((bx - ax) / 2, D, (bz - az) / 2, (ax + bx) / 2, top - D, (az + bz) / 2);
    box(-HALF, x0, -HALF, HALF, 0); box(x1, HALF, -HALF, HALF, 0); box(x0, x1, -HALF, z0, 0); box(x0, x1, z1, HALF, 0); box(x0, x1, z0, z1, -depth);
  }
  const ice = solid((LAKE.x1 - LAKE.x0) / 2, 0.2, (LAKE.z1 - LAKE.z0) / 2, (LAKE.x0 + LAKE.x1) / 2, LAKE.top - 0.2, (LAKE.z0 + LAKE.z1) / 2, true);
  ice.setEnabled(false);
  for (const t of TREES) world.createCollider(R.ColliderDesc.cylinder(1.4 * t.s, 0.3 * t.s).setTranslation(t.x, 1.4 * t.s, t.z).setFrictionCombineRule(MIN));

  function add(kind, shape, size, x, y, z, extra = {}) {
    const m = extra.stuff || STUFF[kind];
    const rb = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x, y, z).setCanSleep(true).setAngularDamping(0.15));
    const d = shape === 'ball' ? R.ColliderDesc.ball(size) : shape === 'capsule' ? R.ColliderDesc.capsule(size[0], size[1]) : R.ColliderDesc.cuboid(...size);
    const col = world.createCollider(d.setDensity(m.rho).setFriction(m.mu).setRestitution(m.e).setFrictionCombineRule(MIN).setRestitutionCombineRule(MAX).setCollisionGroups(extra.ghost ? 0x00080001 : 0xfffeffff), rb);
    const hh = shape === 'ball' ? size : shape === 'capsule' ? size[0] + size[1] : size[1];
    const b = { kind, shape, size, rb, col, ...m, hh, s: 1, want: 1, mode: '', gone: false, face: 0, vx: 0, vy: 0, vz: 0, p: [x, y, z], q: [0, 0, 0, 1], p0: [x, y, z], q0: [0, 0, 0, 1], i: bodies.length, n: bodies.filter((o) => o.kind === kind).length, ...extra };
    bodies.push(b);
    return b;
  }

  for (const [x, z, w, d, floors, roof, hue, halves] of BUILDINGS) {
    for (let f = 0; f < floors; f++) {
      const y = FLOOR / 2 + f * FLOOR;
      if (halves) for (const k of [-1, 1]) { // alternate the direction of the split, like bricks
        const along = f % 2 === 0;
        add('block', 'box', [along ? w / 4 : w / 2, FLOOR / 2, along ? d / 2 : d / 4], x + (along ? k * w / 4 : 0), y, z + (along ? 0 : k * d / 4), { hue, f });
      } else add('block', 'box', [w / 2, FLOOR / 2, d / 2], x, y, z, { hue, f });
    }
    const top = floors * FLOOR;
    if (roof === 'tank') add('roof', 'box', [1.1, 0.9, 1.1], x, top + 0.9, z, { roof, hue });
    else if (roof === 'flat') add('roof', 'box', [w / 2 + 0.2, 0.22, d / 2 + 0.2], x, top + 0.22, z, { roof, hue });
    else add('roof', 'box', [w / 2 + 0.25, 0.75, d / 2 + 0.25], x, top + 0.75, z, { roof, hue });
  }
  const walkers = [];
  for (let i = 0; i < people; i++) {
    const inner = i % 2 === 0, dir = i % 4 < 2 ? 1 : -1, half = (inner ? LANES.inner : LANES.outer) + dir * 0.45;
    const s = (Math.floor(i / 2) / (people / 2)) * loopLength(half) + rand() * 3, p = loop(half, s);
    walkers.push(add('person', 'capsule', [0.75, 0.6], p.x, 1.35, p.z, { mode: 'walk', lane: half, dir, s0: s, along: s, pace: 1.5 + rand() * 0.7, hop: rand() * 0.3, hue: Math.floor(rand() * 5), skin: Math.floor(rand() * 4), off: 0 }));
  }
  const drivers = [];
  for (let i = 0; i < cars; i++) {
    const s = (i / cars) * loopLength(LANES.car), p = loop(LANES.car, s);
    const b = add('car', 'box', [1.8, 0.7, 0.95], p.x, 0.7, p.z, { mode: 'drive', along: s, hue: i });
    b.rb.setRotation(yaw(Math.atan2(-p.dz, p.dx)), true);
    drivers.push(b);
  }
  const duck = add('duck', 'ball', 1.5, 7.6, 0.6, 7.6);
  const balls = [[-6, 8], [-5, 10.5], [-8, 10]].map(([x, z], i) => add('ball', 'ball', 0.55, x, 0.55, z, { hue: i }));
  const balloon = add('balloon', 'ball', 3, ANCHOR.x, 12, ANCHOR.z);
  balloon.rb.setEnabledRotations(false, false, false, true);
  const birds = Array.from({ length: 7 }, (_, i) => { const b = add('bird', 'box', [0.45, 0.15, 0.2], 0, 40, 0, { mode: 'fly', a: i * 0.35 + (i > 3 ? 3 : 0), r: 13 + (i % 3) * 1.6, y: 15 + (i % 4) * 0.8, lift: 0 }); b.rb.setEnabled(false); return b; });
  const blobs = Array.from({ length: BLOBS }, () => { const b = add('blob', 'ball', 0.45 + rand() * 0.55, 0, -50, 0); b.rb.setEnabled(false); b.gone = true; return b; });
  walkers.forEach((b) => setMode(b, 'walk'));
  drivers.forEach((b) => setMode(b, 'drive'));

  const lake = { volume: 1, ice: 0, boil: 0, out: 0, color: '', thick: 1, dense: 1 };
  const swing = { a: 0.7, w: 0, turned: 0 };
  const state = { light: 1, temp: 18, sunLeft: 0, snapped: false, pushed: 0 };
  const tele = fresh();
  function fresh() { return { t: 0, up: 0, lost: 0, lostPeople: 0, lostCars: 0, lostBlocks: 0, fallen: 0, skids: 0, moved: 0, top: 0, clump: 99, still: 0, hits: 0, duckY: 0, balloonY: 12, personTop: 0, duckTop: 0, carTop: 0, tests: {} }; }

  function yaw(a) { return { x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) }; }
  function setMode(b, mode) {
    b.mode = mode;
    const loose = mode === 'loose' || mode === 'down';
    if (b.kind === 'person') {
      b.rb.setEnabledRotations(loose, loose, loose, true);
      b.col.setCollisionGroups(loose ? 0xfffeffff : 0x0002fffd);
      if (mode === 'walk') { b.rb.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true); b.off = 0; }
    }
    if (b.kind === 'car') b.rb.setEnabledRotations(loose, true, loose, true);
    b.col.setFriction(loose || b.kind !== 'person' && b.kind !== 'car' ? b.mu * laws.grip : 0);
  }
  function touch() { // laws changed: every surface and body needs to know
    world.gravity = { x: 0, y: -G0 * laws.gravity, z: 0 };
    for (const b of bodies) {
      const driven = b.mode === 'walk' || b.mode === 'drive';
      b.col.setFriction(driven ? 0 : b.mu * laws.grip);
      b.col.setRestitution(b.kind === 'block' || b.kind === 'roof' ? b.e : b.e + (0.985 - b.e) * laws.bounce);
      if (!b.gone && b.mode !== 'fly') b.rb.wakeUp();
    }
    ice.setFriction(0.05 * laws.grip);
  }

  // ---- the lake -----------------------------------------------------------------------------
  const inLake = (x, z) => x > LAKE.x0 && x < LAKE.x1 && z > LAKE.z0 && z < LAKE.z1;
  const waterTop = () => LAKE.top - (1 - lake.volume) * (LAKE.depth + LAKE.top - 0.1);
  let drip = 0;
  function stepLake() {
    const boiling = (state.temp >= 100 || laws.air < 0.02) && lake.ice < 0.5 && lake.volume > 0.04;
    lake.boil += ((boiling ? 1 : 0) - lake.boil) * 0.03;
    if (boiling) lake.volume = Math.max(0.04, lake.volume - 0.045 * DT);
    const cold = (state.temp < 0 && laws.air >= 0.02) || (laws.air < 0.02 && lake.volume < 0.62 && state.temp < 100); // boiling in a vacuum steals heat, so what's left freezes
    const calm = laws.gravity > 0.02;
    lake.ice = clamp(lake.ice + (cold ? 0.35 : -0.5) * DT, 0, 1);
    const solidIce = lake.ice > 0.6;
    if (ice.isEnabled() !== solidIce) { ice.setEnabled(solidIce); if (solidIce) emit('freeze'); }
    ice.setTranslation({ x: (LAKE.x0 + LAKE.x1) / 2, y: waterTop() - 0.2, z: (LAKE.z0 + LAKE.z1) / 2 });
    const leaving = !solidIce && (!calm || laws.spin > 0.35 || laws.pull > 0.35 || gust > 0 || state.pushed > 0);
    if (leaving && lake.volume > 0.05) {
      drip += DT * 9;
      while (drip > 1) {
        drip--;
        const b = blobs.find((o) => o.gone);
        if (!b) break;
        b.gone = false; b.rb.setEnabled(true); lake.out++;
        b.rb.setTranslation({ x: LAKE.x0 + 1 + rand() * 8.5, y: waterTop() + 0.6, z: LAKE.z0 + 1 + rand() * 8.5 }, true);
        b.rb.setLinvel({ x: (rand() - 0.5) * 1.2 + (state.pushed > 0 ? 24 : 0), y: 0.7 + rand() * 1.3, z: (rand() - 0.5) * 1.2 }, true);
        b.p0[0] = NaN;
        lake.volume = Math.max(0.04, lake.volume - 0.96 / BLOBS);
      }
    }
    if (normal && lake.volume < 1) lake.volume = Math.min(1, lake.volume + 0.03 * DT);
  }

  // ---- people and cars ------------------------------------------------------------------------
  function drive(b, target, speed, accel) { // push against the road, never harder than the grip allows
    let ax = target.x * speed - b.vx, az = target.z * speed - b.vz;
    const need = Math.hypot(ax, az), can = accel * DT, k = need > can ? can / need : 1;
    b.vx += ax * k; b.vz += az * k;
  }
  function stepPerson(b, p, fluid) {
    const g = laws.gravity * G0 * Math.max(0, 1 - fluid / b.rho), feet = p.y - b.hh * b.s;
    const on = feet < 0.09 && feet > -0.5 && Math.abs(p.x) < HALF && Math.abs(p.z) < HALF;
    if (b.s > 2.5 && laws.gravity > 0.25 && b.mode === 'walk' && laws.air < 300) { b.tired = (b.tired || 0) + DT; if (b.tired > 0.9 + (b.i % 7) * 0.2) { setMode(b, 'down'); b.crushed = true; b.rb.setAngvel({ x: rand() - 0.5, y: 0, z: rand() - 0.5 }, true); } }
    if (b.mode === 'walk') {
      const t = loop(b.lane, b.along + b.dir * 1.6), dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz) || 1;
      const hurry = (state.temp > 48 ? 2.1 : state.temp < -8 ? 0.55 : 1) * recipe.pace / (1 + Math.max(0, laws.gravity - 1) * 1.2);
      const v = b.pace * hurry * Math.sqrt(b.s);
      const here = loop(b.lane, b.along); b.along += (b.vx * here.dx + b.vz * here.dz) * DT + ((p.x - here.x) * here.dx + (p.z - here.z) * here.dz) * 0.1;
      if (laws.air > 300) { // too thick to walk through, thick enough to swim in
        b.vx += ((dx / d) * 1.1 - b.vx) * 0.03; b.vz += ((dz / d) * 1.1 - b.vz) * 0.03; b.vy += Math.max(0, Math.sin(clock * 2.4 + b.i)) * (5 + (b.i % 5)) * DT;
        b.face = Math.atan2(-dz, dx);
        return;
      }
      b.hop -= DT;
      if (on) {
        b.off = 0;
        const accel = 0.9 * laws.grip * g;
        if (accel > 0.02) { drive(b, { x: dx / d, z: dz / d }, v, accel * 1.6); b.face = Math.atan2(-dz, dx); }
        if (b.hop <= 0 && v > 0.05) { // each step is a tiny jump; how high it goes is up to gravity
          b.vy = Math.min(21, 1.15 * Math.sqrt(b.s) + laws.bounce * 1.2 + laws.bounce * 0.97 * Math.max(0, -(b.fell || 0)));
          b.fell = 0; b.hop = 0.24;
        }
        if (laws.grip < 0.12 && rand() < DT * 0.55) { setMode(b, 'down'); b.rb.setAngvel({ x: (rand() - 0.5) * 5, y: (rand() - 0.5) * 6, z: (rand() - 0.5) * 5 }, true); tele.fallen++; }
      } else {
        b.fell = Math.min(b.fell || 0, b.vy);
        b.off += DT;
        if (Math.abs(g) < 0.2 && b.off > 0.9 || laws.gravity < 0 && b.off > 0.3 || Math.hypot(b.vx, b.vz) > 7) { setMode(b, 'down'); b.rb.setAngvel({ x: (rand() - 0.5) * 1.8, y: (rand() - 0.5) * 1.8, z: (rand() - 0.5) * 1.8 }, true); }
      }
    } else if (normal && (b.lost = b.speed < 0.6 ? (b.lost || 0) + DT : 0) > 4) { // stuck on something: back to the pavement
      b.along = nearest(b.lane, p.x, p.z); b.lost = 0; const t = loop(b.lane, b.along); b.rb.setTranslation({ x: t.x, y: 1.4, z: t.z }, true); setMode(b, 'walk');
    } else if (on || feet < 0.9 && feet > -0.5) { // get up again, if the laws allow it
      const settled = Math.hypot(b.vx, b.vy, b.vz) < 0.6 && g > 0.8 && laws.grip > 0.09 && !(b.s > 2.5) && laws.spin < 0.3 && laws.pull < 0.3;
      b.off = settled ? b.off + DT : 0;
      if (b.off > 1.2) { const s = nearest(b.lane, p.x, p.z); b.along = s; b.rb.setTranslation({ x: p.x, y: b.hh * b.s + 0.02, z: p.z }, true); setMode(b, 'walk'); }
    }
  }
  function nearest(half, x, z) { let best = 0, bd = 1e9; const n = loopLength(half); for (let s = 0; s < n; s += 1.5) { const p = loop(half, s), d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; best = s; } } return best; }
  function stepCar(b, p, fluid) {
    if (b.mode !== 'drive') {
      b.lost = b.speed < 0.8 && laws.gravity > 0.1 && laws.grip > 0.2 && laws.spin < 0.1 && laws.pull < 0.1 && p.y < 2.5 * b.s ? (b.lost || 0) + DT : 0;
      if (b.lost > 3.5) { b.lost = 0; b.along = nearest(LANES.car, p.x, p.z); const t = loop(LANES.car, b.along); if (drivers.every((o) => o === b || o.gone || Math.hypot(o.p[0] - t.x, o.p[2] - t.z) > 4.5)) { b.rb.setTranslation({ x: t.x, y: b.hh * b.s + 0.05, z: t.z }, true); b.rb.setRotation(yaw(Math.atan2(-t.dz, t.dx)), true); b.rb.setLinvel({ x: 0, y: 0, z: 0 }, true); b.vx = b.vy = b.vz = 0; setMode(b, 'drive'); } }
      return;
    }
    const on = p.y - b.hh * b.s < 0.12, here = loop(LANES.car, b.along), away = Math.hypot(here.x - p.x, here.z - p.z);
    if (away > 3 + b.s || p.y > 2.2 + b.hh * b.s) { setMode(b, 'loose'); tele.skids++; emit('skid', b); return; }
    if (!on) return;
    b.along += (b.vx * here.dx + b.vz * here.dz) * DT + ((p.x - here.x) * here.dx + (p.z - here.z) * here.dz) * 0.1;
    const t = loop(LANES.car, b.along + 3.2), dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz) || 1;
    const accel = laws.grip * laws.gravity * G0 * Math.max(0, 1 - fluid / b.rho);
    if (accel < 0.02) return;
    drive(b, { x: dx / d, z: dz / d }, 6.2 * recipe.pace, accel);
    const q = b.rb.rotation(), now = 2 * Math.atan2(q.y, q.w);
    let turn = Math.atan2(-dz, dx) - now; turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    b.rb.setAngvel({ x: 0, y: turn * 7 * Math.min(1, accel / 5), z: 0 }, true);
  }

  // ---- one physics step -------------------------------------------------------------------------
  function step() {
    clock += DT;
    if (!normal) { sinceBreak += DT; tele.t = sinceBreak; }
    for (const e of queue) if (!e.done && sinceBreak >= e.at) { e.done = true; e.run(); }
    gust = Math.max(0, gust - DT); quake = Math.max(0, quake - DT); state.pushed = Math.max(0, state.pushed - DT);
    // Light already on its way keeps arriving after the Sun goes out.
    if (state.sunLeft > 0) state.sunLeft = Math.max(0, state.sunLeft - DT * 100); else state.light += clamp(laws.sun - state.light, -0.9 * DT, 0.9 * DT);
    const warm = laws.heat - (1 - Math.min(1, state.light)) * 130;
    state.temp += clamp(warm - state.temp, -DT * (state.light < 0.3 ? 12 : 60), DT * 60);

    const g = laws.gravity * G0, w = laws.spin * 0.95, top = waterTop();
    const live = bodies.filter((b) => !b.gone && b.mode !== 'fly');
    let mass = 0;
    if (laws.pull > 0) for (const b of live) { const t = b.rb.translation(); b.m = b.rb.mass(); b.tx = t.x; b.ty = t.y; b.tz = t.z; mass += b.m; }
    for (const b of live) {
      if (b.rb.isSleeping() && normal) continue;
      const p = b.rb.translation(), v = b.rb.linvel();
      const was = b.speed || 0;
      b.vx = v.x; b.vy = v.y; b.vz = v.z;
      const hit = Math.hypot(v.x - (b.lx || 0), v.y - (b.ly || 0) + g * DT, v.z - (b.lz || 0));
      if (hit > 3.4 && b.mode !== 'walk') { tele.hits++; emit('hit', { b, hit, p }); }
      if (b.kind === 'person') { if (b.s !== b.want) grow(b); stepPerson(b, p, laws.air * AIR); } else if (b.kind === 'car') { if (b.s !== b.want) grow(b); stepCar(b, p, laws.air * AIR); } else if (b.s !== b.want) grow(b);
      // what it's moving through: air, and maybe water
      const wet = inLake(p.x, p.z) && lake.ice < 0.6 ? clamp((top - (p.y - b.hh * b.s)) / (2 * b.hh * b.s), 0, 1) : 0;
      const fluid = laws.air * AIR * (1 - wet) + 1000 * lake.dense * wet;
      b.vy += (g * 1.5 * fluid) / (b.rho + 0.5 * fluid) * DT;
      if (w) { b.vx += (w * w * p.x - 2 * w * b.vz) * DT; b.vz += (w * w * p.z + 2 * w * b.vx) * DT; }
      if (laws.pull > 0) {
        let [ax, ay, az] = b.drawn || [0, 0, 0];
        if (!b.drawn || (tick + b.i) % 3 === 0) { ax = ay = az = 0; for (const o of live) { const dx = o.tx - p.x, dy = o.ty - p.y, dz = o.tz - p.z, d2 = dx * dx + dy * dy + dz * dz + 7, k = o.m / (d2 * Math.sqrt(d2)); ax += dx * k; ay += dy * k; az += dz * k; } b.drawn = [ax, ay, az]; }
        const K = (laws.pull * 900) / mass, size = Math.hypot(ax, ay, az) * K, cap = size > 16 ? 16 / size : 1;
        b.vx += ax * K * cap * DT; b.vy += ay * K * cap * DT; b.vz += az * K * cap * DT;
        b.vx *= 0.9975; b.vy *= 0.9975; b.vz *= 0.9975;
      }
      if (gust > 0) { b.vx += (260 / b.vt) * laws.air * DT * Math.min(1, gust); }
      if (quake > 0 && p.y - b.hh * b.s < 0.4) { b.vx += (rand() - 0.5) * 5; b.vz += (rand() - 0.5) * 5; b.vy += rand() * 1.1; }
      const thick = laws.air * (1 - wet) + 830 * lake.dense * wet, speed = Math.hypot(b.vx, b.vy, b.vz);
      const slow = 1 / (1 + (thick * G0 * speed * DT) / (b.vt * b.vt) + wet * (0.6 + 1.7 * Math.log10(Math.max(1, lake.thick))) * DT);
      b.vx *= slow; b.vy *= slow; b.vz *= slow;
      if (thick > 40 || wet > 0) { const a = b.rb.angvel(), k = 1 - Math.min(0.2, thick * 0.00012); b.rb.setAngvel({ x: a.x * k, y: a.y * k, z: a.z * k }, false); }
      if (b === balloon) tether(p);
      if (b === duck && lake.ice > 0.6 && wet === 0 && Math.abs(p.y - top) < 2 && laws.pull < 0.3) { b.vx = b.vy = b.vz = 0; b.stuck = true; b.rb.setAngvel({ x: 0, y: 0, z: 0 }, false); } else if (b === duck) { b.stuck = false; if (wet > 0) { righten(b); if (normal) { b.vx += (7.7 - p.x) * 0.1 * DT + Math.sin(clock * 0.4) * 0.12 * DT; b.vz += (7.7 - p.z) * 0.1 * DT; } } }
      b.speed = Math.hypot(b.vx, b.vy, b.vz);
      if (b.speed > 0.001 || was > 0.001) b.rb.setLinvel({ x: b.vx, y: b.vy, z: b.vz }, b.mode === 'walk' || b.mode === 'drive' || !normal);
      b.lx = b.vx; b.ly = b.vy; b.lz = b.vz;
      if (p.y < -60 || p.y > 95 || Math.abs(p.x) > 130 || Math.abs(p.z) > 130) lose(b);
      if (b.kind === 'blob' && laws.gravity > 0.1 && laws.spin < 0.3 && laws.pull < 0.3 && p.y < b.size + 0.1) { b.gone = true; b.rb.setEnabled(false); if (inLake(p.x, p.z)) lake.volume = Math.min(1, lake.volume + 0.96 / BLOBS); }
    }
    stepBirds();
    if (normal && rand() < DT * 0.3) { const b = balls[Math.floor(rand() * balls.length)], p = b.rb.translation(); if (!b.gone && p.y < 0.7) b.rb.setLinvel({ x: (-6.4 - p.x) * 0.55 + (rand() - 0.5) * 2, y: 3 + rand() * 4, z: (9 - p.z) * 0.55 + (rand() - 0.5) * 2 }, true); }
    const before = swing.a;
    swingStep(swing, laws, DT);
    if (normal && Math.abs(swing.w) < 1.02 && Math.abs(swing.a) < 0.1) swing.w += Math.sign(swing.w || 1) * 0.02;
    swing.turned += Math.abs(swing.a - before);
    stepLake();
    world.step();
    for (const b of bodies) { if (b.gone || b.mode === 'fly') continue; const p = b.rb.translation(), q = b.rb.rotation(); if (Number.isNaN(b.p0[0])) { b.p0 = [p.x, p.y, p.z]; b.q0 = [q.x, q.y, q.z, q.w]; } else { b.p0 = b.p; b.q0 = b.q; } b.p = [p.x, p.y, p.z]; b.q = [q.x, q.y, q.z, q.w]; }
    if (!normal) { measure(); if (++tick % 2 === 0) record(); }
    probes.forEach((f) => f());
    guests.forEach((f) => f(DT));
  }
  let tick = 0;
  function righten(b) { const q = b.rb.rotation(), a = b.rb.angvel(); const ux = 2 * (q.x * q.y - q.w * q.z), uz = 2 * (q.y * q.z + q.w * q.x); b.rb.setAngvel({ x: a.x * 0.97 - uz * 0.12, y: a.y * 0.985, z: a.z * 0.97 + ux * 0.12 }, false); }
  function tether(p) {
    if (state.snapped) return;
    const dx = ANCHOR.x - p.x, dy = ANCHOR.y - (p.y - 4.2), dz = ANCHOR.z - p.z, d = Math.hypot(dx, dy, dz);
    if (d < ROPE) return;
    if (laws.air > 20 || d > ROPE + 9) { state.snapped = true; emit('snap'); return; }
    const k = (d - ROPE) * 22 * DT; balloon.vx += (dx / d) * k; balloon.vy += (dy / d) * k; balloon.vz += (dz / d) * k; balloon.vx *= 0.97; balloon.vz *= 0.97; balloon.vy *= 0.95;
  }
  function grow(b) {
    const s = Math.abs(b.want - b.s) < 0.03 ? b.want : b.s + (b.want - b.s) * 0.06, p = b.rb.translation();
    if (b.shape === 'ball') b.col.setRadius(b.size * s);
    else if (b.shape === 'capsule') { b.col.setHalfHeight(b.size[0] * s); b.col.setRadius(b.size[1] * s); } else b.col.setHalfExtents({ x: b.size[0] * s, y: b.size[1] * s, z: b.size[2] * s });
    b.rb.setTranslation({ x: p.x, y: p.y + (s - b.s) * b.hh, z: p.z }, true);
    b.s = s;
  }
  function lose(b) {
    b.gone = true; b.rb.setEnabled(false); tele.lost++;
    if (b.kind === 'person') tele.lostPeople++; if (b.kind === 'car') tele.lostCars++; if (b.kind === 'block' || b.kind === 'roof') tele.lostBlocks++;
  }
  function stepBirds() {
    for (const b of birds) {
      if (b.gone) continue;
      if (b.mode !== 'fly') { if (laws.air > 0.2 && laws.gravity > 0 && b.p[1] < 0.6 && b.speed < 0.3) { b.mode = 'fly'; b.lift = b.p[1] - b.y; b.rb.setEnabled(false); } else continue; }
      b.a += DT * (laws.air > 300 ? 0.05 : 0.34); // they sweep a big circle
      b.lift += (laws.gravity < 0.05 && laws.air > 0.1 ? 1.1 * DT : (0 - b.lift) * 0.02);
      const x = Math.cos(b.a) * b.r, z = Math.sin(b.a) * b.r, y = b.y + b.lift + Math.sin(clock * 1.3 + b.i) * 0.4;
      b.p0 = b.p; b.q0 = b.q; b.p = [x, y, z]; const q = yaw(-b.a - Math.PI / 2); b.q = [q.x, q.y, q.z, q.w];
      if (y > 60) { b.gone = true; tele.lost++; }
      if (laws.air < 0.12) { b.mode = 'loose'; b.rb.setEnabled(true); b.rb.setTranslation({ x, y, z }, true); b.rb.setRotation(q, true); b.rb.setLinvel({ x: -Math.sin(b.a) * 5, y: 0, z: Math.cos(b.a) * 5 }, true); b.lx = -Math.sin(b.a) * 5; b.lz = Math.cos(b.a) * 5; b.ly = 0; }
    }
  }
  function measure() {
    let up = 0, moved = 0, cx = 0, cy = 0, cz = 0, n = 0, still = 0;
    for (const b of bodies) {
      if (b.gone || b.kind === 'bird' || b.kind === 'drop') continue;
      const [x, y, z] = b.p;
      tele.top = Math.max(tele.top, b.kind === 'balloon' ? 0 : y);
      if (b.kind === 'person') { if (y - b.hh * b.s > 1.2) up++; tele.personTop = Math.max(tele.personTop, y); if (Math.hypot(x, z) < 11 || b.speed < 3) still++; }
      if (b.kind === 'car') tele.carTop = Math.max(tele.carTop, y);
      if (b.home && (b.kind === 'block' || b.kind === 'roof') && Math.hypot(x - b.home.p[0], y - b.home.p[1], z - b.home.p[2]) > 1.2) moved++;
      if (b.kind !== 'balloon' && b.kind !== 'blob') { cx += x; cy += y; cz += z; n++; }
    }
    cx /= n || 1; cy /= n || 1; cz /= n || 1;
    let far = 0; if (laws.pull > 0.3 && tick % 12 === 0) { for (const b of bodies) if (!b.gone && b.kind !== 'balloon' && b.kind !== 'blob' && b.kind !== 'bird' && b.kind !== 'drop') far += Math.hypot(b.p[0] - cx, b.p[1] - cy, b.p[2] - cz); tele.clump = far / (n || 1); }
    tele.up = Math.max(tele.up, up); tele.upNow = up; tele.moved = Math.max(tele.moved, moved + tele.lostBlocks); tele.still = still;
    tele.duckY = duck.gone ? 99 : duck.p[1]; tele.duckTop = Math.max(tele.duckTop, tele.duckY); tele.balloonY = balloon.p[1];
    tele.centre = [cx, cy, cz];
  }

  // ---- memory, so time can run backwards ---------------------------------------------------------
  let frames = [], every = 1, skip = 0, back = null;
  function record() {
    if (++skip % every) return;
    const f = new Float32Array(bodies.length * 8 + 6);
    bodies.forEach((b, i) => { f.set(b.p, i * 8); f.set(b.q, i * 8 + 3); f[i * 8 + 7] = b.gone ? 0 : b.s; });
    f.set([swing.a, lake.volume, lake.ice, state.light, state.temp, lake.boil], bodies.length * 8);
    frames.push(f);
    if (frames.length > 700) { frames = frames.filter((_, i) => i % 2 === 0); every *= 2; }
  }
  function snapshot() {
    for (const b of bodies) {
      const p = b.mode === 'fly' ? { x: b.p[0], y: b.p[1], z: b.p[2] } : b.rb.translation(), q = b.rb.rotation();
      b.home = { p: [p.x, p.y, p.z], q: b.mode === 'fly' ? b.q : [q.x, q.y, q.z, q.w], v: b.rb.linvel(), mode: b.mode, gone: b.gone, along: b.along, a: b.a };
    }
    frames = []; every = 1; skip = 0;
    record();
  }
  function goHome() {
    for (let i = bodies.length - 1; i >= 0; i--) if (bodies[i].kind === 'drop') { world.removeRigidBody(bodies[i].rb); bodies.splice(i, 1); }
    bodies.forEach((b, i) => { b.i = i; });
    recipe = normalise(); laws = { ...recipe.laws }; normal = true; queue = []; gust = quake = 0; sinceBreak = 0;
    Object.assign(lake, { volume: 1, ice: 0, boil: 0, out: 0, color: '', thick: 1, dense: 1 });
    Object.assign(state, { light: 1, temp: 18, sunLeft: 0, snapped: false, pushed: 0 });
    Object.assign(tele, fresh());
    swing.a = clamp(Math.atan2(Math.sin(swing.a), Math.cos(swing.a)), -0.7, 0.7); swing.w = 0.3; swing.turned = 0;
    ice.setEnabled(false);
    for (const b of bodies) {
      const h = b.home; if (!h) continue;
      b.want = 1; if (b.kind === 'person' || b.kind === 'car' || b === duck) { b.s = 1; if (b.shape === 'ball') b.col.setRadius(b.size); else if (b.shape === 'capsule') { b.col.setHalfHeight(b.size[0]); b.col.setRadius(b.size[1]); } else b.col.setHalfExtents({ x: b.size[0], y: b.size[1], z: b.size[2] }); }
      b.gone = h.gone; b.crushed = false; b.off = 0; b.tired = 0; b.lost = 0; b.fell = 0; b.speed = 0; b.lift = 0; b.stuck = false;
      if (h.along !== undefined) b.along = h.along;
      if (h.a !== undefined) b.a = h.a;
      b.rb.setEnabled(!h.gone && h.mode !== 'fly');
      b.rb.setTranslation({ x: h.p[0], y: h.p[1], z: h.p[2] }, true); b.rb.setRotation({ x: h.q[0], y: h.q[1], z: h.q[2], w: h.q[3] }, true);
      const v = h.mode === 'drive' || h.mode === 'walk' ? h.v : { x: 0, y: 0, z: 0 };
      b.rb.setLinvel(v, true); b.rb.setAngvel({ x: 0, y: 0, z: 0 }, true); b.lx = v.x; b.ly = v.y; b.lz = v.z;
      setMode(b, h.mode);
      b.p = b.p0 = h.p.slice(); b.q = b.q0 = h.q.slice();
    }
    touch();
    frames = []; back = null;
  }

  function spawn(what, x, y, z, size = 1, color = '', ghost = false) {
    const [shape, dim, made] = kinds[what] || DROP[what];
    const b = add('drop', shape, Array.isArray(dim) ? dim.map((d) => d * size) : dim * size, x, y, z, { what, color, look: size, ghost, stuff: typeof made === 'string' ? STUFF[made] : made });
    b.col.setFriction(b.mu * laws.grip); b.col.setRestitution(b.e + (0.985 - b.e) * laws.bounce);
    return b;
  }
  const events = {
    jolt() { state.pushed = 2.5; emit('jolt'); for (const b of bodies) if (!b.gone && b.mode !== 'fly') { const v = b.rb.linvel(); if (b.kind === 'person') setMode(b, 'down'); if (b.kind === 'car') setMode(b, 'loose'); b.rb.setLinvel({ x: v.x + 26 + rand() * 5, y: v.y + 1.5 + rand() * 2.5, z: v.z + (rand() - 0.5) * 6 }, true); b.lx = v.x + 28; } },
    quake() { quake = 3.2; emit('quake'); },
    gust() { gust = 4; emit('gust'); },
  };
  let probes = [];
  const probe = (fn) => { probes.push(fn); return () => { probes = probes.filter((f) => f !== fn); }; };

  // Experiments for the detective cases. Each one really happens in the town and is measured there.
  const tests = {
    drop: (done) => {
      const h = spawn('hammer', -6.6, 9, 8.6, 1, '', true), f = spawn('feather', -4.6, 9, 8.6, 1, '', true), out = {}, x0 = -6.6;
      let t = 0;
      const stop = probe(() => {
        t += DT;
        if (out.hammer === undefined && h.p[1] < 0.32) { out.hammer = t; out.drift = Math.hypot(h.p[0] - x0, h.p[2] - 8.6); }
        if (out.feather === undefined && f.p[1] < 0.32) out.feather = t;
        if (out.hammer !== undefined && out.feather !== undefined || t > 9) { stop(); if (out.hammer === undefined) out.drift = Math.hypot(h.p[0] - x0, h.p[2] - 8.6); tele.tests.drop = out; done(out); }
      });
    },
    slide: (done) => {
      const s = spawn('stone', -12.8, 0.27, 8.6, 1, '', true);
      s.rb.setLinvel({ x: 7, y: 0, z: 0 }, true); s.lx = 7;
      let t = 0;
      const stop = probe(() => { t += DT; const far = s.p[0] + 12.8, off = s.p[0] > 1.4 || s.p[1] > 1.5 || s.p[1] < -0.5; if (s.speed < 0.12 && t > 0.3 || off || t > 9) { stop(); done({ distance: far, stopped: s.speed < 0.12 && !off }); } });
    },
    bounce: (done) => {
      const b = spawn('ball', -5.6, 7, 8.6, 1, '#ff5fa8', true); let t = 0, hit = false, peak = 0, last = 7;
      const stop = probe(() => { t += DT; const y = b.p[1]; if (!hit && y > last && y < 2) hit = true; if (hit) peak = Math.max(peak, y - 0.55); const falling = hit && y < last; last = y; if (falling || t > 9) { stop(); done({ back: hit ? peak / 6.45 : null }); } });
    },
    swing: (done) => { let t = 0; const period = swingPeriod(laws); const stop = probe(() => { t += DT; if (t > 2.4) { stop(); done({ period }); } }); },
    ring: (done) => { emit('ring', { loud: laws.air }); let t = 0; const stop = probe(() => { t += DT; if (t > 1.6) { stop(); done({ loud: laws.air }); } }); },
    heat: (done) => { let t = 0; const stop = probe(() => { t += DT; if (t > 1.2) { stop(); done({ temp: laws.heat }); } }); },
  };

  function jump(was) {
    // Legs and walls were pushing up against a weight that has just vanished.
    if (Math.abs(laws.gravity) < 0.08 && was.gravity > 0.3) for (const b of bodies) {
      if (b.kind === 'person' && b.mode === 'walk') { const v = b.rb.linvel(); b.rb.setLinvel({ x: v.x, y: 1.6 + rand() * 1.6, z: v.z }, true); b.vy = 2; b.hop = 1; }
      if (b.kind === 'block' || b.kind === 'roof') { const f = b.kind === 'roof' ? 5 : b.f; b.rb.setLinvel({ x: (rand() - 0.5) * 0.2, y: f * (0.12 + rand() * 0.1), z: (rand() - 0.5) * 0.2 }, true); b.rb.setAngvel({ x: (rand() - 0.5) * 0.08 * f, y: 0, z: (rand() - 0.5) * 0.08 * f }, true); }
      if (b.kind === 'car' || b.kind === 'ball') { const v = b.rb.linvel(); b.rb.setLinvel({ x: v.x, y: v.y + 0.5 + rand(), z: v.z }, true); }
    }
    if (laws.bounce > 0.5 && was.bounce <= 0.5) for (const b of balls) b.rb.setLinvel({ x: (rand() - 0.5) * 4, y: 11, z: (rand() - 0.5) * 4 }, true);
  }
  // let the houses settle before anyone sees them
  for (let i = 0; i < 40; i++) step();
  snapshot();

  let acc = 0;
  return {
    bodies, lake, swing, state, tele, duck, balloon, birds, world, tests,
    get laws() { return laws; }, get recipe() { return recipe; }, get normal() { return normal; }, get rewinding() { return Boolean(back); }, get undone() { return back ? (back.t < 0.5 ? 2 * back.t ** 2 : 1 - (-2 * back.t + 2) ** 2 / 2) : 0; }, get clock() { return clock; },
    waterTop, step, on: (f) => { heard.add(f); return () => heard.delete(f); },
    /** Moves the town forward by real time and returns how far we are between two steps. */
    advance(dt) {
      if (back) {
        back.t = Math.min(1, back.t + dt / back.time);
        const e = back.t < 0.5 ? 2 * back.t ** 2 : 1 - (-2 * back.t + 2) ** 2 / 2, f = frames[Math.round((frames.length - 1) * (1 - e))];
        bodies.forEach((b, i) => { if (i >= back.n) return; const o = i * 8; if (o + 8 > f.length - 6) { b.gone = true; return; } b.p0 = b.p = [f[o], f[o + 1], f[o + 2]]; b.q0 = b.q = [f[o + 3], f[o + 4], f[o + 5], f[o + 6]]; b.gone = f[o + 7] === 0; b.s = f[o + 7] || 1; });
        const k = f.length - 6; swing.a = f[k]; lake.volume = f[k + 1]; lake.ice = f[k + 2]; state.light = f[k + 3]; state.temp = f[k + 4]; lake.boil = f[k + 5];
        if (back.t >= 1) { const d = back.done; goHome(); d?.(); }
        return 1;
      }
      acc += Math.min(dt, 0.05);
      let n = 0;
      while (acc >= DT && n++ < 3) { step(); acc -= DT; }
      return acc / DT;
    },
    /** Changes the laws. The first change from normal remembers how everything was. */
    apply(raw) {
      if (back) return;
      const next = normalise(raw);
      const was = { ...laws };
      if (normal) { if (isNormal(next)) return; snapshot(); Object.assign(tele, fresh()); sinceBreak = 0; normal = false; lake.out = 0; swing.turned = 0; }
      recipe = next; laws = { ...next.laws };
      Object.assign(lake, next.lake);
      if (laws.sun < 0.2 && was.sun >= 0.2) state.sunLeft = 500; // 8 minutes 20 seconds of light still on the way
      if (laws.sun >= 0.2) state.sunLeft = 0;
      for (const b of bodies) { if (b.kind === 'person') b.want = next.people; if (b.kind === 'car') b.want = next.cars; if (b === duck) b.want = next.duck; }
      touch();
      jump(was);
      queue = [
        ...next.events.map((e) => ({ at: sinceBreak + e.at, run: events[e.do] })),
        ...next.drops.flatMap((d) => Array.from({ length: d.count }, (_, i) => ({ at: sinceBreak + d.at + i * (d.count > 10 ? 0.16 : 0.35), run: () => spawn(d.what, (rand() - 0.5) * 40, 24 + rand() * 8, (rand() - 0.5) * 40, d.size, d.color) }))),
      ];
    },
    /** f runs after every step. Returns a function that stops it. */
    guest(f) { guests.add(f); return () => guests.delete(f); }, kinds, vanish: lose, spawn, events, setMode, inLake,
    later(seconds, run) { queue.push({ at: sinceBreak + seconds, run }); },
    /** Remembers how everything is now, so it can all be put back, without breaking a law. */
    mark() { if (normal && !back) this.apply({ laws, pace: 1.0001 }); },
    /** Runs everything backwards to the moment before the first change. */
    rewind(done) { if (normal || back) return; probes = []; record(); back = { t: 0, time: clamp(frames.length / 220, 1.3, 2.6), n: bodies.length, done }; emit('rewind', back.time); },
    reset: goHome,
    /** Picks up whatever is under the pointer, however heavy. Returns null, or something to carry it with. */
    lift(o, d) {
      const hit = back ? null : world.castRay(new R.Ray(o, d), 400, true), b = hit && bodies.find((x) => x.col.handle === hit.collider.handle);
      if (!b || b.gone || b === balloon && !state.snapped) return null;
      const heavy = b.kind === 'block' || b.kind === 'roof', at = { x: b.p[0], y: b.p[1], z: b.p[2] }; let stop = null;
      const start = () => { if (heavy) this.mark(); if (b.kind === 'person') setMode(b, 'down'); if (b.kind === 'car') setMode(b, 'loose'); emit('lift', b); return this.guest(() => { if (b.gone) return; const p = b.rb.translation(), v = b.rb.linvel(), k = heavy ? 0.3 : 0.4, cap = (q) => clamp(q * 9, -34, 34); b.lost = 0; b.off = 0; b.rb.setLinvel({ x: v.x + (cap(at.x - p.x) - v.x) * k, y: v.y + (cap(at.y - p.y) - v.y) * k + laws.gravity * G0 * DT, z: v.z + (cap(at.z - p.z) - v.z) * k }, true); const a = b.rb.angvel(); b.rb.setAngvel({ x: a.x * 0.94, y: a.y * 0.94, z: a.z * 0.94 }, true); const n = b.rb.linvel(); b.lx = n.x; b.ly = n.y; b.lz = n.z; }); };
      return { b, at, distance: hit.timeOfImpact, begin() { stop ||= start(); }, drop() { stop?.(); stop = null; } };
    },
    /** Flick whatever is under the pointer. */
    poke(o, d) {
      const hit = world.castRay(new R.Ray(o, d), 400, true);
      const b = hit && bodies.find((x) => x.col.handle === hit.collider.handle);
      if (!b || b.gone || back) return null;
      const heavy = b.kind === 'block' || b.kind === 'roof', k = heavy ? 5 : b.kind === 'car' ? 7 : 8;
      if (b.kind === 'person') setMode(b, 'down'); if (b.kind === 'car') setMode(b, 'loose');
      const v = b.rb.linvel(), len = Math.hypot(d.x, d.z) || 1;
      b.rb.setLinvel({ x: v.x + (d.x / len) * k, y: v.y + (heavy ? 1.5 : 6) * (laws.gravity < 0 ? -0.4 : 1), z: v.z + (d.z / len) * k }, true);
      if (!heavy) b.rb.setAngvel({ x: (rand() - 0.5) * 6, y: (rand() - 0.5) * 6, z: (rand() - 0.5) * 6 }, true);
      if (normal && heavy) { this.mark(); }
      emit('poke', b);
      return b;
    },
  };
}
