// Draws a planet, the camera behind you, and the moment it all goes bang. The rules live in sim.js.
import * as THREE from 'three';
import { INK, ink, model, shared } from '../world/print.js';
import { createSkin } from '../life/skin.js';
import { stuff, HUE } from './stuff.js';
import { cross, dot, facing, flat, norm } from './sim.js';
import { groundOf } from './ground.js';

const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), C = new THREE.Color(), V = new THREE.Vector3(), Q2 = new THREE.Quaternion(), E = new THREE.Euler();
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const outBack = (t) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;
const SHAPES = { box: () => new THREE.BoxGeometry(1, 1, 1), ball: () => new THREE.SphereGeometry(0.5, 16, 11), tube: () => new THREE.CylinderGeometry(0.5, 0.5, 1, 16), cone: () => new THREE.ConeGeometry(0.5, 1, 16), ring: () => new THREE.TorusGeometry(0.36, 0.14, 9, 22) };
const geos = new Map();
export function shapeOf(id) {
  if (!geos.has(id)) { const s = stuff(id), glow = s.thing.does.includes('glow'); geos.set(id, model(s.parts.map(([kind, size, at, color, turn]) => ({ geo: (SHAPES[kind] || SHAPES.box)(), color: color === HUE ? '#ffffff' : color, hue: color === HUE, glow: glow && ['#ffd83a', '#ff6a3d', '#ffffff', '#3f8cff', '#12103f'].includes(color), at: at.map((v, i) => v - s.mid[i]), turn, scale: kind === 'ring' ? [size[0], size[0], size[1] * 3] : size })))); }
  return geos.get(id);
}
const MAX = 260;

