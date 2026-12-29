// The front page, filmed in one shot. Where you've scrolled to decides everything, so scrolling back puts it all right again.
// s counts sections: 0 the name, 1 Toy Town, 2 no gravity, 3 no Sun, 4 the duck, 5 the hungry drawing, 6 bang, 7 four new planets.
import * as THREE from 'three';
import { STARTERS } from '../data/starters.js';
import { play } from '../lib/sound.js';
import { unpack } from '../life/post.js';
import { createSkin } from '../life/skin.js';
import { shapeOf } from '../play/View.js';
import { groundOf } from '../play/ground.js';
import { makePlanet } from '../play/planets.js';
import { createPuppet } from '../play/puppet.js';
import { cross, dot, facing, flat, norm } from '../play/sim.js';
import { stuff } from '../play/stuff.js';
import { ink, shared } from '../world/print.js';
import { TALL, createWordmark } from './wordmark.js';
import { createWorlds } from './worlds.js';

const { sin, cos, PI, min, max, abs, exp, hypot } = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), lerp = (a, b, t) => a + (b - a) * t, smooth = (t) => t * t * (3 - 2 * t), part = (v, a, b) => clamp((v - a) / (b - a));
const during = (s, a, b, c, d) => smooth(part(s, a, b)) * (1 - smooth(part(s, c, d))), outBack = (t) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2, near = (v, to, dt, k) => lerp(v, to, 1 - exp(-dt * k));
const luck = (i) => { const x = sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const V = new THREE.Vector3(), W = new THREE.Vector3(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), M = new THREE.Matrix4(), S = new THREE.Vector3(), C = new THREE.Color(), UP = new THREE.Vector3(0, 1, 0);
// Dark windows that light up when the Sun goes: every dark part higher than this much of the thing's height above its middle.
const LIT = { house: -0.6, castle: -0.6, bus: -0.02, car: -0.02 };
function lamps(geo, from) {
  geo.computeBoundingBox(); const at = geo.attributes.position, col = geo.attributes.aCol, top = geo.boundingBox.max.y, on = new Float32Array(at.count), k = C.set('#12103f').toArray();
  for (let i = 0; i < at.count; i += 3) if (abs(col.getX(i) - k[0]) < 0.002 && abs(col.getZ(i) - k[2]) < 0.002 && (at.getY(i) + at.getY(i + 1) + at.getY(i + 2)) / 3 > top * from) on.fill(1, i, i + 3);
  return new THREE.BufferAttribute(on, 1);
}
const FOV = 38, HALF = Math.tan((FOV * PI) / 360), DUCK = norm([0.12, 0.86, 0.5]), FOOT = norm([0, 0.9, 0.43]), RUN = [1, 0, 0];

const SKY = ['#2323e6', '#2323e6', '#ff5fa8', '#07061c', '#ff6a3d', '#ffd83a', '#ff5fa8', '#2323e6'], AIR = ['#2323e6', '#4a63ff', '#ff8cc0', '#120f42', '#ff9166', '#ffe672', '#ff5fa8', '#2323e6'];
// Where the camera stands for each planet scene. size: how much of the screen the planet fills. x, y: nudged this far off the middle. turn: which side of the town you see.
const WIDE = { 1: { size: 1, yaw: 0.1, pitch: 0.5, x: 0.25, y: 0.14, turn: 0.9 }, 2: { size: 0.66, yaw: -0.15, pitch: 0.24, x: 0.22, y: 0.03, turn: 2.2 }, 3: { size: 1.1, yaw: 0.1, pitch: 0.12, x: 0.24, y: 0.4, turn: 5 }, 4: { size: 0.74, yaw: 0, pitch: 0.2, x: 0.21, y: 0.3, turn: 2 * PI }, 5: { size: 0.9, yaw: 0, pitch: 0.16, x: 0.2, y: 0.34, turn: 2 * PI } };
const TALL_ONE = { 1: { size: 1.3, yaw: 0.1, pitch: 0.5, x: 0, y: 0.23, turn: 0.9 }, 2: { size: 0.86, yaw: -0.15, pitch: 0.24, x: 0, y: 0.15, turn: 2.2 }, 3: { size: 1.35, yaw: 0.1, pitch: 0.14, x: 0, y: 0.36, turn: 5 }, 4: { size: 1, yaw: 0, pitch: 0.2, x: 0, y: 0.27, turn: 2 * PI }, 5: { size: 1.1, yaw: 0, pitch: 0.16, x: 0, y: 0.3, turn: 2 * PI } };

export class Scene {
  /** scroll() says where the page is, in sections. room() is the space the name may fill on the first screen. slots() are the four gaps the last planets sit in. */
  constructor(canvas, { calm = false, scroll, room, slots }) {
    Object.assign(this, { canvas, calm, scroll, room, slots, s: 0, age: 0, spin: 0, spinV: 0, run: 0, ate: 0, pokes: [], mouse: [0, 0], look: [0, 0], duck: { x: 0, v: 0 }, hot: -1, acc: 0, last: performance.now() });
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(FOV, 1, 1, 1600); this.scene.add(this.camera); this.sky = new THREE.Color(SKY[0]);
    this.sun = new THREE.DirectionalLight('#ffffff', 3.5); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -0.0008; this.sun.shadow.normalBias = 0.06; this.fill = new THREE.HemisphereLight('#ffffff', '#ffffff', 1); this.scene.add(this.sun, this.sun.target, this.fill);
    this.dpr = min(window.devicePixelRatio || 1, 2); this.spent = [];
    shared.uInk.value.set('#4b46f2'); shared.uTintBy.value = 0; shared.uPeek.value.set(0, 0, 0, 0); shared.uBeat.value.set(0, 0);
    this.wrap = (what) => { const g = new THREE.BufferGeometry(), from = shapeOf(what); for (const [k, v] of Object.entries(from.attributes)) g.setAttribute(k, v); if (from.index) g.setIndex(from.index); if (what in LIT) g.setAttribute('aGlow', lamps(from, LIT[what])); return g; };
    this.makeSky(); this.makePlanet(); this.makeHungry(); this.worlds = createWorlds(this.wrap); this.scene.add(this.worlds.group);
    this.resize = this.resize.bind(this); this.frame = this.frame.bind(this); this.watch = new ResizeObserver(this.resize); this.watch.observe(canvas.parentElement); this.resize(); this.listen();
    this.s = this.goal(); this.age = this.s > 0.5 || calm ? 99 : 0; // arriving half way down the page? Then there's no entrance
    this.warm(); this.raf = requestAnimationFrame(this.frame);
  }
  /** Draws everything once before anyone's looking, so nothing stutters the first time it appears. */
  warm() {
    const all = [this.worlds.group, ...this.worlds.worlds.map((w) => w.spot), this.skin.group, this.big, this.after, ...this.flash], was = all.map((o) => o.visible), culled = []; all.forEach((o) => { o.visible = true; }); this.scene.traverse((o) => { if (o.frustumCulled) { o.frustumCulled = false; culled.push(o); } });
    this.renderer.render(this.scene, this.camera); culled.forEach((o) => { o.frustumCulled = true; }); all.forEach((o, i) => { o.visible = was[i]; });
  }
  keep(x) { this.spent.push(x); return x; }

  // ---- building it ------------------------------------------------------------------------------------
  makeSky() {
    const N = 340, mat = this.keep(new THREE.MeshBasicMaterial({ color: '#ffffff' })); this.stars = new THREE.InstancedMesh(this.keep(new THREE.OctahedronGeometry(1, 0)), mat, N); this.stars.frustumCulled = false;
    for (let i = 0; i < N; i++) { const u = luck(i) * 2 - 1, t = luck(i + 900) * 2 * PI, q = Math.sqrt(1 - u * u), d = 620 + luck(i + 50) * 300; this.stars.setMatrixAt(i, M.makeScale(1, 1, 1).scale(V.setScalar(0.9 + luck(i + 400) ** 5 * 4.5)).setPosition(cos(t) * q * d, u * d, sin(t) * q * d)); } this.scene.add(this.stars);
    this.air = new THREE.Mesh(this.keep(new THREE.SphereGeometry(37, 96, 64)), this.keep(new THREE.MeshBasicMaterial({ color: AIR[1], side: THREE.BackSide, depthWrite: false }))); this.air.renderOrder = -2; this.scene.add(this.air);
    const burst = new THREE.Shape(); for (let i = 0; i <= 36; i++) { const a = (i / 36) * 2 * PI, k = i % 2 ? 0.68 : 1; burst[i ? 'lineTo' : 'moveTo'](cos(a) * k, sin(a) * k); } const star = this.keep(new THREE.ShapeGeometry(burst));
    this.flash = ['#ffd83a', '#ffffff', '#ff5fa8'].map((color, i) => { const m = new THREE.Mesh(star, this.keep(new THREE.MeshBasicMaterial({ color, depthTest: false, depthWrite: false }))); m.renderOrder = 50 + i; m.visible = false; this.camera.add(m); return m; });
    this.after = new THREE.Mesh(star, this.keep(new THREE.MeshBasicMaterial({ color: SKY[7], depthWrite: false }))); this.after.renderOrder = -3; this.after.visible = false; this.camera.add(this.after);
  }
  makePlanet() {
    const plan = makePlanet(0, 0), R = this.R = plan.R, globe = this.globe = new THREE.Group(); this.scene.add(globe); this.plan = plan;
    const geo = this.keep(new THREE.IcosahedronGeometry(R, 26)), n = geo.attributes.position.count; for (const [k, s] of [['aCol', 3], ['aHue', 1], ['aGlow', 1]]) geo.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * s), s));
    this.ground = new THREE.Mesh(geo, this.keep(groundOf(plan))); this.ground.receiveShadow = true; globe.add(this.ground);
    const kinds = new Map(); let i = 0;
    for (const it of plan.items) {
      const kind = stuff(it.what), k = it.r / kind.girth, hh = kind.half[1] * k, o = { ...it, i: i++, s: k, hh, h: R + (kind.round ? it.r : hh), k: 0, tint: new THREE.Color(kind.own ? it.hue : '#ffffff'), kick: norm([luck(i) - 0.5, luck(i + 300) - 0.5, -luck(i + 600) * 0.6]) /* away from the letters */ };
      if (!o.fly) { const m = o.at, any = flat(abs(m[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], m), side = cross(m, any), f = norm(any.map((v, a) => v * cos(o.yaw) + side[a] * sin(o.yaw))); o.q = new THREE.Quaternion(...facing(f, m)); o.n = m; }
      o.axis = new THREE.Vector3(luck(i + 70) - 0.5, luck(i + 170) - 0.5, luck(i + 270) - 0.5).normalize(); o.high = 2.5 + luck(i + 370) * 15 + (o.fly ? 4 : 0); if (!kinds.has(o.what)) kinds.set(o.what, []); kinds.get(o.what).push(o);
    }
    this.kinds = [...kinds].map(([what, list]) => { const m = new THREE.InstancedMesh(this.keep(this.wrap(what)), this.keep(ink({ tintable: false })), list.length); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.setColorAt(0, C.set('#ffffff')); globe.add(m); return { m, list }; });
    const all = this.items = this.kinds.flatMap((k) => k.list); [...all].sort((a, b) => (a.fly ? 9 : 0) + a.r - (b.fly ? 9 : 0) - b.r).forEach((o, rank) => { o.rank = rank / all.length; }); // the order they'll be eaten in
    const d = stuff('duck'); this.big = new THREE.Mesh(this.keep(this.wrap('duck')), this.keep(ink({ tintable: false }))); this.big.castShadow = this.big.receiveShadow = true; this.duckUp = d.half[1]; this.duckWide = max(d.half[0], d.half[2]); this.big.quaternion.set(...facing(flat([0.75, 0, 0.66], DUCK), DUCK)); globe.add(this.big);
  }
  makeHungry() {
    const pet = unpack(STARTERS[0]), p = this.puppet = createPuppet(pet.drawing, { brain: pet.brain }); this.skin = createSkin(p.shape, p.plan, p.corners, p.drawing); this.pet = { squash: 0, v: 0, phase: 0, size: 3.2 }; this.scene.add(this.skin.group);
    this.skin.group.quaternion.set(...facing(RUN, FOOT)); for (let i = 0; i < 30; i++) p.step({ speed: this.calm ? 0 : 8 }); this.skin.update(p.body, 0);
  }
  makeName(narrow) {
    this.name?.dispose(); this.name = createWordmark({ narrow, wrap: this.wrap }); this.narrow = narrow; this.scene.add(this.name.group);
    if (this.age < 0.2 && !this.calm) for (const l of this.name.letters) { l.p = [(luck(l.i) - 0.5) * 60, 230, 0]; l.r = [(luck(l.i + 9) - 0.5) * 2, (luck(l.i + 19) - 0.5) * 3, (luck(l.i + 29) - 0.5) * 2]; l.wait = 0.15 + l.i * 0.085; }
  }
  resize() {
    const { clientWidth: w, clientHeight: h } = this.canvas.parentElement; if (!w || !h) return; this.w = w; this.h = h; this.renderer.setPixelRatio(this.dpr); this.renderer.setSize(w, h, false); shared.uCell.value = max(3.2, (w < 700 ? 3.4 : 4.4) * this.dpr); this.camera.aspect = w / h;
    const narrow = w / h < 0.95; if (narrow !== this.narrow) this.makeName(narrow); this.free = this.room();
  }

  // ---- hands ----------------------------------------------------------------------------------------------
  listen() {
    const el = this.canvas, off = this.off = [], on = (t, k, f, o) => { t.addEventListener(k, f, o); off.push(() => t.removeEventListener(k, f, o)); }; let from = null;
    on(window, 'pointermove', (e) => { if (e.pointerType !== 'touch') this.mouse = [(e.clientX / this.w) * 2 - 1, (e.clientY / this.h) * 2 - 1]; });
    on(el, 'pointerdown', (e) => { if (e.button) return; from = { id: e.pointerId, x: e.clientX, y: e.clientY, last: e.clientX, far: 0, t: performance.now() }; el.setPointerCapture(e.pointerId); });
    on(el, 'pointermove', (e) => {
      if (from && e.pointerId === from.id) { const dx = e.clientX - from.last; from.last = e.clientX; from.far = max(from.far, hypot(e.clientX - from.x, e.clientY - from.y)); if (from.far > 6 && this.s < 5.6) { this.spin += dx * 0.0065; this.spinV = clamp(dx * 0.35, -9, 9); this.held = true; } return; }
      if (this.calm || this.s > 0.45) return; const hit = this.touch(e.clientX, e.clientY)?.letter; if (hit && hit !== this.over) this.name.kick(hit, [clamp((e.movementX || 0) * 3.2, -70, 70), clamp((e.movementY || 0) * -3.2, -40, 70), -60]); this.over = hit; el.style.cursor = hit ? 'pointer' : '';
    });
    const up = (e) => { if (!from || e.pointerId !== from.id) return; if (e.type === 'pointerup' && from.far < 8 && performance.now() - from.t < 500) this.poke(e.clientX, e.clientY); from = null; this.held = false; };
    on(el, 'pointerup', up); on(el, 'pointercancel', up); on(document, 'visibilitychange', () => { this.last = performance.now(); });
  }
  touch(x, y) {
    const ray = this.ray ||= new THREE.Raycaster(); ray.setFromCamera(V.set((x / this.w) * 2 - 1, 1 - (y / this.h) * 2, 0), this.camera);
    if (this.name.group.visible) { const hit = ray.intersectObjects(this.name.letters.map((l) => l.mesh), false)[0]; if (hit) return { letter: this.name.letters.find((l) => l.mesh === hit.object) }; }
    if (this.skin.group.visible) { const hit = ray.ray.distanceToPoint(this.belly); if (hit < this.pet.size * 1.2) return { pet: true }; }
    if (this.globe.visible) { if (this.big.visible && ray.intersectObject(this.big, false)[0]) return { duck: true }; const at = ray.ray.intersectSphere(new THREE.Sphere(this.globe.position, (this.R + 1.5) * this.globe.scale.x), new THREE.Vector3()); if (at) return { ground: this.globe.worldToLocal(at).normalize().toArray() }; }
    return null;
  }
  poke(x, y) {
    const hit = this.touch(x, y); if (!hit) return;
    if (hit.letter) { this.name.kick(hit.letter, [(luck(this.age * 9) - 0.5) * 50, 120, -90], luck(this.age * 7) < 0.5 ? -1 : 1); play('poke'); }
    if (hit.pet) { this.pet.v += 7; this.puppet.leap(6); play('pet'); }
    if (hit.duck) { this.duck.v += 2.6; play('say', { thing: { says: [420, 260, 0.3] } }); }
    if (hit.ground) { this.pokes.push({ n: hit.ground, t: 0 }); play('bump', { kick: 12 }); play('pop'); }
  }
  /** Dives into one of the last four planets, then calls done. */
  enter(i, done) { if (this.calm || this.s < 6.6) { done(); return; } this.dive = { i, t: 0, done }; play('launch'); }

  // ---- every frame ------------------------------------------------------------------------------------------
  goal() { const s = this.scroll(); if (!this.calm) return s; const n = Math.round(s); return n === 6 ? 6.25 : n; } // with less motion it's eight stills, and the bang looks best a moment in
  frame(now) {
    this.raf = requestAnimationFrame(this.frame); const ms = now - this.last; this.last = now; if (document.hidden || !this.w) return; const dt = clamp(ms / 1000, 0, 0.05), was = this.s;
    this.age += dt; shared.uTime.value += this.calm ? 0 : dt; const to = this.goal(); this.s = this.calm || abs(to - this.s) > 2.5 ? to : near(this.s, to, dt, 7.5); if (abs(to - this.s) < 0.0004) this.s = to; const { s } = this;
    const k = this.calm ? 0 : 1; this.look = this.look.map((v, i) => near(v, this.mouse[i] * k, dt, 4));
    this.heard(was, s); this.colours(s, dt); this.film(s); this.turn(s, dt); this.letters(s, dt); this.hungry(s, dt); this.things(s, dt); this.bang(s); this.doors(s, dt);
    this.renderer.render(this.scene, this.camera); this.quality(ms); this.onFrame?.(s);
  }
  heard(a, b) { const past = (v) => a < v && b >= v; if (past(1.75)) play('lift'); if (past(2.7)) play('snap'); if (past(3.8)) play('say', { thing: { says: [420, 260, 0.35] } }); if (past(5.88)) play('boom', {}); if (past(6.5)) play('puff'); }
  colours(s, dt) {
    const i = min(6, Math.floor(s)), t = i === 5 ? 0 : smooth(part(s - i, 0.56, 0.84)); this.sky.set(SKY[i]); if (s < 5.8) this.sky.lerp(C.set(SKY[i + 1]), t); else this.sky.set(s < 6.04 ? SKY[5] : s < 6.72 ? SKY[6] : SKY[7]); this.renderer.setClearColor(this.sky);
    this.air.material.color.set(AIR[i]).lerp(C.set(AIR[i + 1]), t); const a = during(s, 0.35, 0.95, 5.55, 5.7); this.air.visible = a > 0.01 && s < 5.9; this.air.scale.setScalar(0.6 + a * 0.4);
    const dark = this.dark = during(s, 2.6, 2.95, 3.5, 3.85); shared.uDark.value = dark * 0.74; shared.uGlow.value = clamp(dark * 1.3 - 0.15); this.stars.material.color.set('#ffffff').lerp(this.sky, s > 6.03 && s < 6.7 ? 1 : lerp(0.35, 0, dark)); this.stars.rotation.y += this.calm ? 0 : dt * 0.004;
  }
  film(s) { // the camera
    const { camera: cam, w, h, name } = this, wide = !this.narrow, P = wide ? WIDE : TALL_ONE, i = min(7, Math.floor(s)), e = smooth(smooth(i ? part(s - i, 0.2, 0.96) : part(s, 0, 0.92)));
    const free = this.free, tallest = h - free.top - free.bottom, first = max(name.width / (0.89 * (free.width || w)) * w / (2 * HALF * cam.aspect), ((name.height + 26) / tallest) * h / (2 * HALF)) + 8;
    const pose = (n) => {
      if (n <= 0) return { at: [name.mid[0], name.mid[1] + 5, 0], yaw: -0.1, pitch: 0.05, d: first, x: wide ? 0.012 : 0, y: (free.top - free.bottom) / 2 / h, turn: 0 };
      if (n >= 6) return { at: [0, 0, 0], yaw: 0, pitch: 0, d: 150, x: 0, y: 0, turn: 2 * PI };
      const p = P[n], size = p.size * (wide ? min(1, (w / h) / 1.5) : w / h); return { ...p, at: [0, 0, 0], d: this.R / sin(Math.atan(HALF * size)) };
    };
    const a = pose(i), b = pose(i + 1), mix = (k) => lerp(a[k], b[k], e), loose = 1 - clamp(s) * 0.55, yaw = mix('yaw') + this.look[0] * 0.2 * loose, pitch = mix('pitch') - this.look[1] * 0.09 * loose + (s < 1 ? 0 : 0), d = exp(lerp(Math.log(a.d), Math.log(b.d), e)); this.facing = mix('turn');
    const gulp = smooth(part(s, 5.52, 5.8)), at = a.at.map((v, k) => lerp(v, b.at[k], e) + FOOT[k] * gulp * 22 * (s < 6 ? 1 : 0)), shake = this.calm ? 0 : (part(s, 5.6, 5.88) * (s < 6 ? 1 : 0) + max(0, 1 - abs(s - 6.12) * 9)) * 1.6;
    cam.position.set(at[0] + sin(yaw) * cos(pitch) * d + (Math.random() - 0.5) * shake, at[1] + sin(pitch) * d + (Math.random() - 0.5) * shake, at[2] + cos(yaw) * cos(pitch) * d); cam.up.set(0, 1, 0); cam.lookAt(...at); cam.near = max(1, d * 0.03); cam.setViewOffset(w, h, -mix('x') * w, -mix('y') * h, w, h); cam.updateMatrixWorld(); this.away = d;
    const reach = s < 1 ? lerp(max(name.width, name.height) * 0.62, 46, e) : s > 5.9 ? 110 : 46, L = V.set(-0.55, 0.85, 0.8).applyAxisAngle(UP, yaw * 0.5); this.sun.target.position.set(...at); this.sun.position.set(...at).addScaledVector(L, 160); this.fill.position.set(0, 1, 0.35); const sc = this.sun.shadow.camera; if (abs(sc.right - reach) > 0.5) { sc.left = sc.bottom = -reach; sc.right = sc.top = reach; sc.near = 20; sc.far = 420; sc.updateProjectionMatrix(); }
  }
  turn(s, dt) { // the planet itself
    if (!this.held) { this.spin += this.spinV * dt * 0.4; this.spinV *= exp(-dt * 1.6); if (s < 0.3 && !this.calm) this.spin += dt * 0.22; const settle = s > 3.4 ? 3 : s > 0.3 ? 0.25 : 0; if (settle) { const home = Math.round(this.spin / (2 * PI)) * 2 * PI; this.spin = near(this.spin, home, dt, settle * (s > 1.15 && s < 3.4 ? 0.2 : 1)); } }
    const eating = during(s, 4.7, 5, 5.7, 5.8); if (eating > 0.02 && !this.calm) this.run += dt * 0.42 * eating; else { this.run %= 2 * PI; this.run = near(this.run, this.run > PI ? 2 * PI : 0, dt, 4); }
    const g = this.globe, pop = this.age < 90 ? outBack(part(this.age, 0.25, 1)) : 1, gulp = this.gulp = smooth(part(s, 5.52, 5.78)), hero = 1 - part(s, 0, 0.8); g.visible = s < 6.62 && pop > 0.01;
    V.set(...cross(FOOT, RUN)).multiplyScalar(-1); g.quaternion.setFromAxisAngle(V, this.run).multiply(Q.setFromAxisAngle(UP, this.facing + this.spin)); g.quaternion.premultiply(Q.setFromAxisAngle(V.set(0, 0, 1), hero * 0.28)); if (hero) g.quaternion.premultiply(Q.setFromAxisAngle(V.set(1, 0, 0), hero * 0.35));
    const boom = s >= 5.9; g.scale.setScalar(boom ? 1 : max(0.001, pop * (1 - gulp) * lerp(1, 1.14, hero))); g.position.set(0, 0, 0); if (gulp && !boom) g.position.copy(this.belly || V.set(0, 0, 0)).multiplyScalar(gulp * 0.9); if (boom) g.quaternion.identity(); this.ground.visible = !boom && gulp < 0.99; g.updateMatrixWorld();
  }
  letters(s, dt) {
    const { name } = this, d = part(s, 0, 0.82), back = s > 5.99 && s < 7; name.group.visible = d < 1 || back; if (!name.group.visible) return;
    if (!this.calm) name.step(dt); const t = this.age;
    const word = name.letters.filter((l) => l.last), wide = !this.narrow, cols = wide ? 4 : 2, view = 2 * HALF * 150, fit = min((view * this.camera.aspect * 0.9) / (wide ? 335 : 104), (view * 0.8) / (wide ? TALL : TALL * 2.25));
    for (const l of name.letters) {
      if (l.wait !== undefined) { if (t < l.wait) { l.box.visible = false; l.p[1] = 230; l.v = [0, 0, 0]; continue; } if (t > l.wait + 0.32 && !l.landed) { l.landed = true; this.spinV += 0.3; play('bump', { kick: 9 }); } }
      const r = l.rider.mesh, sq = 1 - l.rider.squash * 0.5, base = l.rider.k ||= r.scale.x; r.scale.set(base / Math.sqrt(sq), base * sq, base / Math.sqrt(sq));
      if (back) {
        l.box.visible = l.last; if (!l.last) continue; const i = word.indexOf(l), pop = outBack(part(s, 6.0 + i * 0.025, 6.14 + i * 0.025)), go = part(s, 6.42 + i * 0.03, 6.8 + i * 0.03) ** 2, gap = wide ? 335 / 4 : 52, x = wide ? l.home[0] - name.mid[0] : ((i % cols) - 0.5) * gap, y = wide ? 0 : (0.5 - Math.floor(i / cols)) * TALL * 1.1; l.box.visible = pop > 0.02 && go < 1;
        l.box.position.set(x * fit * (1 + go * 1.5) + l.p[0], y * fit * (1 + go) + l.p[1], go * 190 + l.p[2]); l.box.rotation.set(l.r[0] + go * (i - 1.5), l.r[1] + l.turn + go * 2, l.r[2] + (i % 2 ? 0.07 : -0.07) + go * (i - 1.5) * 0.6); l.box.scale.setScalar(max(0.001, pop * fit)); r.visible = false; continue;
      }
      r.visible = true; l.box.visible = true; const e = d * d, dir = norm([l.home[0] || 1, l.home[1] - 8, 0]), idle = this.calm ? 0 : 1 - d, a = l.i * 1.7;
      l.box.position.set(l.home[0] + l.p[0] + dir[0] * e * 150, l.home[1] + l.p[1] + dir[1] * e * 150 + sin(t * 1.1 + a) * 1.1 * idle, l.p[2] + e * (60 + luck(l.i) * 130)); l.box.scale.setScalar(1);
      l.box.rotation.set(l.r[0] + e * (luck(l.i + 5) - 0.5) * 5 + this.look[1] * 0.1 * idle, l.r[1] + l.turn + e * (luck(l.i + 15) - 0.5) * 6 + (sin(t * 0.7 + a) * 0.05 + this.look[0] * 0.2) * idle, l.r[2] + e * (luck(l.i + 25) - 0.5) * 4 + sin(t * 0.9 + a * 2) * 0.018 * idle);
    }
  }
  hungry(s, dt) {
    const { pet, puppet, skin } = this, here = smooth(part(s, 4.62, 4.92)), eat = part(s, 5.04, 5.52), g = skin.group; g.visible = here > 0.01 && s < 6.02; this.ate = eat; this.belly ||= new THREE.Vector3(); if (!g.visible) return;
    if (!this.calm) { this.acc = min(0.06, this.acc + dt); while (this.acc >= 1 / 60) { puppet.step({ speed: 9 }); this.acc -= 1 / 60; } } pet.phase += this.calm ? 0 : dt * 13; pet.v += (-pet.squash * 200 - pet.v * 12) * dt; pet.squash += pet.v * dt;
    pet.size = near(pet.size, 3.2 + eat ** 1.25 * 5.8, dt, this.calm ? 99 : 9); const size = pet.size * (1 + this.gulp * 1.35 + (this.calm ? 0 : sin(this.age * 44) * 0.03 * part(s, 5.6, 5.88))), k = size / puppet.girth, sq = clamp(1 + pet.squash, 0.6, 1.5), drop = (1 - here) ** 2 * 60, hop = this.calm ? 0 : abs(sin(pet.phase)) * size * 0.1;
    g.scale.set(k / Math.sqrt(sq), k * sq, k / Math.sqrt(sq)); g.position.set(...FOOT.map((v) => v * (this.R + drop + hop - 0.3))); this.belly.set(...FOOT).multiplyScalar(this.R + drop + size * 0.9); skin.update(puppet.body, dt, {});
  }
  things(s, dt) {
    const g = this.globe; if (!g.visible) return; const { R, calm } = this, t = calm ? 0 : this.age, float = during(s, 1.62, 2, 2.5, 2.96), boom = s >= 5.9, blast = part(s, 5.9, 6.6), enter = this.age < 4;
    const duck = this.duck, want = during(s, 3.58, 3.98, 4.48, 4.82); if (calm) duck.x = want; else { duck.v += ((want - duck.x) * 130 - duck.v * 9) * dt; duck.x += duck.v * dt; } const dk = max(0, duck.x), scale = (dk * R * 0.6) / this.duckWide, wide = dk * 0.68; this.big.visible = dk > 0.02 && !boom; if (this.big.visible) { const w = 1 + duck.v * 0.03; this.big.scale.set(scale / Math.sqrt(w), scale * w, scale / Math.sqrt(w)); this.big.position.set(...DUCK.map((v) => v * (R + this.duckUp * scale * w - 1.2 * dk))); }
    for (let i = this.pokes.length - 1; i >= 0; i--) if ((this.pokes[i].t += dt) > 1.9) this.pokes.splice(i, 1);
    const eye = g.worldToLocal(V.copy(this.camera.position)).toArray(), away = hypot(...eye), rim = Math.acos(clamp(R / away)), all = float > 0 || boom || this.ate > 0, mouth = g.worldToLocal(W.copy(this.belly || V.set(0, 0, 0))).toArray(), mouthN = norm(mouth), mouthH = hypot(...mouth), N = 1.03, path = this.skin.group.visible && s > 4.75 && !boom ? cos((this.pet.size * 1.5) / R) : 0;
    for (const { m, list } of this.kinds) {
      let k = 0;
      for (const o of list) {
        let n = o.n, h = o.h, size = o.s;
        if (boom) { const f = 8 + blast * (120 + luck(o.i) * 170); if (blast >= 1) continue; Q.setFromAxisAngle(o.axis, t * 2 + blast * 9 + o.i); M.compose(V.set(o.kick[0] * f, o.kick[1] * f, o.kick[2] * f), Q, S.setScalar(o.s * 1.5)); m.setMatrixAt(k, M); m.setColorAt(k++, o.tint); continue; }
        if (o.fly) { const y = o.fly, R2 = R + y.h + o.hh, a = y.a + (y.speed * t) / R2, e = flat(abs(y.axis[0]) > 0.8 ? [0, 1, 0] : [1, 0, 0], y.axis), x = cross(y.axis, e), c = cos(a), si = sin(a), way = e.map((v, i) => (x[i] * c - v * si) * Math.sign(y.speed)); n = norm(e.map((v, i) => v * c + x[i] * si + (y.axis[i] * y.side) / R2)); h = R2; Q.set(...facing(flat(way, n), n)); } else Q.copy(o.q);
        const eaten = (this.ate * N > o.rank && this.ate > 0) || (path && (o.gone || dot(n, mouthN) > path));
          if (eaten !== o.gone) { o.gone = eaten; if (!calm && g.visible && eaten && o.r > 1.2) this.pet.v += 0.9; } o.k = calm ? (eaten ? 1 : 0) : clamp(o.k + (eaten ? dt : -dt) / 0.55); if (o.k >= 1) continue;
        if (!all && Math.acos(clamp((n[0] * eye[0] + n[1] * eye[1] + n[2] * eye[2]) / away, -1, 1)) > rim + Math.acos(clamp(R / (h + o.r * 1.6))) + (o.r * 1.6) / R) continue; // round the back
        if (enter && !o.fly) { const p = part(this.age, 0.7 + luck(o.i) * 1.1, 1.25 + luck(o.i) * 1.1); if (p <= 0) continue; size *= max(0, outBack(p)); }
        if (dk > 0.01) { const c = clamp(dot(n, DUCK), -1, 1), a = Math.acos(c); if (a < wide * 1.25) { const to = wide * 1.02 + (a / (wide * 1.25)) * wide * 0.23, side = flat(a < 0.02 ? [1, 0, 0] : n, DUCK), n2 = DUCK.map((v, i) => v * cos(to) + side[i] * sin(to)); Q.premultiply(Q2.setFromUnitVectors(V.set(...n), S.set(...n2))); n = n2; } } // budge up
        if (float > 0) { const f = smooth(clamp(float * 1.7 - luck(o.i + 33) * 0.7)); h += f * (o.high + sin(t * 0.7 + o.i) * 0.8); Q.multiply(Q2.setFromAxisAngle(o.axis, f * (1.2 + luck(o.i) * 3 + t * (0.15 + luck(o.i + 9) * 0.4)))); }
        for (const p of this.pokes) { const d = Math.acos(clamp(dot(p.n, n), -1, 1)) * R, u = (p.t - d / 34) / 0.72; if (u > 0 && u < 1) { const j = 7.5 * exp(-d / 13); h += sin(u * PI) * j; if (j > 1) Q.multiply(Q2.setFromAxisAngle(o.axis, sin(u * PI) * 0.5)); } }
        if (o.k > 0) { const e = o.k * o.k, c = clamp(dot(n, mouthN), -1, 1), a = Math.acos(c) * (1 - e), side = flat(c < -0.999 || c > 0.999 ? [n[1], n[2], n[0]] : n, mouthN); n = mouthN.map((v, i) => v * cos(a) + side[i] * sin(a)); h = lerp(h, mouthH, e) + sin(o.k * PI) * 5; Q.multiply(Q2.setFromAxisAngle(o.axis, o.k * 7)); size *= 1 - e * 0.85; }
        m.setMatrixAt(k, M.compose(V.set(n[0] * h, n[1] * h, n[2] * h), Q, S.setScalar(size))); m.setColorAt(k++, o.tint);
      }
      m.count = k; if (k) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
    }
  }
  bang(s) {
    const D = this.camera.near * 2 + 0.5, cover = 2 * HALF * D * max(1, this.camera.aspect) * 1.25; // big enough to hide the corners
    this.flash.forEach((m, i) => { const t = part(s, 5.84 + i * 0.045, 5.95 + i * 0.045); m.visible = t > 0 && s < 6.04 && !this.calm; m.position.set(0, 0, -D); m.scale.setScalar(max(0.001, cover * t * t)); m.rotation.z = s * (i % 2 ? -9 : 9); });
    const t = part(s, 6.5, 6.72), F = 1400; this.after.visible = t > 0 && s < 6.72; this.after.position.set(0, 0, -F); this.after.scale.setScalar(max(0.001, 2 * HALF * F * max(1, this.camera.aspect) * 1.25 * t * t)); this.after.rotation.z = s * 5;
  }
  doors(s, dt) { // the four planets sit wherever the page left room for them
    const { worlds, R } = this.worlds, show = s > 6.6; this.worlds.group.visible = show; if (!show) { for (const w of worlds) w.size = w.v = 0; return; }
    const unit = (2 * this.away * HALF) / this.h, slots = this.slots(), dive = this.dive; if (dive) dive.t += dt;
    worlds.forEach((w, i) => {
      const box = slots[i]; if (!box) return; const ready = s > 6.68 + i * 0.05 || this.calm, hot = this.hot === i; w.hot = near(w.hot, hot ? 1 : 0, dt, 8); if (this.calm) w.size = 1; else { w.v += (((ready ? 1 : 0) - w.size) * 110 - w.v * 11) * dt; w.size = max(0, w.size + w.v * dt); }
      let x = (box.x - this.w / 2) * unit, y = (this.h / 2 - box.y) * unit, k = ((box.size * unit) / 2 / (R * 1.5)) * w.size * (1 + w.hot * 0.13), z = 0; const from = clamp(w.size); x *= from; y *= from;
      if (dive) { const t = dive.t / 0.62, e = t ** 3; if (dive.i === i) { x = lerp(x, 0, smooth(clamp(t))); y = lerp(y, 0, smooth(clamp(t))); k *= 1 + e * 9; z = e * 30; } else { k *= max(0, 1 - t * 2); } }
      w.spot.visible = k > 0.005 && y * 1 < this.h * unit && y > -this.h * unit; w.spot.position.set(x, y, z); w.spot.scale.setScalar(max(0.001, k)); if (!this.calm) { w.ball.rotation.y += dt * (0.28 + w.hot * 1.5) * (i % 2 ? -1 : 1); w.ball.rotation.x = 0.35 + this.look[1] * 0.25; w.ball.rotation.z = 0.2 - this.look[0] * 0.25; }
    });
    if (dive && dive.t > 0.6) { this.dive = null; dive.done(); }
  }
  /** Slow device? Try fewer pixels. If that didn't help, give them back. */
  quality(ms) {
    if (this.age < 4 || this.settled) return; this.slow = lerp(this.slow ?? 16, min(ms, 80), 0.03); this.grace = (this.grace || 0) + ms;
    if (this.trial) { if (this.grace < 2200) return; if (this.slow > this.trial.slow * 0.88) { this.dpr = this.trial.dpr; this.settled = true; this.resize(); } this.trial = null; this.grace = 0; return; }
    if (this.slow < 25) { this.grace = 0; return; } if (this.grace < 1400) return; this.grace = 0; if (this.dpr <= 0.8) { this.settled = true; return; } this.trial = { slow: this.slow, dpr: this.dpr }; this.dpr = max(0.8, this.dpr * 0.72); this.resize();
  }
  dispose() {
    cancelAnimationFrame(this.raf); this.watch.disconnect(); this.off.forEach((f) => f()); this.name.dispose(); this.worlds.dispose(); this.skin.dispose(); this.kinds.forEach(({ m }) => m.dispose()); this.stars.dispose(); this.spent.forEach((x) => x.dispose()); this.sun.shadow.dispose(); this.renderer.dispose(); this.renderer.forceContextLoss();
    shared.uDark.value = shared.uGlow.value = 0;
  }
}
