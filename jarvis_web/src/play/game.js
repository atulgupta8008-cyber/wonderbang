// Runs the show: which planet, who's on it, what you hear and what the page says about it.
import { useSyncExternalStore } from 'react';
import { dayNumber } from '../data/cases.js';
import { doodle, nickname } from '../data/creatures.js';
import { STARTERS } from '../data/starters.js';
import { NORMAL } from '../data/laws.js';
import { createCoach } from '../life/coach.js';
import { fits, pack, settle, unpack } from '../life/post.js';
import { mainInk } from '../life/paint.js';
import { hush, play } from '../lib/sound.js';
import { START, makePlanet } from './planets.js';
import { POWERS } from './powers.js';
import { one, plural } from './stuff.js';
import { createPuppet } from './puppet.js';
import { createBand } from './band.js';

const cap = (s) => s[0].toUpperCase() + s.slice(1);
const EMPTY = { status: 'off', mode: 'title', planet: { n: 0, name: 'Toy Town', line: '' }, me: null, words: [], next: null, ready: false, rivals: [], open: null, eaten: 0, hint: '', visitor: '', arrived: 0, powers: [] };
let state = EMPTY, run = 0;
const listeners = new Set(), frames = new Set();
const set = (p) => { state = { ...state, ...p }; listeners.forEach((l) => l()); };
export const useGame = () => useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => state, () => EMPTY);
export const getGame = () => state;
export const onTick = (f) => { frames.add(f); return () => frames.delete(f); };

// ---- what's remembered, in this browser only -----------------------------------------------------------
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(`wonderbang.${k}`)) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(`wonderbang.${k}`, JSON.stringify(v)); } catch { /* private window */ } };
export const belly = () => read('belly', {}); // everything ever eaten, by name: how many
export const shelf = () => read('shelf', []).map((code) => ({ code, ...unpack(code) })).filter((z) => z.drawing);
const keep = () => { if (!me) return; const code = pack(mine); write('shelf', [code, ...read('shelf', []).filter((c) => pack({ drawing: unpack(c)?.drawing || { strokes: [] } }) !== pack({ drawing: mine.drawing }))].slice(0, 12)); };
export const linkTo = () => `${window.location.origin}/play#pet=${pack(mine)}`;

let R = null, view = null, sim = null, me = null, mine = null, raf = 0, last = 0, acc = 0, phase = 'title', since = 0, friends = [], guest = null, total = {}, trip = {}, coach = null, stopCoach = null, input = { x: 0, y: 0, jump: false, spit: false }, wordId = 0, wanted = null, saveIn = 0, learned = false;
export const band = createBand();
export const live = { view: () => view, sim: () => sim, me: () => me, trip: () => trip, input };
if (import.meta.env?.DEV && typeof window !== 'undefined') window.wonderplay = { live, get state() { return state; }, begin, skip: () => finish(), grow: (r) => { me.vol = r ** 3; }, power: (p) => sim.empower(me, p, {}) };

export async function boot(canvas, { calm, able }) {
  const my = ++run; if (!able) { set({ status: 'failed' }); return; } set({ status: 'loading' });
  try {
    const [{ View }, rapier] = await Promise.all([import('./View.js'), import('@dimforge/rapier3d')]); if (my !== run) return;
    R = rapier; view = new View(canvas, { calm }); total = belly();
    const old = shelf(), star = unpack(STARTERS[0]); mine = old[0] || star; friends = [...old.slice(1), star].filter((z) => z !== mine);
    title(); set({ status: 'ready', visitor: guest?.name || '' }); last = performance.now(); raf = requestAnimationFrame(frame);
    if (wanted) { const go = wanted; wanted = null; go(); }
  } catch (e) { if (my !== run) return; console.error(e); set({ status: 'failed' }); }
}
export function unboot() { run++; cancelAnimationFrame(raf); band.stop(); stopCoach?.(); coach?.close(); coach = stopCoach = null; view?.dispose(); sim?.free(); view = sim = me = null; state = EMPTY; phase = 'title'; }
const whenReady = (f) => { if (state.status === 'ready') f(); else wanted = f; };