export class View {
  constructor(canvas, { calm = false } = {}) {
    this.canvas = canvas; this.calm = calm;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(52, 1, 0.1, 900); this.scene.add(this.camera);
    this.sun = new THREE.DirectionalLight('#ffffff', 3.5); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -0.0007; this.sun.shadow.normalBias = 0.04; this.scene.add(this.sun, this.sun.target);
    this.fill = new THREE.HemisphereLight('#ffffff', '#ffffff', 1); this.scene.add(this.fill);
    this.maxDpr = Math.min(window.devicePixelRatio || 1, 2); this.dpr = this.maxDpr;
    this.meshes = new Map(); this.puffs = []; this.skins = new Map(); this.bits = [];
    this.sky = new THREE.Color(INK.blue); this.skyWant = new THREE.Color(INK.blue);
    this.cam = { at: [0, 24, 0], n: [0, 1, 0], f: [0, 0, 1], d: 40, up: 0.55, orbit: 0, tilt: 0, zoom: 1, side: 0 }; this.sunway = [0.6, 0, -0.5]; this.shake = 0; this.age = 0; this.mode = 'title'; this.kick = 0;
    this.starMat = new THREE.MeshBasicMaterial({ color: '#ffffff' }); this.stars = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), this.starMat, 420); this.stars.frustumCulled = false;
    for (let i = 0; i < 420; i++) { const u = Math.random() * 2 - 1, t = Math.random() * 6.283, q = Math.sqrt(1 - u * u), d = 520; this.stars.setMatrixAt(i, M.makeScale(1, 1, 1).scale(V.setScalar(0.5 + Math.random() ** 4 * 3)).setPosition(Math.cos(t) * q * d, u * d, Math.sin(t) * q * d)); } this.scene.add(this.stars);
    const ball = model([{ geo: new THREE.IcosahedronGeometry(1, 2) }]); ball.attributes.aHue.array.fill(1);
    this.dust = new THREE.InstancedMesh(ball, ink({ tintable: false }), MAX); this.dust.frustumCulled = false; for (let i = 0; i < MAX; i++) this.dust.setColorAt(i, C.set('#ffffff')); this.scene.add(this.dust);
    this.ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.045, 6, 48), new THREE.MeshBasicMaterial({ color: '#ffffff' })); this.ring.visible = false; this.scene.add(this.ring);
    const burst = new THREE.Shape(); for (let i = 0; i <= 36; i++) { const a = (i / 36) * 6.2832, k = i % 2 ? 0.66 : 1; burst[i ? 'lineTo' : 'moveTo'](Math.cos(a) * k, Math.sin(a) * k); }
    this.stars2 = [INK.pink, INK.yellow, '#ffffff'].map((c, i) => { const m = new THREE.Mesh(new THREE.ShapeGeometry(burst), new THREE.MeshBasicMaterial({ color: c, depthTest: false, depthWrite: false, transparent: true })); m.renderOrder = 50 + i; m.visible = false; this.camera.add(m); return m; });
    this.resize = this.resize.bind(this); this.watch = new ResizeObserver(this.resize); this.watch.observe(canvas.parentElement); this.resize();
  }
  resize() {
    const w = this.canvas.parentElement.clientWidth, h = this.canvas.parentElement.clientHeight; if (!w || !h) return; this.w = w; this.h = h;
    this.renderer.setPixelRatio(this.dpr); this.renderer.setSize(w, h, false); shared.uCell.value = Math.max(3.2, (w < 700 ? 3.4 : 4.4) * this.dpr); this.camera.aspect = w / h; this.camera.fov = w < h ? 66 : 52;
  }

  /** Shows a new planet. The old one is thrown away. */
  land(sim) {
    this.clear(); this.sim = sim; const { look, R, laws } = sim.planet, detail = R > 20 ? 26 : 22; this.R = R; this.age = 0; this.planetScale = 1; this.planetAt = [0, 0, 0]; this.gone = false;
    const geo = new THREE.IcosahedronGeometry(R, detail), count3 = geo.attributes.position.count; for (const [k, n] of [['aCol', 3], ['aHue', 1], ['aGlow', 1]]) geo.setAttribute(k, new THREE.BufferAttribute(new Float32Array(count3 * n), n)); this.ground = new THREE.Mesh(geo, groundOf(sim.planet)); this.ground.receiveShadow = true; this.ground.castShadow = false; this.scene.add(this.ground);
    this.air = new THREE.Mesh(new THREE.SphereGeometry(R * 1.55, 96, 64), new THREE.MeshBasicMaterial({ color: look.air, side: THREE.BackSide, depthWrite: false })); this.air.renderOrder = -2; this.scene.add(this.air);
    this.skyWant.set(look.space); shared.uInk.value.set(look.ink); shared.uTintBy.value = 0; this.darkWant = laws.dark ? 1 : 0; this.spaceDark = this.skyWant.r + this.skyWant.g + this.skyWant.b < 0.35;
    const count = {}; for (const o of sim.items) count[o.what] = (count[o.what] || 0) + 1; for (const [what, n] of Object.entries(count)) this.batch(what, n);
    for (const o of sim.items) this.enrol(o);
  }
  batch(what, n) {
    const s = stuff(what), g = new THREE.BufferGeometry(), odd = new THREE.InstancedBufferAttribute(new Float32Array(n + 14), 1); for (const [k, v] of Object.entries(shapeOf(what).attributes)) g.setAttribute(k, v); if (shapeOf(what).index) g.setIndex(shapeOf(what).index); g.setAttribute('aOdd', odd);
    const m = new THREE.InstancedMesh(g, ink({ dance: s.half[1], peek: true, tintable: false }), n + 14); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; m.setColorAt(0, C.set('#ffffff')); this.scene.add(m);
    const b = { m, odd, list: [], room: n + 14 }; this.meshes.set(what, b); return b;
  }
  enrol(o) {
    const b = this.meshes.get(o.what) || this.batch(o.what, 1); o.slot = 0; if (b.list.length >= b.room) { const i = b.list.findIndex((x) => x.gone); if (i < 0) return; b.list.splice(i, 1); } b.list.push(o);
    o.delay = this.age < 0.1 ? Math.acos(clamp(o.at[1], -1, 1)) * 0.42 + (o.i % 13) * 0.02 : -9; o.tint = new THREE.Color(stuff(o.what).own ? o.hue : '#ffffff');
  }
  clear() { for (const { m } of this.meshes.values()) { this.scene.remove(m); m.material.dispose(); m.geometry.dispose(); m.dispose(); } this.meshes.clear(); for (const x of [this.ground, this.air]) if (x) { this.scene.remove(x); x.geometry.dispose(); x.material.dispose(); } this.ground = this.air = null; this.puffs.length = 0; }
  /** Dresses a creature. puppet comes from puppet.js. */
  dress(c, puppet) { const skin = createSkin(puppet.shape, puppet.plan, puppet.corners, puppet.drawing); this.scene.add(skin.group); this.skins.set(c, { c, puppet, skin, squash: 0, sv: 0, phase: 0, yaw: 0, lean: 0, born: this.age, tall: puppet.plan.top - puppet.plan.low }); }
  undress(c) { const s = this.skins.get(c); if (s) { s.skin.dispose(); this.skins.delete(c); } }

  // ---- bits and bobs ------------------------------------------------------------------------------
  puff(p, v, r, life, color = '#ffffff', fall = 0) { if (this.puffs.length < MAX) this.puffs.push({ p: p.slice(), v, r, life, t: 0, color, fall }); }
  spray(at, n, { count = 10, speed = 5, r = 0.2, life = 0.6, color = '#ffffff', up = 0.6, fall = 9 } = {}) { for (let i = 0; i < (this.calm ? count / 3 : count); i++) { const d = flat([Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5], n), k = speed * (0.5 + Math.random() * 0.7); this.puff(at, d.map((v, j) => v * k + n[j] * k * up * (0.4 + Math.random())), r * (0.6 + Math.random() * 0.8), life * (0.6 + Math.random() * 0.6), Array.isArray(color) ? color[i % color.length] : color, fall); } }
  wave(at, n, reach) { this.waves = { at: at.slice(), n: n.slice(), reach, t: 0 }; }
  jolt(k) { if (!this.calm) this.shake = Math.max(this.shake, k); }

  // ---- every frame ----------------------------------------------------------------------------------
  /** me: the creature to follow. k: how far between two physics steps we are. */
  frame(dt, me, band, now) {
    const { sim } = this; if (!sim || !this.w) return; this.age += dt; shared.uTime.value += dt; const beat = band.beat(now), odd = band.odd(now); shared.uBeat.value.set(beat, odd);
    if (this.calm) shared.uBeat.value.multiplyScalar(0.3);
    this.things(); this.creatures(dt, me, beat); this.specks(dt); this.look(dt, me);
    this.renderer.render(this.scene, this.camera);
  }
  things() {
    const landing = this.age < 2.6 && !this.calm, flying = this.bang, eye = this.camera.position, away = eye.length(), all = flying || this.feast || away < this.R, rim = all ? 0 : Math.acos(clamp(this.R / away));
    for (const { m, list, odd } of this.meshes.values()) {
      let k = 0;
      for (const o of list) {
        if (o.gone && !flying) continue; let s = o.s, p = o.p;
        if (flying) { const t = flying.t, d = flying.kick[(o.i * 7 + 3) % flying.kick.length]; P.set(...flying.at.map((v, a) => v + d[a] * t * (22 + (o.i % 9) * 9))); Q.setFromEuler(E.set(t * d[0] * 5, t * d[1] * 5, t * d[2] * 5)); s = (o.r / o.kind.girth) * clamp(t * 7); } else {
          const l = Math.hypot(...p); if (!all && Math.acos(clamp((p[0] * eye.x + p[1] * eye.y + p[2] * eye.z) / (l * away), -1, 1)) > rim + Math.acos(clamp(this.R / (l + o.r * 1.4))) + (o.r * 1.4) / this.R) continue; // round the back of the planet
          if (o.special && !o.gulp) s *= 1 + 0.16 * Math.sin(shared.uTime.value * 7 + o.i);
          if (landing && o.delay > -1) { const t = clamp((this.age - 0.12 - o.delay) / 0.62); if (t <= 0) continue; s *= Math.max(0, outBack(t)); if (t < 1) { const n = norm(p), lift = (1 - t) ** 2 * 9; p = p.map((v, a) => v + n[a] * lift); } }
          if (this.feast) { const f = this.feast, t = clamp((f.t - (o.i % 23) * 0.035) / 0.75), e = t * t; if (t >= 1) continue; p = mix(p, f.mouth, e); V.set(...p).sub(P.set(...f.mouth)).applyAxisAngle(P.set(...f.n), f.t * 2.2 * e); p = [V.x + f.mouth[0], V.y + f.mouth[1], V.z + f.mouth[2]]; s *= 1 - e * 0.9; }
          P.set(...p); Q.set(...o.q);
        }
        m.setMatrixAt(k, M.compose(P, Q, S.setScalar(s))); m.setColorAt(k, o.tint); odd.array[k++] = o.i % 2;
      }
      m.count = k; if (k) { m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = odd.needsUpdate = true; }
    }
  }
  creatures(dt, me, beat) {
    for (const s of this.skins.values()) {
      s.away = s.c !== me && this.hidden(s.c.p.map((v, i) => v + s.c.n[i] * this.sim.big(s.c) * 2)); s.skin.group.visible = !s.away; if (s.away) continue; // nobody's looking
      const { c, puppet, skin } = s, size = this.sim.big(c); s.size = lerp(s.size ?? size, size, 1 - Math.exp(-dt * 9)); const k = (s.size / puppet.girth) * (s.grow ?? 1), run = clamp(c.go / 8), n = c.n, b = s.size * 0.8;
      s.phase += dt * (5 + 9 * run) * (c.on ? 1 : 0.4) * (0.6 + 0.4 / Math.sqrt(s.size)); s.sv += (-s.squash * 210 - s.sv * 13) * dt; s.squash += s.sv * dt; s.lean = lerp(s.lean, c.turn, 1 - Math.exp(-dt * 9));
      const hop = c.on ? Math.abs(Math.sin(s.phase)) * run * 0.11 : 0, dance = c.go < 0.6 && c.on ? beat * 0.09 : 0, sq = clamp(1 + s.squash - dance, 0.45, 1.6), foot = c.p.map((v, i) => v - n[i] * b), f = flat(c.f, n);
      const face = flat(this.cam.f, n), way = Math.atan2(dot(cross(face, f), n), dot(face, f)); if (Math.abs(way) > 0.2 && Math.abs(way) < 2.94) s.side = Math.sign(way); // a drawing seen end-on is a line, so it always runs a little sideways
      const show = Math.min(Math.PI - 0.62, Math.max(0.72, way * (s.side ||= 1))) * s.side; s.show = s.show === undefined ? show : s.show + Math.atan2(Math.sin(show - s.show), Math.cos(show - s.show)) * (1 - Math.exp(-dt * 13)); Q.set(...facing(turned(face, n, s.show), n)); Q.multiply(Q2.setFromEuler(E.set(s.lean * 0.42 + Math.sin(s.phase) * 0.07 * run, 0, c.on ? Math.cos(s.phase * 2) * 0.05 * run - run * 0.05 : clamp(c.vn * 0.022 / Math.sqrt(s.size), -0.6, 0.5) * (c.slam ? 0 : 1)))); if (c.slam) Q.multiply(Q2.setFromEuler(E.set(0, 0, -shared.uTime.value * 22))); if (c.stun > 0) Q.multiply(Q2.setFromEuler(E.set(0, shared.uTime.value * 16, 0)));
      const g = skin.group; g.quaternion.copy(Q); g.scale.set(k / Math.sqrt(sq), k * sq, k / Math.sqrt(sq)); const lift = c.slam ? s.size : 0; g.position.set(...foot.map((v, i) => v + n[i] * (hop * s.size * 2 + lift)));
      if (c.slam) { V.set(0, -s.tall * 0.5 * k, 0).applyQuaternion(Q); g.position.add(V).addScaledVector(P.set(...n), s.tall * 0.35 * k); }
      g.visible = !(c.safe > 0 && c.hurt && Math.floor(this.age * 12) % 2); const born = this.age - s.born; let look = null; if (c.last && c.fresh > 0.8 && !c.last.gone) look = null;
      skin.update(puppet.body, dt, { puff: born < 0.5 && this.mode !== 'title' ? 0.05 + 0.95 * outBack(clamp(born / 0.5)) : 1, lookAt: look });
      if (c.on && c.go > 4 && Math.random() < dt * 16) this.puff(foot, n.map((v, i) => v * 1.2 - f[i] * 1.5), s.size * 0.16, 0.5);
      if (c.powers.rocket) for (let i = 0; i < 2; i++) this.puff(c.p.map((v, i2) => v - f[i2] * s.size), f.map((v) => -v * (7 + Math.random() * 6) + (Math.random() - 0.5) * 2), s.size * (0.2 + Math.random() * 0.25), 0.45, Math.random() < 0.5 ? INK.orange : INK.yellow);
      if (c.powers.hole && Math.random() < 0.6) { const d = norm([Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5]); this.puff(c.p.map((v, i) => v + d[i] * s.size * 4), d.map((v) => -v * s.size * 9), s.size * 0.12, 0.42, INK.night); }
    }
  }
  specks(dt) {
    let n = 0; const { puffs } = this;
    for (let i = puffs.length - 1; i >= 0; i--) { const p = puffs[i]; p.t += dt; if (p.t > p.life) { puffs.splice(i, 1); continue; } if (p.fall) { const l = Math.hypot(...p.p) || 1; for (let a = 0; a < 3; a++) p.v[a] -= (p.p[a] / l) * p.fall * dt; } const e = p.t / p.life, r = p.r * (1 - e) * (1 + e * 1.4); for (let a = 0; a < 3; a++) p.p[a] += p.v[a] * dt; this.dust.setMatrixAt(n, M.makeScale(r, r, r).setPosition(...p.p)); this.dust.setColorAt(n++, C.set(p.color)); }
    this.dust.count = n; this.dust.instanceMatrix.needsUpdate = true; if (n) this.dust.instanceColor.needsUpdate = true;
    const w = this.waves; this.ring.visible = Boolean(w); if (w) { w.t += dt; const e = clamp(w.t / 0.42), r = w.reach * (1 - (1 - e) ** 2) * 0.96, R = this.R, drop = Math.sqrt(Math.max(0, R * R - Math.min(r, R * 0.98) ** 2)); this.ring.position.set(...w.n.map((v) => v * (drop + 0.15))); this.ring.quaternion.setFromUnitVectors(P.set(0, 0, 1), V.set(...w.n)); this.ring.scale.set(r, r, r * (1 - e) * 1.2 + 0.01); if (e >= 1) this.waves = null; }
  }
  look(dt, me) {
    const cam = this.cam, c = me, k = (r) => 1 - Math.exp(-dt * r), size = c ? this.sim.big(c) : 1, title = this.mode === 'title', { camera } = this, wide = this.w > this.h;
    if (c) { // the camera trots along behind, and the ground is always down
      const jump = Math.hypot(...c.p) - this.R; cam.n = norm(mix(cam.n, c.n, k(9))); cam.f = flat(cam.f, cam.n);
      if (!title && c.go > 1.5 && !this.dragging) { const f = flat(c.f, cam.n), a = Math.atan2(dot(cross(cam.f, f), cam.n), dot(cam.f, f)), rate = (Math.abs(a) > 2.5 ? 0.15 : 1.5) * clamp(c.go / 6), s = a * k(rate); cam.f = turned(cam.f, cam.n, s); cam.orbit = lerp(cam.orbit, 0, k(0.7)); }
      if (title) cam.f = turned(cam.f, cam.n, dt * 0.14);
      const goal = title ? c.p.map((v) => v * (wide ? 0.42 : 0.85)) : c.p.map((v, i) => v - c.n[i] * Math.max(0, jump - size * 1.4) * 0.35); cam.at = mix(cam.at, goal, k(title ? 3 : 11));
    }
    const base = title ? (wide ? 62 : 47) : (3.6 + size * 7.2) * (wide ? 1 : 1.12), far = this.feast ? 62 : this.bang ? 58 : base * cam.zoom; cam.d = lerp(cam.d, far, k(this.feast || this.bang ? 1.7 : this.age < 1.4 ? 2.2 : 2.6));
    const up = title ? 0.62 : lerp(0.46, 0.62, clamp(size / 5)) + cam.tilt, f = turned(cam.f, cam.n, cam.orbit), n = cam.n, back = f.map((v, i) => -v * Math.cos(up) + n[i] * Math.sin(up)), eye = cam.at.map((v, i) => v + back[i] * cam.d + n[i] * size * 0.4), deep = Math.hypot(...eye), under = this.R * this.planetScale + 0.5; if (deep < under && !this.gone) for (let i = 0; i < 3; i++) eye[i] *= under / deep;
    this.shake = Math.max(0, this.shake - dt * 1.9); const j = this.shake ** 2 * cam.d * 0.045; camera.position.set(...eye.map((v) => v + (Math.random() - 0.5) * j)); camera.up.set(...n); const ahead = size * (title ? 0 : 1.1); camera.lookAt(...cam.at.map((v, i) => v + f[i] * ahead + n[i] * size * 0.55));
    this.kick = lerp(this.kick, c && !title ? clamp((c.go - 11) / 30) * 9 + (c.powers.rocket ? 10 : 0) : 0, k(4)); const fov = (this.w < this.h ? 66 : 52) + this.kick; if (Math.abs(fov - camera.fov) > 0.05) camera.fov = fov; camera.near = Math.max(0.08, cam.d * 0.03); camera.far = 1200;
    this.shift = lerp(this.shift ?? 1, title ? 1 : 0, k(3)); const sx = wide ? -this.w * 0.2 * this.shift : 0, sy = wide ? 0 : this.h * 0.17 * this.shift; camera.setViewOffset(this.w, this.h, sx, sy, this.w, this.h); camera.updateMatrixWorld();
    // the Sun stays over your shoulder, so you're never on the dark side
    const L = flat(mix(this.sunway, cross(f, n).map((v, i) => v * 0.75 - f[i] * 0.65), k(1.3)), n); this.sunway = L; const reach = clamp(cam.d * 0.95, 9, 60); P.set(...cam.at); this.sun.target.position.copy(P); this.sun.position.set(...cam.at.map((v, i) => v + n[i] * 62 + L[i] * 46)); const sc = this.sun.shadow.camera; if (Math.abs(sc.right - reach) > reach * 0.08) { sc.left = sc.bottom = -reach; sc.right = sc.top = reach; sc.near = 5; sc.far = 170; sc.updateProjectionMatrix(); } this.fill.position.set(...n);
    this.sky.lerp(this.skyWant, dt ? k(3) : 1); this.renderer.setClearColor(this.sky); shared.uDark.value = lerp(shared.uDark.value, this.darkWant * 0.72, k(2)); shared.uGlow.value = shared.uDark.value * 1.3; this.starMat.color.set('#ffffff').lerp(this.sky, this.spaceDark ? 0 : 0.45); this.stars.rotation.y += dt * 0.004;
    if (c && !title && !this.feast && !this.bang) { V.set(...c.p).applyMatrix4(camera.matrixWorldInverse); const away = -V.z; V.set(...c.p).project(camera); const px = this.renderer.domElement; shared.uPeek.value.set((V.x * 0.5 + 0.5) * px.width, (V.y * 0.5 + 0.5) * px.height, px.height * 0.24, away - size * 1.5); } else shared.uPeek.value.z = 0;
    if (this.ground) { this.ground.scale.setScalar(Math.max(0.001, this.planetScale)); this.ground.position.set(...this.planetAt); this.ground.visible = this.planetScale > 0.01; this.air.visible = !this.bang && !this.feast; }
    this.flash(dt);
  }
  // ---- the end of a planet --------------------------------------------------------------------------
  /** Down it goes. t runs from 0 to 1. */
  swallowPlanet(c, dt) {
    const f = this.feast ||= { t: 0, n: c.n.slice(), from: c.p.slice(), mouth: c.p.slice(), size: this.sim.big(c) }; f.t += dt; const t = clamp(f.t / 2.3), e = t * t * (3 - 2 * t), s = this.skins.get(c);
    this.planetScale = 1 - e; this.planetAt = f.mouth.map((v) => v * e * 0.9); if (s) { s.grow = 1 + e * 2.6 + Math.sin(f.t * 42) * 0.05 * t; s.squash = Math.sin(f.t * 30) * 0.07 * t; } this.jolt(0.25 + t * 0.7); return t >= 1;
  }
  goBang(c) { this.feast = null; this.gone = true; this.planetScale = 0; const at = c.p.slice(); this.bang = { t: 0, at, kick: Array.from({ length: 97 }, () => norm([Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5])) }; this.pop = 0; this.jolt(1.3); const s = this.skins.get(c); if (s) { s.grow = 1; s.size = 2.4; } }
  flash(dt) {
    if (this.pop === undefined) return; this.pop += dt; const H = Math.tan((this.camera.fov * Math.PI) / 360) * 2, D = this.camera.near * 2 + 0.2;
    this.stars2.forEach((m, i) => { const t = clamp((this.pop - i * 0.09) / 0.75), out = clamp((this.pop - 0.55 - i * 0.06) / 0.45); m.visible = t > 0 && out < 1; m.position.set(0, 0, -D); m.scale.setScalar(H * D * 1.9 * (1 - (1 - t) ** 4) * (1 - i * 0.2)); m.rotation.z = this.pop * (i % 2 ? -0.8 : 0.8) + i; m.material.opacity = 1 - out; }); if (this.pop > 1.6) { this.pop = undefined; this.stars2.forEach((m) => { m.visible = false; }); }
  }
  /** Ready for the next one. */
  calmDown() { this.bang = this.feast = null; this.gone = false; this.planetScale = 1; this.planetAt = [0, 0, 0]; }

  /** Which way is up the screen, and which way is right, along the ground. */
  steering() { const f = turned(this.cam.f, this.cam.n, this.cam.orbit); return [f, cross(f, this.cam.n)]; }
  /** Where a point is on the page. */
  place(p) { V.set(...p).project(this.camera); return { x: (V.x * 0.5 + 0.5) * this.w, y: (-V.y * 0.5 + 0.5) * this.h, on: V.z < 1 && Math.abs(V.x) < 1.05 && Math.abs(V.y) < 1.05 }; }
  /** Is something between the camera and this point? Things on the far side of the planet are. */
  hidden(p) { const e = this.camera.position, d = [p[0] - e.x, p[1] - e.y, p[2] - e.z], l = Math.hypot(...d), u = d.map((v) => v / l), b = -(e.x * u[0] + e.y * u[1] + e.z * u[2]); if (b < 0 || b > l) return false; const h = Math.sqrt(Math.max(0, e.x * e.x + e.y * e.y + e.z * e.z - b * b)); return h < this.R * 0.985; }
  /** Slow device? Try fewer pixels. If that didn't help, the pixels weren't the problem, so give them back. */
  quality(ms) {
    this.slow = lerp(this.slow ?? 16, Math.min(ms, 80), 0.03); if (this.age < 3 || this.settled) return; this.grace = (this.grace || 0) + ms;
    if (this.trial) { if (this.grace < 2200) return; if (this.slow > this.trial.slow * 0.88) { this.dpr = this.trial.dpr; this.settled = true; this.resize(); } this.trial = null; this.grace = 0; return; }
    if (this.slow < 25) { this.grace = 0; return; } if (this.grace < 1400) return; this.grace = 0; if (this.dpr <= 0.8) { this.settled = true; return; } this.trial = { slow: this.slow, dpr: this.dpr }; this.dpr = Math.max(0.8, this.dpr * 0.72); this.resize();
  }
  dispose() { this.watch.disconnect(); this.clear(); for (const c of [...this.skins.keys()]) this.undress(c); this.renderer.dispose(); shared.uPeek.value.set(0, 0, 0, 0); shared.uBeat.value.set(0, 0); shared.uDark.value = 0; shared.uGlow.value = 0; }
}
export const turned = (v, n, a) => { const c = Math.cos(a), s = Math.sin(a), x = cross(n, v); return norm(v.map((q, i) => q * c + x[i] * s)); };
