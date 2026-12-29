import test from 'node:test';
import assert from 'node:assert/strict';
import { makeShape } from '../src/life/shape.js';
import { makePlan } from '../src/life/body.js';
import { createLife } from '../src/life/life.js';
import { unpack } from '../src/life/post.js';
import { STARTERS } from '../src/data/starters.js';
import { R, createSim, of, run } from './helpers.mjs';

const biscuit = unpack(STARTERS[0]), plan = makePlan(makeShape(biscuit.drawing));
const town = (n = 1) => { const sim = createSim(R), life = createLife(sim), pets = Array.from({ length: n }, (_, i) => { const c = life.add(plan, { x: i * 9 - 4, z: 4 }); c.body.brain = biscuit.brain; return c; }); return { sim, life, pets, c: pets[0] }; };

test('a creature walks about town for a minute without breaking it or leaving', () => {
  const { sim, pets } = town(2); run(sim, 50); for (const c of pets) { assert.ok(c.walked > 30, `walked ${c.walked}`); assert.ok(!c.gone && Math.abs(c.body.mid[0]) < 31 && Math.abs(c.body.mid[2]) < 31 && c.body.mid[1] > -2, `is at ${c.body.mid}`); }
  assert.ok(sim.normal); assert.ok(of(sim, 'block').every((b) => b.p[1] > 0.9), 'the houses are still standing');
});
test('no gravity carries it off, and rewinding brings it home', () => {
  const { sim, life, c } = town(); run(sim, 4); const home = [...c.body.mid]; sim.apply({ laws: { gravity: -1 } }); run(sim, 7); assert.ok(c.body.mid[1] > 30 || c.gone);
  sim.rewind(() => {}); while (sim.rewinding) { sim.advance(1 / 60); if (sim.rewinding) life.rewind(sim.undone); } life.rested(); assert.ok(Math.hypot(c.body.mid[0] - home[0], c.body.mid[1] - home[1], c.body.mid[2] - home[2]) < 0.6, 'back where it was'); run(sim, 6); assert.ok(!c.gone && c.body.up[1] > 0.4);
});
test('it can be picked up and thrown, and so can a house', () => {
  const { sim, c } = town(); run(sim, 1); c.held = { x: 0, y: 14, z: 4 }; run(sim, 2.5); assert.ok(Math.abs(c.body.mid[1] - 14) < 1.5, `held at ${c.body.mid[1]}`); c.held = null; run(sim, 4); assert.ok(c.body.mid[1] < 6 && c.body.p.every(Number.isFinite));
  const top = of(sim, 'roof')[1], h = sim.lift({ x: top.p[0], y: 40, z: top.p[2] }, { x: 0, y: -1, z: 0 }); assert.equal(h.b, top); h.begin(); h.at.y = 30; run(sim, 2); assert.ok(top.p[1] > 25, `lifted to ${top.p[1]}`); h.drop(); run(sim, 5); assert.ok(top.p[1] < 25 && !sim.normal);
});
test('cars that get knocked off the road find their way back', () => { const { sim } = town(0); const car = of(sim, 'car')[0]; sim.setMode(car, 'loose'); car.rb.setLinvel({ x: 3, y: 5, z: 3 }, true); run(sim, 16); assert.equal(car.mode, 'drive'); });
test('hungry creatures find food', () => { const { sim, life, c } = town(); let ate = 0; life.on((t) => { if (t === 'eat') ate++; }); sim.mark(); const b = sim.spawn('apple', 10, 1, -2); b.food = true; run(sim, 30); assert.equal(ate, 1); assert.ok(b.gone && c.eaten === 1); });