function newPlanet(n, demo = false) {
  for (const c of [...(view.skins.keys())]) view.undress(c);
  const planet = makePlanet(n, dayNumber()), old = sim; sim = createSimOf(planet); view.calmDown(); view.land(sim); old?.free(); acc = 0; trip = {}; sim.on(hear);
  const puppet = createPuppet(mine.drawing, { brain: mine.brain }); me = sim.enter({ name: mine.name, girth: puppet.girth, traits: puppet.traits, ai: demo, kind: demo ? 'demo' : '', size: demo ? 3 : START, high: demo ? 1 : 15, puppet }); me.f = view.cam.f = [0, 0, 1]; me.n = view.cam.n = [0, 1, 0]; view.dress(me, puppet); view.cam.at = me.p.slice(); view.cam.orbit = 0; view.cam.tilt = 0; if (!demo) view.cam.d = 34;
  const n2 = window.innerWidth < 700 ? 1 : 2; for (let i = 0; i < n2; i++) arrive(i, demo ? 3 : 6 + i * 9);
  set({ planet: { n, name: planet.name, line: planet.line }, ready: false, next: null, eaten: 0, rivals: tags(), arrived: state.arrived + 1, powers: [] }); ladder();
  return planet;
}
let createSimOf = null; // filled in below, once the physics engine has arrived
import('./sim.js').then((m) => { createSimOf = (planet) => m.createSim(R, planet); });
const waiting = []; // creatures on their way down
function arrive(i, wait) { waiting.push({ i, at: wait }); }
function drop(i) { // your other drawings live out here too. So does whatever a friend sent
  const who = i === 0 && guest ? guest : friends[(i + state.planet.n) % Math.max(1, friends.length)], pet = who && sim.creatures.every((c) => c.from !== who) && me.from !== who ? who : { drawing: doodle(), name: nickname(sim.creatures.map((c) => c.name)) };
  const puppet = createPuppet(pet.drawing, { brain: pet.brain, seed: 3 + i }); if (!puppet) return;
  const a = Math.random() * 6.28, n = me.n, side = [n[1], n[2], n[0]], d = 0.9 + Math.random() * 0.5, at = n.map((v, k) => v * Math.cos(d) + (side[k] * Math.cos(a) + side[(k + 1) % 3] * Math.sin(a)) * Math.sin(d)), size = Math.max(START, me.r * (i ? 0.8 : guest || Math.random() < 0.5 ? 1.25 : 0.95) * (me.r > 4 ? 0.8 : 1));
  const c = sim.enter({ name: pet.name, girth: puppet.girth, traits: puppet.traits, size, at, high: 26, puppet, slot: i, from: pet, ink: mainInk(pet.drawing).ink }); c.id = ++wordId; view.dress(c, puppet); set({ rivals: tags() });
}
const tags = () => (sim ? sim.creatures.filter((c) => c !== me).map((c) => ({ id: c.id, name: c.name, ink: c.ink })) : []);

