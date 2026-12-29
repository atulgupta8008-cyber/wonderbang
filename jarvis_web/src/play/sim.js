// One planet, everything standing on it, and the creatures eating their way round it.
// Down is towards the middle. Rapier handles collisions. Nothing is drawn here, so tests can play whole games in Node.
import { BITE, GAIN, START } from './planets.js';
import { stuff } from './stuff.js';
import { POWERS, SPECIALS, powerOf } from './powers.js';

export const DT = 1 / 60;
const { hypot, min, max, sqrt, cbrt, random } = Math;
const clamp = (v, a, b) => min(b, max(a, v));
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = (v) => { const l = hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const far = (a, b) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** The part of v that lies along the ground at n, made one long. */
export const flat = (v, n) => { const d = dot(v, n); return norm([v[0] - n[0] * d, v[1] - n[1] * d, v[2] - n[2] * d]); };
/** Turns a model so that x is forwards and y is up. */
export function facing(f, n) {
  const z = cross(f, n), t = f[0] + n[1] + z[2]; let q;
  if (t > 0) { const s = sqrt(t + 1) * 2; q = [(n[2] - z[1]) / s, (z[0] - f[2]) / s, (f[1] - n[0]) / s, s / 4]; } else if (f[0] > n[1] && f[0] > z[2]) { const s = sqrt(1 + f[0] - n[1] - z[2]) * 2; q = [s / 4, (n[0] + f[1]) / s, (z[0] + f[2]) / s, (n[2] - z[1]) / s]; } else if (n[1] > z[2]) { const s = sqrt(1 + n[1] - f[0] - z[2]) * 2; q = [(n[0] + f[1]) / s, s / 4, (z[1] + n[2]) / s, (z[0] - f[2]) / s]; } else { const s = sqrt(1 + z[2] - f[0] - n[1]) * 2; q = [(z[0] + f[2]) / s, (z[1] + n[2]) / s, s / 4, (f[1] - n[0]) / s]; }
  return q;
}
const upOf = (q) => [2 * (q.x * q.y - q.w * q.z), 1 - 2 * (q.x * q.x + q.z * q.z), 2 * (q.y * q.z + q.w * q.x)];
export const speedFor = (r) => 8.6 * r ** 0.52;
export const jumpFor = (r) => 1.3 + 2.1 * r;
const pullFor = (r) => 10 + 15 * r ** 0.7;
const REACH = 1.34; // a bit further than it looks, because near enough should be good enough

export function createSim(R, planet) {
  const world = new R.World({ x: 0, y: 0, z: 0 }); world.timestep = DT;
  const { laws } = planet, RAD = planet.R, items = [], creatures = [], heard = new Set(), emit = (t, d) => heard.forEach((f) => f(t, d));
  const ground = world.createCollider(R.ColliderDesc.ball(RAD).setFriction(0.9 * max(0.12, laws.grip)).setRestitution(laws.bounce * 0.8).setRestitutionCombineRule(R.CoefficientCombineRule.Max));
  let clock = 0, slow = 1, lift = 0, dropIn = 9;

  function body(o) { // solid things; the ones that fly or drive are moved by hand
    const s = stuff(o.what), k = o.r / s.girth; o.s = k; o.kind = s; o.hh = s.half[1] * k; o.half = s.half.map((h) => h * k); o.gone = false; o.gulp = null; o.wake = true;
    if (o.fly) { orbit(o, 0); return o; }
    const n = o.at, any = flat(Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], n), side = cross(n, any), c = Math.cos(o.yaw), si = Math.sin(o.yaw), f = norm(any.map((v, i) => v * c + side[i] * si)), h = RAD + (s.round ? o.r : o.hh) + 0.005 + (o.drop || 0);
    o.p = n.map((v) => v * h); o.q = facing(f, n); o.v = [0, 0, 0];
    o.rb = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(...o.p).setRotation({ x: o.q[0], y: o.q[1], z: o.q[2], w: o.q[3] }).setAngularDamping(0.6).setLinearDamping(0.05));
    const d = s.round ? R.ColliderDesc.ball(o.r) : R.ColliderDesc.cuboid(...o.half);
    o.col = world.createCollider(d.setDensity(clamp(s.thing.rho, 60, 1200)).setFriction(s.thing.mu * max(0.15, laws.grip)).setRestitution(max(s.thing.e * 0.6, laws.bounce * 0.7)), o.rb);
    if (!o.drop) o.rb.sleep();
    return o;
  }
  const add = (o) => { o.i = items.length; items.push(body(o)); return o; };
  function orbit(o, dt) {
    const y = o.fly, R2 = RAD + y.h + o.hh; if (dt) y.a += (y.speed * dt * laws.pace) / R2;
    const e = flat(Math.abs(y.axis[0]) > 0.8 ? [0, 1, 0] : [1, 0, 0], y.axis), g = cross(y.axis, e), c = Math.cos(y.a), s = Math.sin(y.a), n0 = e.map((v, i) => v * c + g[i] * s), way = e.map((v, i) => (g[i] * c - v * s) * Math.sign(y.speed)), n = norm(n0.map((v, i) => v + (y.axis[i] * y.side) / R2)), bob = y.h ? Math.sin(clock * 1.7 + o.i) * 0.25 : 0;
    o.n = n; o.p = n.map((v) => v * (R2 + bob)); o.q = facing(flat(way, n), n); o.v = way.map((v) => v * Math.abs(y.speed));
  }
  planet.items.forEach((o) => add({ ...o }));

  /** puppet carries the shape; size is in metres. think: 'me' takes orders, anything else decides for itself. */
  function enter({ name = '', girth = 1, traits = { speed: 1, jump: 1, slam: 1, glide: 0 }, size = START, at = [0, 1, 0], ai = true, high = 9, ...more }) {
    const n = norm(at), b = size * 0.8, p = n.map((v) => v * (RAD + b + high));
    const rb = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(...p).lockRotations().setCanSleep(false).setLinearDamping(0));
    const col = world.createCollider(R.ColliderDesc.ball(b).setDensity(900).setFriction(0).setRestitution(0).setFrictionCombineRule(R.CoefficientCombineRule.Min), rb);
    const c = { name, girth, traits, ai, r: size, vol: size ** 3, seen: size, p, n, f: flat([0, 0, 1], n), v: [0, 0, 0], vn: 0, go: 0, on: false, off: 0, want: [0, 0, 0], jump: false, jumped: false, buffer: 0, slam: false, spit: false, wait: 0, powers: {}, belly: [], ate: 0, combo: 0, fresh: 0, safe: 2, stun: 0, think: random() * 0.3, target: null, turn: 0, rb, col, gone: false, bonk: 0, stage: 0, ready: false, ...more };
    creatures.push(c); return c;
  }
  const leave = (c) => { c.gone = true; world.removeRigidBody(c.rb); creatures.splice(creatures.indexOf(c), 1); };
  const has = (c, p) => c.powers[p] > 0;
  /** How big it is right now, mushrooms included. */
  const big = (c) => c.r * (has(c, 'huge') ? 1.9 : 1);
  const edible = (c, o) => o.special || o.r <= big(c) * BITE * (has(c, 'hole') ? 1.3 : 1);

  function swallow(c, o, time) {
    o.gulp = { t: 0, time, by: c, from: o.p.slice(), size: o.s }; o.rb?.setEnabled(false);
    c.combo = c.fresh > 0 ? c.combo + 1 : 1; c.fresh = 1.15; c.ate++; c.belly.push(o); if (c.belly.length > 400) c.belly.shift();
    c.vol += o.special ? c.vol * 0.05 : GAIN * (has(c, 'hole') ? 0.6 : 1) * o.r ** 3; c.last = o;
    emit('eat', { c, o });
    const power = powerOf[o.what]; if (power && (o.special || o.r > 0.5 * c.r)) empower(c, power, o);
  }
  function empower(c, power, o) {
    c.powers[power] = POWERS[power].time; emit('power', { c, power, o });
    if (power === 'boom') { blast(c, c.p, 6 + big(c) * 6, 13 + 5 * sqrt(big(c))); c.vn = max(c.vn, sqrt(2 * pullFor(c.r) * jumpFor(c.r)) * 1.6); c.on = false; c.jumped = true; }
    if (power === 'rocket') c.vn = max(c.vn, 4);
    if (power === 'lift') { lift = POWERS.lift.time; for (const i of items) if (i.rb && !i.gone && !i.gulp && far(i.p, c.p) < 26 + big(c) * 3) { i.rb.wakeUp(); const m = norm(i.p); shove(i, m.map((v) => v * (1.5 + random() * 2.5))); } }
  }
  function shove(o, dv) { if (!o.rb || o.gone || o.gulp) return; const v = o.rb.linvel(); o.rb.setLinvel({ x: v.x + dv[0], y: v.y + dv[1], z: v.z + dv[2] }, true); }
  /** Everything nearby goes up and outwards. */
  function blast(c, at, reach, power) {
    const n = norm(at);
    for (const o of items) { if (o.gone || o.gulp || !o.rb) continue; const d = far(o.p, at) - o.r; if (d > reach) continue; const k = power * (1 - max(0, d) / reach) * min(1, 0.45 + (big(c) / o.r) * 0.5), out = flat(o.p.map((v, i) => v - at[i]), n); shove(o, n.map((v, i) => v * k * 0.8 + out[i] * k * 0.5)); o.rb.setAngvel({ x: (random() - 0.5) * 6, y: (random() - 0.5) * 6, z: (random() - 0.5) * 6 }, true); }
    for (const e of creatures) if (e !== c && far(e.p, at) - e.r < reach) { e.vn = power * 0.9; e.on = false; e.stun = 1.1; }
  }

  function decide(c) { // what the others are thinking: food, or running away
    if ((c.think -= DT) > 0) return; c.think = 0.2 + random() * 0.15;
    const s = big(c); let best = 1e9, goal = null, flee = null;
    for (const e of creatures) if (e !== c && !e.gone) { const d = far(e.p, c.p); if (big(e) > s * 1.18 && d < 7 + big(e) * 4) flee = e; else if (!c.kind && s > big(e) * 1.2 && e.safe <= 0 && d < 9 + s * 2.5) { best = d * 0.4; goal = e.p; } }
    if (flee) { c.want = flat(c.p.map((v, i) => v - flee.p[i]), c.n); c.speed = 0.8; if (c.on && random() < 0.12) c.jump = true; return; }
    if (c.prey && !c.prey.gone && !c.prey.gulp && clock < c.bored) { if (!goal) goal = c.prey.p; } else { // pick something and stick with it, but not for ever
      if (c.prey && !c.prey.gone && !c.prey.gulp) c.sulk = c.prey; c.prey = null;
      for (const o of items) { if (o.gone || o.gulp || o === c.sulk || o.fly || !edible(c, o)) continue; const d = (far(o.p, c.p) / (0.35 + min(1, o.r / s))) * (o.kind.alive ? 2.2 : 1); if (d < best) { best = d; goal = o.p; c.prey = o; } } c.bored = clock + 2.5 + random() * 2;
    }
    if (!goal && !c.target) c.target = norm([random() - 0.5, random() - 0.5, random() - 0.5]).map((v) => v * RAD);
    c.want = flat((goal || c.target).map((v, i) => v - c.p[i]), c.n); c.speed = c.kind ? 0.9 : 0.72;
    c.stuck = c.go < 1.2 ? (c.stuck || 0) + 1 : 0; if (c.stuck > 3) { c.jump = true; c.target = null; if (c.stuck > 9) { c.stuck = 0; c.detour = 0.9; } }
    if (c.detour > 0) { c.detour -= 0.25; c.want = cross(c.want, c.n); }
  }

  function move(c, dt) {
    const s = big(c), pos = c.rb.translation(), vel = c.rb.linvel(); c.p = [pos.x, pos.y, pos.z]; const n = c.n = norm(c.p); c.f = flat(c.f, n);
    let v = [vel.x, vel.y, vel.z]; const before = hypot(...v); let vn = dot(v, n), t = v.map((x, i) => x - n[i] * vn);
    const b = s * 0.8, wasOn = c.on, falling = c.vn; if (Math.abs(b - c.ball) > 1e-3 || !c.ball) { c.col.setRadius(b); c.ball = b; }
    if (vn < 0.5 || !c.jumped) { // is there anything under its feet?
      const alt = hypot(...c.p) - RAD - b, hit = alt > 0.1 + 0.06 * b ? world.castRay(new R.Ray(pos, { x: -n[0], y: -n[1], z: -n[2] }), b * 1.12 + 0.12, true, undefined, undefined, undefined, c.rb) : true; c.on = Boolean(hit);
    } else c.on = false;
    if (c.on) { c.off = 0; if (!wasOn) land(c, falling, s); } else c.off += dt;
    // orders
    if (c.ai) decide(c); if (c.stun > 0) c.stun -= dt;
    const rocket = has(c, 'rocket'), slick = has(c, 'slick') || laws.grip < 0.3, top = speedFor(s) * c.traits.speed * laws.pace * (c.speed ?? 1) * (rocket ? 2.3 : 1) * (slick ? 1.35 : 1), push = min(1, hypot(...c.want)); let want = push > 0.05 ? flat(c.want, n) : null;
    if (c.stun > 0) want = null; if (rocket && !want) want = c.f;
    const grip = (c.on ? (slick ? 1.25 : 11) : 4.2) * (want ? 1 : slick ? 0.35 : 0.9), k = 1 - Math.exp(-grip * dt), goal = want ? want.map((x) => x * top * (rocket ? 1 : push)) : [0, 0, 0];
    t = t.map((x, i) => x + (goal[i] - x) * k);
    if (want) { const side = dot(cross(c.f, want), n) * -1, a = Math.atan2(dot(cross(c.f, want), n), dot(c.f, want)), step = a * (1 - Math.exp(-13 * dt)), z = cross(n, c.f); c.f = flat(c.f.map((x, i) => x * Math.cos(step) + z[i] * Math.sin(step)), n); c.turn += (clamp(-side * 1.4, -1, 1) - c.turn) * 0.16; } else c.turn *= 0.85;
    // up and down
    const g = pullFor(s) * laws.gravity * (has(c, 'float') || lift > 0 ? 0.16 : 1) * (vn < 0 && c.traits.glide && !c.slam ? 1 - c.traits.glide : 1); vn -= g * dt;
    if (c.jump) c.buffer = 0.13; else c.buffer -= dt;
    if (c.buffer > 0 && c.stun <= 0) {
      if (c.off < 0.11 && !c.jumped) { c.buffer = 0; vn = sqrt(2 * pullFor(s) * laws.gravity * jumpFor(s) * c.traits.jump * (has(c, 'float') ? 0.5 : 1)) * (laws.gravity < 1 ? 1.25 : 1); c.jumped = true; c.on = false; c.off = 1; emit('jump', { c }); } else if (c.off > 0.14 && c.jump) {
        c.buffer = 0; if (laws.swim || has(c, 'float')) { vn = max(vn, 0) * 0.4 + sqrt(2 * pullFor(s) * 0.35 * jumpFor(s)) * 0.8; emit('stroke', { c }); } else if (!c.slam) { c.slam = true; c.from = hypot(...c.p) - RAD - b; vn = -(17 + 16 * s ** 0.7); emit('dive', { c }); }
      }
    }
    c.jump = false; if (c.slam) t = t.map((x) => x * 0.9);
    const lid = laws.swim ? 7 + 2 * s : 34 + 14 * s; if (vn < -lid && !c.slam) vn = -lid;
    vn -= (dot(t, t) / hypot(...c.p)) * dt; if (hypot(...c.p) - RAD > 15 + s * 4) vn = min(vn, 1); // or a huge weightless rocket would reach escape velocity, and it did
    vn = min(vn, sqrt(2 * pullFor(s) * jumpFor(s)) * 2.2); const rush = hypot(...t), most = top * 1.6 + 8; if (rush > most) t = t.map((x) => (x * most) / rush); // growing into a wall can fling you: this is as fast as that gets
    c.vn = vn; c.go = hypot(...t); v = t.map((x, i) => x + n[i] * vn); c.v = v; c.rb.setLinvel({ x: v[0], y: v[1], z: v[2] }, true);
    // walking into something solid
    if (c.on && c.was > 3 && before < c.was * 0.35 && c.bonk <= 0) { c.bonk = 0.5; emit('bonk', { c }); } c.was = c.go; if (c.bonk > 0) c.bonk -= dt;
    if (c.spit) { c.spit = false; if (c.wait <= 0) spit(c, s); } if (c.wait > 0) c.wait -= dt;
  }
  function land(c, falling, s) {
    c.jumped = false; emit('land', { c, hit: -falling });
    if (c.slam) { c.slam = false; const reach = (3 + s * 5.5) * c.traits.slam * min(1.7, 0.8 + (c.from || 0) / (6 + s * 4)); blast(c, c.p, reach, 5.5 + 3.4 * sqrt(s)); emit('slam', { c, reach }); if (laws.bounce || has(c, 'bouncy')) bounce(c, s, 1.4); return; }
    if (has(c, 'bouncy') || (laws.bounce && falling < -4)) bounce(c, s, has(c, 'bouncy') ? 1.25 : min(1.1, -falling / sqrt(2 * pullFor(s) * jumpFor(s))));
  }
  function bounce(c, s, k) { const v = sqrt(2 * pullFor(s) * laws.gravity * jumpFor(s)) * k, n = c.n, was = c.rb.linvel(), up = was.x * n[0] + was.y * n[1] + was.z * n[2]; c.rb.setLinvel({ x: was.x + n[0] * (v - up), y: was.y + n[1] * (v - up), z: was.z + n[2] * (v - up) }, true); c.on = false; c.jumped = true; c.bounced = true; emit('bounce', { c }); }
  function spit(c, s) {
    let o; while (c.belly.length && !(o = c.belly.pop()).rb) o = null; // clouds don't come back up
    if (!o) { emit('empty', { c }); return; }
    c.wait = 0.17; c.vol = max(START ** 3, c.vol - GAIN * o.r ** 3 * 0.5); const out = s + o.r + 0.15, p = c.p.map((v, i) => v + c.f[i] * out + c.n[i] * s * 0.5), sp = 15 + 8 * s ** 0.6;
    o.gulp = null; o.gone = false; o.special = false; o.spat = clock; o.by = c; o.p = p; o.s = o.r / o.kind.girth; o.wake = true; o.rb.setEnabled(true); o.rb.setTranslation({ x: p[0], y: p[1], z: p[2] }, true); o.rb.setLinvel({ x: c.v[0] + c.f[0] * sp + c.n[0] * 3, y: c.v[1] + c.f[1] * sp + c.n[1] * 3, z: c.v[2] + c.f[2] * sp + c.n[2] * 3 }, true); o.rb.setAngvel({ x: random() * 9 - 4, y: random() * 9 - 4, z: random() * 9 - 4 }, true);
    emit('spit', { c, o });
  }

  function graze(c) { // everything within reach goes in
    const s = big(c), pull = has(c, 'hole') ? 5 + s * 2.6 : has(c, 'magnet') ? 3 + s * 1.8 : laws.pull && !c.ai ? 1.5 + s : 0;
    for (const o of items) {
      if (o.gone || o.gulp) continue; const d = far(o.p, c.p) - o.r * 0.7;
      if (d > s * REACH + pull) continue; if (o.spat && clock - o.spat < (o.by === c ? 0.9 : 0.1)) continue;
      if (edible(c, o)) { if (d < s * REACH || (!o.special && clock > (c.gulped ?? 0))) { if (d >= s * REACH) c.gulped = clock + 0.055; swallow(c, o, d < s * 1.3 ? 0.13 : 0.16 + min(0.5, (d - s) * 0.03)); } } else if (o.fly && far(o.p, c.p) < s * 0.8 + o.r && !(o.hit > clock)) { o.hit = clock + 0.7; const away = flat(c.p.map((v, i) => v - o.p[i]), c.n); c.rb.setLinvel({ x: away[0] * 9 + c.n[0] * 8, y: away[1] * 9 + c.n[1] * 8, z: away[2] * 9 + c.n[2] * 8 }, true); c.vn = 8; c.on = false; c.jumped = true; emit('bonk', { c, o }); }
    }
  }
  function meet(a, b) { // two creatures, one mouth
    if (far(a.p, b.p) > big(a) + big(b) * 0.55 || big(a) < big(b) * 1.18 || b.safe > 0) return;
    if (b.ai) { a.vol += b.vol * 0.3; a.ate++; a.combo++; a.fresh = 1.3; emit('caught', { a, b }); leave(b); return; }
    b.vol = max(START ** 3, b.vol * 0.72); b.safe = 3; b.stun = 0.5; const away = flat(b.p.map((v, i) => v - a.p[i]), b.n), up = sqrt(2 * pullFor(b.r) * jumpFor(b.r)) * 1.5; b.rb.setLinvel({ x: away[0] * 9 + b.n[0] * up, y: away[1] * 9 + b.n[1] * up, z: away[2] * 9 + b.n[2] * up }, true); b.vn = up; b.on = false; b.jumped = true; a.think = 1.5; a.want = away.map((x) => -x); emit('ouch', { a, b });
  }

  function habits(o, me, dt) { // things that are awake fall, tumble, and run away from you
    const n = norm(o.p), v = o.rb.linvel(), near = me ? far(o.p, me.p) : 99; if (me && o.kind.alive && lift <= 0 && near > 18 + big(me) * 4 && v.x * v.x + v.y * v.y + v.z * v.z < 0.3 && hypot(...o.p) - RAD < o.hh * 1.2) { o.rb.sleep(); return; } let x = v.x, y = v.y, z = v.z, wake = false;
    if (lift <= 0) { const g = 13 * max(0.35, laws.gravity) * dt; x -= n[0] * g; y -= n[1] * g; z -= n[2] * g; } else { x *= 0.995; y *= 0.995; z *= 0.995; }
    if (o.kind.alive && lift <= 0) {
      const alt = hypot(...o.p) - RAD - o.hh, u = upOf(o.rb.rotation()), e = cross(u, n), a = o.rb.angvel();
      o.rb.setAngvel({ x: a.x * 0.9 + e[0] * 1.1, y: a.y * 0.9 + e[1] * 1.1, z: a.z * 0.9 + e[2] * 1.1 }, false);
      if (alt < 0.12 + o.hh * 0.25 && (o.next ?? 0) < clock) { const scared = me && edible(me, o) && near < 5 + big(me) * 3.2; o.next = clock + (scared ? 0.35 : 1.4) + random() * (scared ? 0.25 : 3); const way = scared ? flat(o.p.map((q, i) => q - me.p[i] + (random() - 0.5) * 2), n) : flat([random() - 0.5, random() - 0.5, random() - 0.5], n), k = (scared ? 2.4 + speedFor(big(me)) * 0.26 : 1.1) * laws.pace, h = scared ? 3.4 : 2.2; x = way[0] * k + n[0] * h; y = way[1] * k + n[1] * h; z = way[2] * k + n[2] * h; wake = true; if (scared && !o.cried) { o.cried = true; emit('scream', { o }); } }
    }
    o.rb.setLinvel({ x, y, z }, wake);
  }
  function parcel(me) { // every so often something strange falls out of the sky, just ahead of you
    const s = big(me), a = (random() - 0.5) * 1.5, side = cross(me.n, me.f), way = me.f.map((v, i) => v * Math.cos(a) + side[i] * Math.sin(a)), d = (6 + s * 5.5) / RAD, at = norm(me.n.map((v, i) => v * Math.cos(d) + way[i] * Math.sin(d)));
    let what = SPECIALS[Math.floor(random() * SPECIALS.length)]; if (what === parcel.last) what = SPECIALS[(SPECIALS.indexOf(what) + 1) % SPECIALS.length]; parcel.last = what;
    const o = add({ what, tier: 0, r: clamp(s * 0.62, 0.45, 3), at, yaw: random() * 6, hue: planet.look.hues[Math.floor(random() * planet.look.hues.length)], special: true, drop: 11 + s * 4 }); emit('parcel', { o });
  }

  let tick = 0;
  function step() {
    const me = creatures.find((c) => !c.ai) || creatures[0]; slow += ((me && has(me, 'slow') ? 0.28 : 1) - slow) * 0.08; clock += DT; tick++; if (lift > 0) lift -= DT;
    for (const o of items) {
      if (o.gone) continue;
      if (o.gulp) { const g = o.gulp; g.t += DT; const k = min(1, g.t / g.time), c = g.by, e = k * k, m = c.gone ? g.from : c.p.map((v, i) => v + c.f[i] * big(c) * 0.55 * (1 - k)); o.p = g.from.map((v, i) => v + (m[i] - v) * e); o.s = g.size * (1 - 0.86 * e); if (k >= 1) o.gone = true; o.wake = true; continue; }
      if (o.fly) { orbit(o, DT * slow); o.wake = true; continue; }
      if (o.rb.isSleeping()) { if (o.kind.alive && (tick + o.i * 7) % 60 === 0 && me && far(o.p, me.p) < 11 + big(me) * 3.4) o.rb.wakeUp(); continue; }
      habits(o, me, DT * slow); o.wake = true;
      if (o.spat && clock - o.spat < 1.6) for (const c of creatures) if (c !== o.by && far(c.p, o.p) < big(c) + o.r && !(c.stun > 0)) { c.stun = 1.2; c.vol = max(START ** 3 * 0.6, c.vol * 0.86); c.vn = 7; emit('hit', { c, o }); }
    }
    for (const c of creatures) { c.bounced = false; move(c, DT); }
    for (const c of [...creatures]) {
      if (c.gone) continue; graze(c); if (c.fresh > 0) { c.fresh -= DT; if (c.fresh <= 0) { if (c.combo > 2) emit('combo', { c, n: c.combo }); c.combo = 0; } } if (c.safe > 0) c.safe -= DT;
      for (const p of Object.keys(c.powers)) if ((c.powers[p] -= DT) <= 0) { delete c.powers[p]; emit('spent', { c, power: p }); }
      if (c.ai && me && c !== me) { const cap = max(START, me.r * (me.r > planet.goal * 0.8 ? 0.95 : 1.4)); if (c.vol > cap ** 3) c.vol = cap ** 3; }
      c.r += (cbrt(c.vol) - c.r) * 0.09; for (const e of [...creatures]) if (e !== c && !e.gone && !c.gone) meet(c, e);
    }
    if (me && me.kind !== 'demo') {
      while (me.stage < planet.ladder.length && me.r >= planet.ladder[me.stage].need) { emit('unlock', { c: me, what: planet.ladder[me.stage].what, stage: ++me.stage }); }
      if (!me.ready && me.r >= planet.goal) { me.ready = true; emit('ready', { c: me }); }
      if ((dropIn -= DT) < 0) { dropIn = 7 + random() * 5; if (items.filter((o) => o.special && !o.gone).length < 10) parcel(me); }
    }
    world.timestep = DT * (slow < 0.99 ? slow : 1); if (slow < 0.99) for (const c of creatures) if (!c.ai) { const v = c.rb.linvel(); c.rb.setLinvel({ x: v.x / slow, y: v.y / slow, z: v.z / slow }, true); c.sped = true; }
    world.step();
    for (const c of creatures) if (c.sped) { const v = c.rb.linvel(); c.rb.setLinvel({ x: v.x * slow, y: v.y * slow, z: v.z * slow }, true); c.sped = false; }
    for (const o of items) if (o.rb && !o.gone && !o.gulp && !o.rb.isSleeping()) { const p = o.rb.translation(), q = o.rb.rotation(); o.p = [p.x, p.y, p.z]; o.q = [q.x, q.y, q.z, q.w]; if (hypot(...o.p) > RAD + 90 || !Number.isFinite(p.x)) { o.gone = true; o.rb.setEnabled(false); } }
  }
  return { world, planet, items, creatures, laws, step, enter, leave, add, big, has, edible, emit, empower, get clock() { return clock; }, get slow() { return slow; }, get lift() { return lift; }, on: (f) => { heard.add(f); return () => heard.delete(f); }, free: () => world.free(), ground };
}
