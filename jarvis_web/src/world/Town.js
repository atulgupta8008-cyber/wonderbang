// Draws the town and handles the camera. The physics lives in sim.js.
import * as THREE from 'three';
import { createSim, ANCHOR, LAKE, ROPE, SWING, TREES, HALF, FLOOR } from './sim.js';
import { DROP_COLORS, MODELS, floorModel, frameModel, groundModel, millModel, roofModel, seatModel } from './models.js';
import { INK, ink, shared } from './print.js';
import { createLife } from '../life/life.js';
import { createSkin } from '../life/skin.js';
import { makeShape } from '../life/shape.js';
import { makePlan } from '../life/body.js';
import { behave, modelOf } from './making.js';
import { bodyOf } from '../lib/thing.js';

const WALLS = [INK.pink, INK.yellow, INK.lilac, INK.orange];
const ROOFS = [INK.night, INK.pink, INK.blue, INK.yellow];
const SHIRTS = [INK.pink, INK.yellow, INK.blue, INK.orange, INK.mint];
const PAINT = [INK.blue, INK.yellow, INK.white, INK.pink, INK.orange];
const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), Q2 = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), C = new THREE.Color();
const UP = new THREE.Vector3(0, 1, 0);
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const easeDrop = (t) => { if (t >= 1) return 1; const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375; return n * (t -= 2.625 / d) * t + 0.984375; };