function title() { phase = 'title'; view.mode = 'title'; newPlanet(read('planet', 0), true); view.cam.d = 90; set({ mode: 'title', words: [], hint: '', me: { name: mine.name, drawing: mine.drawing } }); }
/** Off you go. Pass a drawing to be something new, or nothing to be who you were last time. */
export function begin(pet = null) {
  whenReady(() => {
    if (pet) become(pet); const n = read('planet', 0); phase = 'play'; since = 0; view.mode = 'play'; newPlanet(n); band.start(sim.planet.look, n); hush(false);
    set({ mode: 'play', open: null, words: [], me: { name: mine.name, drawing: mine.drawing, says: me.traits.says }, hint: read('taught', 0) > 2 ? '' : 'run' }); keep(); teach();
    say(sim.planet.name, 'place', sim.planet.line, 2900); if (pet) say(mine.name, 'name', me.traits.says, 2600);
  });
}
function become(pet) { const kept = settle({ drawing: pet.drawing, name: pet.name || nickname(shelf().map((z) => z.name)), brain: pet.brain || null }); if (mine && mine.drawing !== kept.drawing && !friends.includes(mine)) friends.unshift(mine); friends = friends.filter((f) => pack({ drawing: f.drawing }) !== pack({ drawing: kept.drawing })); mine = kept; learned = false; }
/** A new body, mid-planet. You keep your size and everything you've eaten. */
export function redraw(drawing) {
  become({ drawing }); const puppet = createPuppet(mine.drawing, { brain: mine.brain }); view.undress(me); Object.assign(me, { name: mine.name, girth: puppet.girth, traits: puppet.traits, puppet }); view.dress(me, puppet); view.spray(me.p, me.n, { count: 26, speed: 8, r: me.r * 0.35, color: sim.planet.look.hues }); me.vn = 0;
  set({ open: null, me: { name: mine.name, drawing: mine.drawing, says: me.traits.says } }); say(mine.name, 'name', me.traits.says, 2600); play('puff'); keep(); teach();
}
function teach() { // it starts out not knowing how legs work, and practises in the background while you play
  stopCoach?.(); stopCoach = null; if (learned || mine.brain || view.calm && !window.Worker) return; const pet = mine, { puppet } = me; coach ||= createCoach({ workers: Math.min(2, Math.max(1, (navigator.hardwareConcurrency || 4) - 3)) });
  stopCoach = coach.train({ id: ++wordId, plan: puppet.plan, laws: { gravity: NORMAL.gravity, air: NORMAL.air, grip: NORMAL.grip, bounce: NORMAL.bounce }, from: null, progress: ({ brain }) => puppet.think(brain), end: (how) => { stopCoach = null; if (how === 'done' && pet === mine && fits(puppet.body.brain, puppet.plan)) { mine.brain = puppet.body.brain; learned = true; keep(); } } });
}
export const rename = (name) => { if (!mine) return; mine.name = name.replace(/[\p{C}<>]/gu, '').slice(0, 18); if (me) me.name = mine.name; set({ me: { ...state.me, name: mine.name } }); keep(); };
export const setOpen = (open) => { set({ open }); if (state.mode === 'play') band.hush(Boolean(open)); input.x = input.y = 0; last = performance.now(); };
export const setVisitor = (pet) => { guest = pet; set({ visitor: pet?.name || '' }); if (sim && state.mode === 'play') arrive(0, 1); };
/** Leave now. Nobody has to finish anything. */
export const elsewhere = () => { setOpen(null); finish(); };
export function quit() { band.stop(); setOpen(null); for (const c of [...view.skins.keys()]) view.undress(c); friends = shelf().slice(1).concat(unpack(STARTERS[0])); title(); }

