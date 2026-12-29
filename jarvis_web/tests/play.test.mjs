// Plays the game without a screen: every planet has to be fair, finishable and hard to break.
import test from 'node:test';
import assert from 'node:assert/strict';
import R from '@dimforge/rapier3d-compat';
import { PLACES, TWISTS, BITE, GAIN, START, makePlanet, route } from '../src/play/planets.js';
import { KINDS, one, plural, stuff } from '../src/play/stuff.js';
import { POWERS, SPECIALS, powerOf } from '../src/play/powers.js';
import { createSim } from '../src/play/sim.js';
import { createPuppet } from '../src/play/puppet.js';
import { rng } from '../src/world/sim.js';
import { doodle } from '../src/data/creatures.js';

const warn = console.warn; console.warn = () => {}; await R.init(); console.warn = warn;
const run = (sim, seconds, each) => { for (let i = 0; i < seconds * 60; i++) { each?.(i); sim.step(); } };

test('every place is made of things that exist', () => {
  for (const p of PLACES) { assert.ok(TWISTS[p.twist], p.id); assert.equal(p.stuff.length, 6); for (const w of [...p.stuff.flat(), ...p.fly]) assert.ok(stuff(w).girth > 0, w); }
  for (const s of SPECIALS) assert.ok(POWERS[powerOf[s]], s);
  for (const k of KINDS) { assert.ok(stuff(k).thing.fact, `${k} has nothing to say`); assert.ok(plural(k) && one(k)); }
});
test('planets are the same for everyone that day, and the next nine are all different', () => {
  assert.deepEqual(makePlanet(3, 20000).items, makePlanet(3, 20000).items);
  assert.equal(route(0, 5).place.id, 'town'); assert.equal(new Set([1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => route(n, 777).place.id)).size, 9);
  assert.ok(route(12, 777).mixed);
});
test('you can never get stuck, whatever order you eat in', () => {
  const r = rng(4);
  for (let n = 0; n < 24; n++) {
    const p = makePlanet(n, 20451), left = p.items.filter((o) => !o.fly && !o.special); let vol = START ** 3, ate = 0;
    while (Math.cbrt(vol) < p.goal) { const ok = left.filter((o) => o.r <= Math.cbrt(vol) * BITE); assert.ok(ok.length, `${p.name}: stuck at ${Math.cbrt(vol).toFixed(2)}`); const o = ok[Math.floor(r() * ok.length)]; left.splice(left.indexOf(o), 1); vol += GAIN * o.r ** 3; ate++; }
    assert.ok(ate > 120 && ate < 300, `${p.name} takes ${ate} bites`);
    assert.ok(p.ladder.length >= 4 && p.ladder.every((l, i) => !i || l.need >= p.ladder[i - 1].need), `${p.name} ladder`);
  }
});
test('nothing falls over before you arrive', () => {
  const p = makePlanet(0, 20451), sim = createSim(R, p); run(sim, 3);
  const moved = sim.items.filter((o) => o.rb && !o.kind.alive && Math.hypot(...o.p.map((v, i) => v - o.at[i] * (p.R + (o.kind.round ? o.r : o.hh)))) > 0.5); assert.ok(moved.length < 5, moved.map((o) => o.what).join());
});
test('any doodle makes a body that keeps its shape while it runs', () => {
  const seeded = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 1; i < 9; i++) { const p = createPuppet(doodle(seeded(i * 7919))); assert.ok(p); for (let k = 0; k < 400; k++) { if (k === 200) p.land(12); if (k === 260) p.gulp(2); p.step({ speed: k < 60 ? 0 : 22, air: k > 180 && k < 200, turn: Math.sin(k / 20) }); } assert.ok(Number.isFinite(p.body.mid[1]) && p.body.mid[1] < p.stand * 2.2 && p.body.mid[1] > p.stand * 0.3, `doodle ${i}: ${p.body.mid[1]} against ${p.stand}`); assert.ok(p.traits.says); }
});