export class Town {
  constructor(canvas, { calm = false, onSky } = {}) {
    this.canvas = canvas; this.calm = calm; this.onSky = onSky;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(24, 1, 20, 900);
    this.scene.add(this.camera);
    this.view = { yaw: 0.72, pitch: 0.5, zoom: 1, vy: 0, vp: 0, lift: 0, far: 0 };
    this.inset = { left: 0, right: 0, top: 0, bottom: 0 }; this.insetNow = { ...this.inset };
    this.maxDpr = Math.min(window.devicePixelRatio || 1, 2); this.dpr = this.maxDpr;
    this.sky = new THREE.Color(INK.blue); this.skyWant = new THREE.Color(INK.blue);
    this.focus = null; this.at = new THREE.Vector3(0, 2, 0); this.close = 1; // focus: { at: [x, y, z], zoom } moves in on something
    this.shake = 0; this.age = 0; this.spinA = 0; this.meshes = new Map(); this.puffs = []; this.listeners = new Set();
    this.build();
    this.input();
    this.resize = this.resize.bind(this); this.frame = this.frame.bind(this);
    this.watch = new ResizeObserver(this.resize); this.watch.observe(canvas.parentElement); this.resize();
  }
  build() {
    const { scene } = this;
    this.sun = new THREE.DirectionalLight('#ffffff', 3.5); this.sun.position.set(-21, 41, 38); this.sun.castShadow = true;
    const c = this.sun.shadow.camera; c.left = c.bottom = -42; c.right = c.top = 42; c.near = 1; c.far = 130;
    this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.05;
    this.fill = new THREE.HemisphereLight('#ffffff', '#ffffff', 1.0);
    scene.add(this.sun, this.fill);
    this.ground = this.still(groundModel(), ink({ color: INK.paper }));
    this.trees = new THREE.InstancedMesh(MODELS.tree(), ink({ sway: true }), TREES.length);
    TREES.forEach((t, i) => { this.trees.setMatrixAt(i, M.makeRotationY(t.x * 7).scale(V.setScalar(t.s)).setPosition(t.x, 0, t.z)); this.trees.setColorAt(i, C.set(i % 3 === 0 ? INK.pink : INK.mint)); });
    this.trees.castShadow = this.trees.receiveShadow = true; this.trees.frustumCulled = false; scene.add(this.trees); this.treeSize = 1;
    const [mill, sails] = millModel();
    this.still(mill, ink()).position.set(25.8, 0, -17.5); this.sails = this.still(sails, ink()); this.sails.position.set(25.8, 6.6, -16);
    this.still(frameModel(), ink()).position.set(SWING.x, SWING.y, SWING.z);
    this.seat = this.still(seatModel(), ink()); this.seat.position.set(SWING.x, SWING.y, SWING.z);
    this.rider = this.still(MODELS.person(), ink({ color: INK.orange })); this.rider.scale.setScalar(1.2);
    // water: flat colour with drifting ripples, ice cracks and bubbles
    const s = new THREE.Shape(), a = (LAKE.x1 - LAKE.x0) / 2, k = a - 2.4;
    s.moveTo(-k, -a); s.lineTo(k, -a); s.quadraticCurveTo(a, -a, a, -k); s.lineTo(a, k); s.quadraticCurveTo(a, a, k, a); s.lineTo(-k, a); s.quadraticCurveTo(-a, a, -a, k); s.lineTo(-a, -k); s.quadraticCurveTo(-a, -a, -k, -a);
    this.water = new THREE.Mesh(new THREE.ShapeGeometry(s, 10), new THREE.ShaderMaterial({
      uniforms: { uTime: shared.uTime, uColor: { value: new THREE.Color('#3f8cff') }, uIce: { value: 0 }, uBoil: { value: 0 }, uDark: shared.uDark, uThick: { value: 1 } },
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `varying vec2 vP; uniform float uTime,uIce,uBoil,uDark,uThick; uniform vec3 uColor;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5); }
        void main(){
          float t = uTime / uThick;
          float w = sin(vP.x*1.5 + sin(vP.y*1.1 + t*.9)*1.4 + t*.7) * sin(vP.y*2.3 + sin(vP.x*.8 - t*.6)*1.2);
          vec3 c = mix(uColor, vec3(1.), smoothstep(.86,.9,w) * (1.-uIce));
          vec2 cell = floor(vP*1.7), f = fract(vP*1.7)-.5; float n = h(cell + floor(uTime*3. + h(cell)*9.)); float ring = length(f);
          c = mix(c, vec3(1.), uBoil * step(.35,n) * smoothstep(.06,.0,abs(ring - fract(uTime*3.+h(cell)*9.)*.42)));
          float crack = min(abs(sin(vP.x*.9 + vP.y*1.7 + sin(vP.y*2.)*.6)), abs(sin(vP.x*1.6 - vP.y*.7 + sin(vP.x*1.5)*.8)));
          vec3 ice = mix(vec3(.55,.75,1.), vec3(.93,.97,1.), smoothstep(.02,.05,crack));
          c = mix(c, ice, uIce);
          gl_FragColor = vec4(mix(c, c*vec3(.12,.12,.32), uDark), 1.);
          #include <colorspace_fragment>
        }`,
    }));
    this.water.rotation.x = -Math.PI / 2; this.water.position.set((LAKE.x0 + LAKE.x1) / 2, LAKE.top, (LAKE.z0 + LAKE.z1) / 2); scene.add(this.water);
    this.rope = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(16 * 3), 3)), new THREE.LineBasicMaterial({ color: INK.white })); this.rope.frustumCulled = false; scene.add(this.rope);
    // stars and the Sun
    this.starMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    this.stars = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), this.starMat, 260); this.stars.frustumCulled = false;
    for (let i = 0; i < 260; i++) { const u = Math.random() * 2 - 1, t = Math.random() * 6.283, q = Math.sqrt(1 - u * u), d = 420; this.stars.setMatrixAt(i, M.makeScale(1, 1, 1).scale(V.setScalar(0.4 + Math.random() ** 3 * 1.5)).setPosition(Math.cos(t) * q * d, u * d, Math.sin(t) * q * d)); }
    scene.add(this.stars);
    this.disc = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshBasicMaterial({ color: INK.yellow, depthWrite: false })); this.disc.renderOrder = -1; this.camera.add(this.disc);
    this.puffMesh = new THREE.InstancedMesh(MODELS.snowball(), ink({ tintable: false }), 300); this.puffMesh.frustumCulled = false; this.puffMesh.count = 0; scene.add(this.puffMesh);
    for (let i = 0; i < 300; i++) this.puffMesh.setColorAt(i, C.set(INK.white));
    this.wings = this.batch('wings', MODELS.wing(), 14);
  }
  still(geo, mat) { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; this.scene.add(m); return m; }
  batch(key, geo, n, opts) {
    const m = new THREE.InstancedMesh(geo, ink(opts), n); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0;
    for (let i = 0; i < n; i++) m.setColorAt(i, C.set('#ffffff'));
    this.scene.add(m); this.meshes.set(key, { m, n, list: [] }); return m;
  }
  /** Loads the physics engine and starts the town. */
  async start() {
    const R = await import('@dimforge/rapier3d');
    if (this.dead) return null;
    this.sim = createSim(R, { people: 22 }); this.life = createLife(this.sim); this.pets = new Map();
    this.life.on((type, d) => this.hear(type, d));
    this.sort();
    this.sim.on((type, d) => this.hear(type, d));
    this.age = 0; this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
    return this.sim;
  }
  keyOf(b) { if (b.kind === 'block') return `b${b.size[0]},${b.size[2]}`; if (b.kind === 'roof') return `r${b.roof}${b.size[0]},${b.size[2]}`; return b.kind === 'drop' ? `d${b.what}` : b.kind; }
  sort() { // one instanced mesh per kind of thing
    for (const g of this.meshes.values()) g.list.length = 0;
    for (const b of this.sim.bodies) {
      const key = this.keyOf(b);
      let g = this.meshes.get(key);
      if (!g) {
        const [x, , z] = Array.isArray(b.size) ? b.size : [];
        const geo = b.kind === 'block' ? floorModel(x, z) : b.kind === 'roof' ? roofModel(b.roof, x - 0.2, z - 0.2)  : b.thing ? modelOf(b.thing) : MODELS[b.kind === 'drop' ? b.what : b.kind]();
        this.batch(key, geo, b.kind === 'drop' ? 64 : this.sim.bodies.filter((o) => this.keyOf(o) === key).length, { wobble: b.kind === 'blob' });
        g = this.meshes.get(key);
      }
      if (g.list.length >= g.n) continue;
      const hue = b.kind === 'block' ? WALLS[b.hue] : b.kind === 'roof' ? ROOFS[b.hue] : b.kind === 'person' ? SHIRTS[b.hue] : b.kind === 'car' ? PAINT[b.hue] : b.kind === 'ball' ? [INK.white, INK.pink, INK.yellow][b.hue] : b.kind === 'blob' ? '#3f8cff' : b.color || DROP_COLORS[b.what] || '#ffffff';
      g.m.setColorAt(g.list.length, C.set(hue)); g.m.instanceColor.needsUpdate = true;
      g.list.push(b);
    }
    this.count = this.sim.bodies.length;
  }
  hear(type, d) {
    if (type === 'bump' && this.sim.laws.air > 0.02) for (let i = 0; i < 3; i++) this.puff(d.b.p[0], d.b.p[1], d.b.p[2], (Math.random() - 0.5) * 5, Math.random() * 3, (Math.random() - 0.5) * 5, 0.5, 0.6, 'dust');
    if (type === 'hit' && d.hit > 5 && this.sim.laws.air > 0.02) for (let i = 0; i < Math.min(5, d.hit / 3); i++) this.puff(d.p.x, d.p.y - d.b.hh * 0.6, d.p.z, (Math.random() - 0.5) * 5, Math.random() * 2, (Math.random() - 0.5) * 5, 0.5 + Math.random() * 0.5, 0.7, 'dust');
    if (type === 'jolt') this.shake = 1; if (type === 'quake') this.shake = 0.8; if (type === 'freeze') this.shake = Math.max(this.shake, 0.15);
    this.listeners.forEach((f) => f(type, d));
  }
  on(f) { this.listeners.add(f); return () => this.listeners.delete(f); }
  puff(x, y, z, vx, vy, vz, r, life, kind) { if (this.puffs.length < 300) this.puffs.push({ x, y, z, vx, vy, vz, r, life, t: 0, kind }); }

  resize() {
    const w = this.canvas.parentElement.clientWidth, h = this.canvas.parentElement.clientHeight;
    if (!w || !h) return;
    this.w = w; this.h = h; this.renderer.setPixelRatio(this.dpr); this.renderer.setSize(w, h, false);
    shared.uCell.value = Math.max(3.4, (w < 700 ? 3.7 : 4.6) * this.dpr);
    this.camera.aspect = w / h;
    if (this.sim && !this.raf) this.draw(0, 1);
  }
  input() {
    const el = this.canvas, v = this.view, down = new Map(); let moved = 0, pinch = 0;
    el.style.touchAction = 'none';
    this.handlers = {
      pointerdown: (e) => { down.set(e.pointerId, e); moved = 0; el.setPointerCapture?.(e.pointerId); if (down.size === 2) { pinch = 0; this.letGo(); } else this.reachFor(e); },
      pointermove: (e) => {
        const p = down.get(e.pointerId); if (!p) { if (e.pointerType === 'mouse') this.hover(e); return; }
        const dx = e.clientX - p.clientX, dy = e.clientY - p.clientY; down.set(e.pointerId, e); moved += Math.abs(dx) + Math.abs(dy);
        if (down.size === 2) { const [a, b] = [...down.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pinch) v.zoom = clamp(v.zoom * (pinch / d), 0.45, 1.7); pinch = d; return; }
        if (this.hand && moved > 6) { this.carry(e); return; }
        if (moved > 6) { v.vy = -dx * 0.0055; v.vp = dy * 0.004; v.yaw += v.vy; v.pitch = clamp(v.pitch + v.vp, 0.12, 1.35); }
      },
      pointerup: (e) => { if (down.has(e.pointerId) && moved <= 6 && down.size === 1) { this.letGo(); this.tap(e); } this.letGo(); down.delete(e.pointerId); },
      pointercancel: (e) => { this.letGo(); down.delete(e.pointerId); },
      wheel: (e) => { e.preventDefault(); v.zoom = clamp(v.zoom * Math.exp(e.deltaY * 0.0009), 0.45, 1.7); },
    };
    for (const [k, f] of Object.entries(this.handlers)) el.addEventListener(k, f, { passive: false });
    this.held = () => down.size > 0;
  }
  ray(e) { const r = this.canvas.getBoundingClientRect(), ray = this.caster ||= new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), this.camera); return ray.ray; }
  /** The creature under the pointer, if any, and how far away it is. */
  petAt(ray) {
    let best = null, near = 1e9;
    if (!this.life.away) for (const pet of this.pets.values()) { const { c } = pet, a = c.cells; if (c.gone) continue; for (let i = 0; i < a.length; i += 3) { V.set(a[i], a[i + 1], a[i + 2]); const d = V.sub(ray.origin).dot(ray.direction); if (d < near && ray.distanceSqToPoint(V.set(a[i], a[i + 1], a[i + 2])) < (c.reach + 0.45) ** 2) { near = d; best = pet; } } }
    return best && { pet: best, distance: near };
  }
  tap(e) {
    if (!this.sim || this.sim.rewinding) return;
    const ray = this.ray(e), hit = this.petAt(ray);
    if (hit) { const { v } = hit.pet.c.body; for (let i = 0; i < v.length; i += 3) v[i + 1] += 4.5 * (this.sim.laws.gravity < 0 ? -1 : 1); this.onPet?.(hit.pet.c, e); return; }
    const b = this.onPoke && this.sim.poke(ray.origin, ray.direction);
    if (b) this.onPoke(b, e);
  }
  // ---- the hand: pick up anything, carry it about, throw it
  reachFor(e) {
    this.letGo(); if (!this.sim || this.sim.rewinding || this.fixed) return;
    const ray = this.ray(e), hit = this.petAt(ray), thing = this.sim.lift(ray.origin, ray.direction);
    if (hit && (!thing || hit.distance < thing.distance + 1.5)) { const c = hit.pet.c, m = c.body.mid; this.hand = { at: { x: m[0], y: m[1], z: m[2] }, begin() { c.held = this.at; c.asleep = false; }, drop() { c.held = null; c.goal = null; }, pet: hit.pet }; } else if (thing) this.hand = thing; else return;
    const h = this.hand; h.plane = new THREE.Plane().setFromNormalAndCoplanarPoint(V.copy(this.camera.position).sub(P.set(h.at.x, h.at.y, h.at.z)).setY(0).normalize(), P); ray.intersectPlane(h.plane, h.from = new THREE.Vector3()); h.start = { ...h.at };
  }
  carry(e) {
    const h = this.hand, on = this.ray(e).intersectPlane(h.plane, V); if (!on) return;
    if (!h.going) { h.going = true; h.begin(); this.canvas.style.cursor = 'grabbing'; this.onLift?.(h); }
    h.at.x = clamp(h.start.x + V.x - h.from.x, -60, 60); h.at.y = clamp(h.start.y + V.y - h.from.y, 0.8, 60); h.at.z = clamp(h.start.z + V.z - h.from.z, -60, 60);
  }
  letGo() { if (!this.hand) return; if (this.hand.going) { this.hand.drop(); this.onDrop?.(this.hand); } this.hand = null; this.canvas.style.cursor = ''; }
  hover(e) { // eyes follow the pointer, and the cursor shows what can be picked up
    if (!this.sim || performance.now() - (this.hovered || 0) < 70) return; this.hovered = performance.now();
    const ray = this.ray(e); V.copy(ray.origin).addScaledVector(ray.direction, Math.max(10, ray.origin.length() - 14)); this.lookAt = [V.x, V.y, V.z];
    this.canvas.style.cursor = this.petAt(ray) ? 'grab' : '';
  }
  turn(dx, dy) { this.view.yaw += dx; this.view.pitch = clamp(this.view.pitch + dy, 0.12, 1.35); }

  frame(now) {
    this.raf = requestAnimationFrame(this.frame);
    const ms = now - this.last; this.last = now;
    const dt = Math.min(0.06, ms / 1000);
    if (this.paused) return;
    this.age += dt;
    // Slow device? Fewer pixels first, then simpler shadows.
    this.slow = lerp(this.slow ?? 16, Math.min(ms, 80), 0.03);
    if (this.age > 3 && this.slow > 27 && (this.grace = (this.grace || 0) + dt) > 1.5) { this.grace = 0; this.slow = 16; if (this.dpr > 1) { this.dpr = Math.max(1, this.dpr * 0.72); this.resize(); } else if (this.sun.shadow.mapSize.x > 1024) { this.sun.shadow.mapSize.set(1024, 1024); this.sun.shadow.map?.dispose(); this.sun.shadow.map = null; } }
    const back = this.sim.rewinding, alpha = this.age < 0.4 ? 1 : this.sim.advance(dt * (this.speed ?? 1));
    if (this.sim.rewinding) this.life.rewind(this.sim.undone); else if (back) this.life.rested();
    if (this.sim.bodies.length !== this.count) this.sort();
    this.draw(dt, alpha);
    this.onFrame?.(dt);
  }
  draw(dt, alpha) {
    const { sim } = this, st = sim.state, laws = sim.laws;
    shared.uTime.value += dt * (sim.rewinding ? -3 : 1);
    // ---- light and colour
    const dark = 1 - clamp(st.light * 1.6), airless = clamp(1 - laws.air * 7), T = st.temp;
    this.skyWant.set(sim.recipe.sky || INK.blue);
    if (!sim.recipe.sky) { if (T > 30) this.skyWant.lerp(C.set('#ff5a2a'), clamp((T - 30) / 70)).lerp(C.set('#c4161c'), clamp((T - 150) / 250)); if (T < 4) this.skyWant.lerp(C.set('#7fb2ff'), clamp((4 - T) / 30)); if (laws.air > 20) this.skyWant.lerp(C.set('#0e6f86'), clamp(laws.air / 300) * 0.8); }
    this.skyWant.lerp(C.set('#08071f'), Math.max(dark * (sim.recipe.sky ? 0.35 : 1), sim.recipe.sky ? 0 : airless)); // a recipe's own sky colour wins
    this.sky.lerp(this.skyWant, dt ? 1 - Math.exp(-dt * 3.2) : 1); this.renderer.setClearColor(this.sky);
    const l = this.sky.r * 0.3 + this.sky.g * 0.55 + this.sky.b * 0.15; this.onSky?.(this.sky, l > 0.36);
    shared.uDark.value = dark * 0.97; shared.uGlow.value = clamp(dark * 1.4 - 0.2);
    shared.uInk.value.set('#4b46f2').lerp(C.set('#c63a5c'), clamp((T - 35) / 90)).lerp(C.set('#34309c'), dark);
    shared.uTint.value.set(T < 5 ? '#ffffff' : '#ff8a4a'); shared.uTintBy.value = T < 5 ? clamp((2 - T) / 26) * 0.72 : clamp((T - 40) / 120) * 0.42; if (sim.recipe.ground && T < 5) shared.uTintBy.value *= 0.2; // coloured ground is dust, not snow
    this.sun.intensity = 3.5 * clamp(st.light, 0, 1.2) + 0.001; this.fill.intensity = airless > 0.5 ? 0.45 : 1.0;
    this.starShow = lerp(this.starShow ?? 0, Math.max(dark, airless), 0.05); this.stars.visible = this.starShow > 0.02; this.starMat.color.set('#ffffff').lerp(this.sky, 1 - this.starShow);
    this.spinA += dt * laws.spin * 0.95; this.stars.rotation.y = this.spinA;
    // ---- things
    this.meshes.forEach((g, key) => {
      if (key === 'wings') return;
      let n = 0;
      for (const b of g.list) {
        const a = alpha;
        P.set(lerp(b.p0[0], b.p[0], a), lerp(b.p0[1], b.p[1], a), lerp(b.p0[2], b.p[2], a)); Q.set(...b.q0).slerp(Q2.set(...b.q), a);
        if (this.age < 2.6 && !this.calm && b.kind !== 'bird') { const t = clamp((this.age - 0.25 - (b.i % 37) * 0.016 - (b.f || 0) * 0.13 - (b.kind === 'roof' ? 0.75 : 0) - (b.kind === 'person' || b.kind === 'car' ? 0.9 : 0)) / 0.85); P.y += (1 - easeDrop(t)) * 60; }
        let s = b.gone ? 0 : b.kind === 'drop' ? b.look * (b.what === 'person' ? 1.35 : 1) : b.kind === 'person' ? b.s * 1.35 : b.s;
        if (b.kind === 'person') { Q.multiply(Q2.setFromAxisAngle(UP, b.face)); if (b.mode === 'walk' && !b.gone) Q.multiply(Q2.setFromEuler(E.set(Math.sin(b.along * 3.4) * 0.13, 0, 0))); if (T < -8 && b.mode === 'walk') P.x += Math.sin(shared.uTime.value * 60 + b.i) * 0.03; }
        if (b.ghost) { s *= 2; P.y += b.hh; } // experiments are drawn double size, so you can follow them
        if (b.kind === 'blob') s *= b.size;
        if (b.kind === 'balloon') Q.setFromEuler(E.set(clamp(b.vz * 0.05, -0.4, 0.4), 0, clamp(-b.vx * 0.05, -0.4, 0.4)));
        g.m.setMatrixAt(n++, M.compose(P, Q, S.setScalar(s)));
      }
      g.m.count = n; g.m.instanceMatrix.needsUpdate = true;
    });
    { let n = 0; const flap = laws.air > 300 ? 2.4 : 11; for (const b of sim.birds) for (const side of [1, -1]) { const beat = b.mode === 'fly' ? Math.sin(shared.uTime.value * flap + b.i) * 0.8 : -0.9; P.set(...b.p); Q.set(...b.q).multiply(Q2.setFromEuler(E.set(-side * beat, side < 0 ? Math.PI : 0, 0))); this.wings.setMatrixAt(n++, M.compose(P, Q, S.setScalar(b.gone ? 0 : 1))); } this.wings.count = n; this.wings.instanceMatrix.needsUpdate = true; }
    // ---- fixtures
    const wind = laws.air < 0.02 ? 0 : 1.5 / Math.sqrt(Math.max(1, laws.air)); this.windNow = lerp(this.windNow ?? wind, wind, 0.02); this.sails.rotation.z -= dt * this.windNow * (sim.rewinding ? -6 : 1);
    this.seat.rotation.z = sim.swing.a; V.set(0, -3.05, 0).applyAxisAngle(P.set(0, 0, 1), sim.swing.a); this.rider.position.set(SWING.x + V.x, SWING.y + V.y, SWING.z); this.rider.rotation.z = sim.swing.a;
    const wt = sim.recipe.trees; if (Math.abs(wt - this.treeSize) > 0.01 && dt) { this.treeSize = lerp(this.treeSize, wt, 0.05); TREES.forEach((t, i) => this.trees.setMatrixAt(i, M.makeRotationY(t.x * 7).scale(V.setScalar(Math.max(0.001, t.s * this.treeSize))).setPosition(t.x, 0, t.z))); this.trees.instanceMatrix.needsUpdate = true; }
    this.ground.material.color.lerp(C.set(sim.recipe.ground || INK.paper), 0.05);
    const wu = this.water.material.uniforms; this.water.position.y = sim.waterTop(); this.water.visible = sim.lake.volume > 0.05; wu.uIce.value = sim.lake.ice; wu.uBoil.value = sim.lake.boil; wu.uThick.value = Math.max(1, Math.log10(Math.max(1, sim.lake.thick)) * 4); wu.uColor.value.lerp(C.set(sim.lake.color || '#3f8cff'), 0.06);
    { const b = sim.balloon, a = this.rope.geometry.attributes.position; this.rope.visible = !st.snapped && !b.gone; const bx = b.p[0], by = b.p[1] - 5.4, bz = b.p[2], slack = Math.max(0, ROPE - Math.hypot(bx - ANCHOR.x, by, bz - ANCHOR.z)); for (let i = 0; i < 16; i++) { const t = i / 15; a.setXYZ(i, lerp(ANCHOR.x, bx, t), Math.max(0.1, lerp(0, by, t) - Math.sin(t * Math.PI) * slack * 0.4 * Math.sign(laws.gravity)), lerp(ANCHOR.z, bz, t)); } a.needsUpdate = true; }
    this.creatures(dt, this.sim.rewinding ? 1 : alpha);
    this.weather(dt);
    this.aim(dt);
    this.renderer.render(this.scene, this.camera);
  }
  /** Drops a thing, or a lot of them, out of the sky. */
  drop(thing, count = 1) {
    const { sim } = this, key = `made ${thing.id}`; sim.kinds[key] ||= bodyOf(thing); sim.mark();
    const tell = (type, d) => { if (type === 'boom') { this.shake = Math.max(this.shake, d.small ? 0.5 : 1); for (let i = 0; i < 40; i++) { const a = Math.random() * 6.28, u = Math.random(), s = 6 + Math.random() * 14; this.puff(d.p[0], d.p[1] + 0.5, d.p[2], Math.cos(a) * s * (1 - u * 0.5), u * s, Math.sin(a) * s * (1 - u * 0.5), 0.6 + Math.random() * 1.2, 1.1, 'dust'); } } if (type === 'flame') this.puff(d.p[0] + d.d[0] * d.r, d.p[1] + d.d[1] * d.r, d.p[2] + d.d[2] * d.r, d.d[0] * 9 + Math.random() - 0.5, d.d[1] * 9, d.d[2] * 9 + Math.random() - 0.5, 0.5, 0.8, 'dust'); if (type === 'pop' || type === 'gulp') for (let i = 0; i < 6; i++) this.puff(d.p[0], d.p[1], d.p[2], (Math.random() - 0.5) * 7, Math.random() * 5, (Math.random() - 0.5) * 7, 0.4, 0.6, 'dust'); this.listeners.forEach((f) => f(type, d)); };
    const mate = this.follow && this.pets.get(this.follow)?.c, near = mate && !mate.gone ? [clamp(mate.body.mid[0] + 4 * Math.sin(this.view.yaw), -16, 16), clamp(mate.body.mid[2] + 4 * Math.cos(this.view.yaw), -16, 16)] : null; // land where they're looking
    const row = thing.row && count > 2, spread = count === 1 ? 5 : Math.min(17, 5 + count);
    for (let i = 0; i < count; i++) sim.later(row ? 0.05 * i : 0.14 * i, () => {
      if (sim.bodies.length > 330) return; let x = (Math.random() * 2 - 1) * spread, z = 4 + (Math.random() * 2 - 1) * spread * 0.7; if (near && !row) { x = near[0] + (Math.random() - 0.5) * spread * 0.8; z = near[1] + (Math.random() - 0.5) * spread * 0.8; } if (row) { x = -11 + (i % 12) * 1.6; z = 4 + Math.floor(i / 12) * 3; }
      const b = sim.spawn(key, x, row ? sim.kinds[key][1][1] + 0.05 : 15 + Math.random() * 5, z, 1); b.thing = thing; behave(sim, this.life, b, thing, tell); this.latest = b;
    });
    if (!this.follow && (!this.focus || this.focus === this.glanced) && !this.calm) { this.glance = this.age + (thing.does?.includes('rocket') ? 2.6 : 6); this.focus = { at: [row ? -2 : 0, 3, 4], zoom: count > 8 ? 0.72 : this.w < 900 ? 0.6 : 0.5 }; this.glanced = this.focus; } // look at what just landed, then step back
  }
  // ---- creatures people have drawn ------------------------------------------------------------
  /** Brings a drawing to life. quick: it's already here, skip the birth. Returns null if there's nothing to work with. */
  adopt(drawing, { brain = null, quick = false, at = null } = {}) {
    const shape = makeShape(drawing); if (!shape) return null;
    const plan = makePlan(shape); let x = 1, z = 5;
    if (at) [x, z] = at; else for (let i = 0; i < 40; i++) { const a = (Math.random() * 2 - 1) * (quick ? 13 : 4 + i * 0.2), b = 4 + (Math.random() * 2 - 1) * (quick ? 8 : 3 + i * 0.2); if (this.life.clear(a, b, {}) < 1) { x = a; z = b; break; } }
    const face = this.view.yaw + (quick ? (Math.random() - 0.5) * 2 : 0), c = this.life.add(plan, { x, z, y: quick ? 0 : 3, face, asleep: !quick });
    c.body.brain = brain; if (!quick) c.held = { x: c.body.mid[0], y: c.body.mid[1], z: c.body.mid[2] };
    const skin = createSkin(shape, plan, c.corners, drawing); this.scene.add(skin.group);
    const pet = { c, skin, shape, plan, t: quick ? 9 : 0, top: plan.top }; this.pets.set(c.id, pet); this.creatures(0, 1);
    return pet;
  }
  release(id) { const pet = this.pets.get(id); if (!pet) return; this.life.remove(pet.c); pet.skin.dispose(); this.pets.delete(id); }
  creatures(dt, alpha) {
    for (const pet of this.pets.values()) {
      const { c, skin } = pet; skin.group.visible = !c.gone && !this.life.away; if (!skin.group.visible) continue;
      const was = pet.t; pet.t += dt;
      if (was < 1.5 && pet.t >= 1.5 && c.held) { c.held = null; }
      if (was < 0.75 && pet.t >= 0.75) { this.listeners.forEach((f) => f('puff', c)); for (let i = 0; i < 16; i++) { const a = i * 0.3927; this.puff(c.body.mid[0] + Math.cos(a) * 2.4, c.body.mid[1] + Math.sin(a) * 2.4, c.body.mid[2], Math.cos(a) * 7, Math.sin(a) * 7, 0, 0.45, 0.6, 'dust'); } }
      if (was < 2.4 && pet.t >= 2.4) c.asleep = false;
      const k = clamp((pet.t - 0.7) / 0.75), puff = k >= 1 ? 1 : 0.03 + 0.97 * (1 - Math.exp(-6 * k) * Math.cos(k * 11)); // springs past full size and back
      if (pet.t > 1.6 && puff === 1 && alpha < 1) { const a = pet.mix ||= new Float64Array(c.prev.length), p = c.body.p, q = c.prev; for (let i = 0; i < a.length; i++) a[i] = q[i] + (p[i] - q[i]) * alpha; c.body.p = a; skin.update(c.body, dt, { lookAt: this.lookAt || null }); c.body.p = p; } else skin.update(c.body, dt, { puff, asleep: pet.t < 1.7, lookAt: this.lookAt || null });
    }
  }
  weather(dt) {
    const { sim, puffs } = this, laws = sim.laws, T = sim.state.temp, on = dt > 0 && !sim.rewinding && this.age > 2;
    if (on) {
      this.smoke = (this.smoke || 0) + dt; // chimneys: smoke only knows "up" because air is heavy
      if (this.smoke > 0.28) { this.smoke = 0; for (const b of sim.bodies) if (b.kind === 'roof' && b.roof === 'gable' && !b.gone && (b.i + Math.floor(this.age * 4)) % 3 === 0) { V.set(b.size[0] * 0.42, 1.4, -b.size[2] * 0.3).applyQuaternion(Q.set(...b.q)); this.puff(b.p[0] + V.x, b.p[1] + V.y, b.p[2] + V.z, (Math.random() - 0.5) * 0.4, laws.air < 0.02 ? 5 : 1.2, (Math.random() - 0.5) * 0.4, 0.32 + Math.random() * 0.25, 3.4, 'smoke'); } }
      if (sim.lake.boil > 0.25) for (let i = 0; i < 2; i++) this.puff(LAKE.x0 + Math.random() * 10.5, sim.waterTop() + 0.2, LAKE.z0 + Math.random() * 10.5, 0, laws.air < 0.02 ? 7 : 3, 0, 0.4 + Math.random() * 0.5, 1.9, 'smoke');
      if (T < 2 && laws.air > 0.02 && Math.random() < dt * 60) this.puff((Math.random() - 0.5) * 62, 26, (Math.random() - 0.5) * 62, 1, -5, 0.6, 0.18 + Math.random() * 0.14, 7, 'snow');
    }
    let n = 0;
    for (let i = puffs.length - 1; i >= 0; i--) {
      const p = puffs[i]; p.t += dt * (sim.rewinding ? 4 : 1);
      if (p.t > p.life || p.y < -14) { puffs.splice(i, 1); continue; }
      const g = laws.gravity * 9.81;
      if (p.kind === 'snow') { const vt = 5 * Math.sign(g) * Math.sqrt(Math.abs(laws.gravity)) / Math.sqrt(Math.max(0.05, laws.air)); p.vy = lerp(p.vy, -vt, 0.05); if (p.y < 0.1 && Math.abs(p.x) < HALF && Math.abs(p.z) < HALF && g > 0) { p.y = 0.1; p.vx = p.vz = p.vy = 0; } } else {
        const lift = laws.air < 0.02 ? -g : p.kind === 'smoke' ? g * 0.22 : -g * 0.1; p.vy += lift * dt; const drag = laws.air < 0.02 ? 1 : 1 - Math.min(0.5, 1.5 * dt); p.vx *= drag; p.vz *= drag; p.vy *= drag;
        if (laws.gravity === 0 && p.kind === 'smoke') { p.vy *= 0.97; }
      }
      p.x += p.vx * dt + (p.kind === 'smoke' && laws.air > 0.02 ? 0.5 * dt : 0); p.y += p.vy * dt; p.z += p.vz * dt;
      if (n < 300) { const k = p.t / p.life, s = p.r * (p.kind === 'smoke' ? (1 + k * 2.2) * Math.min(1, (1 - k) * 3) : p.kind === 'dust' ? (1 + k) * (1 - k) : 1) * 2; this.puffMesh.setMatrixAt(n++, M.makeScale(s, s, s).setPosition(p.x, p.y, p.z)); }
    }
    this.puffMesh.count = n; this.puffMesh.instanceMatrix.needsUpdate = true;
  }
  aim(dt) {
    const v = this.view, sim = this.sim, k = dt ? 1 - Math.exp(-dt * 2.4) : 1;
    if (!this.held() && dt) { v.yaw += v.vy; v.pitch = clamp(v.pitch + v.vp, 0.12, 1.35); v.vy *= 0.93; v.vp *= 0.9; if (this.focus?.turn) { v.yaw += Math.atan2(Math.sin(0.72 - v.yaw), Math.cos(0.72 - v.yaw)) * k; v.pitch += (0.42 - v.pitch) * k; } else if (!this.calm) v.yaw += dt * (this.drift ?? 0.018); }
    // Follow the action: rise and step back when the town leaves the ground.
    if (this.follow) { const pet = this.pets.get(this.follow); if (pet && !pet.c.gone) this.focus = { at: pet.c.body.mid, zoom: this.followZoom || (this.w < 900 ? 0.3 : 0.2) }; else { this.follow = null; this.focus = null; } }
    if (this.glance && (this.age > this.glance || this.focus !== this.glanced)) { if (this.focus === this.glanced) this.focus = null; this.glance = 0; }
    const c = sim.tele.centre, out = sim.normal ? 0 : clamp((sim.tele.top - 14) / 60) * 0.4 + clamp(Math.abs(c?.[1] - 5) / 30 || 0) * 0.35;
    v.far = lerp(v.far, out, k * 0.6); v.lift = lerp(v.lift, sim.normal ? 0 : clamp((c?.[1] ?? 4) - 4, -8, 16), k * 0.6);
    for (const s of ['left', 'right', 'top', 'bottom']) this.insetNow[s] = lerp(this.insetNow[s], this.inset[s], this.age < 0.1 ? 1 : k);
    const i = this.insetNow, fw = Math.max(120, this.w - i.left - i.right), fh = Math.max(120, this.h - i.top - i.bottom), cam = this.camera;
    const tan = Math.tan((cam.fov * Math.PI) / 360), needW = 41 * (this.h / fw), needH = 35 * (this.h / fh); // half-sizes the free area must show
    const dist = (Math.max(needW, needH) / tan) * v.zoom * (1 + v.far) * (this.close = lerp(this.close, this.focus?.zoom || 1, dt ? 1 - Math.exp(-dt * 3.5) : 0));
    const intro = this.calm ? 1 : 1 - (1 - clamp(this.age / 2.4)) ** 3, yaw = v.yaw + (1 - intro) * -0.9;
    P.copy(this.at.lerp(this.focus ? V.set(...this.focus.at) : V.set(0, 2 + v.lift, 0), dt ? 1 - Math.exp(-dt * 3.5) : 0));
    cam.position.set(P.x + Math.sin(yaw) * Math.cos(v.pitch) * dist, P.y + Math.sin(v.pitch) * dist, P.z + Math.cos(yaw) * Math.cos(v.pitch) * dist);
    if (this.shake > 0.01 && !this.calm) { cam.position.x += (Math.random() - 0.5) * this.shake * 3; cam.position.y += (Math.random() - 0.5) * this.shake * 3; this.shake *= 0.95; }
    cam.lookAt(P); cam.near = clamp(dist - 90, 2, 60); cam.far = dist + 700;
    cam.setViewOffset(this.w, this.h, (i.right - i.left) / 2, (i.bottom - i.top) / 2, this.w, this.h); // moves the town to the middle of the free area
    // the Sun is a flat disc in the corner of the sky; when the ground spins, it races past
    const D = 600, hh = tan * D, hw = hh * cam.aspect, R = Math.min(hh * 0.17, hw * 0.2) * (1 + clamp((sim.state.temp - 40) / 300) * 1.4) * clamp(sim.state.light * 3, 0.0001, 1), x = (((cam.aspect > 1 ? 0.86 : 0.74) + this.spinA * 0.9 + 1.4) % 2.8) - 1.4;
    this.disc.position.set(hw * x, hh * (fh / this.h) * (cam.aspect > 1 ? 0.76 : 0.62), -D); this.disc.scale.setScalar(R);
    cam.updateMatrixWorld();
  }
  /** Where something is on the page, for labels. */
  place(what) {
    const { sim } = this; if (!sim) return null;
    if (what?.pet) { const pet = this.pets.get(what.pet); if (!pet || pet.c.gone || this.life.away) return null; const m = pet.c.body.mid; V.set(m[0], m[1] + pet.top + 0.7, m[2]).project(this.camera); const x = (V.x * 0.5 + 0.5) * this.w, y = (-V.y * 0.5 + 0.5) * this.h; return { x, y, on: x > -20 && x < this.w + 20 && y > 10 && y < this.h && V.z < 1 }; }
    const live = (kind) => sim.bodies.filter((b) => b.kind === kind && !b.gone);
    const pick = (list, score) => { let best = null, s = -1e9; for (const b of list) { const v = score(b); if (v > s) { s = v; best = b; } } return best; };
    let b = null;
    if (what === 'people') b = this.star && !this.star.gone && this.star.kind === 'person' ? this.star : (this.star = pick(live('person'), (o) => -Math.abs(o.p[1] - 6) - Math.hypot(o.p[0] - 4, o.p[2] - 8) * 0.3));
    else if (what === 'cars') b = this.car && !this.car.gone ? this.car : (this.car = pick(live('car'), (o) => (o.mode === 'loose' ? 5 : 0) + o.p[2] * 0.1));
    else if (what === 'duck') b = sim.duck; else if (what?.thing) b = this.latest; else if (what === 'balloon') b = sim.balloon; else if (what === 'birds') b = live('bird')[0];
    else if (what === 'houses') b = live('block').find((o) => o.f >= 3) || live('block')[0];
    if (b) { if (b.gone) return null; V.set(b.p[0], b.p[1] + b.hh * b.s + 0.5, b.p[2]); } else if (what === 'lake') V.set(LAKE.x0 + 4, 0.4, LAKE.z1 - 2); else if (what === 'swing') V.set(SWING.x, SWING.y + 0.6, SWING.z); else if (what === 'trees') V.set(TREES[8].x, 5 * TREES[8].s, TREES[8].z); else if (what === 'sky') return { x: this.w * 0.78, y: this.h * 0.2, on: true }; else return null;
    V.project(this.camera);
    const x = (V.x * 0.5 + 0.5) * this.w, y = (-V.y * 0.5 + 0.5) * this.h;
    return { x, y, on: x > 10 && x < this.w - 10 && y > 10 && y < this.h - 10 && V.z < 1 };
  }
  /** A newspaper photo: this very moment, cropped around the middle of the action. */
  photo(ratio = 1.5, width = 900) {
    this.draw(0, 1);
    const i = this.insetNow, src = this.canvas, k = src.width / this.w, fw = (this.w - i.left - i.right) * k, fh = (this.h - i.top - i.bottom) * k;
    let w = Math.min(fw * 0.84, fh * ratio * 1.04), h = w / ratio; // tight enough that the town fills the picture if (h > src.height * 0.9) { h = src.height * 0.9; w = h * ratio; }
    const cx = i.left * k + fw / 2, cy = i.top * k + fh / 2, c = document.createElement('canvas'); c.width = width; c.height = Math.round(width / ratio);
    c.getContext('2d').drawImage(src, clamp(cx - w / 2, 0, src.width - w), clamp(cy - h / 2, 0, src.height - h), w, h, 0, 0, c.width, c.height);
    return c;
  }
  dispose() {
    this.dead = true; cancelAnimationFrame(this.raf); this.watch.disconnect();
    for (const [k, f] of Object.entries(this.handlers)) this.canvas.removeEventListener(k, f);
    this.scene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); }); this.renderer.dispose(); this.sim?.world.free();
  }
}
export { FLOOR };