// ---- words on the screen --------------------------------------------------------------------------------
function say(text, kind = 'word', sub = '', time = 1500) { const id = ++wordId; set({ words: [...state.words.filter((w) => w.kind !== kind).slice(-2), { id, text, kind, sub }] }); setTimeout(() => set({ words: state.words.filter((w) => w.id !== id) }), time); }
function ladder() { const l = sim.planet.ladder, i = me.stage, n = l[i]; set({ next: me.ready ? null : n ? { what: plural(n.what), from: i ? l[i - 1].need : START, need: n.need } : { what: 'the planet', from: l[l.length - 1].need, need: sim.planet.goal } }); }
export const progress = () => { const n = state.next; return n && me ? Math.min(1, Math.max(0, (me.r ** 1.6 - n.from ** 1.6) / (n.need ** 1.6 - n.from ** 1.6))) : 1; };
let lastBonk = 0;
function hear(type, d) {
  const mineToo = d.c === me && phase !== 'title', size = me ? sim.big(me) : 1, { look } = sim.planet;
  if (type === 'eat') {
    d.c.puppet?.gulp(Math.min(1.6, 0.5 + d.o.r / d.c.r)); const s = view.skins.get(d.c); if (s) s.sv += 2.4 + 2 * Math.min(1, d.o.r / d.c.r); view.spray(d.o.p, d.c.n, { count: d.o.r > 0.6 * d.c.r ? 9 : 4, speed: 2.5 + size, r: d.o.r * 0.22, life: 0.45, color: [d.o.hue || '#ffffff', '#ffffff', look.hues[0]] });
    if (mineToo) { trip[d.o.what] = (trip[d.o.what] || 0) + 1; const first = !total[d.o.what]; total[d.o.what] = (total[d.o.what] || 0) + 1; saveIn = 2; band.eat(d.c.combo, d.o.r, d.o.kind.thing.says); if (d.o.r > 0.7 * d.c.r && size > 1.4) view.jolt(0.32); if (first && Object.keys(total).length > 3 && !d.o.special) state.fresh = d.o.what; if (d.c.combo && d.c.combo % 25 === 0) say(`${d.c.combo} in a row`, 'word', '', 1200); }
  }
  if (type === 'bounce' || type === 'land') { const s = view.skins.get(d.c); if (s && (d.hit > 3 || type === 'bounce')) { s.sv -= Math.min(7, 1.5 + (d.hit || 8) * 0.28); d.c.puppet?.land(Math.min(12, (d.hit || 6) * 0.7)); if (d.hit > 5) view.spray(d.c.p.map((v, i) => v - d.c.n[i] * d.c.r * 0.7), d.c.n, { count: 7, speed: 2 + d.c.r * 2, r: d.c.r * 0.2, up: 0.2 }); } if (mineToo && d.hit > 6) play('hit', { hit: d.hit * 0.8 }); if (mineToo && type === 'bounce') play('lift'); }
  if (type === 'jump' || type === 'stroke') { const s = view.skins.get(d.c); if (s) s.sv += 5; d.c.puppet?.leap(5); if (mineToo) { play('poke'); step2('jump'); } }
  if (type === 'slam') { view.wave(d.c.p, d.c.n, d.reach); view.jolt(mineToo ? 0.55 + Math.min(0.5, size * 0.09) : 0.2); view.spray(d.c.p.map((v, i) => v - d.c.n[i] * d.c.r * 0.6), d.c.n, { count: 22, speed: d.reach * 1.5, r: d.c.r * 0.3, up: 0.35 }); const s = view.skins.get(d.c); if (s) s.sv = -9; if (mineToo) { play('boom', { small: size < 3 }); step2('slam'); if (me.ready) feast(); } }
  if (type === 'spit' && mineToo) { play('pop'); step2('spit'); const s = view.skins.get(d.c); if (s) s.sv -= 3; }
  if (type === 'empty' && mineToo) play('gulp');
  if (type === 'bonk' && mineToo && performance.now() - lastBonk > 300) { lastBonk = performance.now(); play('bump', { kick: 8 }); view.jolt(0.25); const s = view.skins.get(d.c); if (s) s.sv += 4; }
  if (type === 'scream' && phase !== 'title' && Math.random() < 0.6) play('say', { thing: { says: d.o.kind.thing.says || [600, 1100, 0.15] } });
  if (type === 'power') { view.spray(d.c.p, d.c.n, { count: 24, speed: 7 + size * 2, r: size * 0.22, color: look.hues }); if (d.power === 'boom') view.wave(d.c.p, d.c.n, 6 + size * 6); if (mineToo) { say(POWERS[d.power].word, 'power', '', 1500); band.chord([0, 7, 12, 16].map((n) => n + POWERS[d.power].note), { gap: 0.05 }); play(d.power === 'boom' ? 'boom' : d.power === 'rocket' ? 'launch' : 'puff', {}); if (d.power === 'slow') band.rate(0.5); powers(); } }
  if (type === 'spent' && mineToo) { if (d.power === 'slow') band.rate(1); powers(); }
  if (type === 'parcel') { play('paper'); }
  if (type === 'unlock') { if (d.stage > 0) say(`${cap(plural(d.what))} are food now`, 'unlock', '', 2000); band.level(Math.min(5, d.stage)); band.chord([0, 4, 7, 12, 16], { type: 'square', vol: 0.05, gap: 0.06 }); ladder(); for (const o of sim.items) if (o.what === d.what && o.rb && !o.gone && !o.gulp && !o.fly && Math.hypot(...o.p.map((v, i) => v - me.p[i])) < 30) { o.rb.wakeUp(); const m = Math.hypot(...o.p); o.rb.setLinvel({ x: (o.p[0] / m) * 5, y: (o.p[1] / m) * 5, z: (o.p[2] / m) * 5 }, true); } }
  if (type === 'ready') { say('Big enough', 'unlock', 'Only the planet’s left.', 2600); band.level(5); play('quake'); view.jolt(0.8); set({ ready: true, next: null }); }
  if (type === 'caught') { view.spray(d.b.p, d.b.n, { count: 30, speed: 9, r: d.b.r * 0.35, color: [d.b.ink || '#ffffff', '#ffffff'] }); view.undress(d.b); if (d.b.slot !== undefined) arrive(d.b.slot, 13); if (d.a === me && phase !== 'title') { say(`You ate ${d.b.name}`, 'word', '', 1700); play('solved'); view.jolt(0.5); } set({ rivals: tags() }); }
  if (type === 'ouch' && d.b === me && phase !== 'title') { me.hurt = true; say(`${d.a.name} ate you`, 'ouch', 'And spat you out.', 1900); play('wrong'); play('pop'); view.jolt(0.9); const s = view.skins.get(me); if (s) s.sv += 6; }
  if (type === 'hit' && d.o.by === me) { play('stamp'); view.spray(d.c.p, d.c.n, { count: 14, speed: 6, r: d.o.r * 0.4, color: d.c.ink }); say('Direct hit', 'word', '', 1000); }
}
const powers = () => set({ powers: Object.keys(me.powers).filter((p) => p !== 'boom') });
let moved = 0;
function step2(did) { const h = state.hint, next = { run: 'jump', jump: 'slam', slam: 'spit', spit: '' }; if (h === did) { set({ hint: next[did] }); if (did === 'spit') write('taught', 9); } }

// ---- the end of a planet, and the start of the next --------------------------------------------------------
export function feast() { if (phase !== 'play' || !me?.ready) return; finish(); }
function finish() { if (phase !== 'play') return; phase = 'feast'; since = 0; set({ ready: false, next: null, words: [], hint: '' }); play('launch'); band.hush(true); for (const c of [...sim.creatures]) if (c !== me) { view.undress(c); sim.leave(c); } waiting.length = 0; set({ rivals: [] }); input.x = input.y = 0; me.want = [0, 0, 0]; }
function after(dt) {
  since += dt;
  if (phase === 'feast' && view.swallowPlanet(me, dt)) { phase = 'bang'; since = 0; view.goBang(me); set({ mode: 'bang' }); play('boom', {}); band.chord([0, 7, 12, 19, 24], { type: 'sawtooth', vol: 0.06, gap: 0, dur: 2 }); }
  if (phase === 'bang') { if (view.bang) view.bang.t += dt; if (since > 2.7 && view.pop === undefined) { view.pop = 0; play('puff'); } if (since > 3.05) {
    const n = state.planet.n + 1; write('planet', n); const best = trip; phase = 'play'; since = 0; newPlanet(n); trip = {}; lastTrip = { name: mine.name, drawing: mine.drawing, ate: best, count: Object.values(best).reduce((a, b) => a + b, 0) }; band.start(sim.planet.look, n); band.hush(false); set({ mode: 'play' }); say(sim.planet.name, 'place', sim.planet.line, 2900); } }
}
let lastTrip = null; export const theTrip = () => (Object.keys(trip).length > 5 || !lastTrip ? { name: mine?.name, drawing: mine?.drawing, ate: trip, count: Object.values(trip).reduce((a, b) => a + b, 0) } : lastTrip);

// ---- every frame ----------------------------------------------------------------------------------------------
function frame(now) {
  raf = requestAnimationFrame(frame); const ms = now - last; last = now; const dt = Math.min(0.05, ms / 1000); if (document.hidden || state.open || !sim) return;
  if (phase === 'play' || phase === 'title') {
    if (phase === 'play' && !me.ai) steer(); acc += dt; let n = 0; while (acc >= 1 / 60 && n++ < 3) { sim.step(); for (const { c, puppet, away } of view.skins.values()) if (!away) puppet.step({ speed: c.go / (sim.big(c) / puppet.girth), air: !c.on, turn: c.turn }); acc -= 1 / 60; } if (n > 3) acc = 0;
    for (const o of sim.items) if (o.slot === undefined) view.enrol(o);
    for (let i = waiting.length - 1; i >= 0; i--) if ((waiting[i].at -= dt) < 0) { const [w] = waiting.splice(i, 1); if (sim.creatures.length < 3 && !(me.ready && w.i)) drop(w.i); }
    if (phase === 'title' && me.r > 5) { waiting.length = 0; newPlanet(read('planet', 0), true); }
    if (phase === 'play') { if (state.hint === 'run' && me.go > 3 && (moved += dt) > 1.6) step2('run'); if (state.eaten !== me.ate) set({ eaten: me.ate }); if (saveIn > 0 && (saveIn -= dt) <= 0) write('belly', total); }
  } else { after(dt); for (const { puppet } of view.skins.values()) puppet.step({ speed: 14, air: true }); }
  view.frame(dt, me, band, now); view.quality(ms); frames.forEach((f) => f(dt));
}
const keys = new Set();
function steer() {
  let { x, y } = input; const pad = navigator.getGamepads?.()[0];
  if (keys.size) { x = (keys.has('right') ? 1 : 0) - (keys.has('left') ? 1 : 0); y = (keys.has('up') ? 1 : 0) - (keys.has('down') ? 1 : 0); }
  if (pad && Math.hypot(pad.axes[0], pad.axes[1]) > 0.2) { [x, y] = [pad.axes[0], -pad.axes[1]]; } if (pad) { const a = pad.buttons[0]?.pressed, b = pad.buttons[2]?.pressed || pad.buttons[1]?.pressed; if (a && !steer.a) input.jump = true; if (b && !steer.b) input.spit = true; steer.a = a; steer.b = b; }
  const l = Math.hypot(x, y), k = l > 1 ? 1 / l : 1, [f, r] = view.steering(); me.want = f.map((v, i) => (v * y + r[i] * x) * k);
  if (!me.landed) { me.landed = me.on; me.want = [0, 0, 0]; input.jump = input.spit = false; return; } // steering on the way down only makes you miss breakfast
  if (input.jump) { me.jump = true; input.jump = false; } if (input.spit) { me.spit = true; input.spit = false; }
}
const KEYS = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
/** Listens for the keyboard. Returns a function that stops listening. */
export function listen() {
  const busy = (e) => state.mode !== 'play' || state.open || /^(INPUT|TEXTAREA)$/.test(e.target.tagName);
  const down = (e) => { if (busy(e) || e.metaKey || e.ctrlKey || e.altKey) return; if (KEYS[e.code]) { keys.add(KEYS[e.code]); e.preventDefault(); } if (e.repeat) { if (e.code === 'Space') e.preventDefault(); return; } if (e.code === 'Space') { if (e.target.tagName === 'BUTTON') e.target.blur(); input.jump = true; e.preventDefault(); } if (e.code === 'KeyE' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') input.spit = true; if (e.code === 'KeyX') setOpen('belly'); if (e.code === 'KeyR') setOpen('draw'); };
  const up = (e) => { if (KEYS[e.code]) keys.delete(KEYS[e.code]); }, off = () => keys.clear(), away = () => { hush(document.hidden); off(); last = performance.now(); };
  window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('blur', off); document.addEventListener('visibilitychange', away);
  return () => { off(); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', off); document.removeEventListener('visibilitychange', away); };
}
export { one };
